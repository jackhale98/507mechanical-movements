/* No. 100: quick-return crank: a crank pin in the slot of a lever pivoted beyond the crank circle. Parametric (Tune panel). */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  const deg = 180 / PI;
  const DIR = Math.atan2(-4, 42); // Brown's layout: the lever's pivot Q a little below and to the right of the crank shaft O
  S[100] = m => { // crank pin in the slot of a lever pivoted beyond the crank circle: the lever swings slowly one way, quickly back
    const { r, d } = m.params, O = [-18, 0], Q = [O[0] + d * Math.cos(DIR), O[1] + d * Math.sin(DIR)];
    // the slot runs from just inside the pin's nearest approach to just beyond its furthest; the lever reaches a little past it
    const k = d / 42.2, s0 = Math.max(4, Math.min(22 * k, d - r - 3.5)), s1 = Math.max(56 * k, d + r + 3.5), L = s1 + 6; // Brown's: 22 to 56 of 62
    const c = m.crank({ x: O[0], y: O[1], r, disc: r + 5, fill: 'iron' });
    const pin = phi => [O[0] + r * Math.cos(phi), O[1] + r * Math.sin(phi)];
    const la = phi => { const p = pin(phi); return Math.atan2(p[1] - Q[1], p[0] - Q[0]); };
    const lever = m.kin(Q[0], Q[1], la(0), 3);
    m.draw(lever, R => { R.link(L, 6, 'steel', [0], [s0, s1], [R => { const g = R.g; g.save(); g.rotate(PI); R.link(20, 4, 'steel', [], null, []); R.poly([[20, -2], [26, 0], [20, 2]], 'steel'); g.restore(); }]); });
    m.script(lever, phi => ({ x: Q[0], y: Q[1], a: la(phi) }));
    const blk = m.kin(pin(0)[0], pin(0)[1], la(0), 4); m.draw(blk, R => R.block(5, 3.4));
    m.script(blk, phi => { const p = pin(phi); return { x: p[0], y: p[1], a: la(phi) }; });
    m.addPin(lever, m.ground, Q[0], Q[1]); m.mount(Q[0], Q[1]);
    c.z = 1;
    m.trail(lever, -26, 0, { max: 300 });
    m.drive(c, 1.3);
    c.label = 'crank'; lever.label = 'slotted lever';
    // checks: the crank pin (from the crank's own angle) lies on the slot's centre line and within the slot; the lever swings through
    // the angle subtended by the crank circle, 2 asin(r / |OQ|), so its quick return is (PI + 2 asin(r/|OQ|)) : (PI - 2 asin(r/|OQ|)) of the turn
    const pinOf = () => pin(c.body.getAngle());
    m.touch('crank pin on the slot centre line', () => { const p = pinOf(), a = lever.body.getAngle(); return -(p[0] - Q[0]) * Math.sin(a) + (p[1] - Q[1]) * Math.cos(a); }, 0.02);
    m.touch('crank pin within the slot', () => { const p = pinOf(), a = lever.body.getAngle(), s = (p[0] - Q[0]) * Math.cos(a) + (p[1] - Q[1]) * Math.sin(a); return Math.max(0, s0 + 2.5 - s, s - (s1 - 2.5)); }, 0.001);
    const half = Math.asin(r / d), a0 = Math.atan2(O[1] - Q[1], O[0] - Q[0]);
    m.touch('lever swings 2 asin(r/|OQ|) about the line to the crank centre', () => Math.max(0, Math.abs(wrap(lever.body.getAngle() - a0)) - half - 1e-3), 0.001);
    // view: Brown's, grown to take the crank disc and the lever's sweep (its slotted end and the short arm behind the pivot)
    let x0 = -40, y0 = -26, x1 = 54, y1 = 30;
    for (const a of [a0 - half, a0, a0 + half]) for (const k of [L + 4, -30]) { const x = Q[0] + k * Math.cos(a), y = Q[1] + k * Math.sin(a); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    x0 = Math.min(x0, O[0] - r - 9); y0 = Math.min(y0, O[1] - r - 9, Q[1] - 10); y1 = Math.max(y1, O[1] + r + 9);
    m.setView(x0, y0, x1, y1);
    m.measure('Time forward : return', () => ((PI + 2 * half) / (PI - 2 * half)).toFixed(2) + ' : 1');
    m.measure('Swing', () => 'one way slowly, back quickly');
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => c.body.getAngle() * deg },
      outputs: [{ label: 'Tool point, along its arc', unit: 'mm', fn: () => 26 * wrap(lever.body.getAngle() - a0) }, // the point 26 behind the pivot, traced by the trail
        { label: 'Lever angle', unit: '°', fn: () => wrap(lever.body.getAngle() - a0) * deg }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Pin travel along the slot', unit: 'mm', reduce: 'range', fn: () => { const p = pinOf(); return Math.hypot(p[0] - Q[0], p[1] - Q[1]); } }]
    };
  };
  S[100].params = [
    { key: 'r', label: 'Crank radius', min: 3, max: 30, step: 0.5, value: 9, unit: 'mm' },
    { key: 'd', label: 'Crank shaft to lever pivot', min: 15, max: 70, step: 0.5, value: Math.round(Math.hypot(42, 4) * 10) / 10, unit: 'mm' }
  ];
  S[100].feasible = p => {
    if (p.r >= p.d) return 'The crank reaches past the lever’s pivot: the lever would whirl right round (a Whitworth motion) instead of swinging. Keep the crank radius under the distance to the pivot.';
    if (p.d - p.r < 8) return 'The crank pin would run into the lever’s pivot boss: leave at least 8 mm between the crank circle and the pivot.';
    return null;
  };
})();
