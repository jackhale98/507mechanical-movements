/* No. 475: Brear's bilge ejector: a steam jet blown through the chamber D into the discharge pipe C drives out the air, then draws the water up the suction pipe B and carries it on in a steady stream. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the chamber D, bulging, with the suction pipe B below and the discharge pipe C above, in line; the steam pipe A
     enters D's side and turns up, its nozzle pointing into C. The jet first sweeps the air out of D and C, so the water rises up B
     (pushed by the atmosphere on the bilge); once it reaches the jet, the steam, condensing in it, gives it its speed and carries it
     on up C. The flows are kept consistent: what goes out at C (by weight) is the water drawn up B plus the steam from A. */
  S[475] = m => {
    const { ratio, wC } = m.params, wB = 9, yB0 = -46, yD0 = -18, yD1 = 16, yC1 = 44, T0 = 2.5, T = 10;
    const ms = 9, mw = ratio * ms;                                         // steam and water, per unit time (as volumes of water)
    const vB = mw / (wB * wB), vC = (mw + ms) / (wC * wC);                 // round pipes: speeds as the flow ÷ the bore squared
    const noz = [Math.min(3.5, wC / 2 - 1), 2], nozDir = [0, 1];
    const phase = t => K.mod(t, T), lvlB = t => { const u = phase(t); return u < T0 ? yB0 + 8 + (yD0 + 6 - yB0 - 8) * K.smooth(u / T0) : yD0 + 6; };
    const steady = t => phase(t) >= T0;
    const bulge = []; for (let i = 0; i <= 24; i++) { const y = yD0 + (yD1 - yD0) * i / 24, w = Math.max(wB, wC) / 2 + 9 * Math.sin(PI * i / 24) ** 0.8; bulge.push([w, y]); }
    m.baseSpeed = 1;
    m.drawUnder(R => { const t = m.phase(), g = R.g, lv = lvlB(t);
      // the casing: B below, D, C above (cut through); the bilge water the suction pipe dips into
      const outer = bulge.map(p => [p[0] + 1.5, p[1]]), left = outer.map(p => [-p[0], p[1]]).reverse();
      g.fillStyle = R.colors.water; g.fillRect(-26, yB0 - 8, 52, 8); R.line(-26, yB0, 26, yB0, 0.7);
      R.path(bulge.concat(bulge.map(p => [-p[0], p[1]]).reverse())); g.fillStyle = steady(t) ? R.colors.water : R.colors.paper; g.fill();
      g.fillStyle = R.colors.water; g.fillRect(-wB / 2, yB0 - 4, wB, lv - yB0 + 4); if (steady(t)) g.fillRect(-wC / 2, yD1, wC, yC1 - yD1);
      R.polyline(outer, 'ink', 1.2); R.polyline(left, 'ink', 1.2); R.polyline(bulge, 'ink', 0.8); R.polyline(bulge.map(p => [-p[0], p[1]]), 'ink', 0.8);
      for (const s of [-1, 1]) { R.rect(s > 0 ? wB / 2 : -wB / 2 - 1.5, yB0 - 4, 1.5, yD0 - yB0 + 4, 'iron', 1); R.rect(s > 0 ? wC / 2 : -wC / 2 - 1.5, yD1, 1.5, yC1 - yD1, 'iron', 1); }
      for (const y of [yD0, yD1]) R.rect(-Math.max(wB, wC) / 2 - 3, y - 1, Math.max(wB, wC) + 6, 2, 'iron', 1);
      // the steam pipe A: in from the right, turned up, the nozzle pointing into C
      const sp = [[34, -12.5], [12, -12.5]].concat(K.arcPts(noz[0] + 8.5, noz[1] - 6, 8.5 - 0, -PI / 2, -PI, 10)).concat([[noz[0], noz[1]]]);
      R.polyline(sp, 'ink', 4.2); R.polyline(sp, 'accent', 2.4);
      R.text('A', 30, -8, { size: 11 }); R.text('B', 0, yB0 - 12, { size: 11 }); R.text('C', 0, yC1 + 3, { size: 11 }); R.text('D', -21, -4, { size: 11 }); });
    m.drawOver(R => { const t = m.phase(), g = R.g, u = phase(t), lv = lvlB(t);
      // the steam jet, and the moving water shown by streaks: speeds from the flows
      g.save(); g.globalAlpha = 0.5; R.poly([[noz[0] - 1, noz[1]], [noz[0] + 1, noz[1]], [wC / 2 * 0.7, yD1 + 4], [-wC / 2 * 0.2, yD1 + 4]], 'faint', 0.1); g.restore();
      g.strokeStyle = R.colors.paper; g.lineWidth = R.lw(1.2);
      if (steady(t)) { for (let k = 0; k < 3; k++) { const x = (k - 1) * wB * 0.28; for (let j = 0; j < 6; j++) { const y = yB0 + K.mod(vB * u + j * 6, 36) - 2; if (y < yD0 + 4) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 2); g.stroke(); } } }
        for (let k = 0; k < 3; k++) { const x = (k - 1) * wC * 0.28; for (let j = 0; j < 6; j++) { const y = yD1 + K.mod(vC * u + j * 5, 30) - 2; if (y < yC1 - 2 && y > yD1) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 2.6); g.stroke(); } } } }
      else { for (let j = 0; j < 5; j++) { const y = yD1 + K.mod(12 * u + j * 6, 28); g.fillStyle = R.colors.faint; g.beginPath(); g.arc(Math.sin(j * 2) * wC * 0.25, y, 0.8, 0, TAU); g.fill(); } }
      R.text(steady(t) ? 'water drawn up B and carried on up C in a steady stream' : 'the jet drives out the air; the water rises up B', 0, yB0 - 20, { size: 9.5 }); });
    // ---- what must hold
    m.touch('what leaves by C is the water drawn up B and the steam from A, by weight', () => vC * wC * wC - (vB * wB * wB + ms), 1e-9);
    m.touch('the nozzle points straight up C’s bore', () => Math.max(0, Math.abs(noz[0]) - wC / 2 + 1) + Math.abs(nozDir[0]), 1e-9);
    m.touch('the water stands lower in B until the air is out, then flows', mm => { const t = mm.phase(); return steady(t) ? Math.max(0, yD0 + 6 - lvlB(t) - 1e-9) : 0; }, 1e-9);
    m.touch('the water only rises in B while the air is driven out', mm => { const t = mm.phase(); return !steady(t) && phase(t) < T0 - 0.02 && lvlB(t + 0.01) < lvlB(t) - 1e-12 ? 1 : 0; }, 1e-9);
    m.setView(-36, yB0 - 24, 36, yC1 + 6);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => phase(mm.phase()) }, cycle: T,
      outputs: [{ label: 'Water thrown out so far', unit: 'mm³', fn: mm => { const t = mm.phase(); return PI / 4 * mw * (Math.floor(t / T) * (T - T0) + Math.max(0, phase(t) - T0)); } }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Speed up C ÷ speed up B', unit: '×', reduce: 'value', fn: () => vC / vB }, { label: 'Steam in what leaves by C, by weight', unit: '%', reduce: 'value', fn: () => 100 / (ratio + 1) }],
      notes: ['Nothing comes for the first ' + T0 + ' s, while the jet drives out the air and the water climbs B; then the stream is steady. The start is shown again every ' + T + ' s.', 'No moving parts: the steam gives up its momentum to the water and condenses in it. Compressed air may be used instead of steam; it does not condense, so it goes up C with the water.']
    };
  };
  S[475].params = [
    { key: 'ratio', label: 'Water drawn per weight of steam', min: 4, max: 20, step: 1, value: 10, unit: '' },
    { key: 'wC', label: 'Discharge pipe C, bore', min: 6, max: 12, step: 0.5, value: 9, unit: 'mm' }
  ];
})();
