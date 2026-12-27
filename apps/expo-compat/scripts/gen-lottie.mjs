// Generates Lottie files in src/design/lottie from the approved pen design
// (design/ZIPPP-RN-Parity-warm-v4.pen). Run: node scripts/gen-lottie.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const out = new URL("../src/design/lottie/", import.meta.url);
mkdirSync(out, { recursive: true });
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).concat(1);
const ease = { o: { x: [0.45], y: [0] }, i: { x: [0.55], y: [1] } };
const still = (k) => ({ a: 0, k });
const anim = (frames) => ({ a: 1, k: frames.map(([t, s], i) => (i < frames.length - 1 ? { t, s, ...ease } : { t, s })) });
const tr = (extra = {}) => ({ ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100), ...extra });
const fill = (hex) => ({ ty: "fl", c: still(rgb(hex)), o: still(100), r: 1 });
const layer = (ind, nm, op, ks, shapes) => ({
  ddd: 0, ind, ty: 4, nm, sr: 1, ip: 0, op, st: 0, bm: 0,
  ks: { a: still([0, 0, 0]), p: still([0, 0, 0]), r: still(0), o: still(100), s: still([100, 100, 100]), ...ks },
  shapes,
});
const save = (name, w, h, op, layers) =>
  writeFileSync(new URL(`${name}.json`, out), JSON.stringify({ v: "5.7.4", fr: 60, ip: 0, op, w, h, nm: name, ddd: 0, assets: [], layers: [...layers].reverse() }));

// Minimal SVG path -> Lottie bezier for the commands the pen file uses (M H V L Q T Z, abs + rel).
function svgPath(d) {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+/g);
  const v = [], ii = [], oo = [];
  let i = 0, x = 0, y = 0, cmd = "", lastQ = null, closed = false;
  const num = () => parseFloat(tokens[i++]);
  const line = (nx, ny) => { v.push([nx, ny]); ii.push([0, 0]); oo.push([0, 0]); x = nx; y = ny; lastQ = null; };
  const quad = (qx, qy, nx, ny) => {
    oo[oo.length - 1] = [(2 / 3) * (qx - x), (2 / 3) * (qy - y)];
    v.push([nx, ny]); ii.push([(2 / 3) * (qx - nx), (2 / 3) * (qy - ny)]); oo.push([0, 0]);
    x = nx; y = ny; lastQ = [qx, qy];
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === "M") { const nx = num() + ox, ny = num() + oy; line(nx, ny); cmd = rel ? "l" : "L"; }
    else if (C === "L") { const nx = num() + ox, ny = num() + oy; line(nx, ny); }
    else if (C === "H") line(num() + ox, y);
    else if (C === "V") line(x, num() + oy);
    else if (C === "Q") { const qx = num() + ox, qy = num() + oy, nx = num() + ox, ny = num() + oy; quad(qx, qy, nx, ny); }
    else if (C === "T") { const [qx, qy] = lastQ ? [2 * x - lastQ[0], 2 * y - lastQ[1]] : [x, y]; quad(qx, qy, num() + ox, num() + oy); }
    else if (C === "Z") { closed = true; x = v[0][0]; y = v[0][1]; if (v.length > 1 && v.at(-1)[0] === v[0][0] && v.at(-1)[1] === v[0][1]) { ii[0] = ii.at(-1); v.pop(); ii.pop(); oo.pop(); } }
    else throw new Error(`Unsupported path command ${cmd}`);
  }
  return { ty: "sh", ks: still({ i: ii, o: oo, v, c: closed }) };
}
// Paths with several subpaths (M...z M...z) become one Lottie shape per subpath.
const svgPaths = (d) => d.split(/(?=[Mm])/).filter((p) => p.trim()).map(svgPath);
const ellipse = (x, y, w, h) => ({ ty: "el", d: 1, s: still([w, h]), p: still([x + w / 2, y + h / 2]) });

// ZIPPP logo: the three tilted cards from src/design/ZipppBrand.tsx plus the wordmark
// (Inter 800, outlined from the pen file into src/design/lottie/source/zippp-wordmark.svg).
const wordmarkD = readFileSync(new URL("source/zippp-wordmark.svg", out), "utf8").match(/ d="([^"]+)"/)[1];
function logo(op) {
  const card = (nm, cx, cy, w, h, color, rotation) => ({ ty: "gr", nm, it: [
    { ty: "rc", d: 1, s: still([w, h]), p: still([0, 0]), r: still(8) }, fill(color), tr({ p: still([cx, cy]), r: rotation }),
  ] });
  const tilt = (deg) => anim([[0, [-19]], [240, [-19 - deg]], [480, [-19]]]);
  const mark = { ty: "gr", nm: "mark", it: [
    card("front card", 32, 30.5, 40, 27, "#CE714A", tilt(4)),
    card("card edge", 29, 26.5, 40, 27, "#FFFBF7", tilt(2)),
    card("back card", 20.5, 21, 39, 26, "#AAB69A", still(-19)),
    tr({ p: still([19, 11]), s: still([62, 62]) }),
  ] };
  const wordmark = { ty: "gr", nm: "wordmark", it: [...svgPaths(wordmarkD), fill("#1F3529"), tr({ p: still([52, 16.6]), s: still([68, 68]) })] };
  return { ty: "gr", nm: "zippp logo", it: [wordmark, mark, tr()] };
}

// Home "Morning landscape" (pen node hNXGW, 354x145). Calm 8s loop:
// the sun floats and blinks once, the two back hills breathe out of phase, sky and foreground stay put.
{
  const op = 480;
  const W = 354, H = 145;
  const blink = anim([[0, [100, 100]], [200, [100, 100]], [205, [100, 12]], [211, [100, 100]], [480, [100, 100]]]);
  const eye = (nm, x, y) => ({ ty: "gr", nm, it: [ellipse(-2, -3, 4, 6), fill("#1F3529"), tr({ p: still([x + 2, y + 3]), s: blink })] });
  save("home-morning-landscape", W, H, op, [
    layer(1, "base", op, {}, [{ ty: "gr", nm: "base", it: [{ ty: "rc", d: 1, s: still([W, H]), p: still([W / 2, H / 2]), r: still(0) }, fill("#FAE9DF"), tr()] }]),
    layer(2, "sky", op, {}, [{ ty: "gr", nm: "sky", it: [svgPath("M0 0h354v85q-66 27-130 6t-144 8q-45 11-80 3z"), fill("#F1D4C2"), tr()] }]),
    layer(3, "sun", op, { p: anim([[0, [0, 0, 0]], [240, [0, -3, 0]], [480, [0, 0, 0]]]) }, [
      { ty: "gr", nm: "smile", it: [svgPath("M249 54q7 6 14-2-4 13-14 2z"), fill("#1F3529"), tr()] },
      eye("left eye", 244, 46),
      eye("right eye", 264, 45),
      { ty: "gr", nm: "disc", it: [ellipse(218, 15, 84, 80), fill("#CE714A"), tr()] },
    ]),
    layer(4, "distant hill", op, { p: anim([[0, [0, 0, 0]], [240, [0, -2.5, 0]], [480, [0, 0, 0]]]) }, [
      { ty: "gr", nm: "distant hill", it: [svgPath("M0 92q40-35 92-12t100 4q58-37 111-14 33 13 51-1V139H0z"), fill("#C3CCB6"), tr()] },
    ]),
    layer(5, "rolling hill", op, { p: anim([[0, [0, 0, 0]], [120, [0, 1.5, 0]], [360, [0, -1.5, 0]], [480, [0, 0, 0]]]) }, [
      { ty: "gr", nm: "rolling hill", it: [svgPath("M0 100q48 16 101-1 73-30 138 5 50 22 115-5V139H0z"), fill("#75A889"), tr()] },
    ]),
    layer(7, "logo", op, {}, [logo(op)]),
    layer(6, "foreground", op, {}, [{ ty: "gr", nm: "foreground", it: [svgPath("M0 116q47-24 111 3 59 27 137 2 60-21 106-3v27h-354z"), fill("#FAE9DF"), tr()] }]),
  ]);
}

// Illustrations from the pen SVG exports (design/prototype-src/illustrations/<id>.svg),
// animated with the recipes in scripts/illustrations.mjs.
{
  const { svgToParts, buildIllustration } = await import("./lottie-kit.mjs");
  const { illustrations } = await import("./illustrations.mjs");
  const { readdirSync } = await import("node:fs");
  const svgDir = new URL("../design/prototype-src/illustrations/", import.meta.url);
  for (const ill of illustrations) {
    const parsed = svgToParts(readFileSync(new URL(`${ill.id}.svg`, svgDir), "utf8"));
    writeFileSync(new URL(`${ill.slug}.json`, out), JSON.stringify(buildIllustration(ill.slug, parsed, ill.names, ill.recipe)));
  }
  // Prototype bundle: every Lottie in one script so prototype.html works from file:// without fetch.
  const bundle = {};
  for (const f of readdirSync(out).filter((f) => f.endsWith(".json"))) bundle[f.replace(/\.json$/, "")] = JSON.parse(readFileSync(new URL(f, out), "utf8"));
  const protoDir = new URL("../design/lottie/", import.meta.url);
  mkdirSync(protoDir, { recursive: true });
  writeFileSync(new URL("animations.js", protoDir), `// Generated by scripts/gen-lottie.mjs. Do not edit.\nwindow.ZIPPP_LOTTIE = ${JSON.stringify(bundle)};\n`);
  console.log(`Built ${Object.keys(bundle).length} Lottie files`);
}
