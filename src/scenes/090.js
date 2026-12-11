/* No. 90. Parametric (Tune panel): throw, sheave radius. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[90] = m => { // eccentric inside an elongated yoke: the rod moves straight in fixed guides
    const { ex, R0 } = m.params, O = [-22, 0], hy = Math.max(20, R0 + ex + 1), hw = Math.max(22, hy + 2); // the opening is 2 x 20 high at Brown's
    const e = m.body(O[0], O[1], 0); m.hitCircle(e, R0, ex, 0); m.pivot(e, O[0], O[1]);
    const y = m.kin(O[0], O[1], 0, 2);
    m.draw(y, R => { R.poly([[-R0 - 3, -hw], [R0 + 3, -hw], [R0 + 3, -2.2], [52 + ex - 7, -2.2], [52 + ex - 7, 2.2], [R0 + 3, 2.2], [R0 + 3, hw], [-R0 - 3, hw]], 'steel'); R.rect(-R0 - 0.2, -hy, 2 * R0 + 0.4, 2 * hy, 'paper', 1); });
    m.script(y, phi => ({ x: O[0] + ex * Math.cos(phi), y: O[1], a: 0 }));
    m.drawUnder(R => { const gx = Math.max(16, O[0] + R0 + 3 + ex + 2); R.guide(gx, -3.2, gx + 18, -3.2, 1); R.guide(gx, 3.2, gx + 18, 3.2, -1); });
    m.drawOver(R => { const a = e.body.getAngle(); R.circle(O[0] + ex * Math.cos(a), ex * Math.sin(a), R0, 'iron', 1.2); R.circle(O[0], O[1], 2.6, 'steel', 1); R.circle(O[0], O[1], R.lw(1.4), 'ink', .5); });
    m.drive(e, 1.4); e.label = 'eccentric'; y.label = 'yoke';
    // checks: the eccentric bears on both upright faces of the yoke (gap ~0.2 each side), and never reaches the ends of the opening;
    // the yoke only slides: it moves ex cos(angle) and does not tilt or rise
    m.touch('eccentric touches both sides of the yoke', () => { const a = e.body.getAngle(), cx = O[0] + ex * Math.cos(a), yx = y.body.getPosition().x; return Math.abs(cx - yx); }, 0.05);
    m.touch('eccentric clear of the yoke ends', () => { const a = e.body.getAngle(); return Math.max(0, Math.abs(ex * Math.sin(a)) + R0 - hy); }, 0.001);
    m.touch('the rod moves straight in its guides', () => Math.abs(y.body.getPosition().y - O[1]) + Math.abs(y.body.getAngle()), 0.001);
    const ym = Math.max(26, hw + 4);
    m.setView(Math.min(-50, O[0] - ex - R0 - 7), -ym, Math.max(40, 52 + ex - 7 + O[0] + ex + 1, Math.max(16, O[0] + R0 + 3 + ex + 2) + 20), ym);
    m.analysis = {
      input: { label: 'Eccentric', unit: '°', fn: () => e.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Yoke and rod', unit: 'mm', fn: () => y.body.getPosition().x - O[0] }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel', 'ma'],
      ma: { label: 'Thrust ÷ force at the eccentric’s centre, least', scale: ex },
      extra: [{ label: 'Height of the yoke’s opening', unit: 'mm', reduce: 'value', fn: () => 2 * hy }]
    };
  };
  S[90].params = [
    { key: 'ex', label: 'Throw (eccentricity)', min: 2, max: 16, step: 0.5, value: 7, unit: 'mm' },
    { key: 'R0', label: 'Sheave radius', min: 6, max: 20, step: 0.5, value: 11, unit: 'mm' }
  ];
  S[90].feasible = p => p.R0 < p.ex + 3.5 ? 'The sheave must take the shaft inside it: its radius has to exceed the throw by the shaft’s radius and some metal (3.5 mm here).' : null;
})();
