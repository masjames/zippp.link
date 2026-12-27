/* Interactive Home "Morning landscape" for the prototype (pen node hNXGW, 354x145).
 * The sun is a damped spring you can grab, fling and tap; the three hills are 1D wave strings
 * that ripple when the sun dips into them or a finger drags across them.
 * Inlined by scripts/build-prototype.mjs. Expects WORDMARK_D (the outlined ZIPPP wordmark). */
function mountLandscapePhysics(el, { reduceMotion }) {
  const W = 354, H = 145, NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  svg.style.cssText = "display:block;touch-action:none;cursor:grab;user-select:none";
  const add = (parent, tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.appendChild(n); return n; };

  // Scene, back to front, using the pen geometry and colors.
  add(svg, "rect", { width: W, height: H, fill: "#FAE9DF" });
  add(svg, "path", { d: "M0 0h354v85q-66 27-130 6t-144 8q-45 11-80 3z", fill: "#F1D4C2" });
  const sunG = add(svg, "g", {});
  const sunBody = add(sunG, "g", {});
  add(sunBody, "ellipse", { cx: 0, cy: 0, rx: 42, ry: 40, fill: "#CE714A" });
  const eyes = add(sunBody, "g", {});
  const eyeL = add(eyes, "ellipse", { cx: -14, cy: -6, rx: 2, ry: 3, fill: "#1F3529" });
  const eyeR = add(eyes, "ellipse", { cx: 6, cy: -7, rx: 2, ry: 3, fill: "#1F3529" });
  const smile = add(sunBody, "path", { d: "M249 54q7 6 14-2-4 13-14 2z", transform: "translate(-260 -55)", fill: "#1F3529" });
  const hillDefs = [
    { top: "M0 92q40-35 92-12t100 4q58-37 111-14 33 13 51-1", fill: "#C3CCB6", phase: 0, idle: -1.6 },
    { top: "M0 100q48 16 101-1 73-30 138 5 50 22 115-5", fill: "#75A889", phase: 1.9, idle: 1.2 },
    { top: "M0 116q47-24 111 3 59 27 137 2 60-21 106-3", fill: "#FAE9DF", phase: 3.4, idle: 0.6 },
  ];
  const N = 40, dx = W / (N - 1);
  const probe = add(svg, "path", { d: "", fill: "none", stroke: "none" });
  const hills = hillDefs.map((h) => {
    probe.setAttribute("d", h.top);
    const len = probe.getTotalLength(), pts = [];
    for (let s = 0; s <= 400; s++) { const p = probe.getPointAtLength((len * s) / 400); pts.push([p.x, p.y]); }
    const base = Array.from({ length: N }, (_, j) => {
      const x = j * dx; let k = 1;
      while (k < pts.length - 1 && pts[k][0] < x) k++;
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
      return y0 + (y1 - y0) * ((x - x0) / ((x1 - x0) || 1));
    });
    return { ...h, base, d: new Float32Array(N), v: new Float32Array(N), node: add(svg, "path", { fill: h.fill }) };
  });
  probe.remove();
  const logo = add(svg, "g", {});
  const mark = add(logo, "g", { transform: "translate(19 11) scale(.62)" });
  for (const [cx, cy, w, h, fill] of [[20.5, 21, 39, 26, "#AAB69A"], [29, 26.5, 40, 27, "#FFFBF7"], [32, 30.5, 40, 27, "#CE714A"]])
    add(mark, "rect", { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 8, fill, transform: `rotate(-19 ${cx} ${cy})` });
  add(logo, "path", { d: WORDMARK_D, fill: "#1F3529", transform: "translate(52 16.6) scale(.68)" });
  el.replaceChildren(svg);

  // Sun state: rest at the pen position, spring back when released.
  const REST = { x: 260, y: 55 }, R = 41;
  const sun = { x: REST.x, y: REST.y, vx: 0, vy: 0, squash: 0, look: [0, 0] };
  let drag = null, finger = null, blinkAt = performance.now() + 2500, blinkUntil = 0, t = 0;

  const toLocal = (e) => {
    const m = svg.getScreenCTM().inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };
  const onSun = (p) => ((p.x - sun.x) / (R + 8)) ** 2 + ((p.y - sun.y) / (R + 8)) ** 2 <= 1;
  const stop = (e) => { e.stopPropagation(); };

  svg.addEventListener("pointerdown", (e) => {
    stop(e);
    const p = toLocal(e);
    try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic or already-released pointers */ }
    if (onSun(p)) {
      drag = { ox: p.x - sun.x, oy: p.y - sun.y, start: performance.now(), moved: 0, last: p, lastT: performance.now() };
      svg.style.cursor = "grabbing";
    } else finger = { last: p };
  });
  svg.addEventListener("pointermove", (e) => {
    const p = toLocal(e);
    if (drag) {
      stop(e);
      const now = performance.now(), dt = Math.max(8, now - drag.lastT) / 1000;
      const nx = p.x - drag.ox, ny = p.y - drag.oy;
      // Velocity from pointer motion, smoothed so a fling keeps its momentum.
      sun.vx = sun.vx * 0.5 + ((nx - sun.x) / dt) * 0.5;
      sun.vy = sun.vy * 0.5 + ((ny - sun.y) / dt) * 0.5;
      drag.moved += Math.hypot(nx - sun.x, ny - sun.y);
      sun.x = nx; sun.y = ny; drag.lastT = now;
      draw(now); // follow the finger immediately, even if animation frames are throttled
    } else if (finger) {
      stop(e);
      stir(p, (p.y - finger.last.y) * 60, Math.abs(p.x - finger.last.x) * 40, 22);
      finger.last = p;
      frame();
    }
  });
  const release = (e) => {
    if (drag) {
      stop(e);
      if (drag.moved < 4 && performance.now() - drag.start < 250) { sun.vy -= 520; sun.vx += (Math.random() - 0.5) * 120; sun.squash = 0.35; }
      const cap = 2200, speed = Math.hypot(sun.vx, sun.vy);
      if (speed > cap) { sun.vx *= cap / speed; sun.vy *= cap / speed; }
    }
    drag = null; finger = null; svg.style.cursor = "grab";
  };
  svg.addEventListener("pointerup", release);
  svg.addEventListener("pointercancel", release);
  svg.addEventListener("click", stop);

  // Push wave columns near x. vy pushes the surface along the motion, wake adds a splash.
  function stir(p, vy, wake, radius) {
    for (const h of hills) {
      for (let j = 0; j < N; j++) {
        const x = j * dx, dist = Math.abs(x - p.x);
        if (dist > radius) continue;
        const surface = h.base[j] + h.d[j];
        if (p.y < surface - radius * 0.6) continue;
        const w = 1 - dist / radius;
        h.v[j] += (vy * 0.06 + wake * 0.05) * w;
      }
    }
  }

  function step(dt) {
    t += dt;
    if (!drag) {
      // Underdamped spring home: lively but settles in about a second.
      const k = 46, c = 5.2;
      sun.vx += (-k * (sun.x - REST.x) - c * sun.vx) * dt;
      sun.vy += (-k * (sun.y - REST.y) - c * sun.vy) * dt;
      sun.x += sun.vx * dt; sun.y += sun.vy * dt;
      const bounce = 0.55;
      if (sun.x < R) { sun.x = R; sun.vx = Math.abs(sun.vx) * bounce; sun.squash = Math.min(0.4, sun.squash + Math.abs(sun.vx) / 2500); }
      if (sun.x > W - R) { sun.x = W - R; sun.vx = -Math.abs(sun.vx) * bounce; sun.squash = Math.min(0.4, sun.squash + Math.abs(sun.vx) / 2500); }
      if (sun.y < -R * 0.2) { sun.y = -R * 0.2; sun.vy = Math.abs(sun.vy) * bounce; sun.squash = Math.min(0.4, sun.squash + Math.abs(sun.vy) / 2500); }
      if (sun.y > H + R * 0.2) { sun.y = H + R * 0.2; sun.vy = -Math.abs(sun.vy) * bounce; }
    } else {
      sun.x = Math.min(W - R * 0.5, Math.max(R * 0.5, sun.x));
      sun.y = Math.min(H + R * 0.3, Math.max(0, sun.y));
    }
    sun.squash *= Math.pow(0.02, dt);

    // The sun displaces the hills it overlaps, proportional to how fast it moves through them.
    const speed = Math.hypot(sun.vx, sun.vy);
    if (speed > 30) {
      for (const h of hills) {
        for (let j = 0; j < N; j++) {
          const x = j * dx, ddx = x - sun.x;
          if (Math.abs(ddx) > R) continue;
          const half = Math.sqrt(R * R - ddx * ddx);
          const surface = h.base[j] + h.d[j];
          if (sun.y + half < surface || sun.y - half > surface + 30) continue;
          const w = 1 - Math.abs(ddx) / R;
          h.v[j] += (sun.vy * 0.05 + Math.sign(ddx || 1) * sun.vx * 0.01 + Math.abs(sun.vx) * 0.012) * w * dt * 60;
        }
      }
    }

    // Wave strings: neighbours pull together, a soft spring pulls home, damping calms it.
    const tension = 2500, k = 14, damp = 2.4; // ripple speed ~ dx*sqrt(tension) = 450px/s
    for (const h of hills) {
      const { d, v } = h;
      for (let j = 0; j < N; j++) {
        const l = d[Math.max(0, j - 1)], r = d[Math.min(N - 1, j + 1)];
        const a = tension * (l + r - 2 * d[j]) - k * d[j] - damp * v[j];
        v[j] += a * dt;
      }
      for (let j = 0; j < N; j++) { d[j] += v[j] * dt; d[j] = Math.max(-26, Math.min(26, d[j])); }
    }
  }

  function draw(now) {
    // Squash and stretch along the direction of travel.
    const speed = Math.hypot(sun.vx, sun.vy);
    const stretch = Math.min(0.22, speed / 6000) - sun.squash * 0.5;
    const ang = (Math.atan2(sun.vy, sun.vx) * 180) / Math.PI;
    sunG.setAttribute("transform", `translate(${sun.x.toFixed(2)} ${sun.y.toFixed(2)})`);
    sunBody.setAttribute("transform", `rotate(${ang.toFixed(1)}) scale(${(1 + stretch).toFixed(3)} ${(1 - stretch * 0.7).toFixed(3)}) rotate(${(-ang).toFixed(1)})`);
    // Eyes glance where it is heading; a blink every few seconds.
    const lx = Math.max(-2, Math.min(2, sun.vx / 300)), ly = Math.max(-1.5, Math.min(1.5, sun.vy / 300));
    sun.look[0] += (lx - sun.look[0]) * 0.2; sun.look[1] += (ly - sun.look[1]) * 0.2;
    if (!reduceMotion && now > blinkAt) { blinkUntil = now + 130; blinkAt = now + 2600 + Math.random() * 3200; }
    const ry = now < blinkUntil ? 0.4 : 3;
    eyes.setAttribute("transform", `translate(${sun.look[0].toFixed(2)} ${sun.look[1].toFixed(2)})`);
    eyeL.setAttribute("ry", ry); eyeR.setAttribute("ry", ry);
    smile.setAttribute("transform", `translate(${(-260 + sun.look[0] * 0.5).toFixed(2)} ${(-55 + sun.look[1] * 0.5).toFixed(2)})`);
    // Hills: base shape + wave displacement + a slow breathing offset.
    for (const h of hills) {
      const breathe = reduceMotion ? 0 : Math.sin(t * 1.25 + h.phase) * h.idle;
      const ys = h.base.map((b, j) => b + h.d[j] + breathe);
      let path = `M0 ${ys[0].toFixed(2)}`;
      for (let j = 1; j < N; j++) {
        const xm = (j - 0.5) * dx, ym = (ys[j - 1] + ys[j]) / 2;
        path += ` Q${((j - 1) * dx).toFixed(2)} ${ys[j - 1].toFixed(2)} ${xm.toFixed(2)} ${ym.toFixed(2)}`;
      }
      // Only the front hill reaches the bottom edge; back hills stop above it so their color
      // can't bleed through the anti-aliased edge as a thin line.
      const bottom = h === hills[hills.length - 1] ? H + 2 : H - 6;
      path += ` L${W} ${ys[N - 1].toFixed(2)} L${W} ${bottom} L0 ${bottom}Z`;
      h.node.setAttribute("d", path);
    }
  }

  // requestAnimationFrame normally drives the loop; a timer takes over if frames stall
  // (some embedded or offscreen browsers stop delivering animation frames).
  let raf = 0, timer = 0, last = performance.now(), acc = 0, alive = true;
  const DT = 1 / 120;
  function frame() {
    if (!alive) return;
    clearTimeout(timer); cancelAnimationFrame(raf);
    const now = performance.now();
    // Catch up on late ticks (throttled browsers) so motion stays real time, just choppier.
    acc += Math.min(0.25, (now - last) / 1000); last = now;
    while (acc >= DT) { step(DT); acc -= DT; }
    draw(now);
    raf = requestAnimationFrame(frame);
    timer = setTimeout(frame, 34);
  }
  draw(performance.now());
  frame();
  return { destroy() { alive = false; cancelAnimationFrame(raf); clearTimeout(timer); } };
}
