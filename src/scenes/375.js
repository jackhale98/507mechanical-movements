/* No. 375: a pair of edge runners (chasers) for crushing or grinding: their axle goes through the upright shaft, which carries them round an annular pan, rolling. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  // ---- a little orthographic 3D for turning frustums (x right, y up, z toward the viewer) ----
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm3 = a => mul3(a, 1 / Math.hypot(a[0], a[1], a[2]));
  function hull(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); }
  // frustum from centre c0 (radius r0) to c1 (radius r1), turned by ang about c0->c1 (right-hand rule); o.n surface lines (teeth);
  // o.T: a rigid motion applied to everything (for parts carried round by another); o.mark: a mark on the visible end face
  function frustum(R, c0, c1, r0, r1, ang, o = {}) {
    const T = o.T || (p => p), a = nrm3(sub3(c1, c0)), t = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = nrm3(cross3(a, t)), v = cross3(a, u), L = Math.hypot(...sub3(c1, c0));
    const ring = (c, r, b) => T(add3(c, add3(mul3(u, r * Math.cos(b)), mul3(v, r * Math.sin(b))))), dir = d => sub3(T(add3(c0, d)), T(c0)), pts = [];
    for (let i = 0; i < 40; i++) { const b = i / 40 * TAU; pts.push(ring(c0, r0, b), ring(c1, r1, b)); }
    R.poly(hull(pts.map(p => [p[0], p[1]])), o.fill || 'iron', 1.1);
    const aw = dir(a);
    for (let k = 0; k < (o.n || 0); k++) { const b = ang + k / o.n * TAU, e = add3(mul3(u, Math.cos(b)), mul3(v, Math.sin(b))), nz = dir(sub3(mul3(e, L), mul3(a, r1 - r0)))[2];
      if (nz <= 0.05 * L) continue; const p = ring(c0, r0, b), q = ring(c1, r1, b); R.line(p[0], p[1], q[0], q[1], 0.4 + 0.6 * nz / Math.hypot(L, r1 - r0)); }
    for (const [c, r, s] of [[c1, r1, 1], [c0, r0, -1]]) if (r > 0 && s * aw[2] > 0.02) { const d = []; for (let i = 0; i < 40; i++) { const p = ring(c, r, i / 40 * TAU); d.push([p[0], p[1]]); }
      R.poly(d, o.face || o.fill || 'iron', 1); if (o.mark) { const C = T(c); for (let k = 0; k < o.mark; k++) { const p = ring(c, r * 0.85, ang + k / o.mark * TAU); R.line(C[0], C[1], p[0], p[1], 1.2); } } }
  }
  /* Brown's elevation: across the top a horizontal bevel wheel on the upright shaft, driven by a bevel pinion on a horizontal shaft at
     the right; the upright shaft comes down through the frame to a box through which passes the runners' axle; the two runners, on
     edge, roll round in the pan. Drawn here in true projection, so the runners are seen to go round (turning edge-on to face-on).
     Each runner, carried round at its mean radius Rm by the shaft (Omega), rolls on the pan's floor: it turns Omega Rm/r about its
     axle (backwards about the axle pointing outward). Across its breadth the floor runs at different speeds, so the runner grinds
     with a twisting, rubbing action as well as by its weight. The bevels turn opposite ways about axes pointing from their apex. */
  S[375] = m => {
    const { Rm, rR } = m.params, zG = Math.round(m.params.zG), zP = 12, wR = 7, yF = -30, yr = yF + rR, Lo = 15, Li = 10, dG = Math.atan2(zG, zP), dP = PI / 2 - dG, yA = 30, wp = 1.6;
    m.baseSpeed = 1;
    const thP = t => wp * t, Om = t => thP(t) * zP / zG, spin = t => -Om(t) * Rm / rR;
    const Ry = (c, dx = 0, dy = 0) => p => [p[0] * Math.cos(c) + p[2] * Math.sin(c) + dx, p[1] + dy, -p[0] * Math.sin(c) + p[2] * Math.cos(c)];
    m.drawUnder(R => {
      R.ground(-48, yF - 6, 48, yF - 6);
      for (const s of [-1, 1]) R.rect(s * 42 - 2.5, yF - 6, 5, yA + 12 - yF + 6, 'wood', 1.1);
      R.rect(-44.5, yA + 6, 89, 4, 'wood', 1.1); R.rect(-44.5, 14, 89, 3.5, 'wood', 1.1);
      // the pan: its far half (the floor and the back of the outer wall)
      R.poly([[-Rm - wR, yF], [Rm + wR, yF], [Rm + wR + 3, yF - 6], [-Rm - wR - 3, yF - 6]], 'iron', 1.1);
      R.rect(-Rm - wR - 3, yF, 2 * (Rm + wR + 3), 3.5, 'iron', 1); R.hatchRect(-Rm - wR - 3, yF - 6, 2 * (Rm + wR + 3), 6, 1.5);
    });
    m.drawOver(R => {
      const t = m.phase(), O = Om(t), T = Ry(O), items = [];
      for (const s of [1, -1]) { const c0 = [s * (Rm - wR / 2), yr, 0], c1 = [s * (Rm + wR / 2), yr, 0], zc = T([s * Rm, yr, 0])[2];
        items.push({ z: zc, draw: () => { const a0 = T([0, yr, 0]), a1 = T([s * (Rm - wR / 2), yr, 0]); R.line(a0[0], a0[1], a1[0], a1[1], 2.4);
          frustum(R, c0, c1, rR, rR, spin(t), { n: 24, fill: 'iron', T, mark: 4, face: 'iron' }); } }); }
      items.push({ z: 0, draw: () => { R.rect(-1.6, yr - 3, 3.2, yA - yr, 'steel', 1); frustum(R, [0, yr - 4, 0], [0, yr + 4, 0], 3.2, 3.2, O, { n: 4, fill: 'iron', T }); } });
      items.sort((p, q) => p.z - q.z); for (const it of items) it.draw();
      // the bevels at the top
      frustum(R, [0, yA - Li * Math.cos(dG), 0], [0, yA - Lo * Math.cos(dG), 0], Li * Math.sin(dG), Lo * Math.sin(dG), -O, { n: zG, fill: 'brass' });
      frustum(R, [Li * Math.cos(dP), yA, 0], [Lo * Math.cos(dP), yA, 0], Li * Math.sin(dP), Lo * Math.sin(dP), thP(t), { n: zP, fill: 'brass' });
      R.rect(Lo * Math.cos(dP), yA - 1.2, 42 - Lo * Math.cos(dP), 2.4, 'steel', 1);
      // the pan's near wall, low, in front
      R.rect(-Rm - wR - 3, yF - 6, 2 * (Rm + wR + 3), 2.5, 'iron', 1);
    });
    // ---- what must hold
    m.rel('the upright shaft turns zP/zG of the pinion (bevels, opposite ways about axes from the apex)', mm => thP(mm.phase()), mm => Om(mm.phase()), zP / zG, 1e-9);
    m.rel('each runner rolls: Rm/r turns about its axle (backwards, pointing out) per turn of the shaft', mm => Om(mm.phase()), mm => spin(mm.phase()), -Rm / rR, 1e-9);
    m.touch('the runners stand on the pan’s floor', () => yr - rR - yF, 1e-9);
    m.touch('no slip at the runner’s mid-breadth: carried round at Omega Rm, it rolls back at the same speed', mm => { const t = mm.phase(), d = 1e-4, Ov = (Om(t + d) - Om(t - d)) / (2 * d), sv = (spin(t + d) - spin(t - d)) / (2 * d); return Ov * Rm + sv * rR; }, 1e-6);
    m.touch('the pitch cones of the bevels meet on one line', () => Math.abs(Lo * Math.sin(dG) / zG - Lo * Math.sin(dP) / zP), 1e-9);
    m.measure('Runners', () => (Rm / rR).toFixed(2) + ' turns on their axle per turn of the shaft');
    m.analysis = { input: { label: 'Pinion', unit: '°', fn: mm => thP(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Upright shaft', unit: '°', fn: mm => Om(mm.phase()) * 180 / PI }, { label: 'Runner on its axle', unit: '°', force: false /* it rolls on the pan; the work is done dragging it round, through the upright shaft */, fn: mm => spin(mm.phase()) * 180 / PI }],
      keys: ['ratio'], extra: [{ label: 'Scrub across the breadth (inner edge to outer, per turn)', unit: 'mm', reduce: 'value', fn: () => TAU * wR }],
      notes: ['Only the runner’s mid-breadth rolls truly: nearer the shaft the ground it covers is shorter, further out longer, so its inner edge slips back as it goes and its outer edge is dragged forward, which is what grinds.'] };
    m.setView(-48, yF - 8, 48, yA + 12);
  };
  S[375].params = [
    { key: 'Rm', label: 'Runners’ mean track radius', min: 16, max: 28, step: 0.5, value: 22, unit: 'mm' },
    { key: 'rR', label: 'Runner radius', min: 10, max: 18, step: 0.5, value: 14, unit: 'mm' },
    { key: 'zG', label: 'Teeth on the shaft’s bevel wheel (pinion 12)', min: 16, max: 40, step: 1, value: 30, unit: '' }
  ];
  S[375].feasible = p => p.Rm - 3.5 < 4 ? 'The runners would foul the shaft.' : null;
})();
