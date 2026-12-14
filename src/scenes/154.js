/* No. 154: studs on a turning disk press down one arm of a bell crank; its other arm pulls a cord over a pulley and lifts a weight, which brings the crank back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* Brown's view: the disk on its standard at the left, three studs on its face; the bell crank on a bracket at the right, its short
     horizontal arm reaching in over the disk, its upright arm tied to a cord that goes over a pulley and down to a weight.
     The disk turns clockwise: a stud coming down the right side presses the arm down, the crank turns anticlockwise, the upright arm leans
     over and draws in the cord, and the weight rises. When the stud slides off the arm's end the weight falls, turning the crank back until
     the arm comes up against a stop on the bracket (added here: Brown does not show what holds it), and it waits for the next stud.
     Contacts are computed (stud on the arm's flank or its rounded end); the crank's angle over one stud period is found once by sweeping
     those contacts, the fall taken as uniformly accelerated, and then looked up from the phase. The cord keeps its length exactly. */
  const studBellCrank = (o = {}) => m => {
    const n = o.n ?? 3, Rd = o.Rd ?? 30, rs = o.rs ?? 27, rp = o.rp ?? 2.4, a0 = o.a0 ?? PI / 2;
    const L = o.L ?? [50, -8], La = o.La ?? 34, Lu = o.Lu ?? 30, hw = o.hw ?? 2, del = o.del ?? -PI / 2, aStop = o.aStop ?? 185 * PI / 180;
    const C = o.C ?? [73, 64], rq = o.rq ?? 8, Rb = o.Rb ?? 8, yG = o.yG ?? -36, Lc = o.Lc ?? 128;
    const c = rp + hw, per = TAU / n;
    m.baseSpeed = o.speed ?? 0.8;
    const studs = ph => { const out = []; for (let k = 0; k < n; k++) { const a = a0 + k * per - ph; out.push([rs * Math.cos(a), rs * Math.sin(a)]); } return out; };
    // the arm angle (pointing left, measured anticlockwise; larger = end lower) at which a stud at S bears on its upper side
    const armOn = Sx => { const dx = Sx[0] - L[0], dy = Sx[1] - L[1], d = Math.hypot(dx, dy); let base = Math.atan2(dy, dx); if (base < 0) base += TAU;
      if (d <= c) return -Infinity; const along = Math.sqrt(d * d - c * c);
      if (along <= La) return base + Math.asin(c / d);
      if (d > La + c) return -Infinity; return base + Math.acos((La * La + d * d - c * c) / (2 * La * d)); };
    const N = 3000, tabA = new Float64Array(N + 1), tabP = new Uint8Array(N + 1);
    let a = aStop, om = 0; const acc = o.fall ?? 12;
    for (let rep = 0; rep < 4; rep++) for (let i = 0; i <= N; i++) {
      const ph = i / N * per, dph = per / N; let dem = -Infinity; for (const q of studs(ph)) { const v = armOn(q); if (v > PI / 2) dem = Math.max(dem, v); }
      let pushed = false; if (dem >= a - 1e-9 && dem > aStop) { a = dem; om = 0; pushed = true; } else { om += acc * dph; a = Math.max(aStop, dem, a - om * dph); if (a === aStop) om = 0; }
      if (rep === 3) { tabA[i] = a; tabP[i] = pushed ? 1 : 0; }
    }
    const A = ph => { const f = mod(ph, per) / per * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tabA[i] * (1 - u) + tabA[i + 1] * u; };
    const pushing = ph => tabP[Math.round(mod(ph, per) / per * N)] === 1;
    // the cord: from the upright arm's end up to the pulley, over it clockwise, and down its right side to the weight
    const tip = ph => { const g = A(ph) + del; return [L[0] + Lu * Math.cos(g), L[1] + Lu * Math.sin(g)]; };
    const cord = ph => { const T = tip(ph), [, Q] = K.tangentLine(T, 0, C, -rq); const at = Math.atan2(Q[1] - C[1], Q[0] - C[0]);
      const free = Math.hypot(Q[0] - T[0], Q[1] - T[1]), arc = rq * at; return { T, Q, at, used: free + arc }; };
    const yW = ph => C[1] - (Lc - cord(ph).used); // the weight's hook

    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'paper', 1.3); for (let k = 0; k < n; k++) { const q = rot([rs, 0], a0 + k * per); R.circle(q[0], q[1], rp, 'steel', 1); } });
    m.script(disk, ph => ({ x: 0, y: 0, a: -ph }));
    const stand = m.kin(0, 0, 0, 2);
    m.draw(stand, R => { const g = R.g; g.beginPath(); g.moveTo(-14, yG + 2.5); g.bezierCurveTo(-8, yG + 8, -6.5, -4, -6.5, 0); g.arc(0, 0, 6.5, PI, 0, true); g.bezierCurveTo(6.5, -4, 8, yG + 8, 14, yG + 2.5); g.closePath(); R.fillStroke('paper', 1.2);
      R.rect(-21, yG, 42, 2.5, 'paper', 1.1); R.circle(0, 0, 3, 'steel', 1);
      g.beginPath(); g.moveTo(L[0] - 13, yG + 2.5); g.bezierCurveTo(L[0] - 6, yG + 6, L[0] - 5.5, L[1] - 3, L[0] - 5.5, L[1]); g.arc(L[0], L[1], 5.5, PI, 0, true); g.lineTo(L[0] + 5.5, yG + 2.5); g.closePath(); R.fillStroke('paper', 1.2);
      R.rect(L[0] - 18, yG, 26, 2.5, 'paper', 1.1); });
    const stop = [L[0] + (La * 0.45) * Math.cos(aStop) + (hw + 1.5) * Math.sin(aStop), L[1] + (La * 0.45) * Math.sin(aStop) - (hw + 1.5) * Math.cos(aStop)];
    const crank = m.kin(L[0], L[1], aStop, 4); crank.label = 'bell crank';
    m.draw(crank, R => { R.link(La, 2 * hw, 'steel', [], null, []); const g = R.g; g.save(); g.rotate(del); R.link(Lu, 2 * hw, 'steel', [Lu], null, []); g.restore(); R.circle(0, 0, 3.4, 'steel', 1.1); });
    m.script(crank, ph => ({ x: L[0], y: L[1], a: A(ph) }));
    m.addPin(crank, m.ground, L[0], L[1]); m.addPin(stand, m.ground, 0, 0);
    const wt = m.kin(C[0] + rq, 0, 0, 3); wt.label = 'weight';
    m.draw(wt, R => { R.circle(0, -2.2, 1.8, null, 1.2); R.circle(0, -4 - Rb, Rb, 'iron', 1.3); R.circle(-2.5, -4 - Rb + 2.5, 1.4, 'paper', 0); });
    m.script(wt, ph => ({ x: C[0] + rq, y: yW(ph), a: 0 }));
    const yW0 = yW(0);
    m.drawUnder(R => { R.ground(-40, yG, C[0] + 22, yG); R.circle(stop[0], stop[1], 1.5, 'iron', 1); });
    m.drawOver(R => { const ph = m.phase(), k = cord(ph), y = yW(ph), g = R.g;
      R.rope([k.T, k.Q], 1.1); R.rope(K.arcPts(C[0], C[1], rq, k.at, 0, 10), 1.1); R.rope([[C[0] + rq, C[1]], [C[0] + rq, y]], 1.1);
      g.save(); g.translate(C[0], C[1]); g.rotate((y - yW0) / rq); R.pulley(rq, 'iron', 0); g.restore(); R.pinAt(C[0], C[1]); R.line(C[0], C[1] + rq, C[0], C[1] + rq + 5, 1.4); R.ground(C[0] + 8, C[1] + rq + 5, C[0] - 8, C[1] + rq + 5);
      R.text(pushing(ph) ? 'a stud presses the arm down: the weight rises' : A(ph) > aStop + 1e-3 ? 'the weight falls and turns the crank back' : '', 10, yG - 6, { size: 11 }); });

    // checks
    m.touch('no stud cuts into the arm', mm => { const ph = mm.phase(), ang = A(ph), u = [Math.cos(ang), Math.sin(ang)]; let w = 0;
      for (const q of studs(ph)) { const d = [q[0] - L[0], q[1] - L[1]], t = Math.max(0, Math.min(La, d[0] * u[0] + d[1] * u[1])); w = Math.max(w, c - Math.hypot(d[0] - t * u[0], d[1] - t * u[1])); } return w > 0 ? w : 0; }, 0.03);
    m.touch('while pressing, the stud bears on the arm', mm => { const ph = mm.phase(); if (!pushing(ph) || !pushing(ph - 0.02) || !pushing(ph + 0.02)) return 0; const ang = A(ph), u = [Math.cos(ang), Math.sin(ang)]; let best = Infinity;
      for (const q of studs(ph)) { const d = [q[0] - L[0], q[1] - L[1]], t = Math.max(0, Math.min(La, d[0] * u[0] + d[1] * u[1])); best = Math.min(best, Math.hypot(d[0] - t * u[0], d[1] - t * u[1]) - c); } return best; }, 0.03);
    m.touch('while a stud presses, the weight only rises', mm => { const ph = mm.phase(); return pushing(ph) && pushing(ph + 0.01) ? Math.max(0, yW(ph) - yW(ph + 0.01)) : 0; }, 1e-6);
    m.touch('the cord keeps its length: the weight rises as much as the cord is drawn in', mm => wt.body.getPosition().y - (C[1] - (Lc - cord(mm.phase()).used)), 1e-6);
    let lo = Infinity, hi = -Infinity; for (let i = 0; i <= 200; i++) { const y = yW(i / 200 * per); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    m.measure('Weight lift', () => (hi - lo).toFixed(1) + ' units, ' + n + ' lifts per turn of the disk');
    m.analysis = {
 input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Weight', unit: 'mm', fn: mm => yW(mm.phase()), driven: mm => pushing(mm.phase()) /* a stud pressing the crank; the weight brings it back */ },
        { label: 'Bell crank', force: false /* the same drive seen at the crank: its force block is on the weight */, unit: '°', fn: mm => A(mm.phase()) * 180 / PI }], keys: ['travel', 'dwell', 'accel'], cycle: per,
      notes: ['The studs press the crank and lift the weight; the weight brings it back by itself. The force figures are for the lifts alone.'] };
    m.setView(-38, yG - 11, C[0] + 22, C[1] + rq + 8);
  };
  S[154] = m => studBellCrank(m.params)(m);
  S[154].params = [
    { key: 'rs', label: 'Radius of the studs on the disk', min: 24, max: 28.5, step: 0.5, value: 27, unit: 'mm' },
    { key: 'La', label: 'Arm the studs press', min: 30, max: 38, step: 0.5, value: 34, unit: 'mm' },
    { key: 'Lu', label: 'Arm the cord pulls', min: 22, max: 36, step: 0.5, value: 30, unit: 'mm' }
  ];
})();
