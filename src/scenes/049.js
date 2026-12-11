/* No. 49: a rocking shaft turns an upright shaft steadily one way through two ratchets and bevel gears. Parametric (Tune panel): swing, ratchet teeth. */
(function () {
  'use strict';
  const { S, PI, bevelTrio, drumSide, pawl } = window.SceneKit;
  S[49] = m => { // the horizontal shaft rocks; arms fixed on it carry pawls working ratchet wheels fixed to the two loose bevels,
    // set opposite ways. Each stroke one pawl drives its bevel while the other overruns, so the upright shaft turns steadily one way.
    const A = m.params.swing / 180 * PI, zr = m.params.zr, Li = 9, Lo = 18, z = 22, ap = [0, 0], c45 = Math.cos(PI / 4), rpt = 2 * PI * 11 / zr;
    const F = t => { const s2 = t + PI / 2, k = Math.floor(s2 / PI), r = s2 - k * PI; return A * (2 * k + 1 - Math.cos(r)) - A; }; // integral of |rocking speed|
    m.baseSpeed = 1.3;
    m.drawUnder(R => { for (const s2 of [-1, 1]) { const x = s2 * 36; R.poly([[x - 4, -18], [x + 4, -18], [x + 2, 4], [x - 2, 4]], 'iron', 1.1); } R.ground(-44, -18, 44, -18); });
    m.drawOver(R => { const t = m.phase(), th = A * Math.sin(t), up = F(t), drivingLeft = Math.cos(t) > 0;
      R.rect(-42, -1.4, 84, 2.8, 'steel', 1);
      bevelTrio(R, ap, Li, Lo, z, up);
      // ratchet wheels fixed to the bevels' backs (the left bevel turns positively about the shaft line, the right negatively)
      const xr = Lo * c45 + 3;
      drumSide(R, -xr - 2, 0, 4, 22, -up / 11, { r: 11, fill: 'iron', slant: 1.2, pitch: rpt, shaft: false });
      drumSide(R, xr + 2, 0, 4, 22, up / 11, { r: 11, fill: 'iron', slant: -1.2, pitch: rpt, shaft: false });
      // the arms, fixed on the shaft, rock with it: seen edge on their length foreshortens as they swing
      for (const s2 of [-1, 1]) { const x = s2 * (xr + 7), L = 13 * Math.cos(th); R.rect(x - 1.2, 0, 2.4, L, 'steel', 1); R.circle(x, L, 1.6, 'brass', 1);
        const drives = s2 < 0 ? drivingLeft : !drivingLeft; if (drives) R.circle(x, L, 2.6, null, 1.4); }
      R.text(drivingLeft ? 'left pawl drives; right one overruns' : 'right pawl drives; left one overruns', 0, -26, { size: 10.5 });
    });
    m.touch('upright shaft never turns backwards', mm => { const t = mm.phase(); return Math.min(0, F(t + 0.01) - F(t)) * 100; }, 0.01);
    m.rel('each stroke the upright shaft turns as far as the rocking shaft swings', mm => A * Math.sin(mm.phase()), mm => F(mm.phase()), 1, 0.02, mm => Math.cos(mm.phase()) > 0.05);
    m.setView(-46, -30, 46, 34);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Rocking shaft', unit: '°', fn: mm => A * Math.sin(mm.phase()) * deg },
      outputs: [{ label: 'Upright shaft', unit: '°', fn: mm => F(mm.phase()) * deg }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Upright shaft’s turn per double stroke', unit: '°', reduce: 'value', fn: () => 4 * A * deg, digits: 0 },
        { label: 'Ratchet teeth taken per stroke', unit: '', reduce: 'value', fn: () => 2 * A / (2 * PI / zr), digits: 1 }]
    };
  };
  S[49].params = [
    { key: 'swing', label: 'Swing of the rocking shaft, each way', min: 10, max: 80, step: 1, value: 63, unit: '°' },
    { key: 'zr', label: 'Teeth on each ratchet wheel', min: 8, max: 60, step: 1, value: 29, unit: '' }
  ];
  S[49].feasible = p => 2 * p.swing < 360 / p.zr ? 'The shaft swings less than one ratchet tooth, so the pawls never pick up a tooth: swing it further or use finer teeth.' : null;
})();
