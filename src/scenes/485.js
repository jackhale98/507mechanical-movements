/* No. 485. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[485] = m => { // windmill sails, front view
    const hub = m.body(0, 8, 0); m.hitCircle(hub, 30); m.pivot(hub, 0, 8, m.ground, { hidden: true });
    m.draw(hub, R => { for (let i = 0; i < 4; i++) { R.g.save(); R.g.rotate(i * PI / 2); R.rect(-1, 0, 2, 32, 'wood', 1); R.rect(1, 8, 8, 23, 'paper', 1); for (let y = 10; y < 31; y += 3.5) R.line(1, y, 9, y, 0.6); for (let x = 3; x < 9; x += 2.6) R.line(x, 8, x, 31, 0.5); R.g.restore(); } R.circle(0, 0, 3, 'iron', 1.1); });
    m.drawUnder(R => { R.poly([[-10, -34], [10, -34], [6, 2], [-6, 2]], 'wood'); R.rect(-6, 2, 12, 9, 'wood', 1.1); R.ground(-24, -34, 24, -34); });
    m.drive(hub, 0.8);
    m.setView(-44, -38, 44, 44);
  };
})();
