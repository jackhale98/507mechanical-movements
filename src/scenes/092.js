/* No. 92. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[92] = m => {
    const c = m.crank({ x: -30, y: 0, r: 12, disc: 15, fill: 'iron' });
    const rod = m.bar({ x1: -18, y1: 0, x2: 22, y2: 0, w: 4, fill: 'steel' });
    const sl = m.slider({ x: 22, y: 0, w: 12, h: 8, travel: 22 });
    m.pin(c, rod, -18, 0); m.pin(rod, sl, 22, 0);
    m.drive(c, 1.6); c.label = 'crank'; rod.label = 'connecting rod'; sl.label = 'crosshead';
    // check: the crosshead is where crank radius 12 and rod 40 put it: x = -30 + 12 cos(a) + sqrt(40^2 - (12 sin(a))^2)
    m.touch('crosshead at the crank-and-rod position', () => { const a = c.body.getAngle(), s = sl.body.getPosition(); return s.x - (-30 + 12 * Math.cos(a) + Math.sqrt(1600 - (12 * Math.sin(a)) ** 2)); }, 0.05);
    m.touch('crosshead stays on its line', () => sl.body.getPosition().y, 0.02);
    m.drawUnder(R => R.centre(-30, 0, 20));
    m.setView(-50, -22, 46, 22);
  };
})();
