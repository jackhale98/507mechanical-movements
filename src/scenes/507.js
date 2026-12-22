/* No. 507: epicyclic train for a very slow motion: two nearly equal pairs of wheels on a turning arm, their sun wheels driven opposite ways by one bevel wheel C: 25,000 turns of the arm to one of C. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure, an elevation: the fixed upright shaft m p; on it a long sleeve with the bevel pinion D at its foot and the wheel E at
     its head; over that a shorter sleeve with the bevel pinion A and the wheel H; the bevel wheel C, on its own shaft a, gearing with A
     above its centre and D below, so that A and D (and with them H and E) turn opposite ways at ten times C's speed; and the arm m n,
     turning freely on the shaft's top, carrying on its stud at n the united wheels F (gearing with E) and G (with H). Willis: the train
     E–F–G–H has the value (61·41)/(49·51) = 2501/2499; with E and H turning at −ω and +ω... the arm must turn ω(k + 1)/(k − 1) =
     2500 ω, so with A, D 10 : 1 on C the arm makes 25,000 turns to one of C, as Brown says. Driven here by the arm, the slow motions
     of E, H and C are shown by their readings. E, F and G, H can't share one tooth size and one centre distance (61 + 49 ≠ 41 + 51), so
     the pairs are of slightly different pitch (here F and G come out the same diameter). */
  S[507] = m => {
    const { zE, zF, zG, zH } = m.params, zA = 10, zC = 100, kv = zE * zG / (zF * zH), d = 22, m1 = 2 * d / (zE + zF), m2 = 2 * d / (zG + zH);
    const rE = m1 * zE / 2, rF = m1 * zF / 2, rG = m2 * zG / 2, rH = m2 * zH / 2, rA = 2, rC = rA * zC / zA;
    const R = (kv + 1) / (kv - 1) * zC / zA;                                                              // arm turns per turn of C
    const phi = t => t, thC = t => phi(t) / R, thA = t => -zC / zA * thC(t), thD = t => zC / zA * thC(t), thE = thD, thH = thA;
    const thF = t => phi(t) - zE / zF * (thE(t) - phi(t)), thG = thF;
    const yD = -34, yC = yD + rC, yA = yC + rC, yH = yA + 10, yE = yH + 6, yArm = yE + 6;
    m.baseSpeed = 0.8;
    const arm = m.kin(0, 0, 0, 0); arm.label = 'arm m n'; m.script(arm, t => ({ x: 0, y: 0, a: phi(t) }));
    const prt = (label, fn) => { const p = m.kin(0, 0, 0, 0); p.label = label; m.script(p, t => ({ x: 0, y: 0, a: fn(t) })); return p; };
    const pC = prt('C', thC), pE = prt('E (long sleeve, with D)', thE), pH = prt('H (short sleeve, with A)', thH), pF = prt('F and G (on the arm)', thF);
    const edge = (R2, x, y, r, a, th, fill) => K.drumSide(R2, x, y, th, 2 * r, a, { vertical: true, r, fill, teeth: true, pitch: 1.6, shaft: false });
    m.drawUnder(R2 => { const g = R2.g;
      R2.rect(-22, yD - 10, 60, 3, 'iron', 1.2); R2.hatchRect(-22, yD - 10, 60, 3, 1.6); R2.rect(-1, yD - 7, 2, yArm - yD + 7, 'steel', 1);
      R2.poly([[rA + 12, yD - 7], [rA + 20, yD - 7], [rA + 20, yC + 4], [rA + 12, yC + 4]], 'iron', 1.1); R2.text('a', rA + 22, yC, { size: 10 });
      R2.text('m', -4, yArm + 4, { size: 10 }); R2.text('p', -3.5, yD - 5, { size: 9 }); });
    m.drawOver(R2 => { const t = m.phase(), g = R2.g, ph = phi(t), xn = d * Math.cos(ph), zn = d * Math.sin(ph);
      const planets = () => { R2.rect(xn - 0.8, yH - 2, 1.6, yArm - yH + 2, 'steel', 0.9); edge(R2, xn, yE, rF, thF(t), 2.4, 'brass'); edge(R2, xn, yH, rG, thG(t), 2.4, 'brass'); };
      if (zn < 0) planets();
      // sleeves: the long one (D to E) shows below A and above H; the short one (A to H) over it
      R2.rect(-1.8, yD, 3.6, yE - yD, 'brass', 0.9); R2.rect(-2.8, yA, 5.6, yH - yA, 'brass', 1);
      edge(R2, 0, yE, rE, thE(t), 2.4, 'steel'); edge(R2, 0, yH, rH, thH(t), 2.4, 'iron');
      // C on its shaft a, edge-on (near face moving down for positive turning about +x); A and D on its face
      K.drumSide(R2, rA + 2, yC, 3.2, 2 * rC + 1, -thC(t), { r: rC, fill: 'brass', teeth: true, pitch: 1.6, shaft: false }); R2.rect(rA + 3.6, yC - 1, 8.4, 2, 'steel', 1);
      edge(R2, 0, yA, rA, thA(t), 3.4, 'steel'); edge(R2, 0, yD, rA, thD(t), 3.4, 'steel');
      if (zn >= 0) planets();
      // the arm on the shaft's top
      R2.rect(Math.min(0, xn), yArm - 1.2, Math.abs(xn), 2.4, 'iron', 1); R2.circle(0, yArm, 2, 'iron', 1); R2.circle(xn, yArm, 1.4, 'iron', 1); R2.text('n', xn + 2.5, yArm + 2.5, { size: 10 });
      // the wheels' letters: F and G beyond the arm's end, E and H on the other side of the shaft
      const sd = xn < 0 ? -1 : 1, fx = (r, r0) => sd * Math.max(r0 + 3, Math.abs(xn) + r + 2.5);
      for (const [lbl, x, y] of [['E', -sd * (rE + 3), yE], ['H', -sd * (rH + 3), yH], ['F', fx(rF, rE), yE], ['G', fx(rG, rH), yH], ['A', -rA - 3.5, yA], ['D', -rA - 3.5, yD], ['C', rA + 7, yC + rC * 0.6]]) R2.text(lbl, x, y, { size: 10 });
      const deg = a => (a * 180 / PI);
      R2.text('arm ' + (ph / TAU).toFixed(2) + ' turns;  E ' + deg(thE(t)).toFixed(3) + '°, H ' + deg(thH(t)).toFixed(3).replace('-', '−') + '°;  C ' + (deg(thC(t)) * 3600).toFixed(1) + '″', 8, yD - 15, { size: 8.5 }); });
    // ---- what must hold
    m.rel('C turns once for ' + Math.round(R) + ' turns of the arm (scaled ×' + Math.round(R) + ')', arm, mm => thC(mm.phase()) * R, 1, 1e-6);
    m.rel('E (with D) turns forward 1/' + Math.round(R / 10) + ' of the arm (scaled)', arm, mm => thE(mm.phase()) * R / 10, 1, 1e-6);
    m.rel('H (with A) turns backward as much (scaled)', arm, mm => thH(mm.phase()) * R / 10, -1, 1e-6);
    m.rel('F and G turn about 1 + zE/zF times the arm (rolling round E)', arm, pF, 1 + zE / zF * (1 - 10 / R), 1e-6);
    m.touch('both pairs at the arm’s length: E–F and G–H pitch circles touch', () => Math.abs(rE + rF - d) + Math.abs(rG + rH - d), 1e-9);
    m.touch('A and D gear with C above and below its centre (C’s radius = 10 pinion radii)', () => Math.abs(yA - yC - rC) + Math.abs(yC - yD - rC), 1e-9);
    m.measure('Arm turns per turn of C', () => R.toFixed(0));
    m.setView(-d - rF - 4, yD - 19, d + rF + 4, yArm + 7);
    // friction: E and H turn opposite ways at 1/RE of the arm, so the relative power through E-F-G-H is about half E's torque × the arm's
    // speed; with 98% a mesh (two meshes) the loss is (1 - 0.96) of that against an output of E's torque × E's speed
    const RE = (kv + 1) / (kv - 1), effE = 1 / (1 + 0.04 * RE / 2);
    m.analysis = {
      input: { label: 'Arm', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'C (seconds of arc)', unit: '″', fn: mm => thC(mm.phase()) * 180 / PI * 3600 }, { label: 'E', unit: '°', eff: effE, fn: mm => thE(mm.phase()) * 180 / PI }],
      keys: ['ratio'],
      extra: [{ label: 'Arm turns per turn of C', unit: '', reduce: 'value', fn: () => R }, { label: 'Value of the train E–F–G–H', unit: '', reduce: 'value', fn: () => kv }],
      notes: ['Friction allowed for at E: 98% a mesh in E–F–G–H; as the arm goes ' + RE.toFixed(0) + ' times as fast, nearly all the power circulates through those teeth and only about ' + (100 * effE).toFixed(1) + '% gets through. Driven the other way, from C or E, the train locks: it cannot turn the arm.', 'The reduction is (k + 1)/(k − 1) × 10, k the value of the train: the nearer k is to 1, the slower C goes. 61·41 = 2501 and 49·51 = 2499 differ by 2, so k − 1 = 2/2499.', 'Brown has the arm turned and C crawling; turned the other way, C driven, the arm would race, which no gearing of this kind could stand.']
    };
  };
  S[507].params = [
    { key: 'zE', label: 'Teeth on E', min: 50, max: 70, step: 1, value: 61, unit: '' },
    { key: 'zF', label: 'Teeth on F', min: 40, max: 60, step: 1, value: 49, unit: '' },
    { key: 'zG', label: 'Teeth on G', min: 35, max: 55, step: 1, value: 41, unit: '' },
    { key: 'zH', label: 'Teeth on H', min: 40, max: 60, step: 1, value: 51, unit: '' }
  ];
  S[507].feasible = p => p.zE * p.zG === p.zF * p.zH ? 'With the train’s value exactly 1 the arm would turn with E and H whatever C did: the gearing would lock.' : null;
  S[507].note = 'E–F and G–H cannot both have the same tooth size and centre distance with Brown’s numbers, so the two pairs are of slightly different pitch. C is a bevel wheel on the horizontal shaft a, with A and D gearing with its face above and below its centre.';
})();
