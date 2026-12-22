/* No. 223: two shafts each carrying four toothed sectors in four planes; they gear in pairs in turn, so the driven shaft's speed changes with their diameters. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K, rot = window.MechKit.rot;

  /* Brown's figure: two shafts one above the other. The upper carries four sectors of a quarter turn each: a large one (upper right), two of
     middle size (upper left, lower right) and a small one (lower left, close to the boss); the lower carries the four that gear with them,
     each larger as its fellow is smaller, and spanning as much more or less than a quarter turn: a small one of about half a turn (below),
     two middling and a tall narrow one. Each pair is in its own plane. Driven steadily, the upper shaft turns the lower quickly by the large
     sector, at a middling speed by the next, slowly by the small one, and at the middling speed again.
     With zU, zL the teeth the pair's whole circles would hold, zU + zL = Z is the same for all (the shafts' distance); the upper sectors hold
     n = zU / 4 teeth, so the lower ones span a quarter turn × zU / zL, and Z is found so that these make up one whole turn. The teeth scaled
     from the engraving are 12, 8, 3 and 8, which give Z = 70.5, as drawn. The change-overs fall at teeth: a lower sector has a tooth centred
     on each end of its arc, the upper sector's teeth stand half a pitch in. */
  const planeSectors = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), nL = q.n1 ?? 12, nM = q.n2 ?? 8, nS = q.n3 ?? 3, mo = q.module ?? 0.8, Q = PI / 2, ang = -Q;
    const n = [nL, nM, nS, nM], zU = n.map(k => 4 * k), turn = Z => zU.reduce((s, z) => s + z / (Z - z), 0) / 4; // the lower shaft's turn, in turns
    let lo0 = 4 * nL + 1e-6, hi0 = 20 * nL; for (let i = 0; i < 60; i++) { const c = (lo0 + hi0) / 2; if (turn(c) > 1) lo0 = c; else hi0 = c; }
    const Z = (lo0 + hi0) / 2, d = mo * Z / 2, zL = zU.map(z => Z - z), k = zU.map((z, i) => z / zL[i]); // k: speed of the lower shaft, by stage
    const L = [0]; for (let i = 0; i < 4; i++) L.push(L[i] - k[i] * Q); // the lower shaft's angle at each change
    const stage = ph => Math.min(3, Math.floor(mod(ph, TAU) / Q)), low = ph => { const c = Math.floor(ph / TAU), f = ph - c * TAU, i = Math.min(3, Math.floor(f / Q)); return L[i] - k[i] * (f - i * Q) + c * L[4]; };
    const U = [0, d / 2], Lc = [0, -d / 2], hub = 3, big = Math.max(...zU, ...zL) * mo / 2;
    // a sector on the arc from a0: teeth of pitch p at a0 + at, a0 + at + p...; closed to the boss (half a tooth beyond the arc where the end teeth stand on its ends)
    const sector = (z, a0, count, edge) => { const p = TAU / z, r = z * mo / 2, rf = Math.max(hub * 0.8, r - 1.25 * mo), tooth = window.MechKit.gearOutline(z, r, mo, false).slice(1, 7), pts = [];
      const e0 = a0 - (edge ? p / 2 : 0), e1 = a0 + count * p + (edge ? p / 2 : 0), at = (rr, a) => [rr * Math.cos(a), rr * Math.sin(a)];
      pts.push(at(rf, e0)); for (let j = 0; j < count + (edge ? 1 : 0); j++) for (const t of tooth) pts.push(rot(t, a0 + (j + (edge ? 0 : 0.5)) * p)); pts.push(at(rf, e1));
      for (let j = 0; j <= 8; j++) pts.push(at(hub * 0.8, e1 + (e0 - e1) * j / 8)); return pts; };
    // contact is on the line of centres: at the upper shaft's local angle ang - phase, and at the lower's PI / 2 - low
    const up4 = n.map((c, i) => sector(zU[i], ang - (i + 1) * Q, c, false)), lo4 = n.map((c, i) => sector(zL[i], Q - L[i], c, true));
    m.baseSpeed = o.speed ?? 0.45;
    const tone = ['brass', 'steel', 'iron', 'steel'], name = ['large', 'middle', 'small', 'middle'];
    const shaft = (P, label, a) => { const b = m.kin(P[0], P[1], a(0), 6); b.label = label; m.draw(b, R => { R.circle(0, 0, hub, 'iron', 1.1); R.hatchPoly(K.arcPts(0, 0, hub * 0.6, 0, TAU, 20), 1); }); m.script(b, ph => ({ x: P[0], y: P[1], a: a(ph) })); m.addPin(b, m.ground, P[0], P[1]); return b; };
    for (const i of [1, 3, 0, 2]) for (const [P, pts, a, label] of [[U, up4[i], ph => ph, 'upper shaft'], [Lc, lo4[i], low, 'lower shaft']]) { // the planes, back to front
      const b = m.kin(P[0], P[1], a(0), 1 + [1, 3, 0, 2].indexOf(i)); b.label = label; m.draw(b, R => R.poly(pts, tone[i], 1.1)); m.script(b, ph => ({ x: P[0], y: P[1], a: a(ph) })); }
    const up = shaft(U, 'upper shaft', ph => ph), lo = shaft(Lc, 'lower shaft', low);
    // motion cues: the driving upper shaft's arrow, the lower shaft's (its length as its speed) and which pair is in gear
    const xT = big + mo + 3, rU = 2 * nL * mo + mo + 1.8, rL = Math.max(...zL) * mo / 2 + mo + 1.8;
    m.drawOver(R => { const i = stage(m.phase()), h = 0.45, hl = Math.min(1.2, h * k[i]);
      R.arrowArc(U[0], U[1], rU, Q - h, Q + h, 'accent'); R.arrowArc(Lc[0], Lc[1], rL, -Q + hl, -Q - hl, 'accent');
      R.text('driver', U[0] + rU * Math.cos(Q - h) + 2, U[1] + rU * Math.sin(Q - h), { size: 9.5, align: 'left', color: 'accent' });
      R.text('in gear:', xT, 6, { size: 11, align: 'left' }); R.text(name[i] + ' upper sector', xT, 0, { size: 11, align: 'left' }); R.text('lower shaft ' + ['fast', 'middling', 'slow', 'middling'][i], xT, -6, { size: 11, align: 'left' }); });
    // checks
    n.forEach((c, i) => m.rel((i === 3 ? 'second ' : '') + name[i] + ' upper sector in gear: lower turns ' + k[i].toFixed(3) + '× the upper, the other way', up, lo, -k[i], 0.005, mm => { const f = mod(mm.phase(), TAU); return f > i * Q + 0.03 && f < (i + 1) * Q - 0.03; }));
    m.touch('teeth interleave in the plane in gear', mm => { const f = mod(mm.phase(), TAU), i = stage(f), pU = TAU / zU[i], pL = TAU / zL[i]; // each measured along its arc from its first tooth
      const u = ((i + 1) * Q - f - pU / 2) / pU, v = (L[i] - low(f)) / pL; return Math.abs(mod(u + v, 1) - 0.5); }, 1e-6);
    m.touch('one turn of the lower shaft for each turn of the upper', mm => Math.abs(low(mm.phase() + TAU) - low(mm.phase()) + TAU), 1e-6);
    m.touch('the sectors out of gear pass clear of one another', mm => { const ph = mm.phase(), s = stage(ph); let worst = 0;
      for (let i = 0; i < 4; i++) { if (i === s) continue; const near = Math.abs(mod(ph - (i + 0.5) * Q + PI, TAU) - PI) - Q / 2; if (near < 2 * TAU / Math.min(zU[i], zL[i])) continue; // the end teeth of a pair just leaving or about to enter are still beside each other
        const c = Math.cos(ph - low(ph)), sn = Math.sin(ph - low(ph)), t = rot([U[0] - Lc[0], U[1] - Lc[1]], -low(ph)); for (const a of up4[i]) if (K.pointIn(lo4[i], a[0] * c - a[1] * sn + t[0], a[0] * sn + a[1] * c + t[1])) worst = 1; }
      return worst; }, 0);
    m.measure('Lower shaft', () => ['fast', 'middling', 'slow', 'middling'][stage(m.phase())] + ': ' + k[stage(m.phase())].toFixed(2) + ' × the upper');
    m.analysis = {
      input: { label: 'Upper shaft', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Lower shaft', unit: '°', fn: () => low(m.phase()) * 180 / PI }],
      keys: ['ratio', 'accel'],
      extra: ['large', 'middle', 'small'].map((s, i) => ({ label: `Lower sector to the ${s} upper one spans`, unit: '°', reduce: 'value', fn: () => k[i] * 90, digits: 0 }))
        .concat({ label: 'Speed by the middle sectors, lower ÷ upper', unit: '×', reduce: 'value', fn: () => k[1], digits: 2 }),
      notes: ['The speed changes at once as one pair takes over from another, so in practice the end teeth of each sector would be eased to let them pass.']
    };
    m.setView(-big - mo - 3, Lc[1] - rL - 2, xT + 22, U[1] + Math.max(rU, big - d) + 3);
  };
  S[223] = planeSectors();
  S[223].params = [
    { key: 'n1', label: 'Teeth, large upper sector', min: 10, max: 16, step: 1, value: 12, unit: '' },
    { key: 'n2', label: 'Teeth, each middle upper sector', min: 6, max: 10, step: 1, value: 8, unit: '' },
    { key: 'n3', label: 'Teeth, small upper sector', min: 3, max: 6, step: 1, value: 3, unit: '' }
  ];
})();
