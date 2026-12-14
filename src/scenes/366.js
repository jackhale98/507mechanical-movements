/* No. 366: drilling machine: a large bevel wheel, turned by hand, drives the drill spindle through a small bevel wheel on a feather; a treadle and an overhead lever press the spindle down. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, smooth, clamp } = K;
  // ---- a little orthographic 3D for turning frustums (x right, y up, z toward the viewer) ----
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm3 = a => mul3(a, 1 / Math.hypot(a[0], a[1], a[2]));
  function hull(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); }
  // frustum from centre c0 (radius r0) to c1 (radius r1), turned by ang about c0->c1 (right-hand rule); o.n surface lines (teeth)
  function frustum(R, c0, c1, r0, r1, ang, o = {}) {
    const a = nrm3(sub3(c1, c0)), t = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = nrm3(cross3(a, t)), v = cross3(a, u), L = Math.hypot(...sub3(c1, c0));
    const ring = (c, r, b) => add3(c, add3(mul3(u, r * Math.cos(b)), mul3(v, r * Math.sin(b)))), pts = [];
    for (let i = 0; i < 40; i++) { const b = i / 40 * TAU; pts.push(ring(c0, r0, b), ring(c1, r1, b)); }
    R.poly(hull(pts.map(p => [p[0], p[1]])), o.fill || 'iron', 1.1);
    for (let k = 0; k < (o.n || 0); k++) { const b = ang + k / o.n * TAU, e = add3(mul3(u, Math.cos(b)), mul3(v, Math.sin(b))), nz = e[2] * L - a[2] * (r1 - r0);
      if (nz <= 0.05 * L) continue; const p = ring(c0, r0, b), q = ring(c1, r1, b); R.line(p[0], p[1], q[0], q[1], 0.4 + 0.6 * nz / Math.hypot(L, r1 - r0)); }
    for (const [c, r, s] of [[c1, r1, 1], [c0, r0, -1]]) if (r > 0 && s * a[2] > 0.02) { const d = []; for (let i = 0; i < 40; i++) { const p = ring(c, r, i / 40 * TAU); d.push([p[0], p[1]]); }
      R.poly(d, o.face || o.fill || 'iron', 1); if (o.mark) { const p = ring(c, r * 0.8, ang); R.line(c[0], c[1], p[0], p[1], 1.4); } }
  }
  /* Brown's figure: the frame holds the large bevel wheel upright (its shaft through the frame's right side to a winch handle) and
     the small bevel wheel lying flat above it; the drill spindle passes down through the small wheel, which turns it by a feather
     and groove while it slides. Over the top, a lever on a post presses the spindle down through a short link; its other end is drawn
     up by a long rod from the treadle, so pressing the treadle feeds the drill. Here the handle is turned steadily and the treadle is
     pressed slowly (the drill feeding into the work) and let up (a spring under the spindle's collar is taken to lift it back).
     The bevel wheels are drawn in true projection; about axes pointing away from the common apex they turn opposite ways, in the
     ratio of their teeth. */
  S[366] = m => {
    const zL = Math.round(m.params.zL), zs = Math.round(m.params.zs), D = m.params.D, Lo = 16, Li = 10.5, dL = Math.atan2(zL, zs), ds = PI / 2 - dL;
    const Ap = [0, 18, 0], w = 1.2, Tc = 10, ls = 8, a1 = 12, a2 = 12, at = 10, af = 44;
    const t0 = 25 * PI / 180, T0 = [-24 + at * Math.cos(t0), -36], J10 = [-24, -36 - at * Math.sin(t0)], Q = [-12, 54], S0 = [0, 46], lr = 54 - J10[1];
    m.baseSpeed = 1;
    const thL = t => w * t, ths = t => -thL(t) * zL / zs;
    const dep = t => { const u = K.mod(t, Tc); return D * (smooth((u - 1) / 6) - smooth((u - 7.4) / 1.6)); };
    const cc = (c1, r1, c2, r2, pick) => { const A = K.cc(c1, r1, c2, r2, 1), B = K.cc(c1, r1, c2, r2, -1); return pick(A) > pick(B) ? A : B; };
    const pose = t => { const d = dep(t), Sp = [0, S0[1] - d], J3 = cc(Sp, ls, Q, a2, p => p[1]), la = Math.atan2(J3[1] - Q[1], J3[0] - Q[0]);
      const J2 = [Q[0] - a1 * Math.cos(la), Q[1] - a1 * Math.sin(la)], J1 = cc(J2, lr, T0, at, p => -p[0]), ta = Math.atan2(T0[1] - J1[1], T0[0] - J1[0]);
      return { d, Sp, J3, J2, J1, la, ta, F: [T0[0] + af * Math.cos(ta), T0[1] + af * Math.sin(ta)] }; };
    const tip0 = -18, work = -19.5;
    m.drawUnder(R => { const q = pose(m.phase()); R.line(q.J1[0], q.J1[1], q.F[0], q.F[1], 2.6); R.pinAt(T0[0], T0[1]); });   // the treadle, behind the bench
    m.drawUnder(R => {
      R.ground(-44, -48, 50, -48);
      R.rect(-16, -30, 34, 10.5, 'wood', 1.1); R.rect(-14, -48, 4, 18, 'wood', 1); R.rect(12, -48, 4, 18, 'wood', 1);
      R.rect(-8, work - 6, 16, 6, 'iron', 1); R.hatchRect(-8, work - 6, 16, 6, 1.4);
      R.rect(-11, 40.5, 2.5, 18, 'iron', 1); R.rect(-13, 56, 2.2, 1, null, 0);
      // the frame: top bar, bottom bar, back and right side
      R.poly([[-10, 36], [26, 36], [26, -4], [-10, -4], [-10, -1], [23, -1], [23, 33], [-10, 33]], 'iron', 1.2);
      R.rect(-10, -4, 3, 40, 'iron', 1.1); R.rect(18, -48, 4, 44, 'iron', 1.1);
    });
    m.drawOver(R => {
      const t = m.phase(), q = pose(t), aL = thL(t), as = ths(t), g = R.g, y0 = q.Sp[1];
      // the hole, as deep as the drill has gone (it fades before the next)
      const u = K.mod(t, Tc), depth = Math.max(0, work - tip0 + D * smooth((Math.min(u, 7) - 1) / 6));
      if (depth > 0) { g.save(); g.globalAlpha = 1 - smooth((u - 9) / 0.9); R.rect(-1, work - depth, 2, depth, 'paper', 0.8); g.restore(); }
      // spindle (behind the small wheel), with chuck and drill
      K.drumSide(R, 0, y0 - 25, 50, 2.4, as, { r: 1.2, fill: 'steel', pitch: 1, shaft: false, vertical: true });
      R.rect(-2.2, y0 - 56, 4.4, 6, 'steel', 1); R.poly([[-0.9, y0 - 56], [0.9, y0 - 56], [0, y0 - 64]], 'steel', 1);
      R.rect(-2.4, y0 - 2, 4.8, 2, 'steel', 1);
      // bevel wheels: the large one (axis +x) and the small one (axis +y), about the common apex
      const ax = (v, L) => add3(Ap, mul3(v, L));
      frustum(R, ax([1, 0, 0], Li * Math.cos(dL)), ax([1, 0, 0], Lo * Math.cos(dL)), Li * Math.sin(dL), Lo * Math.sin(dL), aL, { n: zL, fill: 'brass' });
      R.rect(Ap[0] + Lo * Math.cos(dL), Ap[1] - 1.3, 30 - Lo * Math.cos(dL), 2.6, 'steel', 1);
      frustum(R, ax([0, 1, 0], Li * Math.cos(ds)), ax([0, 1, 0], Lo * Math.cos(ds)), Li * Math.sin(ds), Lo * Math.sin(ds), as, { n: zs, fill: 'brass' });
      // the handle, turning about the large wheel's shaft
      const hy = Ap[1] + 9 * Math.sin(aL); R.line(30, Ap[1], 30, hy, 2.4); R.rect(30, hy - 1, 6, 2, 'wood', 1);
      // the overhead lever, short link, rod and treadle
      R.line(q.Sp[0], q.Sp[1], q.J3[0], q.J3[1], 1.8);
      R.line(q.J2[0], q.J2[1], q.J3[0], q.J3[1], 2.6); R.line(q.J2[0], q.J2[1], q.J1[0], q.J1[1], 1.6);
      for (const p of [q.J3, q.J2, q.J1, q.Sp]) R.circle(p[0], p[1], R.lw(3.4), 'paper', 1);
      R.pinAt(Q[0], Q[1]);
      R.arrowArc(30, Ap[1], 12, PI * 0.15, PI * 0.45);
    });
    // ---- what must hold
    m.rel('the small wheel turns zL/zs times the large one, the opposite way about axes pointing from the apex', mm => thL(mm.phase()), mm => ths(mm.phase()), -zL / zs, 1e-9);
    m.touch('the bevel wheels’ pitch cones touch along one line (their cone angles add to 90°)', () => Math.abs(Lo * Math.sin(dL) / zL - Lo * Math.sin(ds) / zs), 1e-9);
    m.touch('the spindle stays in the small wheel’s feather (its keyed length covers the wheel at every depth)', mm => Math.max(0, pose(mm.phase()).d - (D + 0.01)), 1e-9);
    m.touch('the short link, lever and rod keep their lengths', mm => { const q = pose(mm.phase()); return Math.abs(Math.hypot(q.J3[0] - q.Sp[0], q.J3[1] - q.Sp[1]) - ls) + Math.abs(Math.hypot(q.J1[0] - q.J2[0], q.J1[1] - q.J2[1]) - lr) + Math.abs(Math.hypot(q.J3[0] - Q[0], q.J3[1] - Q[1]) - a2) + Math.abs(Math.hypot(q.J1[0] - T0[0], q.J1[1] - T0[1]) - at); }, 1e-6);
    m.touch('the drill goes down only as the treadle’s foot end goes down', mm => { const t = mm.phase(), a = pose(t), b = pose(t + 0.01); return Math.max(0, (b.F[1] - a.F[1]) * (b.d - a.d)); }, 1e-12);
    m.touch('the drill’s point is at the spindle’s depth', mm => { const q = pose(mm.phase()); return Math.abs((q.Sp[1] - 64) - (tip0 - q.d)); }, 1e-9);
    m.measure('Drill', () => (zL / zs).toFixed(2) + ' turns per turn of the handle');
    const F0 = pose(0).F; // the foot end (the input was measured at the rod's end of the treadle, which moves the other way)
    m.analysis = { cycle: Tc, input: { label: 'Treadle (foot end down)', unit: 'mm', fn: mm => F0[1] - pose(mm.phase()).F[1], effort: { value: 200, label: 'Foot on the treadle' } },
      outputs: [{ label: 'Drill fed down', unit: 'mm', fn: mm => pose(mm.phase()).d }, { label: 'Drill spindle', unit: '°', force: false /* turned by hand through the bevel wheels, not by the treadle */, fn: mm => ths(mm.phase()) * 180 / PI }],
      keys: ['travel', 'ratio'], notes: ['The levers multiply the foot’s force about (foot arm / rod arm) × (lever arms) ≈ ' + (af / at).toFixed(1) + ' : 1.'] };
    m.setView(-44, -50, 50, 61);
  };
  S[366].params = [
    { key: 'zL', label: 'Teeth on the large bevel wheel', min: 20, max: 48, step: 1, value: 30, unit: '' },
    { key: 'zs', label: 'Teeth on the small bevel wheel', min: 8, max: 20, step: 1, value: 12, unit: '' },
    { key: 'D', label: 'Feed of the drill', min: 1, max: 6, step: 0.5, value: 4, unit: 'mm' }
  ];
  S[366].note = 'Brown gives no proportions; the tooth numbers (30 and 12) and lever lengths are taken from his figure. A spring is assumed to lift the spindle when the treadle is let up.';
})();
