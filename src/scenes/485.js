/* No. 485. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[485] = m => { // windmill sails, front view
    const hub = m.body(0, 8, 0); m.hitCircle(hub, 30); m.pivot(hub, 0, 8, m.ground, { hidden: true });
    m.draw(hub, R => { for (let i = 0; i < 4; i++) { R.g.save(); R.g.rotate(i * PI / 2); R.rect(-1, 0, 2, 32, 'wood', 1); R.rect(1, 8, 8, 23, 'paper', 1); for (let y = 10; y < 31; y += 3.5) R.line(1, y, 9, y, 0.6); for (let x = 3; x < 9; x += 2.6) R.line(x, 8, x, 31, 0.5); R.g.restore(); } R.circle(0, 0, 3, 'iron', 1.1); });
    m.drawUnder(R => { R.poly([[-10, -34], [10, -34], [6, 2], [-6, 2]], 'wood'); R.rect(-6, 2, 12, 9, 'wood', 1.1); R.ground(-24, -34, 24, -34); });
    m.drive(hub, 0.8);
    hub.label = 'sails';
    // checks: the sails turn steadily anticlockwise (as seen from the front, the wind blowing into the page); each sail cloth lies on the
    // trailing side of its whip (local +x of a whip along local +y), the side the oblique cloth must be on for the wind to drive it this way
    m.rel('the sails turn at the drive speed', mm => mm.phase(), hub, 1);
    m.touch('each sail trails its whip', () => { const a = hub.body.getAngle(); let w = 0;
      for (let i = 0; i < 4; i++) { const t = a + i * PI / 2 + PI / 2, v = [-Math.sin(t), Math.cos(t)], cloth = [Math.cos(t - PI / 2), Math.sin(t - PI / 2)]; w = Math.max(w, v[0] * cloth[0] + v[1] * cloth[1] + 1); }
      return w * Math.sign(m.baseSpeed); }, 0.001);
    m.setView(-44, -38, 44, 44);
  };
})();
