/* No. 44. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, drumSide } = window.SceneKit;
  S[44] = m => { // stepped gearing: each wheel is four spur gears side by side, each set a quarter of a tooth on from the last, so some
    // tooth is always in full contact. Seen edge-on, the two wheels one above the other, as Brown draws them.
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 0.8);
    const rP = 13, pitch = 2.6, n = 4;
    // near-face travel of section k: the upper wheel's rises, the lower's falls; step offsets of a quarter pitch, mirrored on the lower
    const up = (ph, k) => ph * rP + k * pitch / n, lo = (ph, k) => -ph * rP - k * pitch / n;
    m.drawOver(R => { const a = m.phase(); for (let k = 0; k < n; k++) { drumSide(R, -12 + k * 8, rP, 7.6, 2 * rP, up(a, k) / 6, { r: 6, fill: 'brass', teeth: true, pitch, shaft: false }); drumSide(R, -12 + k * 8, -rP, 7.6, 2 * rP, lo(a, k) / 6, { r: 6, fill: 'brass', teeth: true, pitch, shaft: false }); }
      for (const y of [rP, -rP]) { R.rect(-28, y - 1.6, 12, 3.2, 'steel', 1); R.rect(16, y - 1.6, 12, 3.2, 'steel', 1); } });
    const ph = mm => mm.phase();
    m.rel('equal wheels: the lower turns the other way at the same speed', mm => up(ph(mm), 0) / rP, mm => lo(ph(mm), 0) / rP, -1);
    // each section's teeth meet at the pitch line: the upper's surface from the contact upward equals the lower's from the contact downward
    m.touch('every section in mesh (teeth meet at the pitch line)', mm => Math.max(...[0, 1, 2, 3].map(k => Math.abs(up(ph(mm), k) + lo(ph(mm), k)))), 0.001);
    m.touch('steps a quarter tooth apart', mm => Math.max(...[1, 2, 3].map(k => Math.abs(up(ph(mm), k) - up(ph(mm), k - 1) - pitch / n))), 0.001);
    m.setView(-32, -30, 32, 30);
  };
})();
