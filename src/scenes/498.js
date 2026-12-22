/* No. 498: siphon pressure gauge: mercury in a U-tube, one leg to the boiler, the other open; the difference of the levels measures the pressure. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the steam pipe with its cock comes in at the top left and turns down into the near leg; the U-tube's bottom holds
     mercury; the far leg is open at the top and the scale stands beside it, 0 at the level both columns stand at with no pressure.
     Worked by hydrostatics: the steam's pressure above the atmosphere, p, holds up a column of mercury h = p / (ρ g) (2.036 in for
     each lb/in²). The mercury pushed down the steam leg goes up the open leg, so with legs of the same bore each moves h/2 and the
     scale's inches are drawn half-size (each marked inch of pressure is half an inch of rise); with a wider steam leg the open leg
     takes the greater part of h. The boiler's pressure here rises and falls slowly over the cycle. */
  const U = 4.2, HG = 2.036;                                                          // drawing units per inch; inches of mercury per lb/in²
  const WM = (() => { let e = 0; for (let i = 0; i <= 3600; i++) { const t = i / 3600 * TAU; e = Math.max(e, (0.5 - 0.5 * Math.cos(t)) * (0.85 + 0.15 * Math.sin(2 * t + 0.4))); } return e; })();
  S[498] = m => {
    const { pmax, ratio } = m.params, ro = 1.6, rc = ro * Math.sqrt(ratio), Ac = ratio, Ao = 1, fo = Ac / (Ac + Ao), fc = Ao / (Ac + Ao);
    const wave = t => (0.5 - 0.5 * Math.cos(t)) * (0.85 + 0.15 * Math.sin(2 * t + 0.4));         // the rise and fall; WM its greatest, so that the pressure just reaches pmax
    const p = t => pmax * wave(t) / WM, dp = t => (p(t + 1e-4) - p(t - 1e-4)) / 2e-4;
    const h = t => p(t) * HG * U, yo = t => fo * h(t), yc = t => -fc * h(t);           // the levels, from the rest level y = 0
    const top = pmax * HG * U * fo + 8, bot = -pmax * HG * U * fc - 10, xo = 9, xc = -9, ub = bot - 6, yCap = ub - (xo + ro - xc + rc) / 2 - 5;
    m.baseSpeed = 0.45;
    m.drawUnder(R => { const t = m.phase(), Lo = yo(t), Lc = yc(t);
      // the mercury: from the steam leg's level down round the bend and up the open leg to its level
      const oA = (xc - rc + xo + ro) / 2, oR = (xo + ro - xc + rc) / 2, iA = (xc + rc + xo - ro) / 2, iR = (xo - ro - xc - rc) / 2;
      const outer = K.arcPts(oA, ub, oR, PI, TAU, 32), inner = K.arcPts(iA, ub, iR, TAU, PI, 24);
      fillA(R, [[xc - rc, Lc]].concat(outer, [[xo + ro, Lo], [xo - ro, Lo]], inner, [[xc + rc, Lc]]), 'steel', 0.95);
      // the steam over the mercury in the near leg, and in the pipe
      fillA(R, [[xc - rc, Lc], [xc + rc, Lc], [xc + rc, top + 6], [xc - rc, top + 6]], 'accent', 0.12 + 0.25 * p(t) / pmax);
      fillA(R, [[xc - 34, top + 4.6], [xc + rc, top + 4.6], [xc + rc, top + 7.4], [xc - 34, top + 7.4]], 'accent', 0.12 + 0.25 * p(t) / pmax);
      // the tube walls
      R.polyline([[xc - rc, top + 4.6]].concat(outer, [[xo + ro, top]]), 'ink', 1.2);
      R.polyline([[xc + rc, top + 4.6]].concat(inner.slice().reverse(), [[xo - ro, top]]), 'ink', 1.2);
      R.line(xc - rc, top + 7.4, xc + rc, top + 7.4, 1.2); R.line(xc - 34, top + 7.4, xc - rc, top + 7.4, 1.2); R.line(xc - 34, top + 4.6, xc - rc, top + 4.6, 1.2);
      // the cock on the steam pipe (open), and the scale beside the open leg: lb/in², each mark h·fo apart
      const xk = xc - 20; R.rect(xk - 2, top + 3.2, 4, 5.6, 'brass', 1); R.rect(xk - 0.6, top + 8.8, 1.2, 2.6, 'brass', 0.8); R.rect(xk - 2.6, top + 11.2, 5.2, 1.2, 'brass', 0.8);
      R.text('from the boiler', xc - 34, top + 1.6, { size: 8, align: 'left' });
      const xs = xo + ro + 2; R.rect(xs, -3, 7, top + 3, 'paper', 0.9);
      for (let k = 0; k * HG * U * fo <= top - 2; k++) { const y = k * HG * U * fo; R.line(xs, y, xs + 3, y, 0.9); R.text(String(k), xs + 5, y, { size: 7.5, italic: false });
        if (k < 1e9) { const y2 = y + HG * U * fo / 2; if (y2 < top - 2) R.line(xs, y2, xs + 1.6, y2, 0.6); } }
      R.line(xc - rc - 3, 0, xc - rc - 0.6, 0, 0.8); R.text('0', xc - rc - 5, 0, { size: 7.5, italic: false });
    });
    m.drawOver(R => { const t = m.phase(), Lo = yo(t), Lc = yc(t);
      R.dash(xc - rc - 2, Lc, xo + ro + 2, Lc); R.line(xo + ro + 0.5, Lo, xo + ro + 2, Lo, 0.8, 'accent');
      const xa = (xc + xo) / 2; R.line(xa, Lc, xa, Lo, 0.9, 'accent'); R.poly([[xa, Lo], [xa - 0.8, Lo - 1.6], [xa + 0.8, Lo - 1.6]], 'accent', 0.1); R.text('h', xa + 2, (Lo + Lc) / 2, { size: 9 });
      R.text('steam ' + p(t).toFixed(2) + ' lb/in² above the air: h = ' + (p(t) * HG).toFixed(2) + ' in of mercury', 0, yCap, { size: 8.5 });
      R.text('open', xo, top + 2.5, { size: 8 }); });
    // ---- what must hold
    m.touch('the difference of the levels balances the steam: h = p × 2.036 in of mercury', mm => (yo(mm.phase()) - yc(mm.phase())) / U - p(mm.phase()) * HG, 1e-9);
    m.rel('the mercury goes up the open leg as much (by volume) as it goes down the steam leg', mm => yc(mm.phase()), mm => yo(mm.phase()), -Ac / Ao, 1e-6, mm => dp(mm.phase()) > 0.05);
    m.touch('both levels stay within the tube', mm => Math.max(0, yo(mm.phase()) - top + 1, ub + 1 - yc(mm.phase())), 1e-9);
    m.measure('Scale', () => 'one lb/in² = ' + (HG * fo).toFixed(3) + ' in of rise in the open leg');
    m.touch('the pressure reaches the highest set, and no more', () => { let e = 0; for (let i = 0; i <= 720; i++) e = Math.max(e, p(i / 720 * TAU)); return e - pmax; }, 1e-3);
    m.setView(xc - 36, yCap - 5, xo + 22, top + 14);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => mm.phase() / TAU }, cycle: TAU,
      outputs: [{ label: 'Steam pressure above the air', unit: 'lb/in²', fn: mm => p(mm.phase()) }, { label: 'Rise of the open leg', unit: 'in', fn: mm => yo(mm.phase()) / U }],
      keys: ['travel'],
      extra: [{ label: 'Tube needed above the zero for the highest pressure', unit: 'in', reduce: 'value', fn: () => pmax * HG * fo }],
      notes: ['Mercury is 13.6 times as heavy as water: each lb/in² holds up 2.036 in of it, so 100 lb/in² would want a column over 17 ft, which is why the siphon gauge gave way to the Bourdon and diaphragm gauges (Nos. 499, 500) for high pressures.', 'With equal legs each moves half the head; making the steam leg wide (a cistern) puts nearly all of it into the open leg.']
    };
  };
  S[498].params = [
    { key: 'pmax', label: 'Highest steam pressure in the cycle', min: 1, max: 6, step: 0.5, value: 5, unit: 'lb/in²' },
    { key: 'ratio', label: 'Steam leg’s bore ÷ open leg’s (by area)', min: 1, max: 6, step: 0.5, value: 1, unit: '' }
  ];
})();
