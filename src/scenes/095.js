/* No. 95. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): tilt of the plate, radius of the rod's line, plate radius. */
(function () {
  'use strict';
  const { S, deg, PI } = window.SceneKit;
  S[95] = m => { // swash plate (side view): rod rides on tilted disk
    const shaft = m.body(0, -20, 0); m.pivot(shaft, 0, -20, m.ground, { hidden: true, noMount: true }); m.hitCircle(shaft, 3);
    m.drive(shaft, 1.3);
    const tilt = deg(m.params.tilt), { Rd, rx } = m.params;
    m.drawUnder(R => { R.rect(-3, -46, 6, 30, 'steel', 1.1); R.rect(-7, -46, 14, 4, 'iron', 1); R.dash(0, -50, 0, 40); });
    // the guides stand clear above the plate's rim, and the rod reaches up through them at the bottom of its stroke
    const rise = rx * Math.tan(tilt), g0 = Math.max(8, -16 + Rd * Math.sin(tilt) + 5, -16 + rise + 3.6 / Math.cos(tilt) + 4), Lr = g0 + 12 + 16 + rise - 3.6 / Math.cos(tilt);
    const rod = m.kin(rx, 0, 0, 3); m.draw(rod, R => { R.rect(-1.8, 0, 3.6, Lr, 'steel', 1.1); R.circle(0, 0, 1.8, 'brass', 1); });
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
      for (const s of [-1, 1]) R.guide(rx + s * 2.2, g0, rx + s * 2.2, g0 + 10, s);
    });
    rod.label = 'rod';
    // checks: the rod rises and falls rx tan(tilt) cos(phi), once up and once down per turn; its end stays on the plate (distance from the
    // ball's centre to the plate's mid-plane line = ball radius + half thickness)
    m.rel('rod moves rx tan(tilt) x d(cos phi)', mm => Math.cos(mm.phase()), mm => rod.body.getPosition().y, rx * Math.tan(tilt), 0.03, mm => Math.sin(mm.phase()) > 0.05); // over the falling half: over a whole turn both sum to nothing
    m.touch('rod end rests on the plate', mm => { const k = slope(mm.phase()), q = rod.body.getPosition(); return (q.y - (-16 + k * q.x)) * Math.cos(tilt) - 3.6; }, 0.01); // measured square to the plate in 3D
    m.touch('the rod stays through its guides', () => Math.max(0, g0 + 10 - (rod.body.getPosition().y + Lr)), 0.001);
    const rodTop = -16 + rx * Math.tan(tilt) + 3.6 / Math.cos(tilt) + Lr, xr = Math.max(Rd, rx + 4);
    m.setView(Math.min(-40, -xr - 6), Math.min(-50, -16 - Rd * Math.sin(tilt) - 8), Math.max(40, xr + 6), Math.max(40, rodTop + 4));
    m.analysis = {
      input: { label: 'Shaft', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Rod', unit: 'mm', fn: () => rod.body.getPosition().y }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel', 'ma'],
      ma: { label: 'Rod thrust ÷ tangential force at the rod’s radius, least', scale: rx },
      extra: [{ label: 'Plate surface slope under the rod, steepest', unit: '°', reduce: 'value', fn: () => m.params.tilt,
        warn: v => v > 30 ? 'A plate this steep pushes the rod sideways hard: it will bind in its guides unless they are long and close.' : null }]
    };
  };
  S[95].params = [
    { key: 'tilt', label: 'Tilt of the plate', min: 4, max: 35, step: 1, value: 18, unit: '°' },
    { key: 'rx', label: 'Rod from the shaft', min: 6, max: 26, step: 0.5, value: 14, unit: 'mm' },
    { key: 'Rd', label: 'Plate radius', min: 14, max: 32, step: 0.5, value: 24, unit: 'mm' }
  ];
  // where the ball bears, measured along the tilted plate from its centre (the same rule as the 3D view's reach95)
  const reach = p => { const t = p.tilt * Math.PI / 180, c0 = 3.6, y = (c0 + p.rx * Math.sin(t)) / Math.cos(t); return Math.sqrt(p.rx * p.rx + y * y - c0 * c0); };
  S[95].feasible = p => p.rx + 2.5 > p.Rd ? 'The rod would run off the edge of the plate: keep it at least 2.5 mm inside the rim.'
    : p.rx < 3 + 2.5 ? 'The rod would foul the shaft.'
    : reach(p) + 1.8 > p.Rd + 1e-9 ? `Tilted ${p.tilt}°, the plate’s rim comes in under the rod: at the top of its stroke the ball would bear ${reach(p).toFixed(1)} mm from the plate’s centre, measured along the plate, too near the rim of a ${p.Rd} mm plate. Tilt it less, bring the rod in, or make the plate larger.` : null;
})();
