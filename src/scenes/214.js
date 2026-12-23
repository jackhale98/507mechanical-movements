/* No. 214: winding stop: two wheels of different numbers of teeth gear together, each with a finger fast on its arbor; the fingers pass one another until, after several turns, they meet and stop the winding. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, pointIn } = K;

  /* Brown's figure: two spur wheels in gear, the left a little larger, each with a tapering finger fixed on its squared arbor; the fingers
     lie in one plane above the wheels and are long enough to reach past the line between the arbors. Brown gives no text beyond "compare
     with 212". With different numbers of teeth (here 12 and 10) the two fingers point at one another only once in every z2/gcd turns of
     the left wheel (5 turns here); on the turns between, when one finger points across, the other is pointed well aside (72° on), so they
     pass. Between two meetings the left (winding) arbor can make just under 5 turns; at each end the fingers bear on each other and the
     motion reverses, as in 212. The numbers of teeth are not legible in the engraving: 12 and 10 are taken as drawn proportions. */
  const fingerStop = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), z1 = q.z1 ?? 12, z2 = q.z2 ?? 10, mo = q.module ?? 3, r1 = mo * z1 / 2, r2 = mo * z2 / 2, d = r1 + r2;
    const A = [-d / 2, 0], B = [d / 2, 0];
    const L1 = (q.f1 ?? 66) / 100 * d, L2 = (q.f2 ?? 62) / 100 * d, hub = q.hub ?? 4;
    // the right wheel's angle from the left's (external gears: opposite ways; teeth interleaved as mech.js mesh())
    const th2 = t1 => PI - PI / z2 - z1 / z2 * t1;
    // finger outline in its arbor's frame: a round boss tapering to a point along +x
    const finger = (L, h) => { const p = [], be = Math.asin(h / L); for (let i = 0; i <= 18; i++) { const a = PI / 2 + be + (PI - 2 * be) * i / 18; p.push([h * Math.cos(a), h * Math.sin(a)]); } p.push([L, 0]); return p.reverse(); };
    const F1 = finger(L1, hub), F2 = finger(L2, hub * 0.95);
    const f2 = PI; // finger 2 points at finger 1 when both arbors are at angle 0 (the fingers then overlap: a stop lies near there)
    const place = (P, c, a) => P.map(q => [c[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), c[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a)]);
    const poly1 = t1 => place(F1, A, t1), poly2 = t1 => place(F2, B, th2(t1) - th2(0) + f2);
    const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
    const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const sD = (a, b, c, e) => cr(a, b, c) * cr(a, b, e) < 0 && cr(c, e, a) * cr(c, e, b) < 0 ? 0 : Math.min(segD(a, c, e), segD(b, c, e), segD(c, a, b), segD(e, a, b)); // distance between two segments
    const gap = t1 => { const a2 = th2(t1) - th2(0) + f2, T1p = [A[0] + L1 * Math.cos(t1), A[1] + L1 * Math.sin(t1)], T2p = [B[0] + L2 * Math.cos(a2), B[1] + L2 * Math.sin(a2)];
      const far = sD(A, T1p, B, T2p) - 2 * hub; if (far > 0.5) return far; // the fingers lie within hub of their centre lines: plainly apart
      const P = poly1(t1), Q = poly2(t1);
      for (const p of P) if (pointIn(Q, p[0], p[1])) return -1; for (const q of Q) if (pointIn(P, q[0], q[1])) return -1;
      let best = 1e9; for (const p of P) for (let i = 0; i < Q.length; i++) best = Math.min(best, segD(p, Q[i], Q[(i + 1) % Q.length]));
      for (const q of Q) for (let i = 0; i < P.length; i++) best = Math.min(best, segD(q, P[i], P[(i + 1) % P.length])); return best; };
    // the free run: scan one full period of the pair (z2 / gcd turns of the left arbor) for the longest stretch with the fingers apart,
    // then refine its two ends to the touching points
    // march through one full period, in steps no longer than the fingers could close the gap in (so no graze is missed), noting where
    // they meet and part; each change is refined by bisection
    const gcd = (x, y) => y ? gcd(y, x % y) : x, per = TAU * z2 / gcd(z1, z2), vmax = L1 + z1 / z2 * L2;
    const bis = (a, b) => { const fa = gap(a) > 0; for (let k = 0; k < 36; k++) { const c = (a + b) / 2; if ((gap(c) > 0) === fa) a = c; else b = c; } return [a, b]; };
    const ch = []; let t = 0, g = gap(0), f0 = g > 0, fPrev = f0;
    while (t < per) { const stp = fPrev ? Math.min(0.05, Math.max(0.0005, 0.9 * g / vmax)) : 0.005, t2 = Math.min(per, t + stp), g2 = gap(t2), f2 = g2 > 0;
      if (f2 !== fPrev) { const [x0, x1] = bis(t, t2); ch.push({ at: f2 ? x1 : x0, free: f2 }); } t = t2; g = g2; fPrev = f2; }
    // free stretches (cyclic): from a parting to the next meeting
    let lo = 0, hi = 0;
    ch.forEach((c, i) => { if (!c.free) return; const nx = ch.slice(i + 1).find(d => !d.free) || (ch.find(d => !d.free) ? { at: ch.find(d => !d.free).at + per } : null); if (nx && nx.at - c.at > hi - lo) { lo = c.at; hi = nx.at; } });
    if (hi > lo) { hi = bis(hi - 0.001, hi)[0]; }
    if (hi - lo < 0.2) throw new Error('214: the fingers never part');
    // the left arbor is wound to and fro between the two stops at a steady rate: its angle is a triangle wave of the phase
    const span = hi - lo, T1 = ph => { const u = K.mod(ph + span / 2, 2 * span); return lo + (u < span ? u : 2 * span - u); };
    const drv = m.kin(A[0], A[1], T1(0), 1); m.addPin(drv, m.ground, A[0], A[1]); drv.label = 'winding arbor (left wheel)';
    const o1 = window.MechKit.gearOutline(z1, r1, mo, false), o2 = window.MechKit.gearOutline(z2, r2, mo, false);
    const sq = R => { R.rect(-1.6, -1.6, 3.2, 3.2, 'steel', 1); R.circle(0, 0, 0.8, 'iron', 0.6); };
    m.draw(drv, R => { R.poly(o1, 'brass', 1.15); R.circle(0, 0, r1 - 1.25 * mo - 1.2, null, 0.5); R.poly(F1, 'steel', 1.2); sq(R); });
    const wh = m.kin(B[0], B[1], th2(0), 1); wh.label = 'right wheel';
    m.draw(wh, R => { R.poly(o2, 'brass', 1.15); R.circle(0, 0, r2 - 1.25 * mo - 1.2, null, 0.5); const g = R.g; g.save(); g.rotate(f2 - th2(0)); R.poly(F2, 'steel', 1.2); g.restore(); sq(R); });
    m.script(drv, ph => ({ x: A[0], y: A[1], a: T1(ph) }));
    m.script(wh, ph => ({ x: B[0], y: B[1], a: th2(T1(ph)) }));
    m.addPin(wh, m.ground, B[0], B[1]);
    drv.z = 1; wh.z = 2;
    m.baseSpeed = o.speed ?? 3.2;
    const t1 = () => T1(m.phase()); // the left arbor's angle
    m.rel('right wheel turns ' + (z1 / z2).toFixed(2) + ' times the left, the other way', drv, wh, -z1 / z2, 0.01, mm => K.mod(mm.phase() + span / 2, 2 * span) < span - 0.05); // on the winding stroke
    m.touch('the fingers never overlap', () => Math.max(0, -gap(t1())), 0.001);
    m.touch('at each end of the run the fingers bear on each other', mm => { const ph = mm.phase(); const t = t1(), e = Math.min(t - lo, hi - t); if (e > 0.05) return 0; return Math.max(0, gap(t) - 50 * e) + gap(lo) + gap(hi); }, 0.01); // the gap closes to nothing at the ends
    const turns = (hi - lo) / TAU;
    m.measure('Turns of the winding arbor between the stops', () => turns.toFixed(2));
    m.measure('Left arbor', () => ((t1() - lo) / TAU).toFixed(2) + ' turns from the first stop');
    m.analysis = { force: false /* no force block: a winding stop. The stop-wheel only counts the turns and carries no load beyond its own friction; the force that matters is the arbor's torque taken by the stop at the end */,
      input: { label: 'Left (winding) arbor', unit: '°', fn: () => t1() * 180 / PI },
      outputs: [{ label: 'Right wheel', unit: '°', fn: () => th2(t1()) * 180 / PI }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Turns of the winding arbor between the stops', unit: '', reduce: 'value', fn: () => turns, digits: 2 },
        { label: 'Fingers meet once in', unit: 'turns', reduce: 'value', fn: () => z2 / gcd(z1, z2), digits: 0 }],
      cycle: 2 * span
    };
    const vx = Math.max(L1, r1 + mo) + 4, vx2 = Math.max(L2, r2 + mo) + 4, vy = Math.max(L1, L2, r1 + mo) + 4;
    m.setView(A[0] - vx, -vy, B[0] + vx2, vy);
  };
  S[214] = fingerStop();
  S[214].params = [
    { key: 'z1', label: 'Teeth, left (winding) wheel', min: 6, max: 24, step: 1, value: 12, unit: '' },
    { key: 'z2', label: 'Teeth, right wheel', min: 6, max: 24, step: 1, value: 10, unit: '' },
    { key: 'f1', label: 'Left finger, of the distance between the arbors', min: 46, max: 84, step: 1, value: 66, unit: '%' },
    { key: 'f2', label: 'Right finger, of the same', min: 42, max: 84, step: 1, value: 62, unit: '%' }
  ];
  S[214].feasible = p => { const d = 1.5 * (p.z1 + p.z2), L1 = p.f1 / 100 * d, L2 = p.f2 / 100 * d;
    if (L1 + L2 < d + 2) return `The fingers together (${(L1 + L2).toFixed(1)} mm) don’t reach across the ${d.toFixed(1)} mm between the arbors, so they never meet and nothing stops the winding. Lengthen them.`;
    if (L1 > d - 5 || L2 > d - 5) return 'A finger is long enough to strike the other wheel’s arbor. Shorten it to less than the distance between the arbors less the boss.';
    return null; };
})();
