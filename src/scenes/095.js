/* No. 95. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, deg } = window.SceneKit;
  S[95] = m => { // swash plate (side view): rod rides on tilted disk
    const shaft = m.body(0, -20, 0); m.pivot(shaft, 0, -20, m.ground, { hidden: true, noMount: true }); m.hitCircle(shaft, 3);
    m.drive(shaft, 1.3);
    const tilt = deg(18), Rd = 24, rx = 14;
    m.drawUnder(R => { R.rect(-3, -46, 6, 30, 'steel', 1.1); R.rect(-7, -46, 14, 4, 'iron', 1); R.dash(0, -50, 0, 40); });
    const rod = m.kin(rx, 0, 0, 3); m.draw(rod, R => { R.rect(-1.8, 0, 3.6, 30, 'steel', 1.1); R.circle(0, 0, 1.8, 'brass', 1); });
    // the plate's mid-surface rises rx tan(tilt) cos(phi) at the rod (seen from the side its edge has slope k = tan(tilt) cos(phi)). The plate's
    // true tilt never changes, so its half thickness 1.8, and the rod's ball end (radius 1.8), add a constant 1.8 / cos(tilt) each, vertically
    const slope = phi => Math.cos(phi) * Math.tan(tilt), top = phi => -16 + rx * slope(phi) + 1.8 / Math.cos(tilt);
    const z = phi => top(phi) + 1.8 / Math.cos(tilt);
    m.script(rod, phi => ({ x: rx, y: z(phi), a: 0 }));
    m.drawOver(R => {
      const phi = m.phase(), g = R.g;
      // projected disk: an ellipse whose tilt follows the shaft rotation
      const k = slope(phi);
      const hv = 1.8 / Math.cos(tilt), xe = Rd / Math.sqrt(1 + k * k);
      R.poly([[-xe, -16 - k * xe - hv], [xe, -16 + k * xe - hv], [xe, -16 + k * xe + hv], [-xe, -16 - k * xe + hv]], 'brass', 1.2);
      R.guide(rx - 3.2, 24, rx - 3.2, 34, -1); R.guide(rx + 3.2, 24, rx + 3.2, 34, 1);
    });
    rod.label = 'rod';
    // checks: the rod rises and falls rx tan(tilt) cos(phi), once up and once down per turn; its end stays on the plate (distance from the
    // ball's centre to the plate's mid-plane line = ball radius + half thickness)
    m.rel('rod moves rx tan(tilt) x d(cos phi)', mm => Math.cos(mm.phase()), mm => rod.body.getPosition().y, rx * Math.tan(tilt));
    m.touch('rod end rests on the plate', mm => { const k = slope(mm.phase()), q = rod.body.getPosition(); return (q.y - (-16 + k * q.x)) * Math.cos(tilt) - 3.6; }, 0.01); // measured square to the plate in 3D
    m.setView(-40, -50, 40, 40);
  };
})();
