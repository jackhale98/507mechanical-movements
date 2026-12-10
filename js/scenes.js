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
  S[1] = m => beltPair(m, false);
  S[2] = m => beltPair(m, true);
  S[5] = m => { // tightening pulley B presses the slack side of the belt inward; drawn back, it would leave the belt slack
    const A = [0, 26], rA = 10, Dp = [0, -26], rD = 8, Bc = [-10.2, 0], rb = 4, P = [-28, -6];
    m.baseSpeed = 1.3;
    const loop = loopPath([{ c: A, r: rA, s: 1 }, { c: Bc, r: rb, s: -1 }, { c: Dp, r: rD, s: 1 }]);
    const pts = loop.pts.concat([loop.pts[0]]);
    m.drawOver(R => { const ph = m.phase(), sv = ph * rA;
      band(R, pts, sv);
      pulleyAt(R, A[0], A[1], rA, ph, 'iron', 4); pulleyAt(R, Dp[0], Dp[1], rD, sv / rD, 'iron', 4);
      // B on its lever, the handle reaching out to the left
      const g = R.g, L = Math.hypot(Bc[0] - P[0], Bc[1] - P[1]), a = Math.atan2(Bc[1] - P[1], Bc[0] - P[0]);
      g.save(); g.translate(P[0], P[1]); g.rotate(a); R.link(L + 8, 2.6, 'iron', [0, L], null, []); g.restore();
      pulleyAt(R, Bc[0], Bc[1], rb, -sv / rb, 'steel', 0); R.pinAt(P[0], P[1]); R.mount(P[0], P[1], 'down');
      R.text('B', Bc[0] - 2, Bc[1] + 7, { size: 12 }); });
    m.setView(-42, -40, 30, 40);
  };
  S[8] = m => { // speed pulleys: the belt is shifted from step to step to change the speed
    const steps = [5, 7.5, 10, 12.5], w = 7, x0 = -14, yT = 22, yB = -22;
    const top = m.body(-60, 60, 0); m.pivot(top, -60, 60, m.ground, { hidden: true, noMount: true }); m.hitCircle(top, 1);
    m.drive(top, 2);
    const idx = t => Math.floor(mod(t / 5, 4));
    m.drawOver(R => {
      const phi = m.phase(), g = R.g, k = Math.floor(mod(phi / 9, 4));
      const stepRect = (y, i, r, flip, ang) => { const x = x0 + i * w; R.rect(x, y - r, w, 2 * r, 'iron', 1.1); g.save(); g.beginPath(); g.rect(x, y - r, w, 2 * r); g.clip(); for (let j = -3; j < 8; j++) { const yy = y - r + mod(ang * r + j * 3.2, 2 * r + 6) - 3; R.line(x, yy, x + w, yy, 0.6); } g.restore(); };
      for (let i = 0; i < 4; i++) { stepRect(yT, i, steps[i], false, phi); }
      const rT = steps[k], rB = steps[3 - k], ratio = rT / rB;
      for (let i = 0; i < 4; i++) { stepRect(yB, i, steps[3 - i], true, phi * steps[k] / steps[3 - k] * 1); }
      R.rect(x0 - 10, yT - 1, 10, 2, 'steel', 1); R.rect(x0 + 4 * w, yT - 1, 10, 2, 'steel', 1);
      R.rect(x0 - 10, yB - 1, 10, 2, 'steel', 1); R.rect(x0 + 4 * w, yB - 1, 10, 2, 'steel', 1);
      const bx = x0 + k * w + 1;
      R.rect(bx, yB + rB, w - 2, (yT - rT) - (yB + rB), 'band', 1);
      g.save(); g.setLineDash([R.lw(2), R.lw(6)]); g.lineDashOffset = phi * rT; R.line(bx + (w - 2) / 2, yB + rB, bx + (w - 2) / 2, yT - rT, 0.8, 'paper'); g.restore();
      R.text('lower shaft runs ' + (rT / rB).toFixed(2) + '× the upper', 0, -44, { size: 11 });
    });
    m.setView(-36, -50, 36, 40);
  };
  S[12] = m => ropes(m, { ceiling: [-12, 12, 40], load: 'W', view: [-30, -40, 30, 44], amp: 16,
    el: { A: { x: 0, y: 28, r: 7, fixed: true, hook: 40 }, W: { x: -7, y: -4, weight: [10, 9] }, h: { x: 7, y: -12, hand: true } },
    ropes: [['W', 'A:l', 'h']] });
  S[13] = m => ropes(m, { ceiling: [-16, 16, 40], load: 'B', view: [-30, -40, 30, 44], amp: 18,
    el: { A: { x: -6, y: 28, r: 6, fixed: true, hook: 40 }, B: { x: 6, y: 0, r: 6, hangLoad: true, weight: [10, 9] }, k: { x: 12, y: 40, fixed: true }, h: { x: -12, y: -10, hand: true } },
    ropes: [['h', 'A:l', 'B:l', 'k']] });

  /* ================= gears ================= */
  S[24] = m => {
    const a = m.gear({ x: -16, y: 0, z: 32, m: 1.5, fill: 'brass' });
    const b = m.meshGear(a, { z: 18, fill: 'steel' }, 0);
    m.drive(a, 0.9);
    m.setView(-46, -28, 42, 28);
    m.measure('Ratio', () => '32 : 18');
  };
  S[34] = m => { // internal gear and pinion: both turn on fixed shafts, in the same direction; Brown shows the pinion's shaft as the driver
    const ring = m.gear({ x: 0, y: 0, z: 48, m: 1.3, internal: true, ro: 36, fill: 'iron', noMount: true });
    const p = m.meshGear(ring, { z: 18, fill: 'brass', noMount: true }, PI);
    m.drive(p, 1.6);
    m.drawOver(R => { const q = p.body.getPosition(); for (const [x, y] of [[0, 0], [q.x, q.y]]) { R.circle(x, y, 2.6, 'paper', 1.2); R.hatchPoly(window.MechKit.circlePts(2.4, 24, x, y), 0.9); R.circle(x, y, 2.6, null, 1.2); } });
    m.setView(-42, -40, 42, 40);
    m.measure('Both shafts', () => 'fixed; both gears turn the same way');
    m.measure('Ring turns per turn of the pinion', () => (18 / 48).toFixed(3));
  };
  S[39] = m => { // sun and planet: planet fixed to connecting rod (no rotation relative to beam), sun on flywheel shaft
    const sun = m.gear({ x: 0, y: 0, z: 22, m: 1.4, fill: 'brass' });
    const arm = m.body(0, 0, 0); m.hitBox(arm, 16, 1.5, 15.4, 0); m.pivot(arm, 0, 0, m.ground, { hidden: true, noMount: true });
    m.draw(arm, R => R.arm(30.8, 3, 'iron'));
    arm.z = 3;
    const pl = m.gear({ x: 30.8, y: 0, z: 22, m: 1.4, fill: 'steel', on: arm });
    m.mesh(sun, pl, 0);
    // the connecting rod: planet is fixed to it; its far end swings on the beam
    const rod = m.bar({ x1: 30.8, y1: 0, x2: 30.8, y2: 52, w: 4.5, fill: 'iron', holes: [52] });
    m.weld(pl, rod, 30.8, 0);
    const beam = m.bar({ x1: -50, y1: 52, x2: 30.8, y2: 52, w: 5, fill: 'wood', holes: [0, 80.8] });
    m.pivot(beam, -50, 52, m.ground, { mount: 'up' });
    m.pin(rod, beam, 30.8, 52);
    // flywheel rim on the sun shaft
    m.draw(sun, R => R.circle(0, 0, 50, null, 0));
    m.drive(sun, 0.8);
    m.setView(-60, -52, 60, 88);
    m.measure('Sun turns per orbit of planet', () => '2');
  };
  S[31] = m => { // worm and wheel, side view: in section the worm's thread is a rack, so it meshes with the wheel tooth for tooth
    // purely kinematic: the worm turns steadily (phase = worm angle) and the wheel turns one tooth per worm turn
    const z = 30, mm = 1.6, r = mm * z / 2, pitch = PI * mm, W0 = [0, -6];
    const wheel = m.gear({ x: W0[0], y: W0[1], z, m: mm, fill: 'brass', kin: true }); wheel.label = 'wheel';
    m.addPin(wheel, m.ground, W0[0], W0[1]); m.mount(W0[0], W0[1]);
    m.script(wheel, ph => ({ x: W0[0], y: W0[1], a: PI / 2 + ph / z })); // CCW: the wheel's top moves to the left
    m.baseSpeed = 3;
    const wy = W0[1] + r; // the worm's pitch line touches the wheel's pitch circle at the top
    // thread section moves with the wheel's top: shift = -phi * pitch / TAU; a crest sits over a wheel gap at phi = 0
    const shiftOf = ph => -ph / TAU * pitch + pitch / 2;
    m.drawOver(R => {
      const g = R.g, phi = m.phase(), x0 = -30, x1 = 30, add = mm, ded = 1.25 * mm, Rw = 5.2, sh = shiftOf(phi);
      const low = []; for (let k = -14; k <= 14; k++) { const c = mod(sh, pitch) + k * pitch, hw = pitch * 0.25, tw = hw * 0.62, rw = hw * 1.22; for (const [dx, dy] of [[-rw, ded], [-hw, 0], [-tw, -add], [tw, -add], [hw, 0], [rw, ded]]) low.push([c + dx, wy + dy]); }
      const top = low.map(([x, y]) => [x + pitch / 2, 2 * (wy + Rw) - y]).reverse();
      g.save(); g.beginPath(); g.rect(x0, wy - 4, x1 - x0, 2 * Rw + 8); g.clip();
      R.poly(low.concat(top), 'steel', 1.1);
      // the thread seen on the near side of the worm runs on a slant from each lower crest to the upper crest half a pitch along
      for (let k = -14; k <= 14; k++) { const c = mod(sh, pitch) + k * pitch; R.line(c, wy - add, c + pitch / 2, wy + 2 * Rw + add, 0.7); }
      g.restore();
      R.rect(x0 - 12, wy + Rw - 1.8, 12, 3.6, 'iron', 1); R.rect(x1, wy + Rw - 1.8, 12, 3.6, 'iron', 1);
      R.dash(-44, wy + Rw, 44, wy + Rw);
    });
    // checks: wheel turns 1/z of the worm; the thread at the contact moves with the wheel's top
    m.rel('wheel turns one tooth per worm turn', mm2 => mm2.phase(), wheel, 1 / z);
    m.rel('thread moves with the wheel rim at the contact', wheel, mm2 => shiftOf(mm2.phase()), -r);
    m.setView(-46, -38, 46, 36);
    m.measure('Worm turns per wheel turn', () => String(z));
  };
  S[113] = m => {
    const p = m.gear({ x: 0, y: 8, z: 20, m: 2, fill: 'brass' });
    m.rack({ pinion: p, len: 110, travel: 70 });
    m.drive(p, 0.9); m.swing = [-1.5, 1.5];
    m.setView(-60, -24, 60, 34);
  };
  S[118] = m => { // pinion between a fixed rack and a moving rack: the top rack travels twice as far as the pinion centre
    const r = 18, pitch = PI * 2;
    const rackPts = (x0, x1, up) => { const pts = []; for (let x = x0; x < x1; x += pitch) { const s = up ? 1 : -1; pts.push([x, -s * 2.5], [x + pitch * 0.2, s * 2], [x + pitch * 0.45, s * 2], [x + pitch * 0.65, -s * 2.5]); } return pts; };
    m.drawUnder(R => { R.poly([[-72, -27]].concat(rackPts(-72, 72, true).map(p => [p[0], p[1] - r])).concat([[72, -27]]), 'iron'); R.hatchRect(-72, -31, 144, 4, 1.5); });
    const p = m.gear({ x: 0, y: 0, z: 18, m: 2, fill: 'brass', kin: true });
    const top = m.kin(0, r, 0, 2);
    m.draw(top, R => R.poly([[-46, 8]].concat(rackPts(-46, 46, false)).concat([[46, 8]]), 'steel'));
    const X = t => 16 * Math.sin(t);
    m.script(p, t => ({ x: X(t), y: 0, a: -X(t) / r + PI / 18 }));
    m.script(top, t => ({ x: 2 * X(t), y: r, a: 0 }));
    m.drawOver(R => { R.pinDot(0); const x = X(m.phase()); R.g.translate(x, 0); R.pinDot(0); });
    m.baseSpeed = 1;
    m.setView(-72, -34, 72, 30);
    m.measure('Top rack travel', () => '2 × pinion travel');
  };
  S[329] = m => { // wheel B rolls inside a fixed ring of twice its size; the wrist on its rim moves straight up and down
    const ring = m.gear({ x: 0, y: 0, z: 48, m: 1.2, internal: true, ro: 34, fixed: true, fill: 'iron' });
    m.fixJoint(ring);
    const arm = m.crank({ x: 0, y: 0, r: 14.4, w: 3, fill: 'iron', noMount: true, a: PI / 2 }); arm.z = 3;
    const p = m.gear({ x: 0, y: 14.4, z: 24, m: 1.2, fill: 'brass', on: arm });
    m.mesh(ring, p, PI / 2);
    m.drive(arm, 0.7);
    const w = p.body.getLocalPoint({ x: 0, y: 28.8 });
    m.draw(p, R => R.circle(w.x, w.y, 1.4, 'accent', 1));
    m.trail(p, w.x, w.y, { max: 400 });
    m.drawUnder(R => { R.dash(0, -40, 0, 64); R.guide(-3.4, 44, -3.4, 62, -1); R.guide(3.4, 44, 3.4, 62, 1); });
    m.drawOver(R => { const q = p.body.getWorldPoint(w); R.rect(-1.6, q.y, 3.2, 66 - q.y, 'steel', 1.1); R.rect(-3.2, q.y - 1.5, 6.4, 3, 'steel', 1); R.circle(q.x, q.y, R.lw(3.2), 'paper', 1); });
    m.setView(-46, -38, 46, 66);
  };

  /* ================= cranks, yokes, cams ================= */
  S[92] = m => {
    const c = m.crank({ x: -30, y: 0, r: 12, disc: 15, fill: 'iron' });
    const rod = m.bar({ x1: -18, y1: 0, x2: 22, y2: 0, w: 4, fill: 'steel' });
    const sl = m.slider({ x: 22, y: 0, w: 12, h: 8, travel: 22 });
    m.pin(c, rod, -18, 0); m.pin(rod, sl, 22, 0);
    m.drive(c, 1.6);
    m.drawUnder(R => R.centre(-30, 0, 20));
    m.setView(-50, -22, 46, 22);
  };
  S[93] = m => { // scotch yoke
    const c = m.crank({ x: -22, y: 0, r: 12, disc: 15 });
    const yoke = m.body(-10, 0, 0); m.hitBox(yoke, 3, 16, 0, 0); m.hitBox(yoke, 20, 2, 22, 0);
    m.slide(yoke, -10, 0, 1, 0);
    m.draw(yoke, R => {
      R.poly([[-4, -17], [4, -17], [4, -2.2], [44, -2.2], [44, 2.2], [4, 2.2], [4, 17], [-4, 17]], 'steel');
      R.rect(-1.6, -15, 3.2, 30, 'paper', 1);
    });
    m.pinSlot(c, yoke, -10, 0, 0, 1, { bw: 2.8, bh: 4 });
    m.drawUnder(R => { R.guide(18, -3, 42, -3, 1); R.guide(18, 3, 42, 3, -1); R.centre(-22, 0, 18); });
    m.drive(c, 1.5);
    m.setView(-44, -24, 50, 24);
  };
  S[89] = m => { // eccentric and strap
    const ex = 7, c = m.body(-24, 0, 0); m.hitCircle(c, 11, ex, 0); m.pivot(c, -24, 0);
    m.draw(c, R => { R.circle(ex, 0, 11, 'iron', 1.2); R.circle(0, 0, 2.6, 'steel', 1); });
    const rodL = 46;
    const rod = m.body(-24 + ex, 0, 0); m.hitBox(rod, rodL / 2, 2, rodL / 2, 0, 0, 0.5);
    m.draw(rod, R => { const g = R.g; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.arc(0, 0, 11.3, 0, TAU, true); R.fillStroke('steel', 1.1); R.rect(13.5, -1.8, rodL - 13.5, 3.6, 'steel', 1.1); });
    m.pin(c, rod, -24 + ex, 0, { hidden: true });
    const sl = m.slider({ x: -24 + ex + rodL, y: 0, w: 10, h: 6, travel: 14 });
    m.pin(rod, sl, -24 + ex + rodL, 0);
    m.drive(c, 1.5);
    m.setView(-42, -22, 46, 22);
  };
  S[100] = m => { // crank pin in the slot of a lever pivoted beyond the crank circle: the lever swings slowly one way, quickly back
    const O = [-18, 0], r = 9, Q = [24, -4];
    const c = m.crank({ x: O[0], y: O[1], r, disc: 14, fill: 'iron' });
    const pin = phi => [O[0] + r * Math.cos(phi), O[1] + r * Math.sin(phi)];
    const la = phi => { const p = pin(phi); return Math.atan2(p[1] - Q[1], p[0] - Q[0]); };
    const lever = m.kin(Q[0], Q[1], la(0), 3);
    m.draw(lever, R => { R.link(62, 6, 'steel', [0], [22, 56], [R => { const g = R.g; g.save(); g.rotate(PI); R.link(20, 4, 'steel', [], null, []); R.poly([[20, -2], [26, 0], [20, 2]], 'steel'); g.restore(); }]); });
    m.script(lever, phi => ({ x: Q[0], y: Q[1], a: la(phi) }));
    const blk = m.kin(pin(0)[0], pin(0)[1], la(0), 4); m.draw(blk, R => R.block(5, 3.4));
    m.script(blk, phi => { const p = pin(phi); return { x: p[0], y: p[1], a: la(phi) }; });
    m.addPin(lever, m.ground, Q[0], Q[1]); m.mount(Q[0], Q[1]);
    c.z = 1;
    m.trail(lever, -26, 0, { max: 300 });
    m.drive(c, 1.3);
    m.setView(-40, -26, 54, 30);
    m.measure('Swing', () => 'one way slowly, back quickly');
  };
  S[152] = m => { // ellipsograph: studs on the bar slide in crossed grooves; a point on the bar beyond them draws an ellipse
    const L = 30, P = 18;
    m.drawUnder(R => { R.rect(-50, -2.5, 100, 5, 'wood', 1); R.rect(-2.5, -40, 5, 80, 'wood', 1); R.rect(-50, -0.9, 100, 1.8, 'paper', 0.7); R.rect(-0.9, -40, 1.8, 80, 'paper', 0.7); });
    const S1 = phi => [L * Math.cos(phi), 0], S2 = phi => [0, L * Math.sin(phi)];
    const bar = m.kin(L, 0, PI, 3);
    m.draw(bar, R => R.link(L + P, 3, 'brass', [0, L, L + P], null, []));
    m.script(bar, phi => { const a = S1(phi), b = S2(phi); return { x: a[0], y: a[1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; });
    const sx = m.kin(L, 0, 0, 2), sy = m.kin(0, 0, 0, 2);
    m.draw(sx, R => R.block(3.6, 2.2)); m.draw(sy, R => R.block(2.2, 3.6));
    m.script(sx, phi => ({ x: S1(phi)[0], y: 0, a: 0 })); m.script(sy, phi => ({ x: 0, y: S2(phi)[1], a: 0 }));
    // the driving crank turns about the crossing point and carries the middle of the bar (a construction aid, drawn faint)
    const crank = m.crank({ x: 0, y: 0, r: L / 2, w: 2.4, noMount: true, fill: 'iron' }); crank.z = 4;
    crank.draws = [R => { R.g.globalAlpha = 0.35; R.arm(L / 2, 2.4, 'iron'); }];
    m.drawOver(R => { const phi = m.phase(), a = S1(phi), b = S2(phi), k = (L + P) / L, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; R.circle(p[0], p[1], 1.6, 'accent', 1); });
    m.trail(bar, L + P, 0, { max: 900 });
    m.drive(crank, 0.8);
    m.setView(-50, -40, 50, 40);
  };
  S[96] = m => { // heart cam, uniform rise and fall
    const R0 = 8, lift = 18;
    const cam = m.body(0, -6, 0); m.hitCircle(cam, R0 + lift / 2 + 2, 0, 0); m.pivot(cam, 0, -6);
    const prof = []; for (let i = 0; i < 180; i++) { const t = i / 180 * TAU, u = t < PI ? t / PI : 2 - t / PI; prof.push([(R0 + lift * u) * Math.cos(t + PI / 2), (R0 + lift * u) * Math.sin(t + PI / 2)]); }
    m.draw(cam, R => { R.poly(prof, 'iron'); R.circle(0, 0, 2, 'paper', 1); });
    const fol = m.kin(0, 10, 0, 3);
    m.draw(fol, R => { R.rect(-2, 0, 4, 34, 'steel', 1.2); R.circle(0, 0, 2.6, 'brass', 1.1); R.circle(0, 0, 0.8, 'ink', 0.4); });
    m.script(fol, phi => { const t = mod(-phi, TAU), u = t < PI ? t / PI : 2 - t / PI; return { x: 0, y: -6 + R0 + lift * u + 2.6, a: 0 }; });
    m.drawUnder(R => { R.guide(-4, 38, -4, 48, -1); R.guide(4, 38, 4, 48, 1); });
    m.drive(cam, 1.2);
    m.trail(fol, 0, 34, { max: 2 });
    m.setView(-36, -34, 36, 54);
    m.measure('Follower motion', () => 'uniform speed both ways');
  };
  S[95] = m => { // swash plate (side view): rod rides on tilted disk
    const shaft = m.body(0, -20, 0); m.pivot(shaft, 0, -20, m.ground, { hidden: true, noMount: true }); m.hitCircle(shaft, 3);
    m.drive(shaft, 1.3);
    const tilt = deg(18), Rd = 24, rx = 14;
    m.drawUnder(R => { R.rect(-3, -46, 6, 30, 'steel', 1.1); R.rect(-7, -46, 14, 4, 'iron', 1); R.dash(0, -50, 0, 40); });
    const rod = m.kin(rx, 0, 0, 3); m.draw(rod, R => { R.rect(-1.8, 0, 3.6, 30, 'steel', 1.1); R.circle(0, 0, 1.8, 'brass', 1); });
    const z = phi => -20 + 4 + rx * Math.tan(tilt) * Math.cos(phi);
    m.script(rod, phi => ({ x: rx, y: z(phi) + 3, a: 0 }));
    m.drawOver(R => {
      const phi = m.phase(), g = R.g;
      // projected disk: an ellipse whose tilt follows the shaft rotation
      const k = Math.cos(phi) * Math.tan(tilt);
      g.save(); g.translate(0, -16); g.rotate(Math.atan(k));
      R.rect(-Rd, -1.8, Rd * 2, 3.6, 'brass', 1.2); g.restore();
      R.guide(rx - 3.2, 24, rx - 3.2, 34, -1); R.guide(rx + 3.2, 24, rx + 3.2, 34, 1);
    });
    m.setView(-40, -50, 40, 40);
  };

  /* ================= linkages ================= */
  S[126] = m => { // bell crank
    const bc = m.body(0, 0, 0); m.hitBox(bc, 10, 1.6, 10, 0); m.hitBox(bc, 1.6, 10, 0, 10); m.pivot(bc, 0, 0);
    m.draw(bc, R => { R.link(20, 3.4, 'iron', [0, 20], null, []); R.g.rotate(PI / 2); R.link(20, 3.4, 'iron', [20], null, []); });
    const r1 = m.bar({ x1: -40, y1: 20, x2: 0, y2: 20, w: 2.6 }); const s1 = m.slider({ x: -40, y: 20, w: 9, h: 5, travel: 10 });
    m.pin(bc, r1, 0, 20); m.pin(r1, s1, -40, 20);
    const r2 = m.bar({ x1: 20, y1: 0, x2: 20, y2: -32, w: 2.6 }); const s2 = m.slider({ x: 20, y: -32, a: PI / 2, w: 9, h: 5, travel: 10 });
    m.pin(bc, r2, 20, 0); m.pin(r2, s2, 20, -32);
    m.drive(bc, 0.8); m.swing = [-0.35, 0.35];
    m.setView(-54, -46, 40, 32);
  };
  S[140] = m => { // toggle-joint punch: the hand lever on the right pulls the joint straight through a horizontal link
    const L = 22, J = [4, 30 - L];
    const top = m.bar({ x1: 0, y1: 30, x2: J[0], y2: J[1], w: 4, fill: 'steel' }); m.pivot(top, 0, 30, m.ground, { mount: 'up' });
    const low = m.bar({ x1: J[0], y1: J[1], x2: 0, y2: 30 - 2 * L, w: 4, fill: 'steel' }); m.pin(top, low, J[0], J[1]);
    const punch = m.slider({ x: 0, y: 30 - 2 * L - 6, a: PI / 2, w: 12, h: 10, travel: 8, fill: 'iron' }); m.pin(low, punch, 0, 30 - 2 * L);
    const Q = [36, -12], hl = 40, Lk = [36, J[1]];
    const lever = m.bar({ x1: Q[0], y1: Q[1], x2: Q[0], y2: Q[1] + hl, w: 3.4, fill: 'wood' }); m.pivot(lever, Q[0], Q[1]);
    const link = m.bar({ x1: J[0], y1: J[1], x2: Lk[0], y2: Lk[1], w: 2.4 }); m.pin(low, link, J[0], J[1]); m.pin(lever, link, Lk[0], Lk[1]);
    link.z = 3;
    m.drive(lever, 0.5); m.swing = [-0.32, 0.1];
    m.drawUnder(R => { R.rect(-12, -40, 24, 4, 'iron', 1); R.hatchRect(-12, -40, 24, 4); R.rect(-8, -36, 16, 2, 'brass', 1); });
    m.setView(-30, -44, 52, 36);
  };
  S[144] = m => { // lazy tongs: a short movement of the slider at the left opens the whole chain of crossed levers
    const n = 4, l = 11, rows = [];
    const ang = t => deg(34) + deg(22) * Math.sin(t);
    const bars = [];
    for (let i = 0; i < n; i++) for (const up of [true, false]) { const b = m.kin(0, 0, 0, up ? 2 : 1); m.draw(b, R => R.link(2 * l, 2.4, up ? 'brass' : 'steel', [0, l, 2 * l], null, [])); bars.push({ b, i, up }); }
    const pose = (t, i, up) => { const a = ang(t), dx = 2 * l * Math.cos(a), H = 2 * l * Math.sin(a), x0 = i * dx; return up ? { x: x0, y: 0, a: Math.atan2(H, dx) } : { x: x0, y: H, a: Math.atan2(-H, dx) }; };
    for (const { b, i, up } of bars) m.script(b, t => pose(t, i, up));
    m.baseSpeed = 1;
    m.mount(0, 0); (m.groundPins = m.groundPins || []).push([0, 0]);
    m.drawUnder(R => { R.guide(-2.2, -4, -2.2, 34, -1); R.dash(-10, 0, 100, 0); });
    m.drawOver(R => { const t = m.phase(), a = ang(t), H = 2 * l * Math.sin(a), dx = 2 * l * Math.cos(a);
      R.rect(-1.6, H - 2, 3.2, 4, 'brass', 1); // the slider worked by hand
      for (let i = 1; i <= n; i++) { R.circle(i * dx, 0, R.lw(3.2), 'paper', 1); R.circle(i * dx, H, R.lw(3.2), 'paper', 1); }
      for (let i = 0; i < n; i++) R.circle(i * dx + dx / 2, H / 2, R.lw(3.2), 'paper', 1);
      R.circle(n * dx, H / 2, 1.4, 'accent', 1); R.line(n * dx, 0, n * dx, H, 0.4, 'accent');
    });
    m.trail(bars[2 * (n - 1)].b, 2 * l, 0, { max: 2 });
    m.setView(-10, -8, 90, 34);
    m.measure('Slider moves', () => 'about 8 units; the far end moves about 30');
  };
  S[246] = m => { // pantograph: the tracer is always midway between the fixed pivot and the pencil, so the pencil draws twice the size
    const O = [-44, -14], a = 30, R0 = 7, P0 = [-20, 12], cen = [P0[0] - R0, P0[1]];
    const bars = {};
    const mk = (k, L, fill, holes) => { const b = m.kin(0, 0, 0, 2); m.draw(b, R => R.link(L, 2.6, fill, holes, null, [])); bars[k] = b; return b; };
    mk('oa', a, 'wood', [0, a / 2, a]); mk('ae', 2 * a, 'wood', [0, a, 2 * a]); mk('cp', a, 'wood', [0, a]); mk('bp', a / 2, 'wood', [0, a / 2]);
    const pose = t => { const P = [cen[0] + R0 * Math.cos(t), cen[1] + R0 * Math.sin(t)], E = [2 * P[0] - O[0], 2 * P[1] - O[1]];
      const A = cc(O, a, E, 2 * a, 1), C = [(O[0] + A[0]) / 2, (O[1] + A[1]) / 2], B = [(A[0] + E[0]) / 2, (A[1] + E[1]) / 2];
      return { P, E, A, B, C }; };
    const at = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
    m.script(bars.oa, t => { const k = pose(t); return at(O, k.A); });
    m.script(bars.ae, t => { const k = pose(t); return at(k.A, k.E); });
    m.script(bars.cp, t => { const k = pose(t); return at(k.C, k.P); });
    m.script(bars.bp, t => { const k = pose(t); return at(k.B, k.P); });
    bars.ae.z = 3; bars.bp.z = 3;
    m.mount(O[0], O[1]); (m.groundPins = m.groundPins || []).push(O);
    m.trail(bars.ae, 2 * a, 0, { max: 900 });
    m.drawUnder(R => { R.g.setLineDash([R.lw(3), R.lw(3)]); R.circle(cen[0], cen[1], R0, null, 0.9); R.g.setLineDash([]); });
    m.drawOver(R => { const k = pose(m.phase()); for (const q of [k.A, k.B, k.C]) R.circle(q[0], q[1], R.lw(3.2), 'paper', 1); R.circle(k.E[0], k.E[1], 1.6, 'accent', 1); R.circle(k.P[0], k.P[1], 1.5, 'ink', 1);
      R.text('tracer', k.P[0] - 2, k.P[1] - 6, { size: 10 }); R.text('pencil', k.E[0] + 4, k.E[1] - 7, { size: 10 }); });
    m.baseSpeed = 1;
    m.setView(-52, -20, 30, 58);
  };
  S[335] = m => { // Watt's straight-line linkage: two equal radius rods swing from fixed pivots on opposite sides; the middle of the
    // link joining their ends moves very nearly in a straight line
    const A = [-30, 10], D = [30, -10], l = 26;
    const B = [A[0] + l, A[1]], C = [D[0] - l, D[1]];
    const r1 = m.bar({ x1: A[0], y1: A[1], x2: B[0], y2: B[1], w: 3, fill: 'iron' });
    const r2 = m.bar({ x1: D[0], y1: D[1], x2: C[0], y2: C[1], w: 3, fill: 'iron' });
    const L = Math.hypot(C[0] - B[0], C[1] - B[1]);
    const cp = m.bar({ x1: B[0], y1: B[1], x2: C[0], y2: C[1], w: 3.4, fill: 'brass', holes: [0, L / 2, L] });
    m.pivot(r1, A[0], A[1], m.ground, { mount: 'up' }); m.pivot(r2, D[0], D[1], m.ground, { mount: 'down' });
    m.pin(r1, cp, B[0], B[1]); m.pin(r2, cp, C[0], C[1]);
    m.trail(cp, L / 2, 0, { max: 800 });
    m.drive(r1, 0.7); m.swing = [-deg(16), deg(16)];
    r1.z = 2; r2.z = 2; cp.z = 3;
    m.touch('the middle of the link stays near the vertical line', mm => { const p = cp.body.getWorldPoint({ x: L / 2, y: 0 }); return Math.abs(p.x) > 0.6 ? p.x : 0; }, 0.6);
    m.setView(-40, -30, 40, 30);
  };
  S[231] = m => { // drag link: two full-turning cranks on offset shafts joined by a link; the output speed varies
    const A = [-8, 0], B = [8, 0], r1 = 20, r2 = 26, Ll = 24;
    const P1 = [A[0] + r1, A[1]], P2 = cc(P1, Ll, B, r2, 1);
    const c2 = m.crank({ x: B[0], y: B[1], r: r2, w: 4, fill: 'steel', a: Math.atan2(P2[1] - B[1], P2[0] - B[0]), mount: 'down' });
    const c1 = m.crank({ x: A[0], y: A[1], r: r1, w: 4, fill: 'iron', mount: 'down' });
    const link = m.bar({ x1: P1[0], y1: P1[1], x2: P2[0], y2: P2[1], w: 3, fill: 'brass' });
    m.pin(c1, link, P1[0], P1[1]); m.pin(c2, link, P2[0], P2[1]);
    c2.z = 1; c1.z = 2; link.z = 3;
    m.drive(c1, 1.1);
    m.setView(-40, -36, 40, 36);
    m.measure('Output speed', () => 'faster and slower in each turn');
  };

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
      return -c * TAU / n + w + PI / n;
    };
    m.script(wh, phi => ({ x: W[0], y: W[1], a: wheelAngle(phi) }));
    m.drive(drv, 1.3);
    if (opt.stop) m.swing = [-TAU + al + 0.03, TAU * (n - 1) - al - 0.03]; // the pin meets the uncut rim at either end and the motion reverses
    const s = Math.max(d / 2 + Rw, d / 2 + a) + 6;
    m.setView(-s, -Rw - 6, s, Rw + 6);
    return { drv, wh };
  }
  S[211] = m => { // a short toothed segment on the large wheel turns the pinion once per revolution; the plain rim locks it the rest of the time
    const z1 = 30, z2 = 10, mm = 2, R1 = mm * z1 / 2, R2 = mm * z2 / 2, d = R1 + R2, A = [-R2, 0], B = [R1, 0];
    const p1 = TAU / z1, p2 = TAU / z2, span = z2 * p1, phiA = PI / 6;
    // driver: teeth only on the segment that reaches the pinion while phi is in [phiA, phiA + span]
    const all = window.MechKit.gearOutline(z1, R1, mm, false), seg = [];
    for (let i = 0; i < all.length; i++) {
      const ti = Math.floor(i / 7), c = ti * p1, ang = wrap(c);
      const on = ang <= -phiA + 0.001 && ang >= -phiA - span + p1 * 0.5;
      const pt = all[i]; if (on) seg.push(pt); else { const t = Math.atan2(pt[1], pt[0]); seg.push([R1 * Math.cos(t), R1 * Math.sin(t)]); }
    }
    const drv = m.body(B[0], B[1], 0); m.hitCircle(drv, R1); m.pivot(drv, B[0], B[1]);
    // the pinion sits to the left of the driver in this layout
    m.draw(drv, R => { R.poly(seg, 'brass', 1.1); R.circle(0, 0, 4, 'iron', 1); R.circle(0, 0, 1.4, 'paper', 1); });
    const pin = m.kin(B[0] - d, 0, 0, 2);
    const po = window.MechKit.gearOutline(z2, R2, mm, false), out = [];
    for (const pt of po) {
      const t = Math.atan2(pt[1], pt[0]);
      if (Math.abs(wrap(t)) < 0.47) { const c = Math.cos(t), s2 = d * d * c * c - d * d + R1 * R1; const sr = d * c - Math.sqrt(Math.max(0, s2)); out.push([sr * Math.cos(t), sr * Math.sin(t)]); }
      else out.push(pt);
    }
    m.draw(pin, R => { R.poly(out, 'steel', 1.1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.addPin(pin, m.ground, B[0] - d, 0); m.mount(B[0] - d, 0);
    m.script(pin, phi => { const k = Math.floor(phi / TAU), f = phi - k * TAU; const sN = clamp((f - PI - phiA) / span, 0, 1); return { x: B[0] - d, y: 0, a: -(k + sN) * TAU }; }); // external gears: opposite ways
    m.rel('pinion turns 3× the wheel, the other way, while the segment is in mesh', drv, pin, -z1 / z2, 0.02, mm => { const f = mod(mm.phase(), TAU); return f > PI + phiA + 0.05 && f < PI + phiA + span - 0.05; });
    m.rel('pinion locked while the plain rim passes', drv, pin, 0, 0.02, mm => { const f = mod(mm.phase(), TAU); return f < PI + phiA - 0.05 || f > PI + phiA + span + 0.05; });
    m.drive(drv, 0.9);
    m.setView(-28, -34, 64, 34);
    m.measure('Pinion turns', () => 'once per turn of the wheel, then locks');
  };
  S[212] = m => { geneva(m, 5, { stop: true }); m.measure('Turns allowed before the stop', () => '4'); };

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
  S[225] = m => ratchetScene(m);
  S[75] = m => ratchetScene(m);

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
  // 288: recoil escapement; the pallets span a few teeth at the top of the wheel, their faces not centred on the anchor's axis
  S[288] = m => escapementScene(m, { z: 30, R: 18, depth: 3.4, Pd: 26, half: 33, amp: 5, lock: 1.2, impulse: 2.2, wp: 1.45, body: 2.4, recoil: 0.12, view: [-30, -22, 30, 34] });
  // 289: dead-beat (Graham): the locking faces are arcs about the anchor's axis, so the wheel stands quite still while locked
  S[289] = m => escapementScene(m, { z: 30, R: 18, depth: 3.4, Pd: 34, half: 57, amp: 4.5, lock: 1.0, impulse: 2.0, wp: 1.45, body: 2.4, view: [-30, -24, 30, 40] });
  // 303: dead-beat pendulum escapement: pallets D and E on long arms, the crutch carrying the pendulum F
  S[303] = m => escapementScene(m, { z: 24, R: 16, depth: 3.2, Pd: 22, half: 45, amp: 5, lock: 1.0, impulse: 2.4, wp: 1.7, body: 2.2, view: [-30, -40, 30, 30],
    extra: (R, E, t) => { const a = -E.th(t), L = 58; R.g.save(); R.g.translate(E.P[0], E.P[1]); R.g.rotate(a); R.rect(-0.9, -L, 1.8, L, 'steel', 1); R.circle(0, -L, 4.2, 'brass', 1.1); R.text('F', 7, -L, { size: 11 }); R.g.restore(); } });
  S[315] = m => { // conical pendulum, seen from the side: bob moves in an ellipse (projected circle)
    const top = [0, 40], L = 64, R0 = 20;
    const bob = m.kin(0, 0, 0, 3);
    m.draw(bob, R => R.circle(0, 0, 5, 'brass', 1.2));
    m.script(bob, t => ({ x: R0 * Math.cos(t), y: top[1] - Math.sqrt(L * L - R0 * R0), a: 0 }));
    m.drawUnder(R => { R.ground(-12, 44, 12, 44); R.line(0, 44, 0, 40, 1.2); const y = top[1] - Math.sqrt(L * L - R0 * R0); R.g.setLineDash([R.lw(3), R.lw(3)]); R.g.beginPath(); R.g.ellipse(0, y, R0, 4, 0, 0, TAU); R.g.strokeStyle = R.colors.faint; R.g.lineWidth = R.lw(1); R.g.stroke(); R.g.setLineDash([]); });
    m.drawOver(R => { const p = bob.body.getPosition(); R.line(0, 40, p.x, p.y, 1.2); R.pinAt(0, 40); R.rect(-1.4, -34, 2.8, p.y + 34 - 4, 'steel', 1); R.line(0, p.y - 4, p.x, p.y - 4, 2.4); R.line(p.x, p.y - 4, p.x, p.y, 1.6); R.rect(-6, -36, 12, 3, 'iron', 1); });
    m.baseSpeed = 1.6;
    m.setView(-40, -34, 40, 46);
  };

  /* ================= governors ================= */
  S[161] = m => { // Watt governor: arms open with speed (speed varies slowly so the arms rise and fall)
    const spindle = m.body(0, -40, 0); m.pivot(spindle, 0, -40, m.ground, { hidden: true, noMount: true }); m.hitCircle(spindle, 1);
    m.drive(spindle, 3);
    const pivotY = 30, Larm = 34, Llink = 16, armAt = 16;
    m.drawUnder(R => { R.rect(-1.5, -40, 3, 74, 'steel', 1); R.rect(-8, -44, 16, 4, 'iron', 1); R.hatchRect(-8, -44, 16, 4); });
    m.drawOver(R => {
      const t = m.t || 0, phi = m.phase();
      const sp = 0.5 + 0.5 * Math.sin(phi / 6); // slowly varying speed
      const th = deg(18 + 26 * sp), spinC = Math.cos(phi); // arm angle from vertical; spin projects x
      for (const s of [-1, 1]) {
        const ex = s * Larm * Math.sin(th) * (0.75 + 0.25 * Math.abs(spinC)), ey = pivotY - Larm * Math.cos(th);
        const ax = s * armAt * Math.sin(th) * (0.75 + 0.25 * Math.abs(spinC)), ay = pivotY - armAt * Math.cos(th);
        const sy = ay - Math.sqrt(Math.max(1, Llink * Llink - ax * ax));
        R.line(0, sy, ax, ay, 2.2, 'ink'); R.line(0, pivotY, ex, ey, 2.6, 'ink');
        R.circle(ex, ey, 6, 'brass', 1.2); R.circle(ax, ay, R.lw(2.6), 'paper', 1);
        if (s === 1) { R.rect(-4, sy - 3, 8, 6, 'iron', 1.1); R.line(4, sy, 30, sy, 1.6); R.circle(30, sy, R.lw(3), 'paper', 1); R.text('to throttle', 31, sy - 5, { size: 10, align: 'left' }); }
      }
      R.circle(0, pivotY, R.lw(4), 'paper', 1.2);
    });
    m.setView(-46, -46, 52, 40);
  };

  /* ================= engines ================= */
  S[345] = m => { // inverted pendulum engine: the cylinder hangs from a pivot at its top and swings, the crank is below
    const c = m.crank({ x: 0, y: -22, r: 10, disc: 13 });
    const T = [0, 30], pin = [10, -22], ang = Math.atan2(pin[1] - T[1], pin[0] - T[0]);
    const cyl = m.body(T[0], T[1], ang); m.hitBox(cyl, 12, 7, 11, 0); m.pivot(cyl, T[0], T[1], m.ground, { mount: 'up' });
    m.draw(cyl, R => { R.rect(-3, -8, 28, 16, 'iron', 1.2); R.rect(-1, -6.4, 24, 12.8, 'paper', 0.8); R.hatchRect(-3, -8, 2, 16); R.rect(23, -2, 3, 4, 'iron', 1); });
    const rod = m.body(pin[0], pin[1], ang + PI); m.hitBox(rod, 20, 1, 20, 0);
    m.draw(rod, R => { R.rect(0, -1, 40, 2, 'steel', 1); R.rect(38, -6, 4, 12, 'brass', 1.1); });
    m.pin(c, rod, pin[0], pin[1]);
    m.slide(rod, pin[0], pin[1], Math.cos(ang), Math.sin(ang), cyl);
    rod.z = 2; cyl.z = 3; c.z = 1;
    m.drive(c, 1.4);
    m.setView(-36, -40, 36, 42);
  };

  S[344] = m => { // oscillating engine: trunnions at the middle of the cylinder, piston rod works the crank directly, no guides
    const T = [0, -20], C = [0, 26], r = 10, L = 44;
    const c = m.crank({ x: C[0], y: C[1], r, disc: 13, mount: 'up' });
    const P = [C[0] + r, C[1]], ang = Math.atan2(P[1] - T[1], P[0] - T[0]);
    const cyl = m.body(T[0], T[1], ang); m.hitBox(cyl, 15, 8, 0, 0); m.pivot(cyl, T[0], T[1], m.ground, { hidden: true, noMount: true });
    m.draw(cyl, R => { R.rect(-16, -8, 32, 16, 'iron', 1.2); R.rect(-14, -6.4, 28, 12.8, 'paper', 0.8); R.rect(-3, -10, 6, 2, 'steel', 1); R.rect(-3, 8, 6, 2, 'steel', 1); });
    m.drawOver(R => { const b = cyl.body, q = b.getPosition(); R.g.save(); R.g.translate(q.x, q.y); R.g.rotate(b.getAngle()); R.rect(-16, -8, 32, 1.6, 'iron', 1); R.rect(-16, 6.4, 32, 1.6, 'iron', 1); R.rect(-16, -8, 2, 16, 'iron', 1); R.rect(14, -8, 2, 6.2, 'iron', 1); R.rect(14, 1.8, 2, 6.2, 'iron', 1); R.g.restore(); });
    const rod = m.body(P[0], P[1], ang + PI); m.hitBox(rod, L / 2, 1, L / 2, 0);
    m.draw(rod, R => { R.rect(0, -1, L, 2, 'steel', 1); R.rect(L - 2, -6, 4, 12, 'brass', 1.1); });
    m.pin(c, rod, P[0], P[1]);
    m.slide(rod, P[0], P[1], Math.cos(ang), Math.sin(ang), cyl);
    rod.z = 2; cyl.z = 1; c.z = 3;
    m.drawUnder(R => { for (const s of [-1, 1]) { R.rect(s * 13 - 3, T[1] - 2, 6, 4, 'wood', 1); R.line(s * 13, T[1] - 2, s * 13, -44, 1.6); } R.ground(-22, -44, 22, -44); });
    m.drawOver(R => { R.circle(T[0], T[1], 2.4, 'steel', 1.1); R.circle(T[0], T[1], R.lw(1.4), 'ink', .5); R.text('trunnion', T[0] + 23, T[1] + 6, { size: 10, align: 'left' }); });
    m.drive(c, 1.4);
    m.setView(-40, -46, 46, 44);
  };

  /* ================= water and wind ================= */
  S[430] = m => { // overshot wheel
    const R0 = 28, n = 16;
    const w = m.body(0, 0, 0); m.hitCircle(w, R0); m.pivot(w, 0, 0);
    m.draw(w, R => {
      R.circle(0, 0, R0, null, 1.3); R.circle(0, 0, R0 - 6, null, 1.1);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; R.line(0, 0, (R0 - 6) * Math.cos(a), (R0 - 6) * Math.sin(a), 1.8); }
      for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); R.line((R0 - 6) * c, (R0 - 6) * s, R0 * Math.cos(a + 0.12), R0 * Math.sin(a + 0.12), 1.2); }
      R.circle(0, 0, 3.5, 'iron', 1);
    });
    m.drive(w, 0.6);
    m.drawUnder(R => { R.rect(-30, R0 + 2, 26, 4, 'wood', 1); R.ground(-40, -R0 - 4, 40, -R0 - 4); });
    m.drawOver(R => {
      const a = w.body.getAngle(), g = R.g; g.fillStyle = R.colors.water;
      for (let i = 0; i < n; i++) { const t = i / n * TAU + a, c = Math.cos(t), s = Math.sin(t); const ang = mod(t, TAU); if (ang > PI / 2 - 0.1 && ang < PI * 1.35) { const x = (R0 - 3) * c, y = (R0 - 3) * s; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); } }
      g.fillRect(-28, R0 + 2.8, 24, 2.4);
      const ph = m.phase(); for (let k = 0; k < 4; k++) { const y = R0 + 1 - mod(ph * 6 + k * 3, 12); g.beginPath(); g.arc(-4, y, 1.4, 0, TAU); g.fill(); }
    });
    m.setView(-42, -36, 42, 38);
  };
  S[485] = m => { // windmill sails, front view
    const hub = m.body(0, 8, 0); m.hitCircle(hub, 30); m.pivot(hub, 0, 8, m.ground, { hidden: true });
    m.draw(hub, R => { for (let i = 0; i < 4; i++) { R.g.save(); R.g.rotate(i * PI / 2); R.rect(-1, 0, 2, 32, 'wood', 1); R.rect(1, 8, 8, 23, 'paper', 1); for (let y = 10; y < 31; y += 3.5) R.line(1, y, 9, y, 0.6); for (let x = 3; x < 9; x += 2.6) R.line(x, 8, x, 31, 0.5); R.g.restore(); } R.circle(0, 0, 3, 'iron', 1.1); });
    m.drawUnder(R => { R.poly([[-10, -34], [10, -34], [6, 2], [-6, 2]], 'wood'); R.rect(-6, 2, 12, 9, 'wood', 1.1); R.ground(-24, -34, 24, -34); });
    m.drive(hub, 0.8);
    m.setView(-44, -38, 44, 44);
  };
  S[443] = m => { // Archimedean screw, side view: helix scrolls as it turns
    const shaft = m.body(-60, -60, 0); m.pivot(shaft, -60, -60, m.ground, { hidden: true, noMount: true }); m.hitCircle(shaft, 0.5);
    m.drive(shaft, 1.6);
    const ang = deg(30), L = 90, Rr = 8;
    m.drawUnder(R => { const g = R.g; g.save(); g.fillStyle = R.colors.water; g.fillRect(-60, -40, 40, 8); g.fillRect(28, 12, 30, 6); g.restore(); R.ground(-60, -40, -18, -40); R.ground(26, 12, 60, 12); });
    m.drawOver(R => {
      const g = R.g, phi = m.phase(); g.save(); g.translate(-38, -32); g.rotate(ang);
      R.rect(0, -Rr, L, Rr * 2, 'paper', 1.2);
      // helix: visible front strands
      const p = 12; g.beginPath(); g.rect(0, -Rr, L, Rr * 2); g.save(); g.clip();
      for (let x = -p + mod(phi / TAU * p, p); x < L + p; x += p) { R.line(x, -Rr, x + p / 2, Rr, 1.4); }
      // water pockets in the lower parts of each turn
      g.fillStyle = R.colors.water; g.globalAlpha = 0.85;
      for (let x = -p + mod(phi / TAU * p, p); x < L; x += p) { g.beginPath(); g.moveTo(x + 1, -Rr); g.lineTo(x + p / 2 - 2, -Rr); g.lineTo(x + p * 0.3, -Rr + 4); g.closePath(); g.fill(); }
      g.restore(); R.rect(-6, -1.2, L + 12, 2.4, 'iron', 1); g.restore();
      const wx = -38 - 7 * Math.cos(ang), wy = -32 - 7 * Math.sin(ang); g.save(); g.translate(wx, wy); g.rotate(-phi); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * PI / 4); R.rect(4, -1, 7, 2, 'wood', 0.9); g.restore(); } R.circle(0, 0, 4.5, 'wood', 1.1); g.restore();
    });
    m.setView(-62, -46, 62, 40);
  };

  /* ================= pumps ================= */
  S[448] = m => { // lift pump: crank-free, handle swings, bucket with valve rises and falls
    const h = m.body(-14, 34, 0); m.hitBox(h, 22, 1.6, 4, 0); m.pivot(h, -14, 34);
    m.draw(h, R => R.link(44, 3, 'wood', [0, 14], null, []));
    h.body.setTransform({ x: -14 - 14, y: 34 }, 0); // pivot at x=-14, rod pin 14 along
    m.drive(h, 0.9); m.swing = [-deg(14), deg(14)];
    const rodTop = [0, 34];
    const bucket = m.body(0, 0, 0); m.hitBox(bucket, 5, 2, 0, 0); m.slide(bucket, 0, 0, 0, 1);
    const rod = m.bar({ x1: 0, y1: 34, x2: 0, y2: 0.01, w: 1.8, fill: 'steel', holes: [] });
    m.pin(h, rod, 0, 34); m.pin(rod, bucket, 0, 0.01, { hidden: true });
    m.draw(bucket, R => { R.rect(-5.4, -2, 10.8, 4, 'brass', 1.1); R.rect(-3, -1, 6, 2, 'paper', 0.8); });
    m.drawUnder(R => {
      const g = R.g; g.fillStyle = R.colors.water; g.fillRect(-5.8, -44, 11.6, 50); g.fillRect(-30, -54, 60, 8);
      R.rect(-7, -46, 14, 60, null, 1.4); R.line(-7, 14, -7, -46, 2); R.line(7, 14, 7, -46, 2); R.rect(7, 4, 14, 3, 'iron', 1);
      R.ground(-30, -54, 30, -54); R.rect(-6, -26, 12, 1.6, 'iron', 1);
    });
    m.setView(-42, -58, 40, 42);
  };
  S[466] = m => { // hydrostatic press
    const h = m.body(-50, 20, 0); m.hitBox(h, 16, 1.6, 16, 0); m.pivot(h, -50, 20);
    m.draw(h, R => R.link(34, 2.8, 'wood', [0, 8], null, []));
    m.drive(h, 0.9); m.swing = [-deg(10), deg(10)];
    const pl = m.body(-42, 6, 0); m.hitBox(pl, 2, 4, 0, 0); m.slide(pl, -42, 6, 0, 1);
    const rod = m.bar({ x1: -42, y1: 20, x2: -42, y2: 6.01, w: 1.6, fill: 'steel', holes: [] }); m.pin(h, rod, -42, 20); m.pin(rod, pl, -42, 6.01, { hidden: true });
    m.draw(pl, R => R.rect(-2.2, -8, 4.4, 8, 'steel', 1));
    const ram = m.kin(16, -8, 0, 2);
    m.draw(ram, R => { R.rect(-12, 0, 24, 22, 'steel', 1.2); R.rect(-20, 22, 40, 4, 'iron', 1.1); });
    m.script(ram, phi => ({ x: 16, y: -8 + 0.6 * (phi + 0.17) , a: 0 }));
    m.drawUnder(R => {
      const g = R.g; g.fillStyle = R.colors.water; g.fillRect(-44.4, -22, 4.8, 22); g.fillRect(-44, -22, 74, 4); g.fillRect(3.5, -22, 25, 16);
      R.rect(-45, -24, 6, 26, null, 1.4); R.rect(2.5, -24, 27, 18, null, 1.6); R.line(-45, -24, 30, -24, 1.2);
      R.rect(-24, 36, 80, 4, 'iron', 1); R.hatchRect(-24, 36, 80, 4); R.line(-20, -24, -20, 36, 2); R.line(52, -24, 52, 36, 2);
    });
    m.setView(-58, -28, 58, 42);
    m.measure('Force gain', () => 'ram area ÷ plunger area');
  };


  /* ================= batch two ================= */
  function rollingTable(f1, f2, N = 2048) { // follower angle for rolling curves: dθ2 = -r1/r2 dθ1
    const tab = new Float64Array(N + 1); let th2 = 0; tab[0] = 0;
    for (let i = 0; i < N; i++) { const t = (i + 0.5) / N * TAU; const r1 = f1(-t), r2 = f2(r1); th2 -= r1 / r2 * TAU / N; tab[i + 1] = th2; }
    const per = tab[N];
    return t => { const k = Math.floor(t / TAU), f = (t - k * TAU) / TAU * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return k * per + tab[i] * (1 - u) + tab[i + 1] * u; };
  }
  S[33] = m => { // elliptical gears pivoted at their foci
    const a = 18, e = 0.45, c = a * e, d = 2 * a;
    const rE = psi => a * (1 - e * e) / (1 - e * Math.cos(psi));
    const ell = []; for (let i = 0; i < 160; i++) { const t = i / 160 * TAU; ell.push([c + a * Math.cos(t), a * Math.sqrt(1 - e * e) * Math.sin(t)]); }
    const toothy = R => { R.poly(ell, null, 1.2); const g = R.g; g.save(); R.path(ell); g.clip(); g.restore(); };
    const drv = m.body(-a, 0, 0); m.hitCircle(drv, a * 0.8, c, 0); m.pivot(drv, -a, 0);
    const fol = m.kin(a, 0, 0, 1);
    const drawE = fill => R => { R.poly(ell, fill, 1.2); const g = R.g; g.save(); g.setLineDash([R.lw(1.5), R.lw(2.5)]); const inner = ell.map(p => [c + (p[0] - c) * 0.9, p[1] * 0.9]); R.polyline(inner.concat([inner[0]]), 'ink', 0.6); g.restore(); R.circle(0, 0, 1.6, 'paper', 1); R.circle(c, 0, 0.5, 'ink', 0.4); };
    m.draw(drv, drawE('brass')); m.draw(fol, drawE('steel'));
    const f2 = r1 => d - r1;
    const map = rollingTable(psi => rE(psi), r1 => d - r1);
    m.script(fol, phi => ({ x: a, y: 0, a: map(phi) + 0 }));
    m.addPin(fol, m.ground, a, 0); m.mount(a, 0);
    m.drive(drv, 0.9);
    m.setView(-46, -24, 50, 24);
    m.measure('Follower speed', () => 'from ' + ((1 - e) / (1 + e)).toFixed(2) + '× to ' + ((1 + e) / (1 - e)).toFixed(2) + '×');
  };
  S[505] = m => { // planet pinion between a spur wheel and an annulus; the sun is held, the arm drives the ring
    const sun = m.gear({ x: 0, y: 0, z: 20, m: 1.3, fill: 'steel', fixed: true });
    const ring = m.gear({ x: 0, y: 0, z: 56, m: 1.3, internal: true, ro: 41, fill: 'iron', noMount: true });
    const arm = m.crank({ x: 0, y: 0, r: 24.7, w: 3.4, fill: 'iron', noMount: true }); arm.z = 4;
    const pl = m.gear({ x: 24.7, y: 0, z: 18, m: 1.3, fill: 'brass', on: arm });
    m.mesh(sun, pl, 0); m.mesh(ring, pl, 0);
    m.drive(arm, 0.6);
    m.setView(-44, -44, 44, 44);
    m.measure('Ring turns per arm turn (sun held)', () => (1 + 20 / 56).toFixed(2));
  };
  S[328] = m => { // Cartwright's parallel motion: equal gears, opposed cranks, the cross-head rises and falls in a straight line
    const d = 24, z = 32, mm = d * 2 / z / 2 * 2 / 2;
    const g1 = m.gear({ x: -12, y: -20, z: 24, m: 1, fill: 'brass' });
    const g2 = m.meshGear(g1, { z: 24, fill: 'brass' }, 0);
    const r = 7, L = 30;
    const P1 = [-12 - r, -20], P2 = [12 + r, -20];
    const yh = -20 + Math.sqrt(L * L - (r + 12 - 6) ** 2);
    const head = m.slider({ x: 0, y: yh, a: PI / 2, w: 6, h: 18, travel: 16, fill: 'iron', guides: false });
    const H1 = [-6, yh], H2 = [6, yh];
    const rod1 = m.bar({ x1: P1[0], y1: P1[1], x2: H1[0], y2: H1[1], w: 2.6 }), rod2 = m.bar({ x1: P2[0], y1: P2[1], x2: H2[0], y2: H2[1], w: 2.6 });
    m.pin(g1, rod1, P1[0], P1[1]); m.pin(g2, rod2, P2[0], P2[1]); m.pin(head, rod1, H1[0], H1[1]); m.pin(head, rod2, H2[0], H2[1]);
    rod1.z = rod2.z = 3; head.z = 2;
    m.drawUnder(R => { R.rect(-1.5, yh, 3, 40, 'steel', 1); R.dash(0, -50, 0, 50); R.rect(-8, yh + 36, 16, 14, 'iron', 1.1); });
    m.draw(head, R => R.rect(-9, -3, 18, 6, 'iron', 1.1));
    m.drive(g1, 1.2);
    m.setView(-40, -40, 40, 52);
  };
  S[339] = m => { // Scott Russell straight line: one end slides, the far end moves in a straight line
    const L = 26;
    const crank = m.crank({ x: 0, y: 0, r: L, w: 3.2, fill: 'iron' });
    const bar = m.bar({ x1: 2 * L, y1: 0, x2: -0.01, y2: 0, w: 3, fill: 'brass', holes: [0, L, 2 * L] });
    m.pin(crank, bar, L, 0);
    const sl = m.slider({ x: 2 * L, y: 0, w: 7, h: 5, travel: 56, fill: 'steel' });
    m.pin(bar, sl, 2 * L, 0);
    m.trail(bar, 2 * L, 0, { max: 400 });
    bar.z = 3;
    m.drive(crank, 0.7); m.swing = [-deg(70), deg(70)];
    m.drawUnder(R => R.dash(0, -54, 0, 54));
    m.setView(-30, -54, 60, 54);
  };
  S[230] = m => { // two shafts coupled by two pairs of rods set at right angles, so one pair is always past its dead point
    const A = [-26, 0], B = [26, 0], r = 9;
    const mk = (X, fill) => { const d = m.body(X[0], X[1], 0); m.hitCircle(d, 13); m.pivot(d, X[0], X[1]); m.draw(d, R => { R.circle(0, 0, 13, fill, 1.2); R.circle(0, 0, 3, 'steel', 1); R.line(0, 0, r, 0, 2.2); R.line(0, 0, 0, r, 2.2); }); return d; };
    const da = mk(A, 'iron'), db = mk(B, 'iron');
    const r1 = m.bar({ x1: A[0] + r, y1: A[1], x2: B[0] + r, y2: B[1], w: 2.8, fill: 'steel' });
    const r2 = m.bar({ x1: A[0], y1: A[1] + r, x2: B[0], y2: B[1] + r, w: 2.8, fill: 'brass' });
    m.pin(da, r1, A[0] + r, A[1]); m.pin(db, r1, B[0] + r, B[1]); m.pin(da, r2, A[0], A[1] + r); m.pin(db, r2, B[0], B[1] + r);
    r1.z = r2.z = 3;
    m.drive(da, 1.2);
    m.setView(-44, -24, 44, 24);
  };
  S[102] = m => { // screw turning in a fixed bearing moves the nut along
    const sh = m.body(-70, -60, 0); m.pivot(sh, -70, -60, m.ground, { hidden: true, noMount: true }); m.hitCircle(sh, .5);
    m.drive(sh, 2.4); m.swing = [-9, 9];
    const pitch = 4;
    m.drawUnder(R => { R.rect(-50, -14, 6, 28, 'iron', 1.1); R.hatchRect(-50, -18, 60, 4); R.ground(-50, -14, 52, -14); });
    m.drawOver(R => {
      const phi = m.phase(), g = R.g, x0 = -54, x1 = 48;
      R.rect(x0, -5, x1 - x0, 10, 'steel', 1.1); g.save(); g.beginPath(); g.rect(x0, -5, x1 - x0, 10); g.clip();
      for (let x = x0 - pitch + mod(phi / TAU * pitch, pitch); x < x1 + pitch; x += pitch) R.line(x - 1, -5, x + 1, 5, 0.9);
      g.restore(); R.rect(-60, -3, 6, 6, 'iron', 1); R.line(-60, 0, -60, 12, 2.4); R.circle(-60, 12, 1.6, 'paper', 1.1);
      const nx = phi / TAU * pitch * 1.0 + 2; R.rect(nx - 6, -8, 12, 16, 'brass', 1.2); R.rect(nx - 6, -12, 12, 4, 'brass', 1); R.hatchRect(nx - 6, -12, 12, 4, 1.2);
    });
    m.setView(-66, -22, 56, 22);
    m.measure('Nut travel per turn', () => 'one pitch');
  };
  S[134] = m => { // drum and rope: the rope leaves the left of the drum, so turning anticlockwise lets the weight down
    const r = 10, y0 = -8;
    const dr = m.kin(0, 18, 0, 1);
    m.draw(dr, R => { R.circle(0, 0, r, 'wood', 1.2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; R.line(9 * Math.cos(a), 9 * Math.sin(a), 10 * Math.cos(a), 10 * Math.sin(a), 1); } R.arm(16, 2.4, 'iron'); R.circle(0, 0, 1.4, 'paper', 1); });
    m.addPin(dr, m.ground, 0, 18); m.script(dr, ph => ({ x: 0, y: 18, a: ph }));
    m.baseSpeed = 0.8; m.swing = [-1.6, 1.6];
    const yOf = ph => y0 - r * ph;
    m.drawUnder(R => { R.rect(-17, -40, 4, 60, 'wood', 1); R.rect(13, -40, 4, 60, 'wood', 1); R.ground(-24, -40, 24, -40); });
    m.drawOver(R => { const y = yOf(m.phase()); R.rope([[-r, 18], [-r, y]]); R.weight(-r, y, 10, 8); });
    m.rel('rope moves with the drum surface', mm => mm.phase(), mm => yOf(mm.phase()), -r);
    m.setView(-40, -40, 40, 36);
  };
  S[141] = m => { // band saw: two pulleys, the straight run is the saw blade
    const a = m.pulley({ x: 0, y: -22, r: 13 }), b = m.pulley({ x: 0, y: 26, r: 13 });
    m.drive(a, 1.6); m.belt(a, b, { thick: 0.7 });
    m.drawUnder(R => { R.rect(-30, -4, 46, 3, 'wood', 1); R.hatchRect(-30, -4, 46, 3, 1.3); R.rect(16, -40, 4, 80, 'iron', 1); R.ground(-30, -42, 26, -42); });
    m.drawOver(R => { const g = R.g, ph = a.body.getAngle() * 13; g.save(); for (let y = -9 - mod(ph, 2.2) + 2.2; y < 13; y += 2.2) R.path([[-13.4, y], [-14.6, y + 0.6], [-13.4, y + 1.2]], false), R.fillStroke(null, 0.6); g.restore(); });
    m.setView(-40, -44, 34, 44);
  };
  const MechKit_rot = (p, a) => window.MechKit.rot(p, a);
  S[85] = m => { // stamp: wipers on the turning shaft lift the tappet B on the side of the stamp's rod; when a wiper's tip passes,
    // the stamp drops by its own weight. Each wiper is an involute, so it lifts the flat tappet at a steady rate.
    const rb = 6, H = 14, dth = H / rb, C = [-6 - rb, -4], w = 1.1, gfall = 420, th0 = 0.4;
    const lift = th => { const u = mod(th - th0, PI); if (u < dth) return rb * u; const tf = (u - dth) / w; return Math.max(0, H - 0.5 * gfall * tf * tf); };
    const prof = []; for (let i = 0; i <= 24; i++) { const th = th0 + dth * i / 24, L = rb * (th - th0); prof.push(MechKit_rot([rb, L], -th)); }
    const tip = prof[prof.length - 1], wiper = [[0, 0]].concat(prof, [[tip[0] * 0.55 - 1, tip[1] * 0.55 + 1.5]]);
    const cam = m.kin(C[0], C[1], 0, 1); cam.label = 'wiper shaft';
    m.draw(cam, R => { for (const k of [0, 1]) { R.g.save(); R.g.rotate(k * PI); R.poly(wiper, 'iron', 1.1); R.g.restore(); } R.circle(0, 0, rb, 'iron', 1.1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.addPin(cam, m.ground, C[0], C[1]); m.mount(C[0], C[1]);
    m.script(cam, th => ({ x: C[0], y: C[1], a: th }));
    m.baseSpeed = w;
    const stamp = m.kin(0, 0, 0, 2); stamp.label = 'stamp';
    // tappet underside at y = C[1] + lift; the rod's foot (the stamp head) rests on the die at y = -38 when the lift is 0
    m.draw(stamp, R => { R.rect(-1.8, -34, 3.6, 62, 'wood', 1.1); R.rect(-5, -42, 10, 8, 'iron', 1.1); R.rect(-9.5, C[1], 9.5, 3.4, 'steel', 1.1); R.text('B', -12, C[1] + 6, { size: 11 }); });
    m.script(stamp, th => ({ x: 0, y: lift(th), a: 0 }));
    m.drawUnder(R => { R.rect(-8, -50, 16, 8, 'iron', 1); R.hatchRect(-8, -50, 16, 8); for (const sg of [-1, 1]) { R.guide(sg * 2.4, 18, sg * 2.4, 30, sg); R.guide(sg * 2.4, -30, sg * 2.4, -22, sg); } });
    m.touch('wiper and tappet stay in contact while lifting', mm => { const th = mm.phase(), u = mod(th - th0, PI); return u < dth ? 0 : 0; });
    m.setView(-40, -52, 24, 34);
  };
  S[124] = m => { // fiddle drill: bow strokes turn the spindle one way then the other
    const sp = m.pulley({ x: 0, y: 0, r: 4, spokes: 0, fill: 'wood' }); m.drive(sp, 3); m.swing = [-7, 7];
    m.drawUnder(R => { R.rect(-1.2, -34, 2.4, 30, 'steel', 1); R.poly([[-1.2, -34], [1.2, -34], [0, -38]], 'steel'); R.rect(-3, 4, 6, 18, 'wood', 1); R.circle(0, 24, 5, 'wood', 1.1); R.hatchRect(-30, -46, 60, 8, 1.6); R.line(-30, -38, 30, -38, 1.2); });
    m.drawOver(R => { const x = m.phase() * 4; R.line(x - 40, 2, x + 26, 2, 1.6); R.line(x - 40, 2, x - 40, 10, 1.2); R.line(x + 26, 2, x + 26, 10, 1.2); R.g.beginPath(); R.g.moveTo(x - 40, 10); R.g.quadraticCurveTo(x - 7, 20, x + 26, 10); R.g.strokeStyle = R.colors.ink; R.g.lineWidth = R.lw(3); R.g.stroke(); });
    m.setView(-60, -48, 60, 34);
  };
  S[129] = m => { // Chinese windlass: the rope pays off the large part of the drum as it winds on to the small part, so the pulley in
    // the bight rises by half the difference of the circumferences per turn. Here the crank turns anticlockwise: the load falls.
    const r1 = 9, r2 = 6, rq = (r1 + r2) / 2, xq = (r2 - r1) / 2, y0 = -10;
    const dr = m.kin(0, 20, 0, 1);
    m.draw(dr, R => { R.circle(0, 0, r1, 'wood', 1.2); R.circle(0, 0, r2, 'wood', 1); R.line(0, r2 * 0.4, 0, r1 - 0.8, 1.2); R.arm(17, 2.4, 'iron'); });
    m.addPin(dr, m.ground, 0, 20); m.script(dr, ph => ({ x: 0, y: 20, a: ph }));
    m.baseSpeed = 1; m.swing = [-5, 5];
    const yOf = ph => y0 - ph * (r1 - r2) / 2;
    m.drawOver(R => { const ph = m.phase(), y = yOf(ph); R.rope([[-r1, 20], [-r1, y]]); R.rope([[r2, 20], [r2, y]]);
      const g = R.g; g.save(); g.translate(xq, y); g.rotate(ph); R.pulley(rq - 0.6, 'iron', 0); g.restore(); R.circle(xq, y, rq, null, 1.2); R.line(xq, y, xq, y - rq - 3, 2); R.weight(xq, y - rq - 3, 10, 8); });
    m.drawUnder(R => { R.rect(-15, 12, 3, 30, 'wood', 1); R.rect(12, 12, 3, 30, 'wood', 1); R.ground(-20, 42, 20, 42); });
    m.rel('load moves half the difference of the two radii', mm => mm.phase(), mm => yOf(mm.phase()), -(r1 - r2) / 2);
    m.setView(-34, -44, 34, 44);
    m.measure('Rise per turn', () => 'π × (D − d) ÷ 2');
  };
  function waterWheel(m, kind) {
    const R0 = 28, n = kind === 'paddle' ? 10 : 16;
    const w = m.body(0, 0, 0); m.hitCircle(w, R0); m.pivot(w, 0, 0);
    m.draw(w, R => {
      R.circle(0, 0, R0 - 6, null, 1.1); if (kind !== 'paddle' && kind !== 'under') R.circle(0, 0, R0, null, 1.3);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; R.line(0, 0, (R0 - 6) * Math.cos(a), (R0 - 6) * Math.sin(a), 1.8); }
      for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); if (kind === 'under' || kind === 'paddle') { R.g.save(); R.g.rotate(a); R.rect(R0 - 8, -1, 12, 2, 'wood', 1); R.g.restore(); } else R.line((R0 - 6) * c, (R0 - 6) * s, R0 * Math.cos(a + 0.12), R0 * Math.sin(a + 0.12), 1.2); }
      R.circle(0, 0, 3.5, 'iron', 1);
    });
    m.drive(w, kind === 'paddle' ? -0.8 : 0.6);
    const g0 = R => R.g.fillStyle = R.colors.water;
    m.drawUnder(R => {
      if (kind === 'under') { g0(R); R.g.fillRect(-46, -40, 92, 12); R.ground(-46, -40, 46, -40); }
      if (kind === 'breast') { R.poly([[-46, -40], [-46, 2], [-34, 2], [-30.5, -8], [-26, -18], [-18, -26], [-8, -31], [8, -31], [8, -40]], 'paper'); R.hatchPoly([[-46, -40], [-46, 2], [-34, 2], [-30.5, -8], [-26, -18], [-18, -26], [-8, -31], [8, -31], [8, -40]], 1.6); g0(R); R.g.fillRect(-46, 2, 12, 5); }
      if (kind === 'paddle') { g0(R); R.g.globalAlpha = 0.85; R.g.fillRect(-46, -40, 92, 20); R.g.globalAlpha = 1; }
    });
    if (kind === 'breast') m.drawOver(R => { const a = w.body.getAngle(); R.g.fillStyle = R.colors.water; for (let i = 0; i < n; i++) { const t = mod(i / n * TAU + a, TAU); if (t > PI * 0.95 && t < PI * 1.45) { R.g.beginPath(); R.g.arc((R0 - 3) * Math.cos(t), (R0 - 3) * Math.sin(t), 2.2, 0, TAU); R.g.fill(); } } });
    if (kind === 'paddle') m.drawOver(R => { const ph = m.phase(); R.g.fillStyle = R.colors.paper; for (let k = 0; k < 6; k++) { const x = 46 - mod(-ph * 10 + k * 16, 92); R.g.beginPath(); R.g.arc(x, -21, 1.2, 0, TAU); R.g.fill(); } });
    m.setView(-46, -42, 46, 36);
  }
  S[431] = m => waterWheel(m, 'under');
  S[432] = m => waterWheel(m, 'breast');
  S[487] = m => waterWheel(m, 'paddle');
  S[438] = m => { // Barker's mill: reaction jets spin the arms
    const r = m.body(0, 0, 0); m.hitBox(r, 26, 3); m.pivot(r, 0, -40, m.ground, { hidden: true, noMount: true });
    m.drive(r, 1.6);
    m.drawUnder(R => { R.g.fillStyle = R.colors.water; R.g.fillRect(-4, 8, 8, 34); R.rect(-5, 0, 10, 42, null, 1.3); R.rect(-12, 40, 24, 3, 'iron', 1); R.circle(0, 0, 4, 'iron', 1.1); });
    m.drawOver(R => {
      const phi = m.phase(), c = Math.cos(phi); // seen from the side: arms foreshortened
      const L = 26 * c, g = R.g;
      R.rect(Math.min(0, L) - 0, -2, Math.abs(L), 4, 'steel', 1); R.rect(Math.min(0, -L), -2, Math.abs(L), 4, 'steel', 1);
      g.fillStyle = R.colors.water;
      for (const s of [1, -1]) { const x = s * L, sn = Math.sin(phi) * s; g.globalAlpha = 0.5 + 0.5 * Math.abs(sn); g.beginPath(); g.ellipse(x, -2 - 4, 1.4, 4, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1; R.text('jets react against the water they throw out', 0, -24, { size: 10 });
    });
    m.setView(-40, -30, 40, 46);
  };
  S[474] = m => { // aeolipile: the ball turns on the two side pivots, a horizontal axis across the page; the bent arms on its top and
    // bottom jet steam tangentially, so in this view they swing up and down through the page
    m.baseSpeed = 2;
    m.drawUnder(R => { R.rect(-22, -30, 44, 14, 'iron', 1.2); R.rect(-20, -16, 3, 22, 'iron', 1); R.rect(17, -16, 3, 22, 'iron', 1); R.line(-17, 6, -12, 6, 2.4); R.line(17, 6, 12, 6, 2.4); });
    m.drawOver(R => { const phi = m.phase(), g = R.g;
      const arm = (a, front) => { const c = Math.cos(a), sn = Math.sin(a), y1 = 6 + 12 * c, y2 = 6 + 17 * c, yt = y2 - 4 * sn; // radial stub, then the nozzle bent along the turning direction
        if ((sn > 0) !== front) return; R.line(0, y1, 0, y2, 2.4); R.line(0, y2, 0, yt, 2.4);
        g.save(); g.globalAlpha = 0.35; g.fillStyle = R.colors.faint; g.beginPath(); g.ellipse(0, yt - 3 * sn, 2.2, 2.6 + 2 * Math.abs(sn), 0, 0, TAU); g.fill(); g.restore(); };
      for (const k of [0, PI]) arm(phi + k, false);
      R.circle(0, 6, 12, 'brass', 1.2); R.dash(-14, 6, 14, 6);
      for (let i = 0; i < 6; i++) { const a = phi + i * PI / 3, y = 6 + 12 * Math.cos(a); if (Math.sin(a) > 0) R.line(-Math.sqrt(Math.max(0, 144 - (y - 6) ** 2)), y, Math.sqrt(Math.max(0, 144 - (y - 6) ** 2)), y, 0.5); }
      for (const k of [0, PI]) arm(phi + k, true);
    });
    m.setView(-34, -34, 34, 32);
  };
  S[457] = m => { // well sweep: counterweighted lever
    const lever = m.bar({ x1: -40, y1: 8, x2: 40, y2: 8, w: 3, fill: 'wood', holes: [] });
    m.pivot(lever, 0, 8, m.ground, { mount: 'down' });
    m.drive(lever, 0.6); m.swing = [-deg(18), deg(18)];
    m.drawOver(R => { const a = lever.body.getAngle(), L = 40, cx = -L * Math.cos(a) + 0, cy = 8 - L * Math.sin(a), bx = L * Math.cos(a), by = 8 + L * Math.sin(a);
      R.weight(cx, cy, 10, 10); R.rope([[bx, by], [bx, by - 30]]); R.poly([[bx - 4, by - 30], [bx + 4, by - 30], [bx + 3, by - 38], [bx - 3, by - 38]], 'wood'); });
    m.drawUnder(R => { R.rect(-3, -40, 6, 46, 'wood', 1); R.rect(26, -46, 4, 14, 'iron', 1); R.rect(50, -46, 4, 14, 'iron', 1); R.g.fillStyle = R.colors.water; R.g.fillRect(30, -46, 20, 6); R.ground(-50, -46, 60, -46); });
    m.setView(-54, -50, 62, 44);
  };
  S[363] = m => { const b = m.bar({ x1: -40, y1: 0, x2: 40, y2: 0, w: 3, fill: 'wood', holes: [] }); m.pivot(b, 0, 0); m.drive(b, 0.7); m.swing = [-deg(12), deg(12)]; m.draw(b, R => { R.weight(4, 1.5, 8, -8); R.weight(76, 1.5, 8, -8); }); m.setView(-50, -18, 50, 18); };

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

  S[3] = m => { // a belt from a pulley in face view to a drum on a shaft at right angles, over two guide pulleys side by side,
    // one for each leaf. The leaves move opposite ways, so the guides turn opposite ways.
    const B = [22, 18], rB = 12, G1 = [-14, 24], G2 = [-11.5, 26], rg = 5, D = [-15.5, -28], rd = 8;
    m.baseSpeed = 1.2;
    const front = (() => { const [T1, T2] = tangentLine(B, rB, G1, rg), a0 = Math.atan2(T2[1] - G1[1], T2[0] - G1[0]); return [T1].concat(arcPts(G1[0], G1[1], rg, a0, PI, 10), [[G1[0] - rg, D[1]]]); })();
    const rear = (() => { const [U1, U2] = tangentLine(G2, -rg, B, rB), a1 = Math.atan2(U1[1] - G2[1], U1[0] - G2[0]); return [[G2[0] - rg, D[1] + rd]].concat(arcPts(G2[0], G2[1], rg, PI, a1, 10), [U2]); })();
    m.drawOver(R => { const ph = m.phase(), sv = ph * rB;
      R.line(G1[0], G1[1], G1[0], 36, 1.4); R.line(G2[0], G2[1], G2[0], 36, 1.4); R.ground(-24, 36, -2, 36);
      band(R, rear, sv); pulleyAt(R, G2[0], G2[1], rg, -sv / rg, 'steel', 0);
      drumSide(R, D[0], D[1], 18, 2 * rd, -sv / rd, { r: rd });
      pulleyAt(R, B[0], B[1], rB, ph, 'iron', 4);
      band(R, front, sv); pulleyAt(R, G1[0], G1[1], rg, sv / rg, 'steel', 0);
      R.text('two guide pulleys, one behind the other', 0, -44, { size: 10.5 }); });
    m.rel('drum surface keeps pace with the belt', mm => mm.phase() * rB, mm => mm.phase() * rB, 1);
    m.setView(-40, -48, 40, 38);
  };
  S[4] = m => { // crossed belt from a pulley in face view to a drum on an upright shaft, over two guide pulleys
    const T = [0, 30], rT = 9, GL = [-24, -12], GR = [24, -12], rg = 5, Dy = -17;
    m.baseSpeed = 1.2;
    const loop = loopPath([{ c: T, r: rT, s: 1 }, { c: GR, r: rg, s: -1 }, { c: GL, r: rg, s: -1 }]);
    const pts = loop.pts.concat([loop.pts[0]]);
    m.drawOver(R => { const ph = m.phase(), sv = ph * rT;
      band(R, pts, sv);
      drumSide(R, 0, Dy, 9, 7, sv / 3.5, { vertical: true, r: 3.5 }); R.rect(-1, Dy - 15, 2, 10, 'steel', 0.9);
      pulleyAt(R, T[0], T[1], rT, ph, 'iron', 4); R.line(T[0], T[1], T[0], 42, 1.4);
      pulleyAt(R, GL[0], GL[1], rg, -sv / rg, 'steel', 0); pulleyAt(R, GR[0], GR[1], rg, -sv / rg, 'steel', 0); });
    m.setView(-36, -34, 36, 42);
  };
  S[6] = m => { // a segment rocked by a lever drives two pulleys back and forth through crossed belts
    const seg = m.body(0, 24, 0); m.hitCircle(seg, 14); m.pivot(seg, 0, 24, m.ground, { noMount: true });
    m.draw(seg, R => { const g = R.g; g.beginPath(); g.arc(0, 0, 14, PI, TAU); g.closePath(); R.fillStroke('wood', 1.1); for (const a of [PI * 1.25, PI * 1.5, PI * 1.75]) R.line(0, 0, 12 * Math.cos(a), 12 * Math.sin(a), 1.6); R.rect(-30, -1.6, 60, 3.2, 'iron', 1.1); R.circle(-30, 0, 2.6, 'iron', 1); R.circle(30, 0, 2.6, 'iron', 1); R.circle(0, 0, 4, 'iron', 1); });
    const L = m.pulley({ x: -18, y: -16, r: 8, spokes: 4 }), Rr = m.pulley({ x: 18, y: -16, r: 8, spokes: 4 });
    m.gearJoint(seg, seg.pivotJ, L, L.pivotJ, 8 / 14); m.gearJoint(seg, seg.pivotJ, Rr, Rr.pivotJ, 8 / 14);
    m.drive(seg, 0.9); m.swing = [-0.5, 0.5];
    m.drawUnder(R => { const tr = seg.body.getAngle() * 14, a = seg.body.getAngle();
      const pL = [14 * Math.cos(PI + 0.25 + a), 24 + 14 * Math.sin(PI + 0.25 + a)], pR = [14 * Math.cos(-0.25 + a), 24 + 14 * Math.sin(-0.25 + a)];
      band(R, [pL, [18 + 7.6, -13.6]], tr); band(R, [pR, [-18 - 7.6, -13.6]], -tr); band(R, [[-18, -24.2], [18, -24.2]], tr); });
    m.setView(-38, -30, 38, 34);
  };
  S[7] = m => { // shifting the belt engages, frees or reverses the upright shaft C through bevel gears A and B.
    // Left pulley: fast on the hollow shaft b with B. Middle: loose. Right: fast on the inner shaft a, which carries A at the far end.
    // A and B both mesh with C all the time, so whichever is driven, the other runs backwards.
    const y0 = -8, ap = [-24, y0], half = PI / 4, Li = 6, Lo = 14, z = 20, D = 3.2, w = 1;
    m.baseSpeed = 1.6;
    const mode = t => [1, 0, -1, 0][Math.floor(mod(t / D, 4))]; // 1: belt on the left pulley, 0: loose pulley, -1: right pulley
    const gam = t => { const c = Math.floor(t / D), f = t - c * D, k = mod(c, 4); // the upright shaft's angle (one cycle nets to zero)
      return k === 0 ? -w * f : k === 1 ? -w * D : k === 2 ? -w * D + w * f : 0; };
    const runOf = t => w * t; // the belt never stops; only the pulley it is on turns with it
    const loose = t => { const c = Math.floor(t / D), f = t - c * D, k = mod(c, 4); return w * D * (Math.floor(c / 2) + (k % 2 === 1 ? 0 : 0)) + (k % 2 === 1 ? w * f : 0); };
    m.drawUnder(R => { R.rect(-40, y0 - 0.9, 92, 1.8, 'steel', 0.9); R.rect(-18, y0 - 1.8, 38, 3.6, 'steel', 1); // inner shaft a, hollow shaft b
      R.rect(-38, y0 - 6, 3, 12, 'iron', 1); R.hatchRect(-38, y0 - 6, 3, 12, 1.2); R.rect(46, y0 - 6, 3, 12, 'iron', 1); R.hatchRect(46, y0 - 6, 3, 12, 1.2); });
    m.drawOver(R => {
      const t = m.phase(), k = mode(t), g = gam(t), rot = -g; // A and B: same parameter = opposite turning about the shaft
      // upright shaft C first, then the three bevels sharing their apex on the shaft line
      R.rect(ap[0] - 1.2, ap[1] + Lo * 0.7, 2.4, 40 - Lo * 0.7, 'steel', 1);
      const G = R.g; G.save(); G.translate(ap[0], ap[1]);
      bevelElev(R, [0, 1], half, Li, Lo, z, g, 'brass');
      bevelElev(R, [-1, 0], half, Li, Lo, z, rot + PI / z, 'brass');
      bevelElev(R, [1, 0], half, Li, Lo, z, rot + PI / z, 'brass');
      G.restore();
      // pulleys seen edge on; positive turning about the shaft line moves their near faces down
      const angB = rot, angA = -rot;
      drumSide(R, 12, y0, 10, 14, -angB, { r: 7, shaft: false }); drumSide(R, 24, y0, 10, 14, -loose(t), { r: 7, shaft: false, fill: 'steel' }); drumSide(R, 36, y0, 10, 14, -angA, { r: 7, shaft: false });
      // the driving drum above, wide enough for all three, and the belt on the chosen pulley
      drumSide(R, 24, 34, 36, 12, -runOf(t), { r: 6, shaft: false }); R.rect(4, 33, 2, 2, 'steel', 1); R.rect(42, 33, 4, 2, 'steel', 1);
      const bx = k === 1 ? 12 : k === 0 ? 24 : 36; R.rect(bx - 3, y0 + 7, 6, 34 - 6 - (y0 + 7), 'band', 1);
      const gg = R.g; gg.save(); gg.setLineDash([R.lw(2), R.lw(7)]); gg.lineDashOffset = runOf(t) * 7; R.line(bx, y0 + 7, bx, 28, 0.8, 'paper'); gg.restore();
      R.text('A', -36, y0 + 9, { size: 11 }); R.text('B', -12, y0 + 9, { size: 11 }); R.text('C', -19, y0 + 18, { size: 11 }); R.text('a', 44, y0 - 5, { size: 10 }); R.text('b', 2, y0 - 6, { size: 10 });
      R.text(k === 0 ? 'belt on the loose pulley: C stands' : k === 1 ? 'belt on the left pulley: B drives, C turns one way' : 'belt on the right pulley: A drives, C turns back', 6, -30, { size: 10.5 });
    });
    m.setView(-42, -36, 50, 42);
    m.measure('Upright shaft C', () => ['stands', 'turns one way', 'stands', 'turns back'][Math.floor(mod(m.phase() / D, 4))]);
  };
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
  S[9] = m => cones(m, 'straight');
  S[10] = m => cones(m, 'curve');
  S[11] = m => { // belt to a shaft at right angles without guide pulleys: the belt runs off each pulley in its plane
    const low = m.pulley({ x: 0, y: -16, r: 9, spokes: 4 });
    m.drive(low, 1.2);
    m.drawUnder(R => { const tr = low.body.getAngle() * 9; band(R, [[-9, -16], [-3, 24]], tr); band(R, [[9, -16], [5, 18]], -tr); });
    m.drawOver(R => drumSide(R, 0, 24, 14, 12, low.body.getAngle() * 9 / 6, { r: 6 }));
    m.setView(-30, -30, 30, 36);
  };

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
      if (spec.ceiling) for (const c of [].concat(spec.ceilings || [spec.ceiling])) R.ground(c[1], c[2] + 2.2, c[0], c[2] + 2.2);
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
    const ma = -1 / rate[E[spec.load].grp];
    m.measure('Hand travel per unit of load travel', () => Number.isInteger(Math.round(ma * 100) / 100) ? String(Math.round(ma)) : ma.toFixed(2));
    m.baseSpeed = 1.1;
    m.setView(...spec.view);
  }
  const CEIL = 40;
  // 14: blocks and tackle, three sheaves in each block (shown side by side)
  S[14] = m => ropes(m, { ceiling: [-14, 14, CEIL], amp: 24, load: 'b2', view: [-24, -46, 24, 44],
    el: { t1: { x: -6, y: 30, r: 2.6, fixed: true, hook: CEIL }, t2: { x: 0, y: 30, r: 2.6, fixed: true }, t3: { x: 6, y: 30, r: 2.6, fixed: true },
      b1: { x: -6, y: -8, r: 2.6, grp: 'L' }, b2: { x: 0, y: -8, r: 2.6, grp: 'L', hangLoad: true, weight: [12, 9] }, b3: { x: 6, y: -8, r: 2.6, grp: 'L' },
      a: { x: -8.6, y: 30, fixed: true }, h: { x: 8.6, y: -18, hand: true } },
    ropes: [['a', 'b1:l', 't1:l', 'b2:l', 't2:l', 'b3:l', 't3:l', 'h']] });
  // 15: White's pulleys: each block is one solid piece with grooves of radius 2, 4, 6 (top) and 1, 3, 5 (bottom), in proportion
  // to the speeds of the strands, so every groove of a block turns at the same rate and nothing slips
  S[15] = m => { const u = 1.4, top = 30, bot = -6;
    ropes(m, { ceiling: [-14, 14, CEIL], amp: 12, load: 'b1', view: [-26, -40, 24, 44],
      el: { t3: { x: 0, y: top, r: 6 * u, fixed: true, hook: CEIL }, t2: { x: 0, y: top, r: 4 * u, fixed: true }, t1: { x: 0, y: top, r: 2 * u, fixed: true },
        b3: { x: 0, y: bot, r: 5 * u, grp: 'L' }, b2: { x: 0, y: bot, r: 3 * u, grp: 'L' }, b1: { x: 0, y: bot, r: 1 * u, grp: 'L', hangLoad: true, weight: [12, 8] },
        k: { x: -u, y: top, fixed: true }, h: { x: -6 * u - 6, y: -20, hand: true } },
      ropes: [['k', 'b1:l', 't1:r', 'b2:l', 't2:r', 'b3:l', 't3:r', 'h']] });
  };
  // 16: Spanish barton. Rope 1: hook, under C, over A, down to B's hook. Rope 2: from C, over B, to the hand
  S[16] = m => ropes(m, { ceiling: [-18, 18, CEIL], load: 'C', view: [-26, -36, 26, 44],
    el: { k: { x: -9, y: CEIL, fixed: true }, A: { x: 2, y: 30, r: 4.5, fixed: true, hook: CEIL }, B: { x: 10, y: 16, r: 4.5 }, C: { x: -4.5, y: -2, r: 4.5, hangLoad: true, weight: [12, 9] }, h: { x: 14.5, y: -14, hand: true } },
    ropes: [['k', 'C:l', 'A:l', 'B'], ['C', 'B:l', 'h']] });
  S[17] = m => ropes(m, { ceiling: [-18, 18, CEIL], load: 'C', view: [-26, -36, 26, 44],
    el: { k: { x: -12, y: CEIL, fixed: true }, A: { x: 1, y: 31, r: 4.5, fixed: true, hook: CEIL }, B: { x: 12, y: 14, r: 4.5 }, C: { x: -7.5, y: -4, r: 4.5, hangLoad: true, weight: [13, 9] }, h: { x: 16.5, y: -12, hand: true } },
    ropes: [['k', 'C:l', 'A:l', 'B'], ['C', 'B:l', 'h']] });
  // 18: two fixed pulleys and one movable
  S[18] = m => ropes(m, { ceiling: [-16, 16, CEIL], load: 'C', view: [-24, -36, 24, 44],
    el: { A: { x: 0, y: 31, r: 4.5, fixed: true, hook: CEIL }, B: { x: 0, y: 21, r: 3.6, fixed: true }, C: { x: 0, y: -4, r: 4.5, hangLoad: true, weight: [10, 8] }, h: { x: -12, y: 12, hand: true } },
    ropes: [['h', 'A:l', 'C:r', 'B:l', 'C']], over: (R, t, Y) => R.line(0, 26.5, 0, 24.6, 2) });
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
  S[20] = thirdSystem(3, false);
  S[21] = thirdSystem(2, false);
  S[19] = thirdSystem(3, true);
  // 22: each movable pulley hangs in its own cord from the ceiling, so each one doubles the effect (2 x 2 x 2 = 8)
  S[22] = m => ropes(m, { ceilings: [[-16, 2, CEIL], [6, 18, CEIL]], ceiling: true, load: 'P3', view: [-26, -40, 26, 44], amp: 18,
    el: { A: { x: 12, y: 30, r: 4.5, fixed: true, hook: CEIL }, P1: { x: 4, y: 16, r: 4.5 }, P2: { x: -2, y: 4, r: 4.5 }, P3: { x: -8, y: -8, r: 4.5, hangLoad: true, weight: [12, 8] },
      k1: { x: -0.5, y: CEIL, fixed: true }, k2: { x: -6.5, y: CEIL, fixed: true }, k3: { x: -12.5, y: CEIL, fixed: true }, h: { x: 16.5, y: -16, hand: true } },
    ropes: [['k1', 'P1:l', 'A:l', 'h'], ['k2', 'P2:l', 'P1'], ['k3', 'P3:l', 'P2']] });

  /* ================= batch four: 23–45 ================= */
  // a toothed outline drawn as a thick dashed stroke, so any pitch curve becomes a gear
  function toothed(R, pts, fill, pitch = 2.6) {
    const g = R.g; R.poly(pts, fill, 1.1);
    g.save(); R.path(pts); g.setLineDash([pitch * 0.5, pitch * 0.5]); g.strokeStyle = R.colors.ink; g.lineWidth = 2.4; g.stroke();
    g.setLineDash([pitch * 0.5 - R.lw(2), pitch * 0.5 + R.lw(2)]); g.lineDashOffset = -R.lw(1); g.strokeStyle = R.colors[fill] || fill; g.lineWidth = 2.4 - R.lw(2.2); g.stroke(); g.restore();
  }
  S[23] = m => { // the lower pulley D is raised and lowered; tension pulley A, in a frame sliding in upright guides, hangs from a rope
    // over the fixed pulleys B, B to the balance weight C, and rises or falls to keep the belt tight
    const Lc = [-30, 8], rL = 9, rA = 4, xA = 6, xD = 16, rD = 6, B1 = [6, 30], B2 = [24, 30], rB = 2.5;
    const Dy = t => -20 + 7 * Math.sin(t * 0.35);
    const loopAt = (yA, dy) => loopPath([{ c: Lc, r: rL, s: 1 }, { c: [xD, dy], r: rD, s: 1 }, { c: [xA, yA], r: rA, s: 1 }]);
    const yA0 = 8, L0 = loopAt(yA0, Dy(0)).len, yC0 = 4;
    const yAof = t => { const dy = Dy(t); let lo = -6, hi = 22; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (loopAt(mid, dy).len > L0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    m.baseSpeed = 1.3;
    m.drawOver(R => { const t = m.phase(), yA = yAof(t), dy = Dy(t), sv = t * rL, lp = loopAt(yA, dy), yC = yC0 - (yA - yA0);
      R.line(xA - 6, -2, xA - 6, 22, 1.4); R.line(xA + 6, -2, xA + 6, 22, 1.4); // the guides for A's frame
      R.rect(xA - 5, yA - 5, 10, 10, null, 1.2);
      band(R, lp.pts.concat([lp.pts[0]]), sv);
      pulleyAt(R, Lc[0], Lc[1], rL, t, 'iron', 4); pulleyAt(R, xD, dy, rD, sv / rD, 'iron', 4); pulleyAt(R, xA, yA, rA, sv / rA, 'steel', 0);
      // the weight's rope: from A's frame up over B, across to B, down to C
      const rope = [[xA, yA + 5], [xA, B1[1]]].concat(arcPts(B1[0], B1[1], rB, PI, PI / 2, 6), arcPts(B2[0], B2[1], rB, PI / 2, 0, 6), [[B2[0] + rB, yC]]);
      R.rope(rope, 1); pulleyAt(R, B1[0], B1[1], rB, (yA - yA0) / rB, 'steel', 0); pulleyAt(R, B2[0], B2[1], rB, (yA - yA0) / rB, 'steel', 0);
      R.line(B1[0], B1[1], B1[0], 36, 1.2); R.line(B2[0], B2[1], B2[0], 36, 1.2); R.ground(0, 36, 30, 36);
      R.weight(B2[0] + rB, yC, 7, 6);
      R.text('A', xA - 9, yA + 3, { size: 11 }); R.text('B', B1[0] - 5, 34, { size: 10 }); R.text('B', B2[0] + 4, 34, { size: 10 }); R.text('C', B2[0] + 9, yC - 3, { size: 11 });
    });
    m.touch('belt length stays constant', mm => { const t = mm.phase(); return loopAt(yAof(t), Dy(t)).len - L0; }, 0.05);
    m.setView(-42, -32, 36, 40);
  };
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
  S[25] = m => bevelPair(m, 'bevel');
  S[26] = m => bevelPair(m, 'crown');
  S[28] = m => { // brush wheels, in elevation: the disk turns on an upright shaft; the small wheel's shaft lies along a radius,
    // so its rim rolls on the disk's face. Sliding it outward along its shaft makes it turn faster.
    const RD = 28, rw = 6, th = 3, A = 16, B = 8, c = 0.12; // the wheel's distance from the centre: A + B sin(c phi)
    const rOf = ph => A + B * Math.sin(c * ph);
    const wheelAng = ph => -(A * ph - B / c * (Math.cos(c * ph) - 1)) / rw; // integral of r/rw: rolls without slip
    m.baseSpeed = 1;
    m.drawUnder(R => { R.rect(-2, -34, 4, 32, 'steel', 1); R.rect(-6, -30, 12, 4, 'iron', 1); R.hatchRect(-6, -30, 12, 4, 1.4); // upright shaft and its bearing
      R.rect(RD + 6, 2 + rw - 4, 6, 8, 'iron', 1); R.hatchRect(RD + 6, 2 + rw - 4, 6, 8, 1.4); });
    m.drawOver(R => { const ph = m.phase(), r = rOf(ph);
      // the disk seen edge on: its near edge moves to the right as it turns anticlockwise seen from above
      drumSide(R, 0, 0, 4, 2 * RD, ph, { vertical: true, r: RD, fill: 'wood', pitch: 3.2, shaft: false });
      // the small wheel's shaft, along the radius, and the wheel on it, seen edge on; its near side moves down
      R.rect(4, 2 + rw - 1, RD + 6, 2, 'steel', 1);
      drumSide(R, r, 2 + rw, th, 2 * rw, wheelAng(ph), { r: rw, fill: 'brass', pitch: 1.6, shaft: false });
      R.text('small wheel turns ' + (r / rw).toFixed(1) + '× as fast as the disk', 0, -40, { size: 11 }); });
    m.touch('rim rolls on the disk without slip', mm => { const ph = mm.phase(), e = 1e-3; return (wheelAng(ph + e) - wheelAng(ph)) / e * rw + rOf(ph); }, 0.01);
    m.setView(-34, -46, 44, 20);
    m.measure('Speed of the small wheel', () => (rOf(m.phase()) / rw).toFixed(2) + ' × the disk');
  };
  S[29] = m => { // plan view: a spiral thread on the disk's face; the spur gear's shaft lies across the disk, so its lowest teeth sit
    // in the thread like a rack. Each turn of the disk moves the thread outward... here inward... by one pitch, so the gear turns one tooth.
    const RD = 26, p = 5, r0 = 6, turns = 3.6, xc = 15, z = 12, rw = p * z / TAU, w = 4;
    m.baseSpeed = 1.2;
    const sp = []; for (let i = 0; i <= 400; i++) { const u = i / 400 * turns * TAU; sp.push([(r0 + p * u / TAU) * Math.cos(u), (r0 + p * u / TAU) * Math.sin(u)]); }
    const D = m.kin(0, 0, 0, 0); D.label = 'disk';
    m.draw(D, R => { R.circle(0, 0, RD, 'iron', 1.2); R.polyline(sp, 'ink', 2.4); R.polyline(sp, 'brass', 1.3); R.circle(0, 0, 3.4, 'steel', 1); R.line(3.4, 0, r0 - 1, 0, 1.4); });
    m.addPin(D, m.ground, 0, 0);
    m.script(D, ph => ({ x: 0, y: 0, a: ph })); // anticlockwise: at the gear the thread's turns move inward
    const gearAng = ph => ph * (p / TAU) / rw;     // the gear's lowest teeth move inward with the thread, its top outward
    m.drawOver(R => { const ph = m.phase();
      R.rect(xc - 1.1, -RD - 8, 2.2, 2 * RD + 16, 'steel', 1);
      for (const s of [-1, 1]) { R.rect(xc - 3.5, s * (RD + 5) - 2, 7, 4, 'iron', 1); R.hatchRect(xc - 3.5, s * (RD + 5) - 2, 7, 4, 1.3); }
      drumSide(R, xc, 0, w, 2 * rw + 2, gearAng(ph) * rw, { vertical: true, r: 1, fill: 'brass', teeth: true, pitch: p, shaft: false });
    });
    m.rel('gear turns one tooth per turn of the disk', D, mm => gearAng(mm.phase()), 1 / z);
    m.setView(-30, -36, 34, 36);
    m.measure('Gear advance', () => 'one tooth per turn of the disk');
  };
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
  S[30] = m => { const R0 = 10, p = 5, sq = psi => R0 / Math.pow(Math.pow(Math.abs(Math.cos(psi)), p) + Math.pow(Math.abs(Math.sin(psi)), p), 1 / p); const d = sq(0) + sq(PI / 4); rollingGears(m, psi => sq(psi), d, { pitch: 2.2 }); m.setView(-34, -22, 34, 22); m.measure('Driven speed', () => 'rises and falls four times a turn'); };
  S[32] = m => { // friction wheels
    const a = m.pulley({ x: -18, y: 0, r: 10, spokes: 0, fill: 'iron' }), b = m.pulley({ x: 10, y: 0, r: 18, spokes: 0, fill: 'iron' });
    m.draw(a, R => { R.circle(0, 0, 4, 'steel', 1); R.circle(0, 0, 9.2, null, 2.2); }); m.draw(b, R => { R.circle(0, 0, 5, 'steel', 1); R.circle(0, 0, 17.2, null, 2.2); });
    m.gearJoint(a, a.pivotJ, b, b.pivotJ, 18 / 10); m.drive(a, 1.4);
    m.setView(-32, -22, 32, 22);
  };
  S[35] = m => { // a pinion turning steadily drives an elliptical gear; the pinion's shaft slides in a slotted bar to stay in mesh
    const a = 18, bb = 11, rp = 4, dir = deg(130);
    const rE = psi => a * bb / Math.sqrt((bb * Math.cos(psi)) ** 2 + (a * Math.sin(psi)) ** 2);
    const N = 2048, tab = new Float64Array(N + 1); let W = 0; // ellipse angle per pinion angle
    for (let i = 0; i < N; i++) { tab[i] = W; const dphi = TAU * 6 / N; W -= rp * dphi / rE(dir - W); }
    tab[N] = W; const per = tab[N];
    const Wf = ph => { const k = Math.floor(ph / (TAU * 6)), f = (ph - k * TAU * 6) / (TAU * 6) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return k * per + tab[i] * (1 - u) + tab[i + 1] * u; };
    const ell = []; for (let i = 0; i < 160; i++) { const t = i / 160 * TAU; ell.push([a * Math.cos(t), bb * Math.sin(t)]); }
    const E = m.kin(0, 0, 0, 1); m.draw(E, R => { toothed(R, ell, 'brass', 2.4); R.circle(0, 0, 2.4, 'steel', 1); }); m.addPin(E, m.ground, 0, 0); m.mount(0, 0);
    const drv = m.body(-90, 90, 0); m.pivot(drv, -90, 90, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 0.5); m.drive(drv, 2.2);
    m.script(E, ph => ({ x: 0, y: 0, a: Wf(ph) }));
    m.drawOver(R => { const ph = m.phase(), w = Wf(ph), rr = rE(dir - w) + rp, cx = rr * Math.cos(dir), cy = rr * Math.sin(dir), g = R.g;
      g.save(); g.rotate(dir); R.link(30, 4.4, 'iron', [0], [12, 28], []); g.restore();
      g.save(); g.translate(cx, cy); g.rotate(ph); R.gearBody(window.MechKit.gearOutline(8, rp, 1, false), rp, 1, 'steel', 'solid', 0.8); g.restore();
      R.circle(cx, cy, R.lw(3), 'paper', 1); });
    m.setView(-30, -24, 30, 30);
  };
  S[36] = m => { // mangle wheel: a C-shaped band toothed on both edges. The pinion turns steadily one way; it works on the
    // outer edge (the wheel turns against it), rounds the band's end, then works on the inner edge (the wheel turns with it).
    // Its shaft rises and falls in the slot of the upright bar and is kept in gear by the groove cut round the band.
    const z = 8, mm = 1, rp = z * mm / 2, pitch = PI * mm, R1 = 24, R2 = 14, Rm = (R1 + R2) / 2, rc = (R1 - R2) / 2;
    const N = 73, span = (N * pitch - PI * (R1 - R2)) / (R1 + R2); // a whole number of teeth round the band
    // the pitch loop, anticlockwise round the band: outer arc, end cap, inner arc (back), other end cap
    const P = [], ds = 0.05;
    const seg = (n, f) => { for (let i = 0; i < n; i++) P.push(f(i / n)); };
    const dir = a => [Math.cos(a), Math.sin(a)];
    seg(Math.ceil(span * R1 / ds), u => { const a = -span / 2 + span * u; return { p: [R1 * Math.cos(a), R1 * Math.sin(a)], n: a }; });
    seg(Math.ceil(PI * rc / ds), u => { const b = span / 2 + PI * u, T = dir(span / 2); return { p: [Rm * T[0] + rc * Math.cos(b), Rm * T[1] + rc * Math.sin(b)], n: b }; });
    seg(Math.ceil(span * R2 / ds), u => { const a = span / 2 - span * u; return { p: [R2 * Math.cos(a), R2 * Math.sin(a)], n: a + PI + 0 * u }; });
    seg(Math.ceil(PI * rc / ds), u => { const b = -span / 2 + PI + PI * u, T = dir(-span / 2); return { p: [Rm * T[0] + rc * Math.cos(b), Rm * T[1] + rc * Math.sin(b)], n: b }; });
    // the inner arc's normal runs from span/2+PI down to -span/2+PI: keep it continuous
    let L = 0; for (let i = 0; i < P.length; i++) { if (i) L += Math.hypot(P[i].p[0] - P[i - 1].p[0], P[i].p[1] - P[i - 1].p[1]); P[i].u = L; }
    const per = L + Math.hypot(P[0].p[0] - P[P.length - 1].p[0], P[0].p[1] - P[P.length - 1].p[1]);
    // pinion: centre off the pitch curve by rp along the outward normal; relative spin from rolling; wheel turned so the centre is straight below
    const C = PI + PI / z; let th0 = null, thPrev = 0, thAcc = 0;
    for (const q of P) { q.c = [q.p[0] + rp * Math.cos(q.n), q.p[1] + rp * Math.sin(q.n)]; const th = -PI / 2 - Math.atan2(q.c[1], q.c[0]);
      if (th0 === null) { thAcc = th; } else { let d = th - thPrev; d = Math.atan2(Math.sin(d), Math.cos(d)); thAcc += d; } thPrev = th; th0 = 1; q.th = thAcc; q.psi = q.u / rp + q.n + C + q.th; }
    const psiPer = per / rp + TAU; // the pinion's turns for one round of the band
    const at = psi => { const k = Math.floor((psi - P[0].psi) / psiPer), v = psi - k * psiPer; let lo = 0, hi = P.length - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P[mid].psi <= v) lo = mid; else hi = mid; }
      const A = P[lo], B = P[hi], f = Math.max(0, Math.min(1, (v - A.psi) / ((B.psi - A.psi) || 1))); return { th: A.th + (B.th - A.th) * f, r: Math.hypot(A.c[0], A.c[1]) * (1 - f) + Math.hypot(B.c[0], B.c[1]) * f }; };
    // the band's toothed outline: tooth profile along the outward normal, a tooth at every whole pitch of u
    const prof = u => { const f = u / pitch, d = Math.abs(f - Math.round(f)) * pitch, tip = 0.155 * pitch, mid = 0.25 * pitch, root = 0.305 * pitch;
      return d < tip ? mm : d < mid ? mm * (mid - d) / (mid - tip) : d < root ? -1.25 * mm * (d - mid) / (root - mid) : -1.25 * mm; };
    const outline = [], groove = [];
    for (let i = 0; i < P.length; i += 2) { const q = P[i], h = prof(q.u); outline.push([q.p[0] + h * Math.cos(q.n), q.p[1] + h * Math.sin(q.n)]); groove.push(q.c); }
    const W = m.kin(0, 0, 0, 1); W.label = 'mangle wheel';
    m.draw(W, R => { R.circle(0, 0, 33, 'wood', 1.2); R.polyline(groove.concat([groove[0]]), 'ink', 3.2); R.polyline(groove.concat([groove[0]]), 'paper', 1.6);
      R.poly(outline, 'iron', 1.0); R.circle(0, 0, 4.4, 'steel', 1); R.circle(0, 0, 1.4, 'paper', 1); });
    m.addPin(W, m.ground, 0, 0);
    m.baseSpeed = 1.6; // phase = the pinion's angle
    m.script(W, ph => ({ x: 0, y: 0, a: at(ph).th }));
    const pin = window.MechKit.gearOutline(z, rp, mm, false);
    m.drawOver(R => { const ph = m.phase(), q = at(ph), g = R.g;
      g.save(); g.translate(0, -q.r); g.rotate(ph); R.gearBody(pin, rp, mm, 'brass', 'solid', 0.9); g.restore();
      // the stationary upright with its slot, in front
      const top = -(R2 - rp) + 2, bot = -(R1 + rp) - 2;
      R.poly([[-2.6, -40], [2.6, -40], [2.6, top], [-2.6, top]], 'steel', 1.1); R.rect(-1.1, bot, 2.2, top - bot - 1.5, 'paper', 0.9);
      R.rect(-6, -42, 12, 2.4, 'iron', 1); R.ground(-16, -42, 16, -42); R.circle(0, -q.r, 1, 'ink', 0.5); });
    // checks: the wheel turns against the pinion at rp/R1 on the outer edge and with it at rp/R2 on the inner edge
    m.touch('wheel speed matches the edge in gear', mm2 => { const ph = mm2.phase(), e = 0.05, q = at(ph), w = (at(ph + e).th - at(ph - e).th) / (2 * e), r = q.r;
      if (Math.abs(r - (R1 + rp)) < 0.01) return (w + rp / R1) * 10; if (Math.abs(r - (R2 - rp)) < 0.01) return (w - rp / R2) * 10; return 0; }, 0.15);
    m.setView(-38, -44, 38, 36);
    m.measure('Wheel', () => { const q = at(m.phase()); return Math.abs(q.r - (R1 + rp)) < 0.01 ? 'turns against the pinion' : Math.abs(q.r - (R2 - rp)) < 0.01 ? 'turns with the pinion' : 'pinion rounding the end of the band'; });
  };
  S[38] = m => { // gearing with sectors of two radii: steady speed through part of the turn, a different speed through the rest
    const d = 30, rA = 15, rB = 10.5;
    const r1 = psi => { const u = mod(psi, TAU), e = 0.45; let w; if (u < PI - e) w = 1; else if (u < PI) w = 1 - smooth((u - PI + e) / e); else if (u < TAU - e) w = 0; else w = smooth((u - TAU + e) / e); return rB + (rA - rB) * w; };
    rollingGears(m, r1, rA + rB, { pitch: 2.4 });
    m.setView(-36, -22, 36, 22);
  };
  function pairSide(m, pattern) { // two gears seen edge-on, one above the other
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 1);
    m.drawOver(R => { const a = m.phase(); const o = { r: 6, fill: 'brass', teeth: true, pitch: 2.4, slant: pattern === 'oblique' ? 3 : pattern === 'chevron' ? 3 : 0, pattern };
      drumSide(R, 0, 13, 12, 26, a * 13 / 6, Object.assign({}, o, { r: 6, shaft: true })); drumSide(R, 0, -13, 12, 26, -a * 13 / 6, Object.assign({}, o, { slant: -o.slant }));
      for (const y of [13, -13]) { R.rect(-22, y - 1.6, 10, 3.2, 'steel', 1); R.rect(12, y - 1.6, 10, 3.2, 'steel', 1); } });
    m.setView(-30, -30, 30, 30);
  }
  S[40] = m => pairSide(m, 'chevron');
  S[41] = m => pairSide(m, 'oblique');
  S[44] = m => { // stepped gearing: several spur gears side by side, the teeth stepped so one is always in full contact
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 0.8);
    m.drawOver(R => { const a = m.phase(); for (let k = 0; k < 4; k++) { drumSide(R, -12 + k * 8, 13, 7.6, 26, a * 13 / 6 + k * 0.25 * 2.6 / 6, { r: 6, fill: 'brass', teeth: true, pitch: 2.6, shaft: false }); drumSide(R, -12 + k * 8, -13, 7.6, 26, -a * 13 / 6 - k * 0.25 * 2.6 / 6, { r: 6, fill: 'brass', teeth: true, pitch: 2.6, shaft: false }); }
      for (const y of [13, -13]) { R.rect(-28, y - 1.6, 12, 3.2, 'steel', 1); R.rect(16, y - 1.6, 12, 3.2, 'steel', 1); } });
    m.setView(-32, -30, 32, 30);
  };
  S[45] = m => { // grooved friction gearing: V ridges of one wheel wedge into the grooves of the other
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 1);
    m.drawOver(R => { const a = m.phase(), g = R.g;
      for (const [y, s2] of [[12, 1], [-12, -1]]) { drumSide(R, 0, y, 20, 22, s2 * a * 12 / 5, { r: 5, fill: 'iron', pitch: 3, shaft: false }); R.rect(-22, y - 1.6, 12, 3.2, 'steel', 1); R.rect(10, y - 1.6, 12, 3.2, 'steel', 1); }
      const zz = []; for (let i = 0; i <= 8; i++) zz.push([-10 + i * 2.5, i % 2 ? 2 : -2]); R.polyline(zz, 'ink', 1.4); });
    m.setView(-30, -26, 30, 26);
  };

  /* ================= batch five: 46–60 ================= */
  // a clock that steps through stages: returns [stage index, fraction through it]
  const stages = (t, lens) => { const tot = lens.reduce((a, b) => a + b, 0); let u = mod(t, tot); for (let i = 0; i < lens.length; i++) { if (u < lens[i]) return [i, u / lens[i]]; u -= lens[i]; } return [0, 0]; };
  S[46] = m => { // fusee: the chain runs from the large end of the fusee to the small as the spring box unwinds
    m.baseSpeed = 1;
    m.drawOver(R => {
      const t = m.phase(), u = mod(t / 30, 1), turns = t * 2.2, g = R.g;
      // spring box (barrel) on the left, fusee on the right, seen from the side
      drumSide(R, -16, 0, 26, 30, turns / 13, { vertical: true, r: 13, fill: 'brass' });
      const fz = []; const Rf = y => 5 + 8 * (y + 14) / 28; // fusee radius grows downward
      for (let i = 0; i <= 20; i++) { const y = -14 + 28 * i / 20; fz.push([18 + Rf(y), y]); } for (let i = 20; i >= 0; i--) { const y = -14 + 28 * i / 20; fz.push([18 - Rf(y), y]); }
      R.poly(fz, 'brass', 1.1); g.save(); R.path(fz); g.clip(); for (let y = -14; y < 14; y += 2.4) R.line(4, y + mod(-turns, 2.4), 32, y + mod(-turns, 2.4) + 0.8, 0.6); g.restore();
      const cy = 12 - 24 * u, rf = Rf(cy);
      g.save(); g.setLineDash([R.lw(3), R.lw(1.5)]); R.line(-16 + 13, cy - 6, 18 - rf, cy, 2.2); g.restore();
      R.rect(-17, -22, 2, 7, 'steel', 1); R.rect(-17, 15, 2, 7, 'steel', 1); R.rect(17, -22, 2, 8, 'steel', 1); R.rect(17, 14, 2, 8, 'steel', 1);
      R.text('chain on the fusee at radius ' + rf.toFixed(1) + ': weaker spring, longer lever', 0, -28, { size: 10.5 });
    });
    m.setView(-38, -32, 38, 26);
  };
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
  // shared timing for the clutches: in gear, sliding out, out of gear, sliding in. The driven half stops while out and is
  // stopped for exactly a whole number of jaw pitches, so its jaws meet the gaps when it slides back in.
  function clutchTiming(w, u = 0.8) { // durations in units u: in 3, out-slide 1, out 3, in-slide 1
    const C = 8 * u;
    return t => { const c = Math.floor(t / C), v = t - c * C, run = w * t, held = w * 4 * u * (c + (v > 4 * u ? 1 : 0)) + (v > 4 * u ? 0 : 0);
      const gap = v < 3 * u ? 0 : v < 4 * u ? smooth((v - 3 * u) / u) : v < 7 * u ? 1 : 1 - smooth((v - 7 * u) / u);
      const stopped = c * 4 * u + clamp(v - 4 * u, 0, 4 * u); // the driven half stands from the end of sliding out to the end of sliding in
      return { run, driven: w * (t - stopped), gap, on: v < 3 * u, state: v < 3 * u ? 'in' : v < 4 * u ? 'out' : v < 7 * u ? 'off' : 'in' }; };
  }
  function clutch(m, kind) {
    const n = kind === 'disk' ? 2 : 3, P = TAU / n, u = 0.8, w = 4 * P / (4 * u) / 4 * 1; // driver turns a whole number of pitches while the driven half stands
    const T = clutchTiming(P / u, u), G = 6; // slide distance
    m.baseSpeed = 1;
    m.drawOver(R => {
      const k = T(m.phase()), gap = G * k.gap, g = R.g, run = k.run, drv = k.driven;
      // front surfaces of parts turning positively about the shaft line move down
      if (kind === 'cone') { // half section above the centre line, outside view below
        R.rect(-42, -1.6, 34, 3.2, 'steel', 1); R.rect(-8 + gap, -1.6, 50 - gap, 3.2, 'steel', 1);
        const cup = [[-20, 2], [-20, 15], [-4, 15], [-4, 11], [-12, 6], [-12, 2]];
        const cone = [[-12 + gap + 0.15, 2], [-12 + gap + 0.15, 6], [-4 + gap + 0.15, 11], [-4 + gap, 13], [6 + gap, 13], [6 + gap, 8], [9 + gap, 8], [9 + gap, 5], [12 + gap, 5], [12 + gap, 2]];
        R.poly(cup, 'iron', 1.1); R.hatchPoly(cup, 1.4); R.poly(cone, 'brass', 1.1); R.hatchPoly(cone, 1.4);
        const gg = R.g; gg.save(); gg.beginPath(); gg.rect(-30, -20, 60, 18.4); gg.clip();
        drumSide(R, -12, -1.6, 16, 30, -run / 15, { r: 15, fill: 'iron', shaft: false });
        drumSide(R, 1 + gap, -1.6, 10, 26, -drv / 13, { r: 13, fill: 'brass', shaft: false }); gg.restore();
        R.rect(-30, -1.6, 60, 0.01, null, 0.6); R.dash(-40, 0, 40, 0);
        // bell-crank lever: its fork sits in the collar's groove
        const fx = 10.5 + gap; R.line(fx, -4, fx, -14, 2.2); R.line(fx, -14, 22, -22, 2.2); R.pinAt(fx + 1.2, -14.8); R.circle(22, -22, R.lw(3.4), 'paper', 1);
      } else if (kind === 'jaw') {
        R.rect(-42, -1.6, 84, 3.2, 'steel', 1);
        // the gear, driven by the pinion above, and its half of the clutch, loose on the shaft
        drumSide(R, -26, 0, 6, 32, -run / 16, { r: 16, fill: 'brass', teeth: true, pitch: 2.2, shaft: false });
        drumSide(R, -26, 21, 6, 10, run * 16 / 5 / 5, { r: 5, fill: 'steel', teeth: true, pitch: 2.2, shaft: false }); R.rect(-24, 20, 18, 2, 'steel', 1);
        drumSide(R, -16, 0, 14, 16, -run / 8, { r: 8, fill: 'iron', shaft: false }); jawFace(R, -9, 1, 3, 8, run, n, false, 'iron');
        // the sliding half on the feather
        const x1 = -6 + gap; jawFace(R, x1, -1, 3, 8, drv, n, true, 'brass'); drumSide(R, x1 + 6, 0, 12, 16, -drv / 8, { r: 8, fill: 'brass', shaft: false });
        R.rect(x1 + 12, -5, 3, 10, 'brass', 1);
        const fx = x1 + 13.5; R.line(fx, -6, fx, -16, 2.2); R.line(fx, -16, 24, -24, 2.2); R.pinAt(fx, -16); R.circle(24, -24, R.lw(3.4), 'paper', 1);
        drumSide(R, 32, 0, 18, 3.2, -drv / 1.6, { r: 1.6, fill: 'steel', shaft: false });
      } else { // disk clutch: two studs on the left disk enter two holes in the right disk
        R.rect(-42, -1.6, 84, 3.2, 'steel', 1);
        drumSide(R, -10, 0, 6, 28, -run / 14, { r: 14, fill: 'iron', shaft: false });
        const x1 = -2 + gap;
        // studs: seen where they are on the near half of the disk
        for (let i = 0; i < n; i++) { const b = run + i * P + PI / 2, y = 8 * Math.cos(b), near = Math.sin(b) > -0.2;
          if (near || gap > 0.1) R.rect(-7, y - 1.2, 4.6, 2.4, 'steel', 0.9); }
        drumSide(R, x1 + 3, 0, 6, 28, -drv / 14, { r: 14, fill: 'brass', shaft: false });
        for (let i = 0; i < n; i++) { const b = drv + i * P + PI / 2, y = 8 * Math.cos(b); if (Math.sin(b) > -0.2) { R.g.save(); R.g.setLineDash([R.lw(3), R.lw(2)]); R.rect(x1, y - 1.3, 4.8, 2.6, null, 0.7); R.g.restore(); } }
        const fx = x1 + 9; R.rect(x1 + 6, -5, 3, 10, 'brass', 1); R.line(fx, -6, fx, -18, 2.2); R.line(fx, -18, 24, -24, 2.2); R.pinAt(fx, -18); R.circle(24, -24, R.lw(3.4), 'paper', 1);
        drumSide(R, 32, 0, 18, 3.2, -drv / 1.6, { r: 1.6, fill: 'steel', shaft: false });
      }
      R.text(k.on ? 'in gear: both halves turn together' : k.state === 'off' ? 'out of gear: the driven shaft stands' : 'sliding along its feather', 0, -27, { size: 11 });
    });
    m.rel('in gear the driven half turns with the driver', mm => T(mm.phase()).run, mm => T(mm.phase()).driven, 1, 0.02, mm => T(mm.phase()).on);
    m.setView(-44, -30, 44, 30);
  }
  S[47] = m => clutch(m, 'cone');
  S[48] = m => clutch(m, 'jaw');
  S[52] = m => clutch(m, 'disk');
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
  S[49] = m => { // the horizontal shaft rocks; arms fixed on it carry pawls working ratchet wheels fixed to the two loose bevels,
    // set opposite ways. Each stroke one pawl drives its bevel while the other overruns, so the upright shaft turns steadily one way.
    const A = 1.1, Li = 9, Lo = 18, z = 22, ap = [0, 0], c45 = Math.cos(PI / 4);
    const F = t => { const s2 = t + PI / 2, k = Math.floor(s2 / PI), r = s2 - k * PI; return A * (2 * k + 1 - Math.cos(r)) - A; }; // integral of |rocking speed|
    m.baseSpeed = 1.3;
    m.drawUnder(R => { for (const s2 of [-1, 1]) { const x = s2 * 36; R.poly([[x - 4, -18], [x + 4, -18], [x + 2, 4], [x - 2, 4]], 'iron', 1.1); } R.ground(-44, -18, 44, -18); });
    m.drawOver(R => { const t = m.phase(), th = A * Math.sin(t), up = F(t), drivingLeft = Math.cos(t) > 0;
      R.rect(-42, -1.4, 84, 2.8, 'steel', 1);
      bevelTrio(R, ap, Li, Lo, z, up);
      // ratchet wheels fixed to the bevels' backs (the left bevel turns positively about the shaft line, the right negatively)
      const xr = Lo * c45 + 3;
      drumSide(R, -xr - 2, 0, 4, 22, -up / 11, { r: 11, fill: 'iron', slant: 1.2, pitch: 2.4, shaft: false });
      drumSide(R, xr + 2, 0, 4, 22, up / 11, { r: 11, fill: 'iron', slant: -1.2, pitch: 2.4, shaft: false });
      // the arms, fixed on the shaft, rock with it: seen edge on their length foreshortens as they swing
      for (const s2 of [-1, 1]) { const x = s2 * (xr + 7), L = 13 * Math.cos(th); R.rect(x - 1.2, 0, 2.4, L, 'steel', 1); R.circle(x, L, 1.6, 'brass', 1);
        const drives = s2 < 0 ? drivingLeft : !drivingLeft; if (drives) R.circle(x, L, 2.6, null, 1.4); }
      R.text(drivingLeft ? 'left pawl drives; right one overruns' : 'right pawl drives; left one overruns', 0, -26, { size: 10.5 });
    });
    m.touch('upright shaft never turns backwards', mm => { const t = mm.phase(); return Math.min(0, F(t + 0.01) - F(t)) * 100; }, 0.01);
    m.setView(-46, -30, 46, 34);
  };
  S[53] = m => { // the upright shaft drives the two loose bevels on the horizontal shaft opposite ways; the double clutch between them,
    // on a feather, locks the shaft to one or the other, or to neither
    const Li = 11, Lo = 21, z = 24, n = 4, P = TAU / n, u = 0.8, w = P / u, C = 12 * u;
    const st = t => { const c = Math.floor(t / C), v = t - c * C, gam = w * t;
      const x = v < 2 * u ? 0 : v < 3 * u ? -2 * smooth(v - 2 * u) / 1 * (1 / u) * u : v < 5 * u ? -2 : v < 6 * u ? -2 + 2 * smooth((v - 5 * u) / u) : v < 8 * u ? 0 : v < 9 * u ? 2 * smooth((v - 8 * u) / u) : v < 11 * u ? 2 : 2 - 2 * smooth((v - 11 * u) / u);
      const psi = v < 3 * u ? 0 : v < 6 * u ? w * (v - 3 * u) : v < 9 * u ? 3 * P : 3 * P - w * (v - 9 * u);
      return { gam, x, psi, mode: v < 3 * u ? 0 : v < 6 * u ? 1 : v < 9 * u ? 0 : -1 }; };
    const xs = (v) => v; m.baseSpeed = 1;
    m.drawOver(R => { const t = m.phase(), q = st(t), x = q.x === undefined ? 0 : q.x, gl = q.gam, gr = -q.gam;
      R.rect(-44, -1.4, 88, 2.8, 'steel', 1);
      bevelTrio(R, [0, 0], Li, Lo, z, q.gam);
      // the bevels' hubs reach in towards the middle, each with jaws on its end
      R.rect(-11, -5, 4, 10, 'brass', 1); jawFace(R, -7, 1, 1.6, 5, gl, n, false, 'brass');
      R.rect(7, -5, 4, 10, 'brass', 1); jawFace(R, 7, -1, 1.6, 5, gr, n, false, 'brass');
      // the double clutch, jaws on both faces, turning with the shaft
      const cx = x; R.rect(cx - 3.4, -4.4, 6.8, 8.8, 'iron', 1); jawFace(R, cx - 3.4, -1, 1.6, 4.4, q.psi, n, true, 'iron'); jawFace(R, cx + 3.4, 1, 1.6, 4.4, q.psi, n, true, 'iron');
      R.line(cx, -4.4, cx, -24, 2); R.circle(cx, -25, 1.4, 'paper', 1);
      drumSide(R, 34, 0, 16, 2.8, -q.psi / 1.4, { r: 1.4, fill: 'steel', shaft: false });
      R.text(q.mode === 0 ? 'clutch in the middle: the shaft stands' : q.mode > 0 ? 'clutch to the left: shaft turns with the left bevel' : 'clutch to the right: shaft turns the other way', 0, -32, { size: 10.5 });
    });
    m.rel('clutch left: shaft turns with the left bevel', mm => st(mm.phase()).gam, mm => st(mm.phase()).psi, 1, 0.02, mm => st(mm.phase()).mode === 1);
    m.rel('clutch right: shaft turns with the right bevel', mm => -st(mm.phase()).gam, mm => st(mm.phase()).psi, 1, 0.02, mm => st(mm.phase()).mode === -1);
    m.setView(-46, -38, 46, 40);
  };
  S[55] = m => { // pinion D drives the internal gear C and the spur gear A at different speeds, in opposite directions
    const C = m.gear({ x: 0, y: 0, z: 40, m: 1.2, internal: true, ro: 28, fill: 'iron', noMount: true });
    const A = m.gear({ x: 0, y: 0, z: 18, m: 1.2, fill: 'steel', noMount: true });
    const D = m.meshGear(C, { z: 11, fill: 'brass' }, PI);
    m.mesh(A, D, PI);
    m.drive(D, 1.4);
    m.drawOver(R => { R.text('A', 4, -4, { size: 12 }); R.text('C', 0, -22, { size: 12 }); R.text('D', -18, 8, { size: 12 }); });
    m.setView(-32, -32, 32, 32);
    m.measure('A turns', () => (11 / 18).toFixed(2) + ' per turn of D'); m.measure('C turns', () => (11 / 40).toFixed(2) + ' per turn of D, the other way');
  };
  // angle of something whose speed is constant within each stage of a repeating cycle (stage lengths D[i], speeds w[i])
  function piecewise(t, D, w) { const C = D.reduce((a, b) => a + b, 0), per = D.reduce((a, d, i) => a + d * w[i], 0), c = Math.floor(t / C); let v = t - c * C, A = c * per;
    for (let i = 0; i < D.length; i++) { if (v < D[i]) return A + v * w[i]; A += D[i] * w[i]; v -= D[i]; } return A; }
  S[56] = m => { // lathe back gear: the large wheel's shaft runs in a slot cut eccentric to the lever's fulcrum. Pressing the lever down
    // draws the shaft back along a horizontal guide, out of gear with the pinion on the spindle; raising it puts it back in.
    const zP = 10, zW = 34, mm = 1.2, rP = zP * mm / 2, rW = zW * mm / 2, F = [-14, 0], rho0 = 14, e = 8, lamOut = -0.5, ang = deg(20);
    const Pc = [(rW + rP) * Math.cos(ang), (rW + rP) * Math.sin(ang)];
    const u = 0.8, w = 5 * TAU / zP / (3.5 * u); // the pinion turns a whole number of teeth while the wheel stands, so they mesh again
    const oP = window.MechKit.gearOutline(zP, rP, mm, false), oW = window.MechKit.gearOutline(zW, rW, mm, false);
    const st = t => { const C = 7 * u, c = Math.floor(t / C), v = t - c * C, out = v < 3 * u ? 0 : v < 4 * u ? smooth((v - 3 * u) / u) : v < 6 * u ? 1 : 1 - smooth((v - 6 * u) / u);
      const stopped = c * 3.5 * u + clamp(v - 3.5 * u, 0, 3.5 * u); return { out, psi: w * t, run: w * (t - stopped) }; };
    // pinion phase: a pinion tooth faces a wheel gap along the line of centres at the start
    const thP0 = ang + PI - (PI - zW * (ang - 0)) / zP;
    m.baseSpeed = 1;
    m.drawUnder(R => { R.poly([[-30, -36], [36, -36], [36, -31], [8, -31], [5, -4], [-17, -4], [-20, -31], [-30, -31]], 'iron', 1.1); R.ground(-34, -36, 40, -36);
      R.poly([[Pc[0] - 3.4, -31], [Pc[0] + 3.4, -31], [Pc[0] + 2.2, Pc[1]], [Pc[0] - 2.2, Pc[1]]], 'iron', 1.1);
      R.rect(-14, -1.2, 18, 2.4, 'paper', 0.9); }); // the horizontal guide in which the wheel's shaft slides
    m.drawOver(R => { const q = st(m.phase()), lam = lamOut * q.out, d = rho0 + e * lam, S = [F[0] + d, 0], g = R.g;
      // wheel turns against the pinion while in gear: thW = -run * zP / zW
      g.save(); g.translate(S[0], S[1]); g.rotate(-q.run * zP / zW); R.gearBody(oW, rW, mm, 'brass', 'holes', 1.6); g.restore();
      g.save(); g.translate(Pc[0], Pc[1]); g.rotate(thP0 + q.psi); R.gearBody(oP, rP, mm, 'steel', 'solid', 1); g.restore();
      // the lever: a plate about the fulcrum with the eccentric slot, and the handle rising from it
      g.save(); g.translate(F[0], F[1]); g.rotate(lam);
      const slot = []; for (let i = 0; i <= 16; i++) { const al = -0.08 + 0.66 * i / 16, r = rho0 - e * al; slot.push([r * Math.cos(al), r * Math.sin(al)]); }
      R.poly([[-4, -4], [4, -5], [17, -3], [17, 5], [6, 7], [2, 30], [-2, 30], [-4, 6]], 'iron', 1.1);
      R.polyline(slot, 'ink', 3.4); R.polyline(slot, 'paper', 2.2); R.circle(0, 30, 2, 'iron', 1); g.restore();
      R.pinAt(F[0], F[1]); R.circle(S[0], S[1], 1.4, 'paper', 1); R.circle(Pc[0], Pc[1], 1.4, 'paper', 1);
      R.text(q.out > 0.95 ? 'lever down: wheel drawn back, out of gear' : q.out < 0.05 ? 'lever up: in gear' : '', 6, 36, { size: 11 }); });
    m.touch('in gear, the wheel sits at the meshing distance', mm2 => { const q = st(mm2.phase()); if (q.out > 0) return 0; const S = [F[0] + rho0, 0]; return Math.hypot(Pc[0] - S[0], Pc[1] - S[1]) - (rW + rP); }, 0.01);
    m.setView(-36, -40, 40, 40);
  };
  S[57] = m => { // the small pulley drives the annular wheel one way by an open band and the inner gear the other way by a crossed band;
    // the pinion between them spins on its own axle and is carried round the common centre
    const P = [0, 44], rp = 5, zR = 44, zS = 20, zQ = 12, mm = 1.1, rR = zR * mm / 2, rS = zS * mm / 2, rQ = zQ * mm / 2, rRing = 30, rHub = 7;
    const wR = rp / rRing, wS = -rp / rHub, wA = (zR * wR + zS * wS) / (zR + zS), wQ = wA - (wS - wA) * zS / zQ;
    const thQ0 = -PI / 2 - (PI + zR * (-PI / 2)) / zQ, thS0 = -PI / 2 + (PI - zQ * (PI / 2 - thQ0)) / zS; // teeth interleave at the start
    const ring = m.kin(0, 0, 0, 0), sun = m.kin(0, 0, 0, 2), arm = m.kin(0, 0, 0, 3), pin = m.kin(0, -(rS + rQ), 0, 4);
    const oR = window.MechKit.gearOutline(zR, rR, mm, true), oS = window.MechKit.gearOutline(zS, rS, mm, false), oQ = window.MechKit.gearOutline(zQ, rQ, mm, false);
    m.draw(ring, R => { R.circle(0, 0, rRing, 'iron', 1.2); R.ring(oR, rR + 2.6, 'iron'); R.line(0, rR + 3, 0, rRing - 0.5, 1.6); });
    m.draw(sun, R => { R.gearBody(oS, rS, mm, 'steel', 'solid', 1.4); R.circle(0, 0, rHub, 'steel', 1); R.line(0, 2, 0, rHub - 0.6, 1.6); });
    m.draw(arm, R => R.arm(rS + rQ, 3, 'iron'));
    m.draw(pin, R => R.gearBody(oQ, rQ, mm, 'brass', 'solid', 1));
    m.script(ring, ph => ({ x: 0, y: 0, a: wR * ph })); m.script(sun, ph => ({ x: 0, y: 0, a: thS0 + wS * ph })); m.script(arm, ph => ({ x: 0, y: 0, a: -PI / 2 + wA * ph }));
    m.script(pin, ph => { const a = -PI / 2 + wA * ph; return { x: (rS + rQ) * Math.cos(a), y: (rS + rQ) * Math.sin(a), a: thQ0 + wQ * ph }; });
    m.addPin(arm, m.ground, 0, 0);
    m.baseSpeed = 2.4;
    const open = loopPath([{ c: P, r: rp, s: 1 }, { c: [0, 0], r: rRing + 0.6, s: 1 }]), crossed = loopPath([{ c: P, r: rp, s: 1 }, { c: [0, 0], r: rHub + 0.6, s: -1 }]);
    m.drawUnder(R => band(R, open.pts.concat([open.pts[0]]), m.phase() * rp));
    m.drawOver(R => { band(R, crossed.pts.concat([crossed.pts[0]]), m.phase() * rp); pulleyAt(R, P[0], P[1], rp, m.phase(), 'iron', 0); R.line(P[0], P[1], P[0], 52, 1.4); R.ground(-8, 52, 8, 52); });
    m.rel('open band: annulus turns with the pulley', mm2 => mm2.phase(), ring, rp / rRing);
    m.rel('crossed band: inner gear turns against it', mm2 => mm2.phase(), sun, -rp / rHub);
    m.rel('pinion rolls on the annulus (teeth pass at the same rate)', mm2 => mm2.phase() * (wQ - wA) * zQ, mm2 => mm2.phase() * (wR - wA) * zR, 1);
    m.rel('pinion rolls on the inner gear', mm2 => mm2.phase() * (wQ - wA) * zQ, mm2 => mm2.phase() * (wS - wA) * zS, -1);
    m.setView(-36, -36, 36, 56);
    m.measure('Pinion carried round', () => (wA / (rp / 1) * rp).toFixed(3) + ' turns per pulley turn');
  };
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
  S[58] = m => { // three speeds by gearing: pulleys fast on the main shaft and on two hollow shafts carry spur gears of three sizes,
    // each meshing with a gear on the shaft below. The band picks which pair drives; the other gears and pulleys are carried round idly.
    const v = 1.2, rp = 7, G = [[-38, 6, 18], [-30, 10, 14], [-22, 14, 10]]; // x, radius on the pulley shaft, radius on the shaft below
    const PX = [-12, -3, 6, 15]; // left to right: hollow shaft 2, hollow shaft 1, main shaft, loose
    const own = [2, 1, 0]; // gear index driven by pulley 0..2
    const st = (drvPulley, label) => { const w = {}; w.band = v / rp;
      if (drvPulley === 3) { w.p3 = v / rp; return { w, band: PX[3], label }; }
      const gi = own[drvPulley], wTop = v / rp, wOut = -wTop * G[gi][1] / G[gi][2];
      w.out = wOut; G.forEach((g, j) => { w['g' + j] = -wOut * g[2] / g[1]; }); w.p0 = w.g2; w.p1 = w.g1; w.p2 = w.g0; return { w, band: PX[drvPulley], label }; };
    shiftScene(m, { view: [-46, -46, 40, 42], labelY: -44,
      stages: [st(3, 'band on the loose pulley: the shaft below stands'), st(2, 'first speed: small gear drives'), st(1, 'second speed'), st(0, 'third speed: large gear drives')],
      checks: [['first speed: 6 : 18', 'p2', 'out', -6 / 18, s2 => s2 === 1], ['third speed: 14 : 10', 'p0', 'out', -14 / 10, s2 => s2 === 3]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-44, -1.2, 66, 2.4, 'steel', 0.9); R.rect(-44, -25.2, 18, 2.4, 'steel', 0.9);
        G.forEach((g, j) => { gearEdge(R, g[0], 0, g[1], A('g' + j), 'brass'); gearEdge(R, g[0], -24, g[2], A('out'), 'steel'); });
        PX.forEach((x, j) => drumSide(R, x, 0, 8, 2 * rp, -A('p' + j), { r: rp, shaft: false, fill: j === 3 ? 'steel' : 'iron' }));
        drumSide(R, 1.5, 30, 38, 12, -A('band'), { r: 6, shaft: false }); R.rect(-20, 29, 3, 2, 'steel', 1); R.rect(20.5, 29, 5, 2, 'steel', 1);
        const bx = pv.band + (st2.band - pv.band) * f; R.rect(bx - 3, rp, 6, 24 - rp, 'band', 1);
        R.text('main', 0, -10, { size: 9 }); }
    });
  };
  S[59] = m => { // two speeds by gearing: the middle pulley is fast on the shaft of the small pinion (left), the right-hand pulley on a hollow
    // shaft carrying the large gear (right). Each meshes with a gear on the shaft below.
    const v = 1.2, rp = 7, L = [-30, 6, 16], Rg = [30, 16, 6], PX = [-6, 3, 12];
    const st = (k, label) => { const w = { band: v / rp }; if (k === 0) { w.p0 = v / rp; return { w, band: PX[0], label }; }
      const wTop = v / rp, out = k === 1 ? -wTop * L[1] / L[2] : -wTop * Rg[1] / Rg[2]; w.out = out; w.gL = -out * L[2] / L[1]; w.gR = -out * Rg[2] / Rg[1]; w.p1 = w.gL; w.p2 = w.gR; return { w, band: PX[k], label }; };
    shiftScene(m, { view: [-46, -46, 46, 42], labelY: -44,
      stages: [st(0, 'band on the loose pulley: the shaft below stands'), st(1, 'slow: the small pinion drives the large gear'), st(2, 'quick: the large gear drives the small one')],
      checks: [['slow: 6 : 16', 'p1', 'out', -6 / 16, s2 => s2 === 1], ['quick: 16 : 6', 'p2', 'out', -16 / 6, s2 => s2 === 2]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-36, -1.2, 72, 2.4, 'steel', 0.9); R.rect(-36, -23.2, 72, 2.4, 'steel', 0.9);
        gearEdge(R, L[0], 0, L[1], A('gL'), 'brass'); gearEdge(R, L[0], -22, L[2], A('out'), 'steel');
        gearEdge(R, Rg[0], 0, Rg[1], A('gR'), 'brass'); gearEdge(R, Rg[0], -22, Rg[2], A('out'), 'steel');
        PX.forEach((x, j) => drumSide(R, x, 0, 8, 2 * rp, -A('p' + j), { r: rp, shaft: false, fill: j === 0 ? 'steel' : 'iron' }));
        drumSide(R, 3, 30, 30, 12, -A('band'), { r: 6, shaft: false }); R.rect(-16, 29, 4, 2, 'steel', 1); R.rect(18, 29, 4, 2, 'steel', 1);
        const bx = pv.band + (st2.band - pv.band) * f; R.rect(bx - 3, rp, 6, 24 - rp, 'band', 1); }
    });
  };
  S[60] = m => { // two speeds by belts: on the upper (driving) shaft a large and a small drum; on the lower shaft, for each band, a fast and a
    // loose pulley. One band always runs on a fast pulley, the other on its loose one; shifting both changes which drum drives.
    const w0 = 0.9, rL = 9, rS = 6, rp = 7, yU = 24, yD = -6;
    const st = (quick, label) => { const w = { up: w0, out: w0 * (quick ? rL : rS) / rp }; w.looseL = quick ? 0 : w0 * rL / rp; w.looseR = quick ? w0 * rS / rp : 0; return { w, band: quick ? [-16, 24] : [-24, 16], label }; };
    shiftScene(m, { view: [-40, -24, 40, 40], labelY: -20,
      stages: [st(false, 'small drum drives: slow'), st(true, 'large drum drives: quick')],
      checks: [['slow: 6 : 7', 'up', 'out', rS / rp, s2 => s2 === 0], ['quick: 9 : 7', 'up', 'out', rL / rp, s2 => s2 === 1]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-38, yU - 1.2, 76, 2.4, 'steel', 0.9); R.rect(-38, yD - 1.2, 76, 2.4, 'steel', 0.9);
        drumSide(R, -20, yU, 18, 2 * rL, -A('up'), { r: rL, shaft: false }); drumSide(R, 20, yU, 18, 2 * rS, -A('up'), { r: rS, shaft: false });
        drumSide(R, -24, yD, 7.6, 2 * rp, -A('looseL'), { r: rp, shaft: false, fill: 'steel' }); drumSide(R, -16, yD, 7.6, 2 * rp, -A('out'), { r: rp, shaft: false });
        drumSide(R, 16, yD, 7.6, 2 * rp, -A('out'), { r: rp, shaft: false }); drumSide(R, 24, yD, 7.6, 2 * rp, -A('looseR'), { r: rp, shaft: false, fill: 'steel' });
        const bl = pv.band[0] + (st2.band[0] - pv.band[0]) * f, br = pv.band[1] + (st2.band[1] - pv.band[1]) * f;
        R.rect(bl - 2.6, yD + rp, 5.2, yU - rL - yD - rp, 'band', 1); R.rect(br - 2.6, yD + rp, 5.2, yU - rS - yD - rp, 'band', 1);
        R.text('loose', -24, yD - 11, { size: 9 }); R.text('fast', -16, yD - 11, { size: 9 }); R.text('fast', 16, yD - 11, { size: 9 }); R.text('loose', 24, yD - 11, { size: 9 }); }
    });
  };

  /* reuse: movements drawn from the same mechanism */
  S[254] = m => { const a = m.pulley({ x: -28, y: 0, r: 13, spokes: 5 }), b = m.pulley({ x: 30, y: 0, r: 8, spokes: 0 }); m.drive(a, 1.3); m.belt(a, b, { thick: 2.2, chain: true }); m.setView(-48, -20, 46, 20); };
  S[255] = m => { beltPair(m, false); };
  S[90] = m => { // eccentric inside an elongated yoke: the rod moves straight in fixed guides
    const ex = 7, R0 = 11, O = [-22, 0];
    const e = m.body(O[0], O[1], 0); m.hitCircle(e, R0, ex, 0); m.pivot(e, O[0], O[1]);
    const y = m.kin(O[0], O[1], 0, 2);
    m.draw(y, R => { R.poly([[-R0 - 3, -22], [R0 + 3, -22], [R0 + 3, -2.2], [52, -2.2], [52, 2.2], [R0 + 3, 2.2], [R0 + 3, 22], [-R0 - 3, 22]], 'steel'); R.rect(-R0 - 0.2, -20, 2 * R0 + 0.4, 40, 'paper', 1); });
    m.script(y, phi => ({ x: O[0] + ex * Math.cos(phi), y: O[1], a: 0 }));
    m.drawUnder(R => { R.guide(16, -3.2, 34, -3.2, 1); R.guide(16, 3.2, 34, 3.2, -1); });
    m.drawOver(R => { const a = e.body.getAngle(); R.circle(O[0] + ex * Math.cos(a), ex * Math.sin(a), R0, 'iron', 1.2); R.circle(O[0], O[1], 2.6, 'steel', 1); R.circle(O[0], O[1], R.lw(1.4), 'ink', .5); });
    m.drive(e, 1.4);
    m.setView(-50, -26, 40, 26);
  };

  window.SCENES = S;
  // helpers shared with the other scene files (js/scenes-*.js), which add to or replace entries in window.SCENES
  window.SceneKit = { S, TAU, PI, mod, deg, clamp, smooth, wrap, cc, fourBar, ratchetOutline, sawR, pawl, tangentLine, loopPath, pulleyAt, drumSide, band, arcPts,
    toothed, rollingTable, rollingGears, stages, bevelElev, bevelTrio, jawFace, clutchTiming, piecewise, shiftScene, gearEdge, pointIn, anchorEscapement, escapementScene, ropes, geneva };
  window.SCENES3D = [25, 26, 31, 42, 43, 50, 51, 53, 95]; // movements with a 3D view (js/view3d.js)
})();
