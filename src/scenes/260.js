/* No. 260: differential screw: the screw turns with the wheel D in a nut turned by the wheel E; it travels by the difference of their turning. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  /* Brown's side view: the driving shaft A carries the long pinion F and the pinion B; F drives the wheel D, B the wheel E. The screw C
     is fast in D (so D slides along F with it); it works in a nut fast in E's hub, which turns in the short standard but cannot move
     along. Were D and E to turn alike the screw would only turn; as they turn at different speeds, it travels one pitch for every
     turn it gains on the nut: travel = pitch × (turns of D - turns of E). Tooth numbers follow the sizes Brown draws (F 10 : D 90,
     B 18 : E 82, the same centre distance). The shaft A is turned some turns one way and then back. Seen edge on, a wheel's teeth
     are lines across it moving with its pitch circle; the near side moves down when it turns positively about the shaft line
     (pointing right). The screw's threads (right-handed) are seen on its near side. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), zF = Math.round(P.zF), zB = Math.round(P.zB), N = 100, zD = N - zF, zE = N - zB, mm = 0.54, p = P.pitch;
    const rF = mm * zF / 2, rD = mm * zD / 2, rB = mm * zB / 2, rE = mm * zE / 2, c = mm * N / 2, yC = -c, rs = 1.6;
    const turnsA = o.turns ?? 12, T = o.period ?? 18;
    const aA = t => { const u = mod(t, T); return turnsA * TAU * (smooth((u - 0.5) / 8) - smooth((u - 9.5) / 8)); };
    const aD = t => -aA(t) * zF / zD, aE = t => -aA(t) * zB / zE;
    const s = t => p * (aD(t) - aE(t)) / TAU;                                  // the screw's travel to the right
    const xF0 = -40, xF1 = -10, xD0 = -26, wD = 4, xE = 8, wE = 4.4, xR = 13, sMax = p * turnsA * (zB / zE - zF / zD);
    m.baseSpeed = 1;
    m.drawUnder(R => { const gy = yC - rD - 1.5; R.ground(-52, gy, 40, gy); R.rect(-46, gy, 4, -gy + 5, 'wood', 1.1); R.rect(-50, gy, 12, 2, 'wood', 1);
      R.poly([[xR, gy], [xR + 7, gy], [xR + 7, gy + 3], [xR + 5, yC - 3]].concat([[xR + 5, yC + 4], [xR, yC + 4]]), 'wood', 1.1); });
    m.drawOver(R => { const t = m.phase(), a = aA(t), d = aD(t), e = aE(t), x = s(t), g = R.g, xD = xD0 + x;
      // shaft A with F and B; the wheels D and E; the screw C, plain to the left of D, threaded to the right
      R.rect(-48, -0.9, 80, 1.8, 'steel', 0.9);
      R.rect(-48 + x, yC - rs, xD - wD / 2 + 48 - x - 0, 2 * rs, 'steel', 1);
      const x0 = xD + wD / 2, x1 = 36 + x; R.rect(x0, yC - rs, x1 - x0, 2 * rs, 'steel', 1);
      g.save(); g.beginPath(); g.rect(x0, yC - rs, x1 - x0, 2 * rs); g.clip(); const sh = x - p * d / TAU; for (let k = -40; k < 40; k++) { const xx = x0 + mod(sh, p) + k * p; R.line(xx - p * 0.3, yC + rs, xx + p * 0.3, yC - rs, 1.3); } g.restore();
      K.drumSide(R, (xF0 + xF1) / 2, 0, xF1 - xF0, 2 * (rF + mm), -a, { r: rF, teeth: true, pitch: PI * mm, shaft: false, fill: 'iron' });
      K.drumSide(R, xE, 0, wE, 2 * (rB + mm), -a, { r: rB, teeth: true, pitch: PI * mm, shaft: false, fill: 'iron' });
      K.drumSide(R, xD, yC, wD, 2 * (rD + mm), -d, { r: rD, teeth: true, pitch: PI * mm, shaft: false, fill: 'brass' });
      K.drumSide(R, xE, yC, wE, 2 * (rE + mm), -e, { r: rE, teeth: true, pitch: PI * mm, shaft: false, fill: 'brass' });
      R.rect(xE + wE / 2, yC - 2.6, xR - xE - wE / 2 + 5, 5.2, 'brass', 1);       // E's hub with the nut, in the short standard
      // a scale on the standard and the screw's end, to read its travel
      R.line(x1, yC - rs - 1.2, x1, yC + rs + 1.2, 1.6, 'accent'); for (let k = 0; k <= 8; k++) { const xx = 36 + k * sMax / 8; R.line(xx, yC - rs - 3, xx, yC - rs - (k % 4 ? 3.8 : 4.6), 0.7); }
      R.text('A', -6, 2.6, { size: 11 }); R.text('F', (xF0 + xF1) / 2, rF + 2.6, { size: 11 }); R.text('B', xE + 5, 3.2, { size: 11 }); R.text('D', xD - 4.5, yC + 8, { size: 11 }); R.text('E', xE - 4.6, yC + 8, { size: 11 }); R.text('C', (x0 + xE) / 2, yC + rs + 2.4, { size: 11 });
      R.text('screw travel ' + x.toFixed(2), 44, yC - rs - 7.5, { size: 9, align: 'right' });
    });
    const fwd = mm2 => mod(mm2.phase(), T) < T / 2; // A goes some turns and comes back: the ratios are checked on the way out (over a whole cycle they sum to nothing)
    m.rel('D turns the other way to A, zF/zD as fast', mm2 => aA(mm2.phase()), mm2 => aD(mm2.phase()), -zF / zD, 1e-6, fwd);
    m.rel('E turns the other way to A, zB/zE as fast', mm2 => aA(mm2.phase()), mm2 => aE(mm2.phase()), -zB / zE, 1e-6, fwd);
    m.rel('the screw travels one pitch per turn it gains on the nut', mm2 => (aD(mm2.phase()) - aE(mm2.phase())) / TAU, mm2 => s(mm2.phase()), p, 1e-6, fwd);
    m.touch('the pitch circles touch (F on D, B on E: one centre distance)', () => Math.abs(rF + rD - c) + Math.abs(rB + rE - c), 1e-9);
    m.touch('D stays in mesh along the long pinion F', mm2 => { const xD = xD0 + s(mm2.phase()); return Math.max(0, xF0 - (xD - wD / 2), xD + wD / 2 - xF1); }, 1e-9);
    m.measure('Screw', () => 'travels ' + (p * Math.abs(zB / zE - zF / zD)).toFixed(3) + ' mm per turn of A');
    const lam = Math.atan(p / (TAU * rs)), eta = Math.tan(lam) / Math.tan(lam + Math.atan(0.1)); // the screw's lead angle and efficiency, μ ≈ 0.1
    m.analysis = { cycle: T, input: { label: 'Shaft A', unit: '°', fn: mm2 => aA(mm2.phase()) * 180 / PI }, outputs: [{ label: 'Screw C, travel', unit: 'mm', fn: mm2 => s(mm2.phase()) }], keys: ['ratio', 'travel'],
      eff: eta,
      notes: ['The screw advances pitch × (zB/zE − zF/zD) per turn of A: the nearer the two ratios, the finer the feed.',
        'Efficiency allowed for: the screw in its nut (radius ' + rs + ' as drawn, lead angle ' + (lam * 180 / PI).toFixed(1) + '°), μ ≈ 0.1: η = tan λ / tan(λ + φ) = ' + (100 * eta).toFixed(0) + '%; the gears are taken as frictionless.'] };
    m.setView(...(o.view || [-52, yC - rD - 4, 46, 8]));
  };
  S[260] = fn();
  S[260].params = [
    { key: 'zF', label: 'Teeth on F (D has 100 − that)', min: 6, max: 24, step: 1, value: 10, unit: '' },
    { key: 'zB', label: 'Teeth on B (E has 100 − that)', min: 6, max: 24, step: 1, value: 18, unit: '' },
    { key: 'pitch', label: 'Pitch of the screw', min: 1, max: 4, step: 0.1, value: 2.5, unit: 'mm' }
  ];
  S[260].feasible = p => Math.abs(p.zB / (100 - p.zB) - p.zF / (100 - p.zF)) * p.pitch * 12 > 14 ? 'The screw would run D off the end of the long pinion F in the turns shown.' : null;
  S[260].note = 'Brown gives no tooth numbers; they follow the sizes he draws (F 10 and D 90, B 18 and E 82 teeth, on one centre distance).';
})();
