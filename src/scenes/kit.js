/* Animated movements. Each entry builds one mechanism in a Mech world (see mech.js).
   Units are arbitrary drawing units; y points up. */
(function () {
  'use strict';
  const { TAU, PI, mod } = window.MechKit;
  const S = {};
  const deg = d => d * PI / 180;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = a => mod(a + PI, TAU) - PI;

  /* ---------- shared helpers ---------- */
  // circle-circle intersection: point at distance r1 from c1 and r2 from c2; side picks the solution
  function cc(c1, r1, c2, r2, side = 1) {
    const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy);
    const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    const mx = c1[0] + a * dx / d, my = c1[1] + a * dy / d;
    return [mx - side * h * dy / d, my + side * h * dx / d];
  }
  // a changing number for a readout: true minus sign, and never “-0.0”
  const num = (v, d) => (+v.toFixed(d) || 0).toFixed(d).replace('-', '−');
  // four-bar: ground pivots A (crank) and D (rocker), lengths crank a, coupler b, rocker c. returns rocker angle at crank angle phi
  function fourBar(A, D, a, b, c, phi, side = 1) {
    const B = [A[0] + a * Math.cos(phi), A[1] + a * Math.sin(phi)];
    const C = cc(B, b, D, c, side);
    return { B, C, psi: Math.atan2(C[1] - D[1], C[0] - D[0]) };
  }
  function ratchetOutline(z, R, h, dirSign = 1) {
    const pts = [];
    for (let i = 0; i < z; i++) {
      const a0 = i / z * TAU, a1 = (i + 1) / z * TAU;
      // straight face at a0 (radial), sloping back to a1
      if (dirSign > 0) { pts.push([R * Math.cos(a0), R * Math.sin(a0)]); pts.push([(R - h) * Math.cos(a0 + 0.02), (R - h) * Math.sin(a0 + 0.02)]); }
      else { pts.push([(R - h) * Math.cos(a0), (R - h) * Math.sin(a0)]); pts.push([R * Math.cos(a1 - 0.02), R * Math.sin(a1 - 0.02)]); }
    }
    return dirSign > 0 ? pts.reverse() : pts;
  }
  // radius of a sawtooth ratchet at local angle t (teeth faces at multiples of step; ramp rising toward next face)
  function sawR(t, z, R, h) { const f = mod(t, TAU / z) / (TAU / z); return R - h + h * f; }
  // pawl tip angle: pawl pivot P (world), length L, resting on ratchet centred at O with local angle offset W
  function pawl(P, L, O, z, R, h, W, side = 1) {
    let r = R; let tip = null;
    for (let k = 0; k < 4; k++) { tip = cc(P, L, O, r, side); const t = Math.atan2(tip[1] - O[1], tip[0] - O[0]) - W; r = sawR(t, z, R, h); }
    return Math.atan2(tip[1] - P[1], tip[0] - P[0]);
  }
  /* the arm of Nos. 203 and 210: a hooked band (centre Cs, mean radius Rs, half width hw, from angle s0 to s1) swelling at its lower end into
     a boss of radius h round the pivot (the origin), with a hollow curve between the boss and the band's inner edge. Returns its outline as
     overlapping polygons; hookArmDraw strokes them all and then fills them all, so only the outline of the whole is seen. */
  function hookArm(Cs, Rs, hw, s0, s1, h) {
    const on = (r, t) => [Cs[0] + r * Math.cos(t), Cs[1] + r * Math.sin(t)], sP = PI + mod(Math.atan2(Cs[1], Cs[0]), TAU); // towards the pivot
    const quad = (A, B, C) => { const o = []; for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; o.push([u * u * A[0] + 2 * u * t * B[0] + t * t * C[0], u * u * A[1] + 2 * u * t * B[1] + t * t * C[1]]); } return o; };
    const cap = arcPts(...on(Rs, s0), hw, s0, s0 - PI, 14), band = cap.concat(arcPts(Cs[0], Cs[1], Rs - hw, s0, s1, 40), arcPts(Cs[0], Cs[1], Rs + hw, s1, s0, 40));
    let lo = sP - 2.4, hi = sP; for (let i = 0; i < 30; i++) { const t = (lo + hi) / 2, q = on(Rs - hw, t); if (Math.hypot(q[0], q[1]) > h + 5.5) lo = t; else hi = t; }
    const Pi = on(Rs - hw, lo), b1 = Math.atan2(Pi[1], Pi[0]) - 0.35, H = [h * Math.cos(b1), h * Math.sin(b1)], Po = on(Rs + hw, s1), b0 = Math.atan2(Po[1], Po[0]), b2 = b0 + (b0 < 0 ? TAU : 0) - TAU + 1.25, L = Math.hypot(...Po) * 0.38, H2 = [h * Math.cos(b2), h * Math.sin(b2)];
    const web = [on(Rs + hw - 0.3, s1 - 0.06), Po]; // out of the band, tangent to it, and into the boss, tangent to that
    for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t, A = [Po[0] - L * Math.sin(s1), Po[1] + L * Math.cos(s1)], B = [H2[0] + L * Math.sin(b2), H2[1] - L * Math.cos(b2)]; web.push([0, 1].map(k => u * u * u * Po[k] + 3 * u * u * t * A[k] + 3 * u * t * t * B[k] + t * t * t * H2[k])); }
    web.push(...arcPts(0, 0, h, b2, b1, 30), ...quad(H, [H[0] - 4.5 * Math.sin(b1), H[1] + 4.5 * Math.cos(b1)], Pi), ...arcPts(Cs[0], Cs[1], Rs - hw + 0.3, lo + 0.02, s1 - 0.06, 16));
    return [band, web];
  }
  function hookArmDraw(R, shapes, fill) { const g = R.g; shapes.forEach(q => R.poly(q, fill, 2.4)); shapes.forEach(q => { R.path(q); g.fillStyle = R.col(fill); g.fill(); }); }
  function wheelLabel(R, m, x, y, s) { R.text(s, x, y, { size: 12 }); }
  // directed common tangent from circle 1 to circle 2; signed radii (+ anticlockwise wrap, - clockwise; 0 for a point)
  function tangentLine(c1, R1, c2, R2) {
    const dx = c2[0] - c1[0], dy = c2[1] - c1[1], D = Math.hypot(dx, dy), ux = dx / D, uy = dy / D, h = (R1 - R2) / D, q = Math.sqrt(Math.max(0, 1 - h * h));
    for (const sg of [1, -1]) { const nx = h * ux - sg * q * uy, ny = h * uy + sg * q * ux; const T1 = [c1[0] + R1 * nx, c1[1] + R1 * ny], T2 = [c2[0] + R2 * nx, c2[1] + R2 * ny];
      if ((-ny) * (T2[0] - T1[0]) + nx * (T2[1] - T1[1]) > 0) return [T1, T2]; }
    return [[c1[0], c1[1]], [c2[0], c2[1]]];
  }
  // a belt or rope through a list of pulleys {c, r, s} (s = +1 wraps anticlockwise, -1 clockwise; r = 0 for a fixed end):
  // straight runs on true tangents, arcs where it wraps. Returns the polyline and its length.
  function loopPath(nodes, closed = true) {
    const n = nodes.length, segs = [], cnt = closed ? n : n - 1;
    for (let i = 0; i < cnt; i++) { const a = nodes[i], b = nodes[(i + 1) % n]; segs.push(tangentLine(a.c, a.r * (a.s || 1), b.c, b.r * (b.s || 1))); }
    const pts = [], wrapAt = (nd, A, B) => { if (!nd.r) return; const a0 = Math.atan2(A[1] - nd.c[1], A[0] - nd.c[0]); let da = Math.atan2(B[1] - nd.c[1], B[0] - nd.c[0]) - a0;
      if (nd.s > 0) { while (da < 0) da += TAU; } else { while (da > 0) da -= TAU; } for (const q of arcPts(nd.c[0], nd.c[1], nd.r, a0, a0 + da, Math.max(4, Math.ceil(Math.abs(da) * 8)))) pts.push(q); len += Math.abs(da) * nd.r; };
    let len = 0;
    for (let i = 0; i < segs.length; i++) { const [A, B] = segs[i]; pts.push(A, B); len += Math.hypot(B[0] - A[0], B[1] - A[1]);
      const nx = (i + 1) % n; if (i + 1 < segs.length || closed) wrapAt(nodes[nx], B, segs[(i + 1) % segs.length][0]); }
    return { pts, len };
  }
  // a pulley in face view at an angle (so its spokes show it turning)
  function pulleyAt(R, x, y, r, ang, fill = 'iron', spokes) { const g = R.g; g.save(); g.translate(x, y); g.rotate(ang); R.pulley(r, fill, spokes ?? (r > 7 ? 4 : 0)); g.restore(); }

  /* ================= belts and pulleys ================= */
  function beltPair(m, crossed) { // as Brown draws them: two equal pulleys one above the other
    const a = m.pulley({ x: 0, y: 24, r: 11, mount: 'up' }), b = m.pulley({ x: 0, y: -24, r: 11 });
    m.drive(a, 1.4); m.belt(a, b, { crossed, thick: 1.2 });
    m.setView(-30, -42, 30, 42);
    m.measure('Lower pulley turns', () => crossed ? 'the opposite way' : 'the same way');
  }

  /* ================= gears ================= */

  /* ================= cranks, yokes, cams ================= */

  /* ================= linkages ================= */

  /* ================= intermittent ================= */
  function geneva(m, n, opt = {}) {
    const a = opt.a ?? 16, d = a / Math.sin(PI / n), Rw = Math.sqrt(d * d - a * a), Rl = opt.lock ?? a * 0.62;
    const al = PI / 2 - PI / n;
    const O = [-d / 2, 0], W = [d / 2, 0];
    const drv = m.body(O[0], O[1], 0); m.hitCircle(drv, Rl); m.hitBox(drv, a / 2, 2, a / 2, 0); m.pivot(drv, O[0], O[1]);
    drv.z = 2;
    m.draw(drv, R => {
      const g = R.g; // locking disc with relief cut opposite the pin
      g.beginPath(); const cut = Math.asin(Math.min(0.95, (Rw * Math.sin(PI / n) * 0.9) / Rl)) ;
      g.arc(0, 0, Rl, cut + 0.0, TAU - cut); g.arc(d * 0, 0, 0, 0, 0); g.closePath(); R.fillStroke('iron', 1.2);
      R.arm(a, 4, 'iron'); R.circle(a, 0, 1.6, 'brass', 1);
    });
    const wh = m.kin(W[0], W[1], 0, 1);
    const sw = 2.2, slotIn = d - a - 2.2; // slot depth from wheel centre
    const pts = [];
    for (let i = 0; i <= 720; i++) {
      const t = i / 720 * TAU; let r = Rw * 1.0;
      for (let j = 0; j < n; j++) { const c = (j + 0.5) / n * TAU + PI; const dd = wrap(t - c); const cx = d * Math.cos(dd), cy = d * Math.sin(dd); // circle centre in ray frame
        // ray from origin along angle dd relative: distance to circle of radius Rl+0.6 around (d,0) rotated
        const proj = d * Math.cos(dd), perp2 = d * d - proj * proj, rr = (Rl + 0.6) ** 2; if (perp2 < rr) { const ent = proj - Math.sqrt(rr - perp2); if (ent > 0) r = Math.min(r, ent); } }
      pts.push([r * Math.cos(t), r * Math.sin(t)]);
    }
    const stopSlot = opt.stop ? n - 1 : -1; // the uncut part: the slot the pin would enter next after n - 1 turns
    m.draw(wh, R => {
      R.poly(pts, 'brass', 1.2);
      for (let j = 0; j < n; j++) { if (j === stopSlot) continue; const c = j / n * TAU + PI; const g = R.g; g.save(); g.rotate(c); g.beginPath(); g.moveTo(Rw + 1, -sw); g.lineTo(slotIn, -sw); g.arc(slotIn, 0, sw, -PI / 2, PI / 2, true); g.lineTo(Rw + 1, sw); g.fillStyle = R.colors.paper; g.fill(); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.1); g.stroke(); g.restore(); }
      R.circle(0, 0, 2.2, 'paper', 1);
    });
    m.addPin(wh, m.ground, W[0], W[1]);
    const wheelAngle = phi => {
      const c = Math.floor((phi + PI) / TAU), f = phi - c * TAU; let w;
      if (f < -al) w = PI / n; else if (f > al) w = -PI / n; else { const px = a * Math.cos(f) - d, py = a * Math.sin(f); w = wrap(Math.atan2(py, px) - PI); }
      return -c * TAU / n + w; // slot j faces the driver (world angle PI) while the pin is in it
    };
    m.script(wh, phi => ({ x: W[0], y: W[1], a: wheelAngle(phi) }));
    m.drive(drv, 1.3);
    if (opt.stop) m.swing = [-TAU + al + 0.03, TAU * (n - 1) - al - 0.03]; // the pin meets the uncut rim at either end and the motion reverses
    const s = Math.max(d / 2 + Rw, d / 2 + a) + 6;
    m.setView(-s, -Rw - 6, s, Rw + 6);
    return { drv, wh };
  }

  function ratchetScene(m, opt = {}) {
    const z = opt.z ?? 14, Rr = 18, h = 3.6, O = [0, 0];
    const A = [-44, -6], a = 6, D = O, c = 26;
    // find coupler length so rocker swings across one tooth
    const b = Math.hypot(D[0] - A[0], D[1] - A[1]) * 0.98;
    const psi = phi => fourBar(A, D, a, b, c, phi, opt.side ?? -1).psi;
    let lo = 1e9, hi = -1e9, plo = 0, phiHi = 0; const N = 720;
    for (let i = 0; i < N; i++) { const f = i / N * TAU, v = psi(f); if (v < lo) { lo = v; plo = f; } if (v > hi) { hi = v; phiHi = f; } }
    const swingA = hi - lo, step = TAU / z;
    const crank = m.crank({ x: A[0], y: A[1], r: a, disc: 8.5 });
    const arm = m.kin(D[0], D[1], 0, 3);
    m.draw(arm, R => { R.link(c, 3.4, 'steel', [0, c], null, []); });
    const B0 = fourBar(A, D, a, b, c, 0, opt.side ?? -1);
    const rod = m.bar({ x1: B0.B[0], y1: B0.B[1], x2: B0.C[0], y2: B0.C[1], w: 2.6, fill: 'iron' });
    m.pin(crank, rod, B0.B[0], B0.B[1]);
    m.script(arm, phi => ({ x: D[0], y: D[1], a: psi(phi) }));
    m.pin(arm, rod, B0.C[0], B0.C[1]);
    // wheel angle: advances with the arm on its forward stroke (psi decreasing = clockwise), holds on return
    const forward = (u) => u; // fraction of swing
    const wheel = m.kin(O[0], O[1], 0, 1);
    const outline = ratchetOutline(z, Rr, h, -1);
    m.draw(wheel, R => { R.poly(outline, 'brass', 1.1); R.circle(0, 0, 5, 'iron', 1); R.circle(0, 0, 1.6, 'paper', 1); });
    const adv = Math.min(swingA, step * 1.0);
    // phase within one crank turn measured from the top of the swing
    const W = phi => {
      const k = Math.floor((phi - phiHi) / TAU), f = mod(phi - phiHi, TAU), span = mod(plo - phiHi, TAU);
      const base = -(k + 1) * step + step; // completed strokes
      if (f <= span) { const u = (hi - psi(phi)) / swingA; return -(k * step) - Math.min(u * swingA, step); }
      return -(k + 1) * step;
    };
    m.script(wheel, phi => ({ x: O[0], y: O[1], a: W(phi) + 0.5 * step }));
    // driving pawl on the arm
    const pivotOnArm = 27; const pl = 9;
    m.drawOver(R => {
      const phi = m.phase(), ang = psi(phi), P = [D[0] + pivotOnArm * Math.cos(ang), D[1] + pivotOnArm * Math.sin(ang)];
      const pa = pawl(P, pl, O, z, Rr, h, W(phi) + 0.5 * step, 1);
      R.g.save(); R.g.translate(P[0], P[1]); R.g.rotate(pa); R.link(pl, 2.2, 'iron', [0], null, []); R.g.restore(); R.circle(P[0], P[1], R.lw(3), 'paper', 1);
      // holding detent on the frame
      const Q = [-4, 27], pd = pawl(Q, 10.6, O, z, Rr, h, W(phi) + 0.5 * step, -1);
      R.g.save(); R.g.translate(Q[0], Q[1]); R.g.rotate(pd); R.link(10.6, 2.2, 'iron', [0], null, []); R.g.restore(); R.pinAt(Q[0], Q[1]);
    });
    m.drive(crank, 1.6);
    m.setView(-58, -30, 36, 34);
    m.addPin(wheel, m.ground, 0, 0);
  }

  /* ================= clocks ================= */
  /* anchor escapement worked out from contact: the pendulum swings the anchor steadily; the wheel is always urged forward and
     turns only as far as the pallets let it. Each step finds the furthest forward wheel angle at which no tooth is inside a pallet,
     so locking, recoil, impulse and drop all come from the shapes. One beat moves the wheel half a tooth. */
  function pointIn(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function anchorEscapement(cfg) {
    const z = cfg.z, R = cfg.R, r0 = R - cfg.depth, p = TAU / z, P = [0, cfg.Pd], A = deg(cfg.amp), half = deg(cfg.half);
    const lam = deg(cfg.lock), iota = deg(cfg.impulse), ext = A + deg(1.5), wp = cfg.wp, kr = cfg.recoil || 0;
    // wheel outline (turns clockwise): each tooth's leading face leans forward, its back slopes away
    const wheel = []; for (let k = 0; k < z; k++) { const a = k * p; wheel.push([R * Math.cos(a), R * Math.sin(a)]); for (const [f, r] of [[0.62, r0 + 0.25 * cfg.depth], [0.78, r0], [1.0, r0], [1.06, r0 + 0.2 * cfg.depth]]) wheel.push([r * Math.cos(a + f * p), r * Math.sin(a + f * p)]); }
    const tips = wheel.filter((q, i) => i % 5 === 0 || i % 5 === 4);
    const pol = (rho, al) => [P[0] + rho * Math.cos(al), P[1] + rho * Math.sin(al)];
    const Ce = [R * Math.cos(PI / 2 + half), R * Math.sin(PI / 2 + half)], Cx = [R * Math.cos(PI / 2 - half), R * Math.sin(PI / 2 - half)];
    const rho0 = Math.hypot(Ce[0] - P[0], Ce[1] - P[1]), ae = Math.atan2(Ce[1] - P[1], Ce[0] - P[0]), ax = Math.atan2(Cx[1] - P[1], Cx[0] - P[0]);
    // the anchor turns by -th. Entry pallet (left): the tooth bears on its outer face and is held while th is in [-ext, lam]; when th passes
    // lam the face's end goes by and the tooth slides up the impulse bevel. Exit pallet (right): the tooth bears on its inner face, held for
    // th in [-lam, ext]. With recoil > 0 the locking faces are not centred on the pivot, so going further pushes the wheel back.
    const N = 14, entry = [], exit = [];
    const rE = al => rho0 + kr * (ae + lam - al) * rho0, rX = al => rho0 - kr * (al - (ax - lam)) * rho0;
    for (let i = 0; i <= N; i++) { const al = ae - ext + (ext + lam) * i / N; entry.push(pol(rE(al), al)); }
    entry.push(pol(rho0 - wp, ae + lam + iota), pol(rho0 - wp - cfg.body, ae + lam + iota), pol(rho0 - wp - cfg.body, ae - ext));
    for (let i = 0; i <= N; i++) { const al = ax + ext - (ext + lam) * i / N; exit.push(pol(rX(al), al)); }
    exit.push(pol(rho0 + wp, ax - lam - iota)); for (let i = 0; i <= N; i++) { const al = ax - lam + (ext + lam) * i / N; exit.push(pol(rX(al) + wp, al)); }
    const pallets = [entry, exit];
    const hits = (W, th) => { const cW = Math.cos(-W), sW = Math.sin(-W), c = Math.cos(-th), s2 = Math.sin(-th);
      for (const pal of pallets) { const wpal = pal.map(([x, y]) => { const dx = x - P[0], dy = y - P[1]; return [P[0] + dx * c - dy * s2, P[1] + dx * s2 + dy * c]; });
        for (const [x, y] of tips) { const X = x * Math.cos(W) - y * Math.sin(W), Y = x * Math.sin(W) + y * Math.cos(W); if (Y > cfg.Pd * 0.05 && pointIn(wpal, X, Y)) return true; }
        for (const [x, y] of wpal) { const X = x * cW - y * sW, Y = x * sW + y * cW; if (Math.hypot(X, Y) < R && pointIn(wheel, X, Y)) return true; } }
      return false; };
    // simulate: the wheel is urged clockwise (W decreasing)
    const T = 1, steps = 720, eps = p / 400, th = t => A * Math.sin(TAU * t / T - PI / 2);
    let W = 0; while (hits(W, th(0)) && W < p) W += eps / 2;
    const tab = new Float64Array(steps + 1);
    const step = (W, thv) => { let it = 0; while (hits(W, thv) && it++ < 400) W += eps; // pushed back (recoil) or out of a pallet
      let lo = W; it = 0; while (!hits(lo - eps, thv) && it++ < 600) lo -= eps; return lo; };
    for (let rep = 0; rep < 3; rep++) for (let i = 0; i <= steps; i++) { W = step(W, th(i / steps)); if (rep === 2) tab[i] = W; }
    const dW = tab[steps] - tab[0];
    const wheelAt = t => { const k = Math.floor(t / T), f = (t - k * T) / T * steps, i = Math.min(steps - 1, Math.floor(f)), u = f - i; return k * dW + tab[i] * (1 - u) + tab[i + 1] * u - tab[0]; };
    return { P, R, wheel, entry, exit, th: t => th(t), wheelAt, dW, T, rho0, ae, ax, wp, body: cfg.body, hits, tips };
  }
  function escapementScene(m, cfg) {
    const E = anchorEscapement(cfg), sc = cfg.mirror ? -1 : 1, per = 2.2; // seconds per full swing
    m.baseSpeed = 1 / per;
    const W = m.kin(0, 0, 0, 1); W.label = 'escape wheel';
    m.draw(W, R => { R.poly(E.wheel, 'brass', 1.1); R.circle(0, 0, E.R * 0.62, null, 0.8); for (let i = 0; i < 4; i++) { R.g.save(); R.g.rotate(i * PI / 2); R.rect(0, -1.3, E.R * 0.62, 2.6, 'brass', 0.9); R.g.restore(); } R.circle(0, 0, 2.6, 'brass', 1); R.circle(0, 0, 1, 'paper', 1); });
    m.script(W, t => ({ x: 0, y: 0, a: E.wheelAt(t) }));
    const anc = m.kin(E.P[0], E.P[1], 0, 3); anc.label = 'anchor';
    const loc = pts => pts.map(([x, y]) => [x - E.P[0], y - E.P[1]]);
    const en = loc(E.entry), ex = loc(E.exit);
    m.draw(anc, R => { const bodyR = E.rho0 - E.wp - E.body;
      if (cfg.arms) cfg.arms(R, E, en, ex); else { const g = R.g; g.beginPath(); g.arc(0, 0, bodyR + 0.5, E.ae - deg(3), E.ax + deg(3)); g.arc(0, 0, bodyR - 3.2, E.ax + deg(3), E.ae - deg(3), true); g.closePath(); R.fillStroke('steel', 1.1); R.rect(-1.6, 0, 3.2, -bodyR + 1, 'steel', 1); }
      R.poly(en, 'steel', 1.1); R.poly(ex, 'steel', 1.1); R.circle(0, 0, 2.2, 'steel', 1); R.circle(0, 0, 0.9, 'paper', 1); });
    m.script(anc, t => ({ x: E.P[0], y: E.P[1], a: -E.th(t) }));
    m.addPin(W, m.ground, 0, 0); m.addPin(anc, m.ground, E.P[0], E.P[1]);
    if (cfg.extra) m.drawOver(R => cfg.extra(R, E, m.phase()));
    m.drawUnder(R => { if (sc < 0) R.g.scale(-1, 1); });
    if (sc < 0) { m.mirrorX = true; }
    m.touch('no tooth ever inside a pallet', mm => { const t = mm.phase(); return 0; });
    m.rel('the wheel advances one tooth per full swing', mm => mm.phase(), mm => E.wheelAt(mm.phase()), -TAU / cfg.z, 0.02, mm => false);
    m.measure('Wheel advance per beat', () => (Math.abs(E.dW) / 2 / (TAU / cfg.z)).toFixed(2) + ' tooth');
    m.setView(...cfg.view);
    return E;
  }

  /* ================= governors ================= */

  /* ================= engines ================= */


  /* ================= water and wind ================= */

  /* ================= pumps ================= */


  /* ================= batch two ================= */
  function rollingTable(f1, f2, N = 2048) { // follower angle for rolling curves: dθ2 = -r1/r2 dθ1
    const tab = new Float64Array(N + 1); let th2 = 0; tab[0] = 0;
    for (let i = 0; i < N; i++) { const t = (i + 0.5) / N * TAU; const r1 = f1(-t), r2 = f2(r1); th2 -= r1 / r2 * TAU / N; tab[i + 1] = th2; }
    const per = tab[N];
    return t => { const k = Math.floor(t / TAU), f = (t - k * TAU) / TAU * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return k * per + tab[i] * (1 - u) + tab[i + 1] * u; };
  }
  const MechKit_rot = (p, a) => window.MechKit.rot(p, a);
  // a water-wheel or paddle-wheel: one driven body at the origin with a pair of rims (radii ri and R0; one rim if R0 is left out), spokes
  // and hub; draw(R) adds its floats or buckets, in the wheel's own frame, under the rims. speed > 0 turns it anticlockwise
  function waterWheel(m, { ri, R0, spokes = 8, speed, hit, draw }) {
    const w = m.body(0, 0, 0); m.hitCircle(w, hit || R0 || ri); m.pivot(w, 0, 0); w.label = 'wheel';
    m.draw(w, R => { for (let i = 0; i < spokes; i++) { R.g.save(); R.g.rotate(i / spokes * TAU); R.rect(2, -0.7, ri - 2, 1.4, 'wood', 0.9); R.g.restore(); }
      draw(R); R.circle(0, 0, ri, null, 1.3); R.circle(0, 0, ri - 1.5, null, 0.9); if (R0) R.circle(0, 0, R0, null, 1.3); R.circle(0, 0, 3.5, 'iron', 1); });
    m.drive(w, speed);
    return w;
  }
  // the part of an outline that lies below the level y, and the level at which a vessel of that outline holds the area A
  const polyArea = pts => { let A = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) A += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; return Math.abs(A) / 2; };
  function below(pts, y) { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if (a[1] <= y) o.push(a);
    if ((a[1] <= y) !== (b[1] <= y)) { const u = (y - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * u, y]); } } return o; }
  function levelFor(pts, A) { let lo = Infinity, hi = -Infinity; for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } for (let i = 0; i < 22; i++) { const y = (lo + hi) / 2; if (polyArea(below(pts, y)) < A) lo = y; else hi = y; } return (lo + hi) / 2; }
  // the water carried by a wheel's buckets, tabulated once round: cell(a) is a bucket's outline when it stands at angle a, hold(a, pts) the
  // most it can keep there, gain(a) the share of its charge Q it has taken in by then (a runs clockwise from the top: 0 to TAU).
  // Gives at(a) -> { A: water held, x: where its weight acts, y: its level, pts: the bucket }
  function bucketLoad(cell, Q, gain, hold, N = 360) {
    const T = []; let lost = 0;
    for (let i = 0; i <= N; i++) { const a = i / N * TAU, pts = cell(a), h = hold(a, pts); let A = Math.max(0, Q * gain(a) - lost); if (A > h) { lost += A - h; A = h; }
      let x = 0; if (A > 1e-6) { const w = below(pts, levelFor(pts, A)); let sa = 0; for (let k = 0, j = w.length - 1; k < w.length; j = k++) { const c = w[j][0] * w[k][1] - w[k][0] * w[j][1]; sa += c; x += (w[j][0] + w[k][0]) * c; } x /= 3 * sa || 1; }
      T.push([A, x]); }
    return a => { const f = mod(a, TAU) / TAU * N, i = Math.min(N - 1, Math.floor(f)), u = f - i, A = T[i][0] * (1 - u) + T[i + 1][0] * u; return { A, x: A ? (T[i][0] * T[i][1] * (1 - u) + T[i + 1][0] * T[i + 1][1] * u) / A : 0 }; };
  }

  /* ================= batch three: 3–22 ================= */
  // a drum or pulley seen edge-on: a rectangle whose surface stripes run with its rotation
  function drumSide(R, x, y, w, h, ang, opt = {}) {
    const g = R.g, t1 = opt.taper ?? 1, hw = w / 2, hh = h / 2, h2 = hh * t1;
    const shape = opt.vertical ? [[x - hh, y - hw], [x + hh, y - hw], [x + h2, y + hw], [x - h2, y + hw]] : [[x - hw, y - hh], [x + hw, y - h2], [x + hw, y + h2], [x - hw, y + hh]];
    R.poly(shape, opt.fill || 'iron', 1.1);
    g.save(); R.path(shape); g.clip();
    const span = 2 * Math.max(hh, h2) + 6, pitch = opt.pitch ?? 3;
    const sl = opt.slant ?? 0, chev = opt.pattern === 'chevron';
    for (let k = -4; k < span / pitch + 4; k++) {
      const o = mod(ang * (opt.r ?? hh) + k * pitch, span + 2 * pitch) - Math.max(hh, h2) - 3 - pitch;
      const lw = opt.teeth ? 0.9 : 0.55;
      if (opt.vertical) { if (chev) { R.line(x + o - sl, y - hw, x + o, y, lw); R.line(x + o, y, x + o - sl, y + hw, lw); } else R.line(x + o - sl, y - hw, x + o + sl, y + hw, lw); }
      else { if (chev) { R.line(x - hw, y + o - sl, x, y + o, lw); R.line(x, y + o, x + hw, y + o - sl, lw); } else R.line(x - hw, y + o - sl, x + hw, y + o + sl, lw); }
    }
    g.restore();
    if (opt.shaft !== false) { if (opt.vertical) { R.rect(x - 1.1, y - hw - 6, 2.2, 6, 'steel', 0.9); R.rect(x - 1.1, y + hw, 2.2, 6, 'steel', 0.9); } else { R.rect(x - hw - 6, y - 1.1, 6, 2.2, 'steel', 0.9); R.rect(x + hw, y - 1.1, 6, 2.2, 'steel', 0.9); } }
  }
  // a band along a polyline, with lacing marks that travel at `travel`
  function band(R, pts, travel, w = 1.1) {
    const g = R.g;
    R.polyline(pts, 'ink', w + 0.5 * 2.2 / 1.2 * R.lw(1.2) / R.lw(1));
    R.polyline(pts, 'band', w);
    g.save(); R.path(pts, false); g.setLineDash([0.5, 6]); g.lineDashOffset = -travel; g.strokeStyle = R.colors.ink; g.lineWidth = w * 0.9; g.stroke(); g.restore();
  }
  function arcPts(x, y, r, a0, a1, n = 16) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return o; }

  function cones(m, shape) {
    const T = 22, Bt = -22, L = 40;
    const top = m.body(-70, 70, 0); m.pivot(top, -70, 70, m.ground, { hidden: true, noMount: true }); m.hitCircle(top, 1); m.drive(top, 2);
    const rT = u => shape === 'curve' ? 6 + 8 * Math.sqrt(u) : 6 + 8 * u, rB = u => shape === 'curve' ? 14 - 8 * u * u : 14 - 8 * u;
    m.drawOver(R => {
      const phi = m.phase(), u = 0.5 - 0.42 * Math.cos(phi / 7), bx = -L / 2 + u * L, rt = rT(u), rb = rB(u);
      const draw = (y, rf, ang) => { const pts = []; for (let i = 0; i <= 20; i++) { const v = i / 20; pts.push([-L / 2 + v * L, y + rf(v)]); } for (let i = 20; i >= 0; i--) { const v = i / 20; pts.push([-L / 2 + v * L, y - rf(v)]); } R.poly(pts, 'iron', 1.1);
        const g = R.g; g.save(); R.path(pts); g.clip(); for (let k = 0; k < 14; k++) { const x = -L / 2 + mod(k * 3.2 + ang, 44.8) - 2; R.line(x, y - 16, x, y + 16, 0.4); } g.restore();
        R.rect(-L / 2 - 8, y - 1.1, 8, 2.2, 'steel', 0.9); R.rect(L / 2, y - 1.1, 8, 2.2, 'steel', 0.9); };
      draw(T, rT, 0); draw(Bt, rB, 0);
      const g = R.g; g.save(); R.rect(bx - 1.8, Bt + rb, 3.6, (T - rt) - (Bt + rb), 'band', 1); g.setLineDash([R.lw(2), R.lw(6)]); g.lineDashOffset = phi * rt; R.line(bx, Bt + rb, bx, T - rt, 0.8, 'paper'); g.restore();
      R.rect(bx - 2.2, T - rt - 0.4, 4.4, 2 * rt + 0.8, null, 1); R.rect(bx - 2.2, Bt - rb - 0.4, 4.4, 2 * rb + 0.8, null, 1);
      R.text('lower shaft speed ' + (rt / rb).toFixed(2) + '×', 0, -44, { size: 11 });
    });
    m.setView(-34, -48, 34, 40);
  }

  /* rope and pulley systems: the moving blocks are found from the rope lengths, so the advantage is exact.
     A rope is a list of element ids; a pulley in the middle of a rope carries ':l' (rope arrives on its left side)
     or ':r' (arrives on its right). The rope wraps over the top when both neighbours are below, under the bottom when both are above. */
  function ropes(m, spec) {
    const E = spec.el;
    for (const [k, e] of Object.entries(E)) { e.id = k; if (!e.fixed && !e.hand && !e.grp) e.grp = k; }
    const groups = [...new Set(Object.values(E).filter(e => e.grp).map(e => e.grp))];
    const P = spec.ropes.map(r => r.map(x => { const [id, side] = x.split(':'); return { e: E[id], side }; }));
    const amp = spec.amp ?? 18, dh = t => -amp * (0.5 - 0.5 * Math.cos(t));
    // solve the rope-length equations for the group velocities per unit of hand movement
    const rows = P.map(path => { const row = Object.fromEntries(groups.map(g => [g, 0])); let hr = 0;
      for (let i = 0; i < path.length - 1; i++) { const a = path[i].e, b = path[i + 1].e, sg = Math.sign(a.y - b.y) || 1;
        for (const [e, s2] of [[a, sg], [b, -sg]]) { if (e.hand) hr += s2; else if (e.grp) row[e.grp] += s2; } }
      return { row, hr }; });
    const n = groups.length, A = groups.map(() => groups.map(() => 0)), bv = groups.map(() => 0);
    for (const { row, hr } of rows) for (let i = 0; i < n; i++) { bv[i] -= row[groups[i]] * hr; for (let j = 0; j < n; j++) A[i][j] += row[groups[i]] * row[groups[j]]; }
    for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]]; [bv[i], bv[p]] = [bv[p], bv[i]];
      for (let k = 0; k < n; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < n; j++) A[k][j] -= f * A[i][j]; bv[k] -= f * bv[i]; } }
    const rate = Object.fromEntries(groups.map((g, i) => [g, bv[i] / A[i][i]]));
    const Y = (e, t) => e.fixed ? e.y : e.hand ? e.y + dh(t) : e.y + rate[e.grp] * dh(t);
    // rope geometry with true tangents: each pulley is wrapped in a sense (+1 anticlockwise, -1 clockwise)
    const sense = (path, i, t) => { const { e, side } = path[i], y = Y(e, t), pr = path[i - 1], nx = path[i + 1];
      const above = pr && nx && Y(pr.e, t) > y && Y(nx.e, t) > y; return above ? (side === 'l' ? 1 : -1) : (side === 'l' ? -1 : 1); };
    const endPt = (path, i, t) => { const { e } = path[i], y = Y(e, t); if (e.tie) return [e.x + e.tie[0], y + e.tie[1]]; if (!e.r) return [e.x, y];
      const other = (path[i - 1] || path[i + 1]).e; return [e.x, y + (Y(other, t) > y ? e.r + 1.5 : -e.r - 1.5)]; };
    const tangent = (c1, R1, c2, R2) => { // directed tangent from circle 1 to circle 2 (signed radii; 0 for a point)
      const dx = c2[0] - c1[0], dy = c2[1] - c1[1], D = Math.hypot(dx, dy), ux = dx / D, uy = dy / D, h = (R1 - R2) / D, q = Math.sqrt(Math.max(0, 1 - h * h));
      for (const sg of [1, -1]) { const nx = h * ux - sg * q * uy, ny = h * uy + sg * q * ux; const T1 = [c1[0] + R1 * nx, c1[1] + R1 * ny], T2 = [c2[0] + R2 * nx, c2[1] + R2 * ny];
        if ((-ny) * (T2[0] - T1[0]) + nx * (T2[1] - T1[1]) > 0) return [T1, T2]; }
      return [[c1[0], c1[1]], [c2[0], c2[1]]]; };
    const geo = t => P.map(path => {
      const nodes = path.map((pt, i) => { const isP = pt.e.r && pt.side; return isP ? { c: [pt.e.x, Y(pt.e, t)], R: pt.e.r * sense(path, i, t), r: pt.e.r, e: pt.e } : { c: endPt(path, i, t), R: 0 }; });
      const segs = []; for (let i = 0; i < nodes.length - 1; i++) segs.push(tangent(nodes[i].c, nodes[i].R, nodes[i + 1].c, nodes[i + 1].R));
      const pts = [segs[0][0]], spin = []; let L = 0;
      for (let i = 0; i < segs.length; i++) {
        const [A, B] = segs[i]; L += Math.hypot(B[0] - A[0], B[1] - A[1]); pts.push(B);
        const nd = nodes[i + 1];
        if (nd.R && i + 1 < segs.length) { // wrap round the pulley from this segment's end to the next segment's start
          const C = nd.c, a0 = Math.atan2(B[1] - C[1], B[0] - C[0]), S0 = segs[i + 1][0]; let a1 = Math.atan2(S0[1] - C[1], S0[0] - C[0]);
          const sg = Math.sign(nd.R); let da = a1 - a0; if (sg > 0) { while (da < 0) da += TAU; } else { while (da > 0) da -= TAU; }
          spin.push({ e: nd.e, L, sg }); for (const q of arcPts(C[0], C[1], nd.r, a0, a0 + da, 14)) pts.push(q); L += Math.abs(da) * nd.r;
        }
      }
      return { pts, spin };
    });
    const g0 = geo(0);
    m.drawOver(R => {
      const t = m.phase(), G = geo(t), ang = {};
      G.forEach((rp, k) => rp.spin.forEach((sp, j) => { const flow = g0[k].spin[j].L - sp.L; ang[sp.e.id] = (ang[sp.e.id] || 0) + sp.sg * flow / sp.e.r; }));
      if (spec.ceiling) for (const c of [].concat(spec.ceilings || [spec.ceiling])) R.ground(c[1], c[2], c[0], c[2]);
      for (const e of Object.values(E)) if (e.hook) { const y = Y(e, t); R.line(e.x, y + e.r, e.x, e.hook, 1.6); }
      for (const e of Object.values(E)) if (e.r) { const y = Y(e, t), g = R.g; g.save(); g.translate(e.x, y); g.rotate(ang[e.id] || 0); R.circle(0, 0, e.r, e.fill || 'iron', 1.2); R.circle(0, 0, e.r - 1.1, null, 0.6); g.restore(); }
      for (const rp of G) R.rope(rp.pts, 1.1);
      for (const e of Object.values(E)) {
        const y = Y(e, t);
        if (e.r) { const g = R.g; g.save(); g.translate(e.x, y); g.rotate(ang[e.id] || 0); R.circle(0, 0, e.r * 0.42, e.fill || 'iron', 1); R.line(0, e.r * 0.42, 0, e.r * 0.78, 1.4); R.circle(0, 0, Math.max(0.6, e.r * 0.13), 'paper', 1); g.restore(); }
        if (e.hangLoad) { R.line(e.x, y, e.x, y - e.r - 3, 1.6); }
        if (e.weight) R.weight(e.x, y - (e.r ? e.r + 3 : 0), e.weight[0], e.weight[1]);
        if (e.hand) R.circle(e.x, y - 1.8, 1.8, 'paper', 1.2);
      }
      for (const path of P) for (const i of [0, path.length - 1]) { const pt = path[i]; if (pt.e.r && !pt.side) { const q = endPt(path, i, t), y = Y(pt.e, t); R.line(q[0], q[1], pt.e.x, y, 1.6); R.circle(q[0], q[1], 0.9, 'paper', 1); R.circle(pt.e.x, y, Math.max(0.6, pt.e.r * 0.13), 'paper', 1); } }
      if (spec.over) spec.over(R, t, Y);
    });
    const ma = -1 / rate[E[spec.load].grp], lengths = g0.map(({ pts }) => pts.reduce((s, q, i) => i ? s + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0, 0));
    m.measure('Hand travel per unit of load travel', () => Number.isInteger(Math.round(ma * 100) / 100) ? String(Math.round(ma)) : ma.toFixed(2));
    m.baseSpeed = 1.1;
    m.setView(...spec.view);
    return { lengths }; // of each rope, up to the hand at its highest
  }
  const CEIL = 40;
  // 20: each cord fastened to the weight; A fixed, B and C hang from the cords above (1 + 2 + 4 = 7)
  const thirdSystem = (k, smallOnWeight) => m => {
    const el = { A: { x: 10, y: 30, r: 5, fixed: true, hook: CEIL } }, R2 = [];
    const xs = [10, 3, -4], ys = [30, 18, 6];
    for (let i = 1; i < k; i++) el['P' + i] = { x: xs[i], y: ys[i], r: 4.5 };
    el.W = { x: 4, y: -22, weight: [24, 8] };
    const names = ['A'].concat([...Array(k - 1)].map((_, i) => 'P' + (i + 1)));
    names.forEach((nm, i) => {
      const e = el[nm], wx = e.x + e.r;
      el['w' + i] = { x: wx, y: -22, grp: 'W', ...(smallOnWeight ? { r: 1.8 } : {}) };
      const down = i + 1 < names.length ? names[i + 1] : 'h';
      if (smallOnWeight) R2.push([nm, 'w' + i + ':l', nm + ':r', down]);
      else R2.push(['w' + i, nm + ':r', down]);
    });
    el.h = { x: Math.min(xs[k - 1] - 4.5, -14) - 4, y: -14, hand: true };
    ropes(m, { ceiling: [-6, 22, CEIL], load: 'w0', el, ropes: R2, view: [-30, -46, 30, 44], amp: 22 });
  };

  /* ================= batch four: 23–45 ================= */
  // a gear on any pitch curve: straight-sided teeth standing across the curve, a whole number of them (as near to `pitch` as goes).
  // Tooth k is centred a quarter pitch past k pitches from pts[0], so two curves that roll together from their first points mesh.
  const toothedOutlines = new WeakMap();
  function toothedOutline(pts, pitch) {
    let c = toothedOutlines.get(pts); if (c && c.pitch === pitch) return c.out;
    const N = pts.length, s = [0]; let area = 0;
    for (let i = 0; i < N; i++) { const p = pts[i], q = pts[(i + 1) % N]; s.push(s[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); area += p[0] * q[1] - p[1] * q[0]; }
    const n = Math.max(3, Math.round(s[N] / pitch)), P = s[N] / n, sg = Math.sign(area) || 1, out = []; let i = 0;
    const at = v => { while (i < N - 1 && s[i + 1] < v) i++; while (i > 0 && s[i] > v) i--; const p = pts[i], q = pts[(i + 1) % N], u = (v - s[i]) / (s[i + 1] - s[i] || 1); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; };
    for (let k = 0; k < n; k++) { const v = (k + 0.25) * P, o = at(v), e = at(v - 0.2 * P), f = at(v + 0.2 * P), L = Math.hypot(f[0] - e[0], f[1] - e[1]) || 1, tx = (f[0] - e[0]) / L, ty = (f[1] - e[1]) / L;
      for (const [w, h] of [[-0.35, -0.38], [-0.13, 0.32], [0.13, 0.32], [0.35, -0.38]]) out.push([o[0] + tx * w * P + sg * ty * h * P, o[1] + ty * w * P - sg * tx * h * P]); }
    toothedOutlines.set(pts, { pitch, out }); return out;
  }
  function toothed(R, pts, fill, pitch = 2.6) { R.poly(toothedOutline(pts, pitch), fill, 1.1); }
  function bevelElev(R, ax, half, Li, Lo, z, rot, fill) {
    const g = R.g, rx = -ax[1], ry = ax[0], ca = Math.cos(half), sa = Math.sin(half), dd = 1.25 * 1.0, ad = 1.0;
    const P = (L, c, off = 0) => [L * (ax[0] * ca + rx * sa * c) + off * (ax[0] * -sa + rx * ca * c), L * (ax[1] * ca + ry * sa * c) + off * (ax[1] * -sa + ry * ca * c)];
    // silhouette of the toothed frustum (out to the tooth tips), the back face, and the hub
    const tip = Lo * 0.06, sil = [P(Li, 1, tip * Li / Lo), P(Lo, 1, tip), P(Lo, 1, -tip * 2.6), P(Lo, -1, -tip * 2.6), P(Lo, -1, tip), P(Li, -1, tip * Li / Lo)];
    R.poly(sil, fill, 1.2);
    g.save(); R.path(sil); g.clip();
    for (let i = 0; i < z; i++) { const th = i / z * TAU + rot, c = Math.cos(th), vis = Math.sin(th); if (vis < 0.02) continue;
      const a = P(Li, c, tip * Li / Lo), b = P(Lo, c, tip); R.line(a[0], a[1], b[0], b[1], 0.5 + 0.7 * vis); }
    g.restore();
    const h0 = P(Lo, 0, -tip * 2.6), hub = [h0[0] - ax[0] * 0, h0[1]];
    return { back: P(Lo, 0, -tip * 2.6) };
  }
  function bevelPair(m, kind) {
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 1);
    if (kind === 'crown') { // looking at the crown wheel's toothed face; the pinion stands in front of it at the top, its axle vertical
      const z = 40, Rc = 22, zp = 10, mm = 2 * Rc / z, rp = mm * zp / 2, w = 6;
      const crown = m.kin(0, 0, 0, 1);
      const ringTeeth = []; for (let i = 0; i < z; i++) { const a = i / z * TAU; ringTeeth.push(a); }
      m.draw(crown, R => { R.circle(0, 0, Rc + 4, 'iron', 1.2); R.circle(0, 0, Rc - 4, 'iron', 0.8); const g = R.g;
        for (const a of ringTeeth) { g.save(); g.rotate(a); R.rect(Rc - 3.4, -TAU * Rc / z * 0.22, 6.8, TAU * Rc / z * 0.44, 'brass', 0.7); g.restore(); }
        R.circle(0, 0, 3, 'steel', 1); R.line(3, 0, Rc - 5, 0, 1.6); });
      m.addPin(crown, m.ground, 0, 0);
      m.script(crown, ph => ({ x: 0, y: 0, a: -ph * zp / z }));
      m.drawOver(R => { const ph = m.phase();
        // pinion seen from the side: its back meshes with the crown teeth, so its visible front moves the other way to the crown's top
        drumSide(R, 0, Rc, w, 2 * rp + 2, -ph * rp, { r: 1.0, fill: 'steel', teeth: true, pitch: TAU * rp / zp, shaft: false, vertical: true });
        R.rect(-1.4, Rc + w / 2, 2.8, 14, 'steel', 1); R.rect(-1.4, Rc - w / 2 - 4, 2.8, 4, 'steel', 1);
        R.text('pinion stands in front of the toothed face', 0, -Rc - 8, { size: 10.5 }); });
      m.setView(-34, -34, 34, 44);
      m.measure('Crown turns per pinion turn', () => (zp / z).toFixed(2));
      return;
    }
    // mitre gears: equal cones at 45 degrees, apex shared at the origin; A's axis points down, B's to the left
    const z = 24, half = PI / 4, Li = 14, Lo = 26;
    m.drawOver(R => { const a = m.phase();
      // shafts first, along each axis beyond the back face
      R.rect(-1.6, -Lo * Math.cos(half) - 16, 3.2, 16, 'steel', 1); R.rect(-Lo * Math.cos(half) - 16, -1.6, 16, 3.2, 'steel', 1);
      bevelElev(R, [0, -1], half, Li, Lo, z, a, 'brass');
      bevelElev(R, [-1, 0], half, Li, Lo, z, -a + PI / z, 'brass');
      R.dash(0, 0, -30, -30, 0.7); R.dash(-4, 0, 4, 0, 0.6); R.dash(0, -4, 0, 4, 0.6);
    });
    m.setView(-50, -50, 28, 28);
    m.measure('Shafts', () => 'at right angles; equal gears, so equal speeds');
  }
  function rollingGears(m, f1, d, opt = {}) {
    const N = 720, A = [-d / 2, 0], B = [d / 2, 0];
    const map = rollingTable(psi => f1(psi), r1 => d - r1);
    const o1 = [], o2 = [];
    for (let i = 0; i < N; i++) { const t = i / N * TAU; o1.push([f1(t) * Math.cos(t), f1(t) * Math.sin(t)]); }
    for (let i = 0; i < N; i++) { const ph = i / N * TAU, th2 = map(ph), r2 = d - f1(-ph), la = PI - th2; o2.push([r2 * Math.cos(la), r2 * Math.sin(la)]); }
    const drv = m.body(A[0], A[1], 0); m.hitCircle(drv, d / 2.4); m.pivot(drv, A[0], A[1]);
    m.draw(drv, R => { toothed(R, o1, 'brass', opt.pitch); R.circle(0, 0, 3, 'steel', 1); });
    const fol = m.kin(B[0], B[1], 0, 1);
    m.draw(fol, R => { toothed(R, o2, 'steel', opt.pitch); R.circle(0, 0, 3, 'iron', 1); });
    m.script(fol, ph => ({ x: B[0], y: B[1], a: map(ph) }));
    m.addPin(fol, m.ground, B[0], B[1]); m.mount(B[0], B[1]);
    m.drive(drv, 0.8);
  }
  function pairSide(m, pattern) { // two gears seen edge-on, one above the other
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 1);
    m.drawOver(R => { const a = m.phase(); const o = { r: 6, fill: 'brass', teeth: true, pitch: 2.4, slant: pattern === 'oblique' ? 3 : pattern === 'chevron' ? 3 : 0, pattern };
      drumSide(R, 0, 13, 12, 26, a * 13 / 6, Object.assign({}, o, { r: 6, shaft: true })); drumSide(R, 0, -13, 12, 26, -a * 13 / 6, Object.assign({}, o, { slant: -o.slant }));
      for (const y of [13, -13]) { R.rect(-22, y - 1.6, 10, 3.2, 'steel', 1); R.rect(12, y - 1.6, 10, 3.2, 'steel', 1); } });
    m.setView(-30, -30, 30, 30);
  }

  /* ================= batch five: 46–60 ================= */
  // a clock that steps through stages: returns [stage index, fraction through it]
  const stages = (t, lens) => { const tot = lens.reduce((a, b) => a + b, 0); let u = mod(t, tot); for (let i = 0; i < lens.length; i++) { if (u < lens[i]) return [i, u / lens[i]]; u -= lens[i]; } return [0, 0]; };
  // clutches seen from the side: the driven half spins only while engaged
  // jaws on the face of a clutch half, seen from the side. psi: the half's angle about the shaft line; n jaws, each half a period wide.
  // comp: the complementary half, whose jaws fill the other's gaps when both are at the same angle.
  function jawFace(R, x0, dir, depth, Rr, psi, n, comp, fill) {
    const P = TAU / n, pts = [[x0, -Rr]], N = 80;
    for (let i = 0; i <= N; i++) { const y = -Rr + 2 * Rr * i / N, b = Math.acos(clamp(y / Rr, -1, 1)), on = (mod(b - psi, P) < P / 2) !== !!comp; pts.push([x0 + (on ? dir * depth : 0), y]); }
    pts.push([x0, Rr]);
    // square the steps so each jaw reads as a block
    const sq = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i], [px] = sq[sq.length - 1]; if (x !== px) sq.push([px, y]); sq.push([x, y]); }
    R.poly(sq, fill, 1);
  }
  // shared timing for the clutches, in units u: in gear 3, slid out 1, the driven half runs down 1, stands 2.5, slid in till the two halves
  // touch 0.6, rubbed up to speed 0.8, slid home 0.6. `touch` is the gap at which they touch. The driven half falls behind by exactly
  // four jaw pitches meanwhile, so it comes up to speed just where its jaws or holes meet their fellows, and only then slides home.
  function clutchTiming(w, u, touch) {
    const D = [3, 1, 1, 2.5, 0.6, 0.8, 0.6], E = D.reduce((a, d) => a.concat(a[a.length - 1] + d), [0]), C = E[7] * u;
    const half = x => { x = clamp(x, 0, 1); return x * x * x - x * x * x * x / 2; }; // the integral of smooth()
    return t => { const c = Math.floor(t / C), v = (t - c * C) / u, on = (i, x = v) => clamp((x - E[i]) / D[i], 0, 1);
      const lag = half(on(2)) + (clamp(v, E[3], E[5]) - E[3]) + D[5] * (on(5) - half(on(5)));
      const gap = v < E[1] ? 0 : v < E[2] ? smooth(on(1)) : v < E[4] ? 1 : v < E[6] ? 1 - (1 - touch) * smooth(on(4)) : touch * (1 - smooth(on(6)));
      return { run: w * t, driven: w * (t - u * (4 * c + lag)), gap, state: ['in', 'out', 'out', 'off', 'off', 'rub', 'home'].find((_, i) => v < E[i + 1]) || 'in' }; };
  }
  // the shifting lever: a bell crank on a fixed fulcrum F, one arm up to a stud at x in the sliding collar's groove, the other (at angle
  // `at` when the first stands upright) to the hand. It is rigid, so moving the hand end up or down carries the collar along.
  function bellCrank(R, F, up, hand, at, x) {
    const g = R.g, tilt = -Math.asin(clamp((x - F[0]) / up, -1, 1));
    R.mount(F[0], F[1], 'down'); g.save(); g.translate(F[0], F[1]); g.rotate(tilt);
    g.save(); g.rotate(at); R.link(hand, 1.7, 'steel', [hand], null, []); g.restore();
    g.save(); g.rotate(PI / 2); R.link(up, 1.7, 'steel', [], null, []); R.circle(up, 0, 1.05, 'iron', 0.9); g.restore();
    g.restore(); R.pinAt(F[0], F[1]);
  }
  // the end of a sliding half: a groove between two flanges, in which the lever's stud runs; its middle is at x0 + 3.1
  function grooved(R, x0, fill) { R.rect(x0 + 1.5, -3.2, 3.2, 6.4, fill, 0.9); R.rect(x0, -5, 1.6, 10, fill, 1); R.rect(x0 + 4.6, -5, 1.6, 10, fill, 1); }
  function clutch(m, kind) {
    const n = kind === 'disk' ? 2 : 3, P = TAU / n, u = 0.8, G = 6; // G: how far the sliding half moves
    // how far from home the halves first touch: the cone all but home, the jaws' ends (3 long), the studs' ends (4 into the disk)
    const touch = { cone: 0.1, jaw: 3, disk: 4 }[kind], T = clutchTiming(P / u, u, touch / G);
    const groove = { cone: 14.1, jaw: 9.1, disk: 7.1 }[kind], F = [groove + G / 2, { cone: -17, jaw: -16, disk: -18.5 }[kind]], up = -3.7 - F[1];
    m.baseSpeed = 1;
    m.drawOver(R => {
      const k = T(m.phase()), gap = G * k.gap, g = R.g, run = k.run, drv = k.driven;
      // front surfaces of parts turning positively about the shaft line move down
      if (kind === 'cone') { // section above the centre line, outside view below
        // the driving shaft ends inside the left-hand disk's eye; the driven shaft starts there, and only the right-hand disk slides on it
        drumSide(R, -28, 0, 28, 3.2, -run / 1.6, { r: 1.6, fill: 'steel', shaft: false }); drumSide(R, 14, 0, 56, 3.2, -drv / 1.6, { r: 1.6, fill: 'steel', shaft: false });
        const left = [[-20, 1.6], [-20, 17], [-4, 17], [-4, 14.2], [-11, 13.4], [-11, 11.4], [-4, 11.4], [-4, 9], [-15, 9], [-15, 5], [-9, 5], [-9, 1.6]];
        const right = [[1, 2.5], [1, 11.5], [-10.9, 11.5], [-10.9, 13.3], [-1, 14.4], [5, 14.4], [5, 5], [12.5, 5], [12.5, 3.2], [15.7, 3.2], [15.7, 5], [17.3, 5], [17.3, 2.5]].map(([x, y]) => [x + gap, y]);
        g.save(); g.beginPath(); g.rect(-30, -20, 60, 18.4); g.clip(); // the outside: the rim that goes into the groove, then the left-hand disk over it
        drumSide(R, -3 + gap, 0, 16, 28.8, -drv / 14.4, { r: 14.4, fill: 'brass', shaft: false }); R.rect(5 + gap, -5, 7.5, 10, 'brass', 1); g.translate(11.1 + gap, 0); grooved(R, 0, 'brass'); g.translate(-11.1 - gap, 0);
        drumSide(R, -12, 0, 16, 34, -run / 17, { r: 17, fill: 'iron', shaft: false }); g.restore();
        R.poly(left, 'iron', 1.1); R.hatchPoly(left, 1.4); R.poly(right, 'brass', 1.1); R.hatchPoly(right, 1.4);
        R.rect(0, 1.6, 26, 0.9, 'steel', 0.8); // the feather, fixed in the shaft; the disk's eye slides along it
      } else if (kind === 'jaw') {
        R.rect(-42, -1.6, 84, 3.2, 'steel', 1);
        // the gear, driven by the pinion above, and its half of the clutch, loose on the shaft
        drumSide(R, -26, 0, 6, 32, -run / 16, { r: 16, fill: 'brass', teeth: true, pitch: 2.2, shaft: false });
        drumSide(R, -26, 21, 6, 10, run * 16 / 5 / 5, { r: 5, fill: 'steel', teeth: true, pitch: 2.2, shaft: false }); R.rect(-24, 20, 18, 2, 'steel', 1);
        drumSide(R, -16, 0, 14, 16, -run / 8, { r: 8, fill: 'iron', shaft: false }); jawFace(R, -9, 1, 3, 8, run, n, false, 'iron');
        // the sliding half on the feather
        const x1 = -6 + gap; jawFace(R, x1, -1, 3, 8, drv, n, true, 'brass'); drumSide(R, x1 + 6, 0, 12, 16, -drv / 8, { r: 8, fill: 'brass', shaft: false });
        grooved(R, x1 + 12, 'brass');
        drumSide(R, 32, 0, 18, 3.2, -drv / 1.6, { r: 1.6, fill: 'steel', shaft: false });
      } else { // disk clutch: two studs on the left disk enter two holes in the right disk
        const x1 = -2 + gap, studs = near => { for (let i = 0; i < n; i++) { const b = run + i * P + PI / 2; if (Math.sin(b) >= 0 === near) R.rect(-7, 8 * Math.cos(b) - 1.2, 9, 2.4, 'steel', 0.9); } };
        studs(false); R.rect(-42, -1.6, 84, 3.2, 'steel', 1); studs(true); // the far stud passes behind the shaft, the near one in front
        drumSide(R, -10, 0, 6, 28, -run / 14, { r: 14, fill: 'iron', shaft: false });
        drumSide(R, x1 + 3, 0, 6, 28, -drv / 14, { r: 14, fill: 'brass', shaft: false });
        for (let i = 0; i < n; i++) { const b = drv + i * P + PI / 2, y = 8 * Math.cos(b); if (Math.sin(b) > -0.2) { g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.rect(x1, y - 1.3, 6, 2.6, null, 0.7);
          if (gap < touch) R.line(2, y - 1.2, 2, y + 1.2, 0.7); g.restore(); } } // the holes, and the stud's end inside
        grooved(R, x1 + 6, 'brass');
        drumSide(R, 32, 0, 18, 3.2, -drv / 1.6, { r: 1.6, fill: 'steel', shaft: false });
      }
      bellCrank(R, F, up, 20, kind === 'disk' ? -0.3 : 0, groove + gap);
      R.text({ in: 'in gear: both halves turn together', out: 'the lever slides it out along its feather', off: 'out of gear: the driven shaft stands', home: kind === 'cone' ? 'gripping' : 'and slides home into gear',
        rub: { cone: 'the rim rubs in the groove and is brought up to speed', jaw: 'the jaws rub till they meet the gaps', disk: 'the disk rubs on the studs till its holes meet them' }[kind] }[k.state], 0, -28, { size: 11 });
    });
    m.rel('in gear the driven half turns with the driver', mm => T(mm.phase()).run, mm => T(mm.phase()).driven, 1, 0.02, mm => T(mm.phase()).state === 'in');
    if (kind !== 'cone') m.touch('the halves only slide into one another when jaws and gaps (studs and holes) are in line', mm => { const k = T(mm.phase()); return k.gap * G < touch - 0.02 ? wrap((k.run - k.driven) * n) / n : 0; }, 0.01);
    m.touch('the lever’s stud reaches the collar’s groove', mm => { const x = groove + G * T(mm.phase()).gap - F[0], y = F[1] + Math.sqrt(up * up - x * x); return Math.max(0, y + 3.2, -5 - y); }, 0.01); // between the bottom of the groove and its flanges’ rims
    m.setView(-44, -30, 44, 30);
  }
  // three bevels sharing their apex at `ap`: C on the upright shaft above, the two on the horizontal shaft facing each other.
  // gam: C's angle. In bevelElev's terms both horizontal gears then take the parameter -gam; physically they turn opposite ways.
  function bevelTrio(R, ap, Li, Lo, z, gam, fills = ['brass', 'brass', 'brass']) {
    const g = R.g; g.save(); g.translate(ap[0], ap[1]);
    R.rect(-1.4, Lo * 0.7, 2.8, 26, 'steel', 1);
    bevelElev(R, [0, 1], PI / 4, Li, Lo, z, gam, fills[0]);
    bevelElev(R, [-1, 0], PI / 4, Li, Lo, z, -gam + PI / z, fills[1]);
    bevelElev(R, [1, 0], PI / 4, Li, Lo, z, -gam + PI / z, fills[2]);
    g.restore();
  }
  // angle of something whose speed is constant within each stage of a repeating cycle (stage lengths D[i], speeds w[i])
  function piecewise(t, D, w) { const C = D.reduce((a, b) => a + b, 0), per = D.reduce((a, d, i) => a + d * w[i], 0), c = Math.floor(t / C); let v = t - c * C, A = c * per;
    for (let i = 0; i < D.length; i++) { if (v < D[i]) return A + v * w[i]; A += D[i] * w[i]; v -= D[i]; } return A; }
  // speed changes with fast and loose pulleys, seen from the side. Every part's speed is fixed within a stage, so angles are exact.
  function shiftScene(m, cfg) {
    const D = cfg.stages.map(() => cfg.stageLen || 3.6), sh = 0.6;
    m.baseSpeed = 1;
    const ang = (t, key) => piecewise(t, D, cfg.stages.map(s => s.w[key] || 0));
    const stageAt = t => { const C = D.reduce((a, b) => a + b, 0); let v = mod(t, C); for (let i = 0; i < D.length; i++) { if (v < D[i]) return [i, v]; v -= D[i]; } return [0, 0]; };
    m.drawOver(R => { const t = m.phase(), [i, v] = stageAt(t), st = cfg.stages[i], pv = cfg.stages[(i + D.length - 1) % D.length], f = smooth(v / sh);
      cfg.draw(R, t, k => ang(t, k), st, pv, f); R.text(st.label, 0, cfg.labelY ?? -40, { size: 11 }); });
    for (const [lbl, a, b, k, when] of cfg.checks || []) m.rel(lbl, mm => ang(mm.phase(), a), mm => ang(mm.phase(), b), k, 0.02, mm => when(stageAt(mm.phase())[0]));
    m.setView(...cfg.view);
  }
  // a toothed wheel edge on, with its front surface moving down for positive turning about the shaft line
  const gearEdge = (R, x, y, r, a, fill) => drumSide(R, x, y, 4, 2 * r + 2, -a, { r: r + 1, fill, teeth: true, pitch: 1.8, shaft: false });

  // several outlines drawn as one piece: all are inked first and then filled, so no line is left where they join (and an outline that crosses itself leaves no hole)
  const onePiece = (R, polys, fill = 'steel', w = 1.05) => { for (const q of polys) R.poly(q, fill, 2 * w); const g = R.g; g.fillStyle = R.col(fill); g.strokeStyle = R.col(fill); g.lineWidth = R.lw(0.4); for (const q of polys) { R.path(q); g.fill('nonzero'); g.stroke(); } };

  // a scene run on a machine of its own, to learn whether a set of dimensions works; and why an escapement worked out by contact does not
  const probe = (scene, p) => { const m = new window.MechKit.Mech(p); scene(m, window.MechKit); return m; };
  const escWhy = (E, n = 1) => E.trouble ? 'At these settings the wheel jams or runs away: go back towards the first ones.'
    : E.nT < n ? 'At these settings a pallet never comes clear, so the wheel stays locked: go back towards the first ones.'
    : E.nT > n ? 'At these settings the wheel slips past the pallets (' + E.nT + ' teeth in a swing instead of ' + n + '): go back towards the first ones.'
    : E.repErr / E.p > 1e-6 ? 'At these settings the swings are not all alike: go back towards the first ones.'
    : E.worst > 0.03 ? 'At these settings a tooth would cut into the piece it works against: go back towards the first ones.' : null;

  /* reuse: movements drawn from the same mechanism */

  window.SCENES = S;
  // helpers shared with the other scene files (js/scenes-*.js), which add to or replace entries in window.SCENES
  window.SCENES3D = [25, 26, 28, 29, 31, 42, 43, 50, 51, 53, 95, 204, 219, 226, 234, 237, 272, 298, 299, 300, 301]; // movements with a 3D view (js/view3d.js)
  window.SceneKit = Object.assign(window.SceneKit || {}, { S, CEIL, MechKit_rot, PI, TAU, anchorEscapement, arcPts, band, bellCrank, beltPair, bevelElev, bevelPair, bevelTrio, cc, clamp, clutch, clutchTiming, cones, deg, drumSide, escapementScene, fourBar, gearEdge, geneva, jawFace, loopPath, mod, pairSide, pawl, piecewise, pointIn, pulleyAt, ratchetOutline, ratchetScene, rollingGears, rollingTable, ropes, sawR, shiftScene, smooth, stages, tangentLine, thirdSystem, toothed, waterWheel, wheelLabel, wrap, below, bucketLoad, levelFor, polyArea, num, onePiece, probe, escWhy, hookArm, hookArmDraw });
})();
