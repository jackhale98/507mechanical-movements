/* No. 505. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[505] = m => { // planet pinion between a spur wheel and an annulus; the sun is held, the arm drives the ring
    const sun = m.gear({ x: 0, y: 0, z: 20, m: 1.3, fill: 'steel', fixed: true });
    const ring = m.gear({ x: 0, y: 0, z: 56, m: 1.3, internal: true, ro: 41, fill: 'iron', noMount: true });
    const arm = m.crank({ x: 0, y: 0, r: 24.7, w: 3.4, fill: 'iron', noMount: true }); arm.z = 4;
    const pl = m.gear({ x: 24.7, y: 0, z: 18, m: 1.3, fill: 'brass', on: arm });
    m.mesh(sun, pl, 0); m.mesh(ring, pl, 0);
    m.drive(arm, 0.6);
    m.setView(-44, -44, 44, 44);
    m.measure('Ring turns per arm turn (sun held)', () => (1 + 20 / 56).toFixed(2));
  };
})();
