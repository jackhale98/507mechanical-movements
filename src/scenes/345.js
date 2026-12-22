/* No. 345: inverted oscillating or pendulum engine: the cylinder hangs from trunnions at its upper end and swings; the crank is below, worked directly by the piston rod. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* As No. 344, but the trunnions are at the upper end of the cylinder and the shaft is below: the cylinder's axis passes through the
     trunnion's centre and points at the crank pin, and the piston's distance below the trunnions is the pin's less the rod's length. */
  S[345] = m => {
    const { r, D } = m.params, L = D - r - 3, xe = 2 * r + 6;   // along the cylinder from the trunnion: the piston works 3 .. 3 + 2r, the bore ends at xe
    const pin = a => [r * Math.cos(a), -D + r * Math.sin(a)];
    const pose = a => { const p = pin(a); return { p, d: Math.hypot(p[0], p[1]), th: Math.atan2(p[1], p[0]) }; };
    const c = m.crank({ x: 0, y: -D, r, disc: r + 3 });
    const cyl = m.kin(0, 0, 0, 1), rod = m.kin(0, 0, 0, 2);
    const walls = R => { for (const s of [-1, 1]) R.rect(-3, s > 0 ? 6.4 : -8, xe + 5, 1.6, 'iron', 1); R.rect(-3, -8, 3, 16, 'iron', 1); for (const y of [-8, 1.4]) R.rect(xe, y, 2, 6.6, 'iron', 1); for (const y of [-3.6, 1.2]) R.rect(xe + 2, y, 2.4, 2.4, 'iron', 0.9); };
    m.draw(cyl, R => { R.rect(-3, -8, xe + 5, 16, 'paper', 1.2); });
    m.script(cyl, a => ({ x: 0, y: 0, a: pose(a).th }));
    m.draw(rod, R => { R.rect(0, -1.1, L, 2.2, 'steel', 1); R.rect(L - 2, -6.3, 4, 12.6, 'brass', 1.1); R.circle(0, 0, 2.6, 'steel', 1.1); });
    m.script(rod, a => { const q = pose(a); return { x: q.p[0], y: q.p[1], a: q.th + PI }; });
    m.addPin(rod, c, r, -D);
    m.drawUnder(R => { R.rect(-26, -3, 52, 6, 'wood', 1.1); R.ground(26, 3, -26, 3); });   // the beam that carries the bearings
    m.drawOver(R => { const q = pose(c.body.getAngle()), g = R.g; g.save(); g.rotate(q.th); walls(R); g.restore();   // the walls again, over the piston's edges
      R.circle(0, 0, 2.6, 'steel', 1.1); R.circle(0, 0, R.lw(1.4), 'ink', 0.5);                                       // the trunnion, end on
      R.line(2, -1.8, 17, -9.5, 0.7); R.text('trunnion', 18, -10, { size: 10, align: 'left' }); });
    m.drive(c, 1.4); c.label = 'crank'; cyl.label = 'cylinder'; rod.label = 'piston rod';
    // ---- what must hold
    const wp = (b, x, y) => { const p = b.body.getWorldPoint({ x, y }); return [p.x, p.y]; }, at = () => cyl.body.getLocalPoint(rod.body.getWorldPoint({ x: L, y: 0 }));
    m.touch('the rod’s head stays on the crank pin', () => { const p = wp(rod, 0, 0), q = wp(c, r, 0); return Math.hypot(p[0] - q[0], p[1] - q[1]); }, 1e-6);
    m.touch('the piston stays on the axis of the cylinder', () => at().y, 1e-6);
    m.touch('the piston stays between the cylinder’s ends', () => Math.max(0, 2 - at().x, at().x + 2 - xe), 1e-6);
    m.setView(-Math.max(36, r + 8), -D - Math.max(r + 5, 10), Math.max(36, r + 8), 9);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(c) * 180 / PI },
      outputs: [{ label: 'Piston (below the trunnions)', unit: 'mm', fn: () => pose(c.body.getAngle()).d - L, reverse: true, effort: { value: 1000, label: 'Thrust on the piston' } },
        { label: 'Cylinder (swing)', unit: '°', fn: () => pose(c.body.getAngle()).th * 180 / PI + 90, force: false }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The piston drives the crank, the steam taken as pushing on both strokes (double-acting). The cylinder swings ' + (Math.asin(r / D) * 180 / PI).toFixed(1) + '° each way: the sine of that angle is the crank ÷ the distance from trunnions to shaft.']
    };
  };
  S[345].params = [
    { key: 'r', label: 'Crank radius', min: 5, max: 14, step: 0.5, value: 10, unit: 'mm' },
    { key: 'D', label: 'Shaft below the trunnions', min: 44, max: 80, step: 1, value: 52, unit: 'mm' }
  ];
  // the pin at its highest must clear the gland (xe + 4.4) by the rod head's radius
  S[345].feasible = p => p.D - p.r < 2 * p.r + 6 + 4.4 + 2.6 ? 'The shaft is too near the trunnions for that crank: the rod’s head would strike the cylinder’s gland.' : null;
})();
