/* No. 339. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, deg } = window.SceneKit;
  S[339] = m => { // Scott Russell straight line: one end slides, the far end moves in a straight line
    const L = 26;
    const crank = m.crank({ x: 0, y: 0, r: L, w: 3.2, fill: 'iron' });
    const bar = m.bar({ x1: 2 * L, y1: 0, x2: -0.01, y2: 0, w: 3, fill: 'brass', holes: [0, L, 2 * L] });
    m.pin(crank, bar, L, 0);
    const sl = m.slider({ x: 2 * L, y: 0, w: 7, h: 5, travel: 56, fill: 'steel' });
    m.pin(bar, sl, 2 * L, 0);
    m.trail(bar, 2 * L, 0, { max: 400 });
    bar.z = 3;
    m.drive(crank, 0.7); m.swing = [-deg(70), deg(70)];
    m.drawUnder(R => R.dash(0, -54, 0, 54));
    crank.label = 'radius bar FA'; bar.label = 'bar BC'; sl.label = 'slide B';
    // checks: A is the middle of BC and FA = AB = AC, so C (the piston rod end) runs on the straight line through F square to the slot:
    // x = 0, y = 2 L sin(angle of FA)
    const C = () => bar.body.getWorldPoint({ x: 2 * L, y: 0 });
    m.touch('C moves in a straight line through F', () => C().x, 0.05);
    m.touch('B stays in its slot', () => sl.body.getPosition().y, 0.02);
    m.rel('C travels 2 L x d(sin of FA)', mm => Math.sin(crank.body.getAngle()), mm => C().y, 2 * L);
    m.setView(-30, -54, 60, 54);
  };
})();
