/* No. 316: mercurial compensation pendulum: the mercury rises in its jar as much as the rod lets the jar down. */
(function () {
  'use strict';
  const deg0 = v => { const r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r); };   // whole degrees with their sign
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown 316: "A glass jar of mercury is used for the bob or weight. As the pendulum-rod is expanded lengthwise by increased temperature,
     the expansion of mercury in jar carries it to a greater height therein, and so raises its center of gravity relatively to the rod
     sufficiently to compensate for downward expansion of the rod." His figure: the jar held at its neck in a stirrup cap on the end of the
     rod, the regulating nut above it.
     Shown here: the temperature goes up and down (phase); the rod (steel) lengthens by αs·D·ΔT, letting the jar down; the mercury's
     height grows by β·h·ΔT (β its expansion seen in glass), so its centre rises by half that in the jar. The column is made just deep enough
     that the two cancel, h = 2·αs·D/β, and the mercury's centre (≈ the centre of oscillation) stays put. The movements are magnified (×X). */
  S[316] = m => {
    const { D, dT, X } = m.params, as = 11.7e-6, beta = 1.82e-4 - 3 * 8.5e-6;          // steel; mercury less the glass's cubical expansion
    const h0 = 2 * as * D / beta, sc = 0.2;                                              // sc: drawing units per mm
    const T = t => dT * Math.sin(t);
    const drop = t => as * D * T(t) * X * sc, rise = t => beta * h0 * T(t) * X * sc;     // rod extension; growth of the column (drawing units)
    const Hj = h0 * sc * 1.45, Wj = h0 * sc * 0.62, yb0 = -Hj;                         // jar (cap at y = 0 at mid temperature)
    m.baseSpeed = 0.5;
    const bob = m.kin(0, 0, 0, 1); bob.label = 'jar and stirrup';
    m.draw(bob, (R, mm) => {
      const hm = h0 * sc + rise(mm.phase());
      R.rect(-Wj / 2 - 0.8, yb0 - 0.8, Wj + 1.6, Hj + 0.8, 'paper', 1.1);              // the glass
      R.rect(-Wj / 2, yb0, Wj, hm, 'steel', 0.6);                                       // the mercury
      for (let y = yb0 + 1; y < yb0 + hm - 0.4; y += 1.1) R.line(-Wj / 2 + 0.6, y, Wj / 2 - 0.6, y, 0.4, 'faint');
      R.rect(-Wj / 2 - 2.2, -1.4, Wj + 4.4, 3.2, 'brass', 1.1);                          // the stirrup cap clamping the neck
      for (const s of [-1, 1]) { R.rect(s * (Wj / 2 + 1.4) - 1.2, -5, 2.4, 6, 'brass', 1); R.circle(s * (Wj / 2 + 2.6), -2.4, 0.9, 'steel', 0.9); }
      R.rect(-1, 1.8, 2, 5, 'steel', 1);                                                  // the rod's threaded end and the nut
      R.rect(-3.2, 4.2, 6.4, 1.8, 'steel', 1);
    });
    m.script(bob, t => ({ x: 0, y: -drop(t), a: 0 }));
    const rodTop = 26;
    m.drawUnder(R => { const y = -drop(m.phase()); R.rect(-0.9, y + 6, 1.8, rodTop - y - 6, 'steel', 1);
      R.g.save(); R.g.setLineDash([R.lw(5), R.lw(3)]); R.line(-Wj - 2, yb0 + h0 * sc / 2, Wj + 2, yb0 + h0 * sc / 2, 0.8, 'accent'); R.g.restore();
      R.text('centre of the mercury: stays here', Wj / 2 + 3, yb0 + h0 * sc / 2 + 1.6, { size: 9, align: 'left' });
      R.text('to the suspension, ' + D + ' mm above', 1.8, rodTop - 1.5, { size: 9, align: 'left' }); });
    m.drawOver(R => { const t = T(m.phase()); R.text(deg0(t) + ' °C', -Wj - 2, rodTop - 4, { size: 12, align: 'left' });
      R.text('movements ×' + X, -Wj - 2, rodTop - 7.5, { size: 9, align: 'left' });
      const yc = -drop(m.phase()) + yb0 + (h0 * sc + rise(m.phase())) / 2; R.circle(0, yc, 0.7, 'accent', 0.8); });
    const yc = mm => -drop(mm.phase()) + yb0 + (h0 * sc + rise(mm.phase())) / 2;
    m.touch('the mercury’s centre stays at the same height (the rod’s growth is made good)', mm => yc(mm) - (yb0 + h0 * sc / 2), 1e-9);
    m.touch('the mercury’s centre climbs the jar exactly as far as the rod lets the jar down', mm => rise(mm.phase()) / 2 - drop(mm.phase()), 1e-9);
    m.measure('Mercury column for compensation', () => (h0).toFixed(0) + ' mm for a ' + D + ' mm rod');
    m.analysis = {
      input: { label: 'Temperature change', unit: '°C', fn: mm => T(mm.phase()) },
      outputs: [{ label: 'Jar let down by the rod (true size)', unit: 'mm', fn: mm => as * D * T(mm.phase()) }, { label: 'Mercury’s centre (true size)', unit: 'mm', fn: mm => (yc(mm) - (yb0 + h0 * sc / 2)) / (X * sc) }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Depth of mercury needed', unit: 'mm', reduce: 'value', fn: () => h0 }]
    };
    m.touch('the mercury stays below the jar’s cap', mm => Math.max(0, yb0 + h0 * sc + rise(mm.phase()) + 1.4), 1e-6);
    m.setView(-Wj - 4, yb0 - as * D * dT * X * sc - 3, Wj + 22, rodTop + 1);
  };
  S[316].params = [
    { key: 'D', label: 'Rod length, suspension to the jar’s foot', min: 500, max: 1500, step: 10, value: 1000, unit: 'mm' },
    { key: 'dT', label: 'Temperature swing (each way)', min: 5, max: 30, step: 1, value: 25, unit: '°C' },
    { key: 'X', label: 'Magnification of the movements', min: 1, max: 100, step: 1, value: 75, unit: '×' }
  ];
  // the drawn column must stay under the cap (1.45 times its mean depth up, less the cap’s own 1.4 units)
  S[316].feasible = p => { const beta = 1.82e-4 - 3 * 8.5e-6, h = 2 * 11.7e-6 * p.D / beta * 0.2; return beta * h * p.dT * p.X > 0.45 * h - 1.4 ? 'At this magnification the mercury would be drawn above the jar’s cap: lower the magnification.' : null; };
})();
