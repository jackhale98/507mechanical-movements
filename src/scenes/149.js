/* No. 149: two cams on one shaft lift two levers on a common pivot; a rod hung from each lever goes up and down. Parametric (Tune panel): lift of the egg cam, throw of the eccentric, where the rods hang on the levers. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;
  const segD = (Q, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], w = Math.max(0, Math.min(1, ((Q[0] - A[0]) * dx + (Q[1] - A[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(Q[0] - A[0] - w * dx, Q[1] - A[1] - w * dy); };
  const pointIn = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

  /* Brown's figure: two levers jointed at one point at the left, one behind the other; at the right their rollers rest on two cams fast
     on one shaft (an egg-shaped cam for the front lever, a larger eccentric for the one behind); a rod hangs from each lever and goes
     down through a guide. The levers fall onto the cams by their weight. Each lever's angle is found from contact: brought down from
     above until its roller meets its cam. Parameters: lever length Lv, cam shaft C, roller radius rr, rods' joints along the levers. */
  const camLevers = (o = {}) => m => {
    const P0 = m.params, Lv = o.Lv ?? 59, C = o.C ?? [55, -12.5], rr = o.rr ?? 2.2, N = 360, hA = P0.hA ?? 4.5, eB = P0.eB ?? 3.2;
    const camA = [], camB = []; // wheel frame outlines: the egg (front lever) and the eccentric (lever behind)
    for (let i = 0; i < N; i++) { const f = i / N * TAU, rA = 7 + hA * ((1 + Math.cos(f)) / 2) ** 2; camA.push([rA * Math.cos(f), rA * Math.sin(f)]); camB.push([eB + 10.5 * Math.cos(f), 10.5 * Math.sin(f)]); }
    const th = t => -t; // the cam shaft turns clockwise
    const offB = 2.1; // the eccentric is set at an angle to the egg on the shaft
    const world = (cam, a) => cam.map(([x, y]) => [C[0] + x * Math.cos(a) - y * Math.sin(a), C[1] + x * Math.sin(a) + y * Math.cos(a)]);
    const gap = (b, W) => { const q = [Lv * Math.cos(b), Lv * Math.sin(b)]; let d = 1e9; for (let i = 0; i < W.length; i++) d = Math.min(d, segD(q, W[i], W[(i + 1) % W.length])); return pointIn(W, q[0], q[1]) ? -d - rr : d - rr; };
    const settle = W => { let lo = 0.5; while (lo > -0.5 && gap(lo - 0.04, W) > 0) lo -= 0.04; let hi = lo; lo -= 0.04; for (let k = 0; k < 32; k++) { const mid = (lo + hi) / 2; if (gap(mid, W) > 0) hi = mid; else lo = mid; } return hi; };
    // faster, and the same answer: the roller's centre runs on the cam outline moved out by the roller radius; the lever comes to rest at
    // the highest angle at which the circle of radius Lv about its pivot meets that curve
    const offset = cam => cam.map((p, i) => { const a = cam[(i + cam.length - 1) % cam.length], b = cam[(i + 1) % cam.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return [p[0] + rr * dy / L, p[1] - rr * dx / L]; });
    const offA = offset(camA), offB2 = offset(camB);
    const rest = W => { let best = -Infinity; for (let i = 0; i < W.length; i++) { const p = W[i], q = W[(i + 1) % W.length], dp = Math.hypot(p[0], p[1]) - Lv, dq = Math.hypot(q[0], q[1]) - Lv;
      if (dp * dq > 0 || dp === dq) continue; const u = dp / (dp - dq), x = p[0] + u * (q[0] - p[0]), y = p[1] + u * (q[1] - p[1]); best = Math.max(best, Math.atan2(y, x)); } return isFinite(best) ? best : settle(W); };
    const cache = { t: null };
    const pose = t => { if (cache.t === t) return cache; const WA = world(camA, th(t)), WB = world(camB, th(t) + offB); Object.assign(cache, { t, WA, WB, bA: rest(world(offA, th(t))), bB: rest(world(offB2, th(t) + offB)) }); return cache; };
    const LA = P0.LA ?? o.LA ?? 37.5, LB = P0.LB ?? o.LB ?? 35, GA = [LA + 0.5, -34], GB = [LB - 0.5, -34];
    m.baseSpeed = 0.8;
    const shaft = m.kin(C[0], C[1], 0, 0); shaft.label = 'cam shaft';
    m.script(shaft, t => ({ x: C[0], y: C[1], a: th(t) }));
    const levA = m.kin(0, 0, 0, 5), levB = m.kin(0, 0, 0, 2); levA.label = 'front lever'; levB.label = 'lever behind';
    const lever = (R, L) => { R.link(L, 3.2, 'iron', [], null, []); R.circle(0, 0, 3.6, 'iron', 1.1); R.circle(0, 0, 1.4, 'paper', 1); R.circle(L, 0, rr, 'steel', 1.1); R.circle(L, 0, 0.8, 'paper', 0.8); };
    m.draw(levA, R => lever(R, Lv)); m.draw(levB, R => lever(R, Lv));
    m.script(levA, t => ({ x: 0, y: 0, a: pose(t).bA })); m.script(levB, t => ({ x: 0, y: 0, a: pose(t).bB }));
    m.addPin(levA, m.ground, 0, 0);
    // rods: from their joints on the levers down through fixed guides
    const rodA = m.kin(0, 0, 0, 6), rodB = m.kin(0, 0, 0, 3); rodA.label = 'front rod'; rodB.label = 'rod behind';
    for (const r of [rodA, rodB]) m.draw(r, R => { R.rect(0, -1, 42, 2, 'steel', 1); R.circle(0, 0, 1.9, 'steel', 1); R.circle(0, 0, 0.7, 'paper', 0.7); });
    const rodPose = (b, L, G) => { const p = [L * Math.cos(b), L * Math.sin(b)]; return { x: p[0], y: p[1], a: Math.atan2(G[1] - p[1], G[0] - p[0]) }; };
    m.script(rodA, t => rodPose(pose(t).bA, LA, GA)); m.script(rodB, t => rodPose(pose(t).bB, LB, GB));
    m.drawUnder(R => { const t = m.phase(), P = pose(t); R.poly(P.WB, 'iron', 1.1); R.circle(C[0], C[1], 3, 'steel', 1); for (const G of [GB, GA]) { R.rect(G[0] - 3.4, G[1] - 1.5, 6.8, 3, 'iron', 1); } R.mount(0, -4); });
    // the egg cam is in front of the eccentric (and behind the front lever)
    const front = m.kin(C[0], C[1], 0, 4); front.label = 'egg cam';
    m.draw(front, R => { R.poly(camA, 'brass', 1.1); R.circle(0, 0, 3, 'steel', 1); R.circle(0, 0, 1.2, 'paper', 0.8); });
    m.script(front, t => ({ x: C[0], y: C[1], a: th(t) }));
    m.addPin(front, m.ground, C[0], C[1]);
    m.touch('front lever\'s roller rests on the egg cam', mm => gap(levA.body.getAngle(), world(camA, front.body.getAngle())), 0.02);
    m.touch('the other roller rests on the eccentric', mm => gap(levB.body.getAngle(), world(camB, front.body.getAngle() + offB)), 0.02);
    m.rel('both cams turn with the shaft', front, shaft, 1, 0.001);
    const strokes = (() => { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (let i = 0; i < 72; i++) { const P = pose(i / 72 * TAU); a0 = Math.min(a0, LA * Math.sin(P.bA)); a1 = Math.max(a1, LA * Math.sin(P.bA)); b0 = Math.min(b0, LB * Math.sin(P.bB)); b1 = Math.max(b1, LB * Math.sin(P.bB)); } cache.t = null; return (a1 - a0).toFixed(1) + ' mm and ' + (b1 - b0).toFixed(1) + ' mm'; })();
    m.measure('Rod strokes, front and behind', () => strokes);
    m.setView(-8, -46, 72, 14);
    m.analysis = {
      input: { label: 'Cam shaft (clockwise)', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Front rod', unit: 'mm', fn: () => LA * Math.sin(levA.body.getAngle()) }, { label: 'Rod behind', unit: 'mm', fn: () => LB * Math.sin(levB.body.getAngle()) }],
      keys: ['travel', 'dwell', 'ratio', 'accel']
    };
  };
  S[149] = camLevers();
  S[149].params = [
    { key: 'hA', label: 'Lift of the egg cam (its radius 7 to 7 + lift)', min: 1, max: 9, step: 0.25, value: 4.5, unit: 'mm' },
    { key: 'eB', label: 'Throw of the eccentric', min: 0.5, max: 6, step: 0.1, value: 3.2, unit: 'mm' },
    { key: 'LA', label: 'Front rod, from the levers’ pivot', min: 15, max: 55, step: 0.5, value: 37.5, unit: 'mm' },
    { key: 'LB', label: 'Rod behind, from the levers’ pivot', min: 15, max: 55, step: 0.5, value: 35, unit: 'mm' }
  ];
  S[149].feasible = p => Math.abs(p.LA - p.LB) < 1.5 ? 'The two rods would hang on top of each other: set them at least 1.5 mm apart along the levers.' : (p.eB > 10.5 - 4 ? 'The eccentric must take the shaft inside it.' : null);
})();
