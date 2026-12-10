/* No. 231. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, cc } = window.SceneKit;
  S[231] = m => { // drag link: two full-turning cranks on offset shafts joined by a link; the output speed varies
    const A = [-8, 0], B = [8, 0], r1 = 20, r2 = 26, Ll = 24;
    const P1 = [A[0] + r1, A[1]], P2 = cc(P1, Ll, B, r2, 1);
    const c2 = m.crank({ x: B[0], y: B[1], r: r2, w: 4, fill: 'steel', a: Math.atan2(P2[1] - B[1], P2[0] - B[0]), mount: 'down' });
    const c1 = m.crank({ x: A[0], y: A[1], r: r1, w: 4, fill: 'iron', mount: 'down' });
    const link = m.bar({ x1: P1[0], y1: P1[1], x2: P2[0], y2: P2[1], w: 3, fill: 'brass' });
    m.pin(c1, link, P1[0], P1[1]); m.pin(c2, link, P2[0], P2[1]);
    c2.z = 1; c1.z = 2; link.z = 3;
    m.drive(c1, 1.1);
    m.setView(-40, -36, 40, 36);
    m.measure('Output speed', () => 'faster and slower in each turn');
  };
})();
