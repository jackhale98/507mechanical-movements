/* No. 49. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, bevelTrio, drumSide, pawl } = window.SceneKit;
  S[49] = m => { // the horizontal shaft rocks; arms fixed on it carry pawls working ratchet wheels fixed to the two loose bevels,
    // set opposite ways. Each stroke one pawl drives its bevel while the other overruns, so the upright shaft turns steadily one way.
    const A = 1.1, Li = 9, Lo = 18, z = 22, ap = [0, 0], c45 = Math.cos(PI / 4);
    const F = t => { const s2 = t + PI / 2, k = Math.floor(s2 / PI), r = s2 - k * PI; return A * (2 * k + 1 - Math.cos(r)) - A; }; // integral of |rocking speed|
    m.baseSpeed = 1.3;
    m.drawUnder(R => { for (const s2 of [-1, 1]) { const x = s2 * 36; R.poly([[x - 4, -18], [x + 4, -18], [x + 2, 4], [x - 2, 4]], 'iron', 1.1); } R.ground(-44, -18, 44, -18); });
    m.drawOver(R => { const t = m.phase(), th = A * Math.sin(t), up = F(t), drivingLeft = Math.cos(t) > 0;
      R.rect(-42, -1.4, 84, 2.8, 'steel', 1);
      bevelTrio(R, ap, Li, Lo, z, up);
      // ratchet wheels fixed to the bevels' backs (the left bevel turns positively about the shaft line, the right negatively)
      const xr = Lo * c45 + 3;
      drumSide(R, -xr - 2, 0, 4, 22, -up / 11, { r: 11, fill: 'iron', slant: 1.2, pitch: 2.4, shaft: false });
      drumSide(R, xr + 2, 0, 4, 22, up / 11, { r: 11, fill: 'iron', slant: -1.2, pitch: 2.4, shaft: false });
      // the arms, fixed on the shaft, rock with it: seen edge on their length foreshortens as they swing
      for (const s2 of [-1, 1]) { const x = s2 * (xr + 7), L = 13 * Math.cos(th); R.rect(x - 1.2, 0, 2.4, L, 'steel', 1); R.circle(x, L, 1.6, 'brass', 1);
        const drives = s2 < 0 ? drivingLeft : !drivingLeft; if (drives) R.circle(x, L, 2.6, null, 1.4); }
      R.text(drivingLeft ? 'left pawl drives; right one overruns' : 'right pawl drives; left one overruns', 0, -26, { size: 10.5 });
    });
    m.touch('upright shaft never turns backwards', mm => { const t = mm.phase(); return Math.min(0, F(t + 0.01) - F(t)) * 100; }, 0.01);
    m.setView(-46, -30, 46, 34);
  };
})();
