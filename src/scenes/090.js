/* No. 90. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[90] = m => { // eccentric inside an elongated yoke: the rod moves straight in fixed guides
    const ex = 7, R0 = 11, O = [-22, 0];
    const e = m.body(O[0], O[1], 0); m.hitCircle(e, R0, ex, 0); m.pivot(e, O[0], O[1]);
    const y = m.kin(O[0], O[1], 0, 2);
    m.draw(y, R => { R.poly([[-R0 - 3, -22], [R0 + 3, -22], [R0 + 3, -2.2], [52, -2.2], [52, 2.2], [R0 + 3, 2.2], [R0 + 3, 22], [-R0 - 3, 22]], 'steel'); R.rect(-R0 - 0.2, -20, 2 * R0 + 0.4, 40, 'paper', 1); });
    m.script(y, phi => ({ x: O[0] + ex * Math.cos(phi), y: O[1], a: 0 }));
    m.drawUnder(R => { R.guide(16, -3.2, 34, -3.2, 1); R.guide(16, 3.2, 34, 3.2, -1); });
    m.drawOver(R => { const a = e.body.getAngle(); R.circle(O[0] + ex * Math.cos(a), ex * Math.sin(a), R0, 'iron', 1.2); R.circle(O[0], O[1], 2.6, 'steel', 1); R.circle(O[0], O[1], R.lw(1.4), 'ink', .5); });
    m.drive(e, 1.4); e.label = 'eccentric'; y.label = 'yoke';
    // checks: the eccentric bears on both upright faces of the yoke (gap ~0.2 each side), and never reaches the ends of the opening;
    // the yoke only slides: it moves ex cos(angle) and does not tilt or rise
    m.touch('eccentric touches both sides of the yoke', () => { const a = e.body.getAngle(), cx = O[0] + ex * Math.cos(a), yx = y.body.getPosition().x; return Math.abs(cx - yx); }, 0.05);
    m.touch('eccentric clear of the yoke ends', () => { const a = e.body.getAngle(); return Math.max(0, Math.abs(ex * Math.sin(a)) + R0 - 20); }, 0.001);
    m.touch('the rod moves straight in its guides', () => Math.abs(y.body.getPosition().y - O[1]) + Math.abs(y.body.getAngle()), 0.001);
    m.setView(-50, -26, 40, 26);
  };
})();
