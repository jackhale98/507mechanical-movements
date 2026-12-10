/* No. 329. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[329] = m => { // wheel B rolls inside a fixed ring of twice its size; the wrist on its rim moves straight up and down
    const ring = m.gear({ x: 0, y: 0, z: 48, m: 1.2, internal: true, ro: 34, fixed: true, fill: 'iron' });
    m.fixJoint(ring);
    const arm = m.crank({ x: 0, y: 0, r: 14.4, w: 3, fill: 'iron', noMount: true, a: PI / 2 }); arm.z = 3;
    const p = m.gear({ x: 0, y: 14.4, z: 24, m: 1.2, fill: 'brass', on: arm });
    m.mesh(ring, p, PI / 2);
    m.drive(arm, 0.7);
    const w = p.body.getLocalPoint({ x: 0, y: 28.8 });
    m.draw(p, R => R.circle(w.x, w.y, 1.4, 'accent', 1));
    m.trail(p, w.x, w.y, { max: 400 });
    m.drawUnder(R => { R.dash(0, -40, 0, 64); R.guide(-3.4, 44, -3.4, 62, -1); R.guide(3.4, 44, 3.4, 62, 1); });
    m.drawOver(R => { const q = p.body.getWorldPoint(w); R.rect(-1.6, q.y, 3.2, 66 - q.y, 'steel', 1.1); R.rect(-3.2, q.y - 1.5, 6.4, 3, 'steel', 1); R.circle(q.x, q.y, R.lw(3.2), 'paper', 1); });
    arm.label = 'plate C'; p.label = 'wheel B';
    // checks: B rolls inside D (twice its size), so it turns backwards as fast as the plate carries it round, and the wrist on its pitch
    // circle runs on a straight line through the centre: the piston rod is kept upright
    m.rel('B turns back as fast as the plate carries it (1 - 48/24)', arm, p, -1);
    m.touch('wrist moves in a straight line', () => p.body.getWorldPoint(w).x, 0.05);
    m.touch('B in mesh with D: centres R - r apart', () => Math.hypot(p.body.getPosition().x, p.body.getPosition().y) - (ring.r - p.r), 0.05);
    m.setView(-46, -38, 46, 66);
  };
})();
