// Small toolkit for building ZIPPP Lottie files from pen artwork.
// - svgToParts(): reads a pen SVG export (paths/rects/ellipses with translate/matrix) into parts.
// - buildIllustration(): turns parts + a motion recipe into a Lottie comp with an entrance
//   (frames 0..IN) followed by a seamless idle loop (frames IN..OP).

export const FPS = 60;
export const IN = 60; // entrance ends, idle loop starts
export const LOOP = 300; // 5s idle loop
export const OP = IN + LOOP;

export const rgb = (h) => {
  const hex = h.length === 4 ? `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}` : h;
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).concat(1);
};
export const still = (k) => ({ a: 0, k });
const EASE = { o: { x: [0.33], y: [0] }, i: { x: [0.25], y: [1] } };
const SINE = { o: { x: [0.37], y: [0] }, i: { x: [0.63], y: [1] } };
export const tr = (extra = {}) => ({ ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100), ...extra });
export const fill = (hex, opacity = 100) => ({ ty: "fl", c: still(rgb(hex)), o: still(opacity), r: 1 });

/* ---------------- SVG path -> Lottie bezier ---------------- */

const NUM = /-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

/** Parses an SVG path into closed/open bezier contours: [{v,i,o,c}] with absolute coords. */
export function parsePath(d) {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi);
  const contours = [];
  let cur = null, x = 0, y = 0, sx = 0, sy = 0, cmd = "", lastCtrl = null, lastType = "";
  let k = 0;
  const num = () => parseFloat(tokens[k++]);
  const isNum = () => k < tokens.length && !/^[a-zA-Z]$/.test(tokens[k]);
  const start = (nx, ny) => { cur = { v: [[nx, ny]], i: [[0, 0]], o: [[0, 0]], c: false }; contours.push(cur); x = sx = nx; y = sy = ny; };
  const lineTo = (nx, ny) => { cur.v.push([nx, ny]); cur.i.push([0, 0]); cur.o.push([0, 0]); x = nx; y = ny; };
  const cubicTo = (c1x, c1y, c2x, c2y, nx, ny) => {
    cur.o[cur.o.length - 1] = [c1x - x, c1y - y];
    cur.v.push([nx, ny]); cur.i.push([c2x - nx, c2y - ny]); cur.o.push([0, 0]);
    x = nx; y = ny;
  };
  const quadTo = (qx, qy, nx, ny) => cubicTo(x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), nx + (2 / 3) * (qx - nx), ny + (2 / 3) * (qy - ny), nx, ny);
  while (k < tokens.length) {
    if (!isNum()) cmd = tokens[k++];
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    switch (C) {
      case "M": start(num() + ox, num() + oy); cmd = rel ? "l" : "L"; lastType = "M"; break;
      case "L": lineTo(num() + ox, num() + oy); lastType = "L"; break;
      case "H": lineTo(num() + ox, y); lastType = "L"; break;
      case "V": lineTo(x, num() + oy); lastType = "L"; break;
      case "Q": { const qx = num() + ox, qy = num() + oy; quadTo(qx, qy, num() + ox, num() + oy); lastCtrl = [qx, qy]; lastType = "Q"; break; }
      case "T": { const [qx, qy] = lastType === "Q" ? [2 * x - lastCtrl[0], 2 * y - lastCtrl[1]] : [x, y]; quadTo(qx, qy, num() + ox, num() + oy); lastCtrl = [qx, qy]; lastType = "Q"; break; }
      case "C": { const a = [num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy]; cubicTo(...a); lastCtrl = [a[2], a[3]]; lastType = "C"; break; }
      case "S": { const [c1x, c1y] = lastType === "C" ? [2 * x - lastCtrl[0], 2 * y - lastCtrl[1]] : [x, y]; const a = [num() + ox, num() + oy, num() + ox, num() + oy]; cubicTo(c1x, c1y, ...a); lastCtrl = [a[0], a[1]]; lastType = "C"; break; }
      case "Z": {
        cur.c = true;
        const last = cur.v.length - 1;
        if (last > 0 && Math.abs(cur.v[last][0] - cur.v[0][0]) < 1e-6 && Math.abs(cur.v[last][1] - cur.v[0][1]) < 1e-6) {
          cur.i[0] = cur.i[last]; cur.v.pop(); cur.i.pop(); cur.o.pop();
        }
        x = sx; y = sy; lastType = "Z";
        break;
      }
      default: throw new Error(`Unsupported SVG path command: ${cmd}`);
    }
  }
  return contours;
}

const parseTransform = (t) => {
  if (!t) return [1, 0, 0, 1, 0, 0];
  const n = (t.match(NUM) || []).map(Number);
  if (t.startsWith("translate")) return [1, 0, 0, 1, n[0] || 0, n[1] || 0];
  if (t.startsWith("matrix")) return n;
  if (t.startsWith("rotate")) { const r = (n[0] * Math.PI) / 180; return [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]; }
  throw new Error(`Unsupported transform ${t}`);
};
const applyM = (m, [px, py]) => [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]];
const applyL = (m, [px, py]) => [m[0] * px + m[2] * py, m[1] * px + m[3] * py];
const transformContour = (m, c) => ({ v: c.v.map((p) => applyM(m, p)), i: c.i.map((p) => applyL(m, p)), o: c.o.map((p) => applyL(m, p)), c: c.c });

const rectContours = (x, y, w, h, r = 0) => {
  if (!r) return [{ v: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], i: [[0, 0], [0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0], [0, 0]], c: true }];
  const k = 0.5523 * r;
  return [{
    v: [[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]],
    i: [[-k, 0], [0, 0], [0, -k], [0, 0], [k, 0], [0, 0], [0, k], [0, 0]],
    o: [[0, 0], [k, 0], [0, 0], [0, k], [0, 0], [-k, 0], [0, 0], [0, -k]],
    c: true,
  }];
};
const ellipseContours = (cx, cy, rx, ry) => {
  const kx = 0.5523 * rx, ky = 0.5523 * ry;
  return [{
    v: [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]],
    i: [[-kx, 0], [0, -ky], [kx, 0], [0, ky]],
    o: [[kx, 0], [0, ky], [-kx, 0], [0, -ky]],
    c: true,
  }];
};

const attr = (s, name) => { const m = s.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? m[1] : undefined; };

/**
 * Reads a pen SVG export. Returns { w, h, background, parts:[{contours, fill}] } in document order.
 * The full-size background rect (the frame's own fill) is returned separately, clip rects are ignored.
 */
export function svgToParts(svg) {
  const w = Number(attr(svg, "width")), h = Number(attr(svg, "height"));
  const body = svg.replace(/<defs>[\s\S]*?<\/defs>/g, "");
  const parts = [];
  let background;
  for (const m of body.matchAll(/<(path|rect|ellipse|circle)\b([^>]*?)\/?>/g)) {
    const [, tag, a] = m;
    const color = attr(a, "fill");
    const m2 = parseTransform(attr(a, "transform"));
    let contours;
    if (tag === "path") contours = parsePath(attr(a, "d"));
    else if (tag === "rect") {
      const rw = Number(attr(a, "width")), rh = Number(attr(a, "height"));
      const rx = Number(attr(a, "x") || 0), ry = Number(attr(a, "y") || 0);
      if (!attr(a, "transform") && rx === 0 && ry === 0 && rw === w && rh === h) { background = color; continue; }
      contours = rectContours(rx, ry, rw, rh, Number(attr(a, "rx") || 0));
    } else {
      const cx = Number(attr(a, "cx")), cy = Number(attr(a, "cy"));
      const r = attr(a, "r");
      contours = ellipseContours(cx, cy, Number(r ?? attr(a, "rx")), Number(r ?? attr(a, "ry")));
    }
    if (!color || color === "none") continue;
    parts.push({ contours: contours.map((c) => transformContour(m2, c)), fill: color });
  }
  return { w, h, background, parts };
}

const bbox = (contours) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of contours) for (const [px, py] of c.v) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
};

/* ---------------- motion ---------------- */

/** Keyframes for one scalar: entrance from `from` to `rest`, then `cycles` sine waves of `amp` over the loop. */
function track(rest, intro, idle) {
  const keys = [];
  const push = (t, v, ease = EASE) => {
    const r = Math.round(t * 100) / 100;
    if (keys.length && keys.at(-1).t === r) keys.at(-1).v = v; else keys.push({ t: r, v, ease });
  };
  if (intro && intro.from !== undefined) {
    const { at = 0, dur = 30, overshoot = 0 } = intro;
    push(0, intro.from);
    if (at > 0) push(at, intro.from);
    if (overshoot) {
      push(at + dur * 0.7, rest + (rest - intro.from) * overshoot);
      push(at + dur, rest);
    } else push(at + dur, rest);
  } else push(0, rest);
  if (idle && idle.amp) {
    const { amp, cycles = 1, phase = 0 } = idle;
    const steps = 8 * cycles;
    for (let s = 0; s <= steps; s++) {
      const t = IN + (LOOP * s) / steps;
      const v = rest + amp * (Math.sin(2 * Math.PI * (s / 8 + phase)) - Math.sin(2 * Math.PI * phase));
      push(t, v, SINE);
    }
  } else push(IN, rest);
  push(OP, keys.at(-1).v);
  if (keys.length === 1 || keys.every((k) => k.v === keys[0].v)) return { animated: false, value: rest };
  return { animated: true, keys };
}

// Animated keyframes carry array values ([v]); static values stay plain numbers.
const lottieProp = (t) =>
  t.animated
    ? { a: 1, k: t.keys.map((k, i) => (i < t.keys.length - 1 ? { t: k.t, s: [k.v], ...k.ease } : { t: k.t, s: [k.v] })) }
    : still(t.value);

/** Merges per-axis tracks (same rest semantics) into one array-valued Lottie property. */
function mergeTracks(tracks, wrap) {
  if (tracks.every((t) => !t.animated)) return still(wrap(tracks.map((t) => t.value)));
  const times = [...new Set(tracks.flatMap((t) => (t.animated ? t.keys.map((k) => k.t) : [])))].sort((a, b) => a - b);
  const at = (t, time) => {
    if (!t.animated) return t.value;
    const ks = t.keys;
    if (time <= ks[0].t) return ks[0].v;
    for (let i = 1; i < ks.length; i++) if (time <= ks[i].t) { const f = (time - ks[i - 1].t) / (ks[i].t - ks[i - 1].t || 1); return ks[i - 1].v + (ks[i].v - ks[i - 1].v) * f; }
    return ks.at(-1).v;
  };
  return { a: 1, k: times.map((time, i) => (i < times.length - 1 ? { t: time, s: wrap(tracks.map((t) => at(t, time))), ...EASE } : { t: time, s: wrap(tracks.map((t) => at(t, time))) })) };
}

function pivotFor(spec, box, boxes) {
  const p = spec.pivot ?? "center";
  if (Array.isArray(p)) return p;
  const b = typeof p === "object" ? boxes[p.of] : box;
  const at = typeof p === "object" ? p.at ?? "center" : p;
  return {
    center: [b.cx, b.cy], top: [b.cx, b.y0], bottom: [b.cx, b.y1], left: [b.x0, b.cy], right: [b.x1, b.cy],
    tl: [b.x0, b.y0], tr: [b.x1, b.y0], bl: [b.x0, b.y1], br: [b.x1, b.y1],
  }[at];
}

/**
 * parts: from svgToParts; names: pen layer names in the same order; recipe: { [name]: spec }.
 * spec: { pivot, intro: { at, dur, overshoot, from: { dx, dy, rot, scale, sx, sy, op } }, idle: { dx, dy, rot, scale, sx, sy, op, cycles, phase } }
 */
export function buildIllustration(name, { w, h, parts }, names, recipe) {
  if (names.length !== parts.length) throw new Error(`${name}: ${parts.length} SVG parts but ${names.length} names`);
  const boxes = Object.fromEntries(parts.map((p, i) => [names[i], bbox(p.contours)]));
  const layers = parts.map((part, i) => {
    const nm = names[i];
    const spec = recipe[nm] ?? {};
    const [ax, ay] = pivotFor(spec, boxes[nm], boxes);
    const from = spec.intro?.from ?? {};
    const idle = spec.idle ?? {};
    const intro = (key, restOffset = 0) => (from[key] !== undefined ? { ...spec.intro, from: from[key] + restOffset } : null);
    const idl = (key) => (idle[key] ? { amp: idle[key], cycles: idle.cycles, phase: idle.phase } : null);
    const px = track(ax, intro("dx", ax), idl("dx"));
    const py = track(ay, intro("dy", ay), idl("dy"));
    const rot = track(0, intro("rot"), idl("rot"));
    const op = track(100, intro("op"), idl("op"));
    const sxFrom = from.sx ?? from.scale, syFrom = from.sy ?? from.scale;
    const sxIdle = idle.sx ?? idle.scale, syIdle = idle.sy ?? idle.scale;
    const sx = track(100, sxFrom !== undefined ? { ...spec.intro, from: sxFrom } : null, sxIdle ? { amp: sxIdle, cycles: idle.cycles, phase: idle.phase } : null);
    const sy = track(100, syFrom !== undefined ? { ...spec.intro, from: syFrom } : null, syIdle ? { amp: syIdle, cycles: idle.cycles, phase: idle.phase } : null);
    return {
      ddd: 0, ind: i + 1, ty: 4, nm, sr: 1, ip: 0, op: OP, st: 0, bm: 0,
      ks: {
        a: still([ax, ay, 0]),
        p: px.animated || py.animated ? { s: true, x: lottieProp(px), y: lottieProp(py) } : still([ax, ay, 0]),
        r: lottieProp(rot),
        o: lottieProp(op),
        s: mergeTracks([sx, sy], ([a, b]) => [a, b, 100]),
      },
      shapes: [{
        ty: "gr", nm,
        it: [...part.contours.map((c) => ({ ty: "sh", ks: still(c) })), fill(part.fill), tr()],
      }],
    };
  });
  return { v: "5.7.4", fr: FPS, ip: 0, op: OP, w, h, nm: name, ddd: 0, assets: [], markers: [{ tm: IN, cm: "loop", dr: LOOP }], layers: layers.reverse() };
}
