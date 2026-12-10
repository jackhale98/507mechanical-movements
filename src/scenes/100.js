/* No. 100. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  S[100] = m => { // crank pin in the slot of a lever pivoted beyond the crank circle: the lever swings slowly one way, quickly back
    const O = [-18, 0], r = 9, Q = [24, -4];
    const c = m.crank({ x: O[0], y: O[1], r, disc: 14, fill: 'iron' });
    const pin = phi => [O[0] + r * Math.cos(phi), O[1] + r * Math.sin(phi)];
    const la = phi => { const p = pin(phi); return Math.atan2(p[1] - Q[1], p[0] - Q[0]); };
    const lever = m.kin(Q[0], Q[1], la(0), 3);
    m.draw(lever, R => { R.link(62, 6, 'steel', [0], [22, 56], [R => { const g = R.g; g.save(); g.rotate(PI); R.link(20, 4, 'steel', [], null, []); R.poly([[20, -2], [26, 0], [20, 2]], 'steel'); g.restore(); }]); });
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
    m.touch('crank pin within the slot', () => { const p = pinOf(), a = lever.body.getAngle(), s = (p[0] - Q[0]) * Math.cos(a) + (p[1] - Q[1]) * Math.sin(a); return Math.max(0, 22 + 2.5 - s, s - (56 - 2.5)); }, 0.001);
    const dOQ = Math.hypot(Q[0] - O[0], Q[1] - O[1]), half = Math.asin(r / dOQ), a0 = Math.atan2(O[1] - Q[1], O[0] - Q[0]);
    m.touch('lever swings 2 asin(r/|OQ|) about the line to the crank centre', () => Math.max(0, Math.abs(wrap(lever.body.getAngle() - a0)) - half - 1e-3), 0.001);
    m.setView(-40, -26, 54, 30);
    m.measure('Time forward : return', () => ((PI + 2 * half) / (PI - 2 * half)).toFixed(2) + ' : 1');
    m.measure('Swing', () => 'one way slowly, back quickly');
  };
})();
