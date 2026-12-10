/* No. 45. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, drumSide } = window.SceneKit;
  S[45] = m => { // grooved friction gearing: V ridges of one wheel wedge into the grooves of the other
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 1);
    m.drawOver(R => { const a = m.phase(), g = R.g;
      for (const [y, s2] of [[12, 1], [-12, -1]]) { drumSide(R, 0, y, 20, 22, s2 * a * 12 / 5, { r: 5, fill: 'iron', pitch: 3, shaft: false }); R.rect(-22, y - 1.6, 12, 3.2, 'steel', 1); R.rect(10, y - 1.6, 12, 3.2, 'steel', 1); }
      const zz = []; for (let i = 0; i <= 8; i++) zz.push([-10 + i * 2.5, i % 2 ? 2 : -2]); R.polyline(zz, 'ink', 1.4); });
    m.setView(-30, -26, 30, 26);
  };
})();
