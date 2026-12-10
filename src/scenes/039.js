/* No. 39. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[39] = m => { // sun and planet: planet fixed to connecting rod (no rotation relative to beam), sun on flywheel shaft
    const sun = m.gear({ x: 0, y: 0, z: 22, m: 1.4, fill: 'brass' });
    const arm = m.body(0, 0, 0); m.hitBox(arm, 16, 1.5, 15.4, 0); m.pivot(arm, 0, 0, m.ground, { hidden: true, noMount: true });
    m.draw(arm, R => R.arm(30.8, 3, 'iron'));
    arm.z = 3;
    const pl = m.gear({ x: 30.8, y: 0, z: 22, m: 1.4, fill: 'steel', on: arm });
    m.mesh(sun, pl, 0);
    // the connecting rod: planet is fixed to it; its far end swings on the beam
    const rod = m.bar({ x1: 30.8, y1: 0, x2: 30.8, y2: 52, w: 4.5, fill: 'iron', holes: [52] });
    m.weld(pl, rod, 30.8, 0);
    const beam = m.bar({ x1: -50, y1: 52, x2: 30.8, y2: 52, w: 5, fill: 'wood', holes: [0, 80.8] });
    m.pivot(beam, -50, 52, m.ground, { mount: 'up' });
    m.pin(rod, beam, 30.8, 52);
    // flywheel rim on the sun shaft
    m.draw(sun, R => R.circle(0, 0, 50, null, 0));
    m.drive(sun, 0.8);
    // checks: equal gears with the planet held by the rod: sun = 2 x arm - planet (planet's own angle only rocks with the rod),
    // so the sun makes two turns per orbit; the planet stays in mesh; the planet does not turn relative to the rod
    m.rel('sun turns as 2 x arm angle - planet angle (two turns per orbit)', mm => 2 * arm.body.getAngle() - pl.body.getAngle(), sun, 1);
    m.touch('planet in mesh: centres r1 + r2 apart', () => { const p = pl.body.getPosition(), q = sun.body.getPosition(); return Math.hypot(p.x - q.x, p.y - q.y) - (sun.r + pl.r); }, 0.05);
    m.rel('planet is fixed to the connecting rod', rod, pl, 1);
    m.setView(-60, -52, 60, 88);
    m.measure('Sun turns per orbit of planet', () => '2');
  };
})();
