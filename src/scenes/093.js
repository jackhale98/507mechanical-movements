/* No. 93. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[93] = m => { // scotch yoke: the crank-wrist, with a sliding block, works in the upright slot of the yoke, whose rod runs in fixed guides.
    // Kinematic: the yoke is exactly the pin's horizontal travel, x = 12 cos(angle) (simple harmonic motion).
    const O = [-22, 0], r = 12;
    const c = m.crank({ x: O[0], y: O[1], r, disc: 15 }); c.label = 'crank';
    const yoke = m.kin(O[0] + r, 0, 0, 2); yoke.label = 'yoke';
    m.draw(yoke, R => {
      R.poly([[-4, -17], [4, -17], [4, -2.2], [44, -2.2], [44, 2.2], [4, 2.2], [4, 17], [-4, 17]], 'steel');
      R.rect(-1.6, -15, 3.2, 30, 'paper', 1);
    });
    m.script(yoke, ph => ({ x: O[0] + r * Math.cos(ph), y: 0, a: 0 }));
    m.drawUnder(R => { R.guide(18, -3, 42, -3, 1); R.guide(18, 3, 42, 3, -1); R.centre(O[0], O[1], 18); });
    m.drawOver(R => { const a = c.body.getAngle(), px = O[0] + r * Math.cos(a), py = O[1] + r * Math.sin(a); R.rect(px - 1.4, py - 2, 2.8, 4, 'brass', 1); R.circle(px, py, 0.8, 'paper', 0.8); });
    m.drive(c, 1.5);
    // checks: the crank pin (from the crank's own angle) stays in the slot: on the slot's centre line and within its length
    m.touch('crank pin on the slot centre line', () => { const a = c.body.getAngle(); return O[0] + r * Math.cos(a) - yoke.body.getPosition().x; }, 0.02);
    m.touch('pin within the slot length', () => { const a = c.body.getAngle(); return Math.max(0, Math.abs(r * Math.sin(a)) + 2 - 15); }, 0.001);
    m.rel('yoke travel = crank pin travel (x = r cos a)', mm => r * Math.cos(mm.phase()), mm => yoke.body.getPosition().x, 1, 0.02);
    m.setView(-44, -24, 50, 24);
  };
})();
