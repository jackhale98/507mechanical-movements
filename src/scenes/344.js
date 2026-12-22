/* No. 344: oscillating engine: the cylinder rocks on trunnions at the middle of its length, and the piston rod works the crank directly, without guides. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown's figure: the crank shaft above, the cylinder below on trunnions in fixed bearings, its rod's head on the crank pin. The
     cylinder's axis passes through the trunnion's centre and always points at the crank pin; the piston slides along it, so its
     place in the cylinder is the pin's distance from the trunnion less the rod's length. */
  S[344] = m => {
    const { r, D } = m.params, T = [0, 0], C = [0, D], L = D - 2, hl = r + 4, yB = -hl - 8;   // hl: half the cylinder's bore length; the piston works 2 above the trunnion, r each way
    const pin = a => [r * Math.cos(a), D + r * Math.sin(a)];
    const pose = a => { const p = pin(a); return { p, d: Math.hypot(p[0], p[1]), th: Math.atan2(p[1], p[0]) }; };
    const c = m.crank({ x: C[0], y: C[1], r, disc: r + 3, mount: 'up' });
    const cyl = m.kin(0, 0, 0, 1), rod = m.kin(0, 0, 0, 2);
    const walls = R => { for (const s of [-1, 1]) R.rect(-hl - 2, s > 0 ? 6.4 : -8, 2 * hl + 4, 1.6, 'iron', 1); R.rect(-hl - 2, -8, 2, 16, 'iron', 1); for (const y of [-8, 1.4]) R.rect(hl, y, 2, 6.6, 'iron', 1); for (const y of [-3.6, 1.2]) R.rect(hl + 2, y, 2.4, 2.4, 'iron', 0.9); };
    m.draw(cyl, R => { R.rect(-hl - 2, -8, 2 * hl + 4, 16, 'paper', 1.2); });
    m.script(cyl, a => ({ x: 0, y: 0, a: pose(a).th }));
    // the rod: its origin at the crank pin, x towards the piston; its head lies in front of the crank
    m.draw(rod, R => { R.rect(0, -1.1, L, 2.2, 'steel', 1); R.rect(L - 2, -6.3, 4, 12.6, 'brass', 1.1); R.circle(0, 0, 2.6, 'steel', 1.1); });
    m.script(rod, a => { const q = pose(a); return { x: q.p[0], y: q.p[1], a: q.th + PI }; });
    m.addPin(rod, c, r, D);
    // the bearings' beam behind the cylinder, on its posts
    m.drawUnder(R => { R.rect(-26, -3, 52, 6, 'wood', 1.1); for (const s of [-1, 1]) R.rect(s * 22 - 2, yB, 4, -3 - yB, 'wood', 1); R.ground(-32, yB, 32, yB); });
    m.drawOver(R => { const q = pose(c.body.getAngle()), g = R.g; g.save(); g.rotate(q.th); walls(R); g.restore();   // the walls again, over the piston's edges
      R.circle(0, 0, 2.6, 'steel', 1.1); R.circle(0, 0, R.lw(1.4), 'ink', 0.5);                                       // the trunnion, end on
      R.line(2, 1.8, 17, 9.5, 0.7); R.text('trunnion', 18, 10, { size: 10, align: 'left' }); });
    m.drive(c, 1.4); c.label = 'crank'; cyl.label = 'cylinder'; rod.label = 'piston rod';
    // ---- what must hold
    const wp = (b, x, y) => { const p = b.body.getWorldPoint({ x, y }); return [p.x, p.y]; };
    m.touch('the rod’s head stays on the crank pin', () => { const p = wp(rod, 0, 0), q = wp(c, r, 0); return Math.hypot(p[0] - q[0], p[1] - q[1]); }, 1e-6);
    m.touch('the piston stays on the axis of the cylinder', () => { const p = cyl.body.getLocalPoint(rod.body.getWorldPoint({ x: L, y: 0 })); return p.y; }, 1e-6);
    m.touch('the piston stays between the cylinder’s ends', () => { const x = cyl.body.getLocalPoint(rod.body.getWorldPoint({ x: L, y: 0 })).x; return Math.max(0, Math.abs(x) + 2 - hl); }, 1e-6);
    m.setView(-Math.max(36, r + 8), yB - 4, Math.max(36, r + 8), D + Math.max(r + 5, 9));
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(c) * 180 / PI },
      outputs: [{ label: 'Piston (in the cylinder)', unit: 'mm', fn: () => pose(c.body.getAngle()).d - L, reverse: true, effort: { value: 1000, label: 'Thrust on the piston' } },
        { label: 'Cylinder (swing)', unit: '°', fn: () => pose(c.body.getAngle()).th * 180 / PI - 90, force: false }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The piston drives the crank, the steam taken as pushing on both strokes (double-acting). The cylinder swings ' + (Math.asin(r / D) * 180 / PI).toFixed(1) + '° each way: the sine of that angle is the crank ÷ the distance from shaft to trunnions.']
    };
  };
  S[344].params = [
    { key: 'r', label: 'Crank radius', min: 5, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'D', label: 'Shaft above the trunnions', min: 38, max: 80, step: 1, value: 46, unit: 'mm' }
  ];
  // the pin at its lowest must clear the gland (hl + 4.4) by the rod head's radius
  S[344].feasible = p => p.D - p.r < p.r + 4 + 4.4 + 2.6 ? 'The shaft is too near the trunnions for that crank: the rod’s head would strike the cylinder’s gland.' : null;
})();
