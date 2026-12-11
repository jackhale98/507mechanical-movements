/* No. 223: two shafts each carrying a large and a small toothed sector in two planes; large drives small, then small drives large, so the driven shaft turns quickly, then slowly. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;

  /* Brown's figure: two shafts one above the other, each with two sectors of different radii set in different planes (one behind the other);
     in the front plane the upper shaft's large sector gears with the lower shaft's small one, in the back plane the upper's small sector with
     the lower's large one. Driving the upper shaft steadily, the lower turns fast (R / r) while the front pair is in gear and slowly (r / R)
     while the back pair is. For one turn of each shaft per cycle with whole teeth, each sector pair must hold the same number of teeth
     n = zR zr / (zR + zr); with zR = 28, zr = 21, n = 12: the large sectors span 154°, the small 206° (Brown draws them nearer half and half).
     The back-plane sectors are drawn in iron, the front in brass. Each change-over happens at a tooth: the lower shaft's sectors have a tooth
     centred on each end of their arcs, the upper shaft's teeth stand half a pitch in. */
  const planeSectors = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), zR = q.zR ?? 28, zr = q.zr ?? 21, mo = q.module ?? 1.2, R = mo * zR / 2, r = mo * zr / 2, d = R + r, n = zR * zr / (zR + zr);
    if (Math.abs(n - Math.round(n)) > 1e-9) throw new Error('223: sectors would not hold whole teeth');
    const U = [0, d / 2], Lc = [0, -d / 2], ang = -PI / 2, pR = TAU / zR, pr = TAU / zr, a1 = n * pR; // a1: the upper's turn with the front pair in gear
    // upper shaft: large sector (front) in gear for phi in [0, a1], small (back) for [a1, TAU]; contact meets local angle ang - phi
    const dUR = ang - a1 + pR / 2, dUr = ang + pr / 2;
    const th1 = phi => ang + PI - (PI - zR * (ang - phi - dUR)) / zr; // front: lower small sector's tooth 0 (mesh() in mech.js)
    const th2raw = phi => ang + PI - (PI - zr * (ang - phi - dUr)) / zR; // back: lower large sector's tooth 0
    const dLR = th2raw(a1) - th1(a1); // so the lower shaft's angle is continuous at the change
    const low = phi => { const c = Math.floor(phi / TAU), f = phi - c * TAU; return (f < a1 ? th1(f) : th2raw(f) - dLR) - c * TAU; };
    const front = phi => mod(phi, TAU) < a1;
    // sector outlines: the teeth whose centres lie on the arc [a0, a0 + span] (local), closed to the boss
    const sector = (z, rr, d0, a0, span, edgeTeeth) => { const all = window.MechKit.gearOutline(z, rr, mo, false), p = TAU / z, idx = [];
      for (let i = 0; i < z; i++) { const u = mod(d0 + i * p - a0 + 1e-6, TAU); if (u <= span + 2e-6) idx.push([u, i]); }
      idx.sort((x, y) => x[0] - y[0]); const pts = [], rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
      const rf = rr - 1.25 * mo, e0 = a0 - (edgeTeeth ? p / 2 : 0), e1 = a0 + span + (edgeTeeth ? p / 2 : 0);
      pts.push([rf * Math.cos(e0), rf * Math.sin(e0)]);
      for (const [, i] of idx) for (let j = 0; j < 7; j++) pts.push(rot(all[i * 7 + j], d0));
      pts.push([rf * Math.cos(e1), rf * Math.sin(e1)]);
      const hub = 4.2; pts.push([hub * Math.cos(e1), hub * Math.sin(e1)]); for (let k = 1; k < 12; k++) { const a = e1 + (TAU - (e1 - e0)) * k / 12; pts.push([hub * Math.cos(a), hub * Math.sin(a)]); } pts.push([hub * Math.cos(e0), hub * Math.sin(e0)]);
      return pts; };
    const UR = sector(zR, R, dUR, ang - a1, a1, false), Ur = sector(zr, r, dUr, ang, TAU - a1, false);
    const a0Ls = -ang - th1(0) + PI * 0, LsA = PI / 2 - th1(0); // the lower small sector's arc starts where the contact (world PI/2) meets it at phi = 0
    const Ls = sector(zr, r, 0, LsA, n * pr, true), LR = sector(zR, R, dLR, LsA + n * pr, n * pR, true);
    m.baseSpeed = o.speed ?? 0.45;
    const up = m.kin(U[0], U[1], 0, 1); up.label = 'upper shaft';
    const lo = m.kin(Lc[0], Lc[1], low(0), 1); lo.label = 'lower shaft';
    const boss = R2 => { R2.circle(0, 0, 4.2, 'iron', 1.1); R2.hatchPoly(K.arcPts(0, 0, 2.6, 0, TAU, 20), 1); R2.line(4.2, 0, 7, 0, 1.6); };
    // back plane first (all four parts are drawn in one pass per body, so the back sectors go in drawUnder)
    m.drawUnder(R2 => { const g = R2.g, ph = m.phase();
      g.save(); g.translate(U[0], U[1]); g.rotate(ph); R2.poly(Ur, 'iron', 1.1); g.restore();
      g.save(); g.translate(Lc[0], Lc[1]); g.rotate(low(ph)); R2.poly(LR, 'iron', 1.1); g.restore(); });
    m.draw(up, R2 => { R2.poly(UR, 'brass', 1.1); boss(R2); });
    m.draw(lo, R2 => { R2.poly(Ls, 'brass', 1.1); boss(R2); });
    m.script(up, ph => ({ x: U[0], y: U[1], a: ph }));
    m.script(lo, ph => ({ x: Lc[0], y: Lc[1], a: low(ph) }));
    m.addPin(up, m.ground, U[0], U[1]); m.addPin(lo, m.ground, Lc[0], Lc[1]);
    // motion cues: the driving upper shaft's arrow, the lower shaft's (its length as its speed), which pair is in gear, and the planes' colours
    const xT = R + mo + 9;
    m.drawOver(R2 => { const ph = m.phase(), fr = front(ph), rA = R + mo + 1.8, h = 0.45, k = fr ? zR / zr : zr / zR;
      R2.arrowArc(U[0], U[1], rA, PI / 2 - h, PI / 2 + h, 'accent');
      R2.arrowArc(Lc[0], Lc[1], rA, -PI / 2 + h * k, -PI / 2 - h * k, 'accent');
      R2.text(fr ? 'front pair in gear:' : 'back pair in gear:', xT, 5, { size: 11, align: 'left' }); R2.text(fr ? 'lower shaft fast' : 'lower shaft slow', xT, -1, { size: 11, align: 'left' });
      R2.rect(xT, U[1] + 2, 4, 3, 'brass', 1); R2.text('front plane', xT + 6, U[1] + 3.5, { size: 9.5, align: 'left' });
      R2.rect(xT, U[1] - 4, 4, 3, 'iron', 1); R2.text('back plane', xT + 6, U[1] - 2.5, { size: 9.5, align: 'left' });
      R2.text('driver', U[0] + rA * Math.cos(PI / 2 - h) + 2, U[1] + rA * Math.sin(PI / 2 - h), { size: 9.5, align: 'left', color: 'accent' }); });
    // checks
    const inner = (a, b) => mm => { const f = mod(mm.phase(), TAU); return f > a + 0.03 && f < b - 0.03; };
    m.rel('front pair in gear: lower turns ' + (zR / zr).toFixed(3) + '× the upper, the other way', up, lo, -zR / zr, 0.005, inner(0, a1));
    m.rel('back pair in gear: lower turns ' + (zr / zR).toFixed(3) + '× the upper, the other way', up, lo, -zr / zR, 0.005, inner(a1, TAU));
    const wr = x => mod(x + pr / 2, pr) - pr / 2, wR = x => mod(x + pR / 2, pR) - pR / 2;
    m.touch('teeth interleave in whichever plane is in gear', mm => { const ph = mm.phase(), f = mod(ph, TAU); return front(ph) ? Math.abs(wr(low(ph) - th1(f))) : Math.abs(wR(low(ph) + dLR - th2raw(f))); }, 1e-9);
    m.touch('one turn of the lower shaft for each turn of the upper', mm => Math.abs(low(mm.phase() + TAU) - low(mm.phase()) + TAU), 1e-9);
    m.measure('Lower shaft', () => front(m.phase()) ? 'fast: large sector drives small (front plane)' : 'slow: small sector drives large (back plane)');
    m.analysis = {
      input: { label: 'Upper shaft', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Lower shaft', unit: '°', fn: () => low(m.phase()) * 180 / PI }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Teeth in each sector pair', unit: '', reduce: 'value', fn: () => n, digits: 0 },
        { label: 'Upper turn spent on the fast pair', unit: '°', reduce: 'value', fn: () => a1 * 180 / PI, digits: 0 }]
    };
    const s = R + mo + 3; m.setView(-s - 3, Lc[1] - s, xT + 26, U[1] + s);
  };
  S[223] = planeSectors();
  S[223].params = [
    { key: 'zR', label: 'Teeth (whole circle), large sectors', min: 12, max: 40, step: 1, value: 28, unit: '' },
    { key: 'zr', label: 'Teeth (whole circle), small sectors', min: 8, max: 40, step: 1, value: 21, unit: '' }
  ];
  S[223].feasible = p => { if (p.zr > p.zR) return 'The small sectors have more teeth than the large: swap the two numbers.';
    const n = p.zR * p.zr / (p.zR + p.zr); if (Math.abs(n - Math.round(n)) > 1e-9) return `Each pair of sectors must carry the same whole number of teeth, and together they must fill a turn of each shaft: ${p.zR} × ${p.zr} ÷ (${p.zR} + ${p.zr}) = ${n.toFixed(2)} is not whole. Pairs that work: 28 and 21, 24 and 12, 30 and 20, 30 and 15, 36 and 18, 40 and 24.`;
    return null; };
})();
