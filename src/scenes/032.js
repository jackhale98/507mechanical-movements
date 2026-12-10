/* No. 32. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[32] = m => { // friction wheels: plain rims pressed together, driven by friction alone
    const ra = 10, rb = 18;
    const a = m.pulley({ x: -18, y: 0, r: ra, spokes: 0, fill: 'iron' }), b = m.pulley({ x: 10, y: 0, r: rb, spokes: 0, fill: 'iron' });
    a.label = 'small wheel'; b.label = 'large wheel';
    m.draw(a, R => { R.circle(0, 0, 4, 'steel', 1); R.circle(0, 0, 9.2, null, 2.2); }); m.draw(b, R => { R.circle(0, 0, 5, 'steel', 1); R.circle(0, 0, 17.2, null, 2.2); });
    m.gearJoint(a, a.pivotJ, b, b.pivotJ, rb / ra); m.drive(a, 1.4);
    m.rel('rims roll without slipping: the large wheel turns the other way at ra/rb', a, b, -ra / rb);
    m.touch('rims in contact: centres ra + rb apart', () => { const p = a.body.getPosition(), q = b.body.getPosition(); return Math.hypot(q.x - p.x, q.y - p.y) - (ra + rb); }, 0.02);
    m.setView(-32, -22, 32, 22);
  };
})();
