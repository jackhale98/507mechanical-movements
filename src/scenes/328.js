/* No. 328. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): teeth on the wheels, crank radius, rod length, spread of the cross-head pins. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  /* Brown's figure: the wheels C, C at the top, a bearing beam across them, the cranks A, A on their faces; the rods hang from the crank pins
     to the cross-head below, and the piston rod B goes down from its middle to the cylinder. */
  const Yw = 20;   // height of the wheels' centres
  // the cross-head's height when the left crank is at angle a (the cranks start pointing outwards); null if the rods can't reach
  const headY = (p, a) => { const R = p.zt / 2, px = -R + p.r * Math.cos(PI + a), py = Yw + p.r * Math.sin(PI + a), dx = px + p.hw; return p.L > Math.abs(dx) ? py - Math.sqrt(p.L * p.L - dx * dx) : null; };
  S[328] = m => { // Cartwright's parallel motion: equal gears, opposed cranks, the cross-head goes up and down in a straight line
    const { zt, r, L, hw } = m.params, R0 = zt / 2, xm = 2 * R0 + 5; // module 1: Brown's wheels of 24 teeth, radius 12
    const g1 = m.gear({ x: -R0, y: Yw, z: zt, m: 1, fill: 'brass' });
    const g2 = m.meshGear(g1, { z: zt, fill: 'brass' }, 0);
    const P1 = [-R0 - r, Yw], P2 = [R0 + r, Yw];
    const yh = Yw - Math.sqrt(L * L - (r + R0 - hw) ** 2);
    // the cross-head's highest and lowest places; the cylinder's cover is set below the lowest, and the piston rod is as long as the stroke needs
    let hi = -1e9, lo = 1e9; for (let i = 0; i < 180; i++) { const y = headY(m.params, i / 90 * PI); hi = Math.max(hi, y); lo = Math.min(lo, y); }
    const yc = lo - 9, Lp = hi - yc + 1, yb = yc - (hi - lo) - 9;
    const head = m.slider({ x: 0, y: yh, a: PI / 2, w: 6, h: 18, travel: 16, fill: 'iron', guides: false });
    const H1 = [-hw, yh], H2 = [hw, yh];
    const rod1 = m.bar({ x1: P1[0], y1: P1[1], x2: H1[0], y2: H1[1], w: 2.6 }), rod2 = m.bar({ x1: P2[0], y1: P2[1], x2: H2[0], y2: H2[1], w: 2.6 });
    m.pin(g1, rod1, P1[0], P1[1]); m.pin(g2, rod2, P2[0], P2[1]); m.pin(head, rod1, H1[0], H1[1]); m.pin(head, rod2, H2[0], H2[1]);
    rod1.z = rod2.z = 3; head.z = 2;
    const hx = Math.max(9, hw + 3);
    m.drawUnder(R => { R.rect(-xm, Yw - 3, 2 * xm, 6, 'wood', 1); R.dash(0, yb - 3, 0, Yw + R0 + 3);
      R.rect(-10, yb, 20, yc - yb, 'iron', 1.1); R.rect(-8.6, yb + 1.4, 17.2, yc - yb - 1.4, 'paper', 0.8); R.rect(-14, yc, 28, 2, 'iron', 1.1); R.rect(-3.4, yc + 2, 6.8, 2.4, 'brass', 1); });
    // (the cross-head’s own x axis points up)
    m.draw(head, R => { R.rect(-Lp, -1.5, Lp, 3, 'steel', 1); R.rect(-Lp - 3, -8.4, 3, 16.8, 'brass', 1); R.rect(-3, -hx, 6, 2 * hx, 'iron', 1.1); });   // with the piston rod B and the piston in one piece
    m.drawOver(R => { const a = g1.body.getAngle(), dx = r * Math.cos(PI + a), dy = r * Math.sin(PI + a), y = head.body.getPosition().y;
      R.text('A', -R0 + dx, Yw + dy + 3.4, { size: 10 }); R.text('A', R0 - dx, Yw + dy + 3.4, { size: 10 });
      R.text('B', 3.6, (y - 3 + yc + 4.4) / 2, { size: 10 }); for (const s of [-1, 1]) R.text('C', s * (1.72 * R0 + 3), Yw + 0.72 * R0 + 3, { size: 11 }); });
    m.drive(g1, 1.2);
    g1.label = 'left gear'; g2.label = 'right gear'; head.label = 'cross-head';
    // checks: equal gears turn opposite ways at the same speed, so the two cranks are always mirror images and the cross-head, hung from
    // both, stays on the centre line; its height is the crank pin's height less the rod's drop
    m.rel('equal gears turn opposite ways', g1, g2, -1);
    m.touch('cross-head on the centre line', () => head.body.getPosition().x, 0.02);
    m.touch('cross-head where the rods put it', () => { const a = g1.body.getAngle(), px = -R0 + r * Math.cos(PI + a), py = Yw + r * Math.sin(PI + a); return head.body.getPosition().y - (py - Math.sqrt(L * L - (px - H1[0]) ** 2)); }, 0.05);
    m.touch('the piston stays in the cylinder, under its cover', () => { const y = head.body.getPosition().y - Lp; return Math.max(0, y - yc, yb + 1.4 - (y - 3)); }, 0.05);
    m.setView(-xm - 2, yb - 4, xm + 2, Yw + R0 + 7);
    const hp = () => head.body.getPosition();
    m.analysis = { notes: ['In the engine the piston drives the two cranks: the force block takes the thrust on the cross-head (from the piston rod) and gives the torque it produces, all of it referred to the left wheel’s shaft (the wheels are equal, so the two shafts share it between them through the gearing), the steam taken as pushing on both strokes (double-acting).'],
      input: { label: 'Left wheel', unit: '°', fn: () => g1.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Cross-head', kind: 'path', unit: 'mm', x: () => hp().x, y: () => hp().y, origin: [0, Yw], originLabel: 'x, y in mm from the middle of the line of centres', line: true },
        { label: 'Cross-head height', unit: 'mm', fn: () => hp().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Rod angle from upright, greatest', unit: '°', reduce: 'max', fn: () => 90 - Math.abs(Math.atan2(Math.abs(Math.sin(rod1.body.getAngle())), Math.abs(Math.cos(rod1.body.getAngle())))) * 180 / PI }]
    };
  };
  S[328].params = [
    { key: 'zt', label: 'Teeth on each wheel (module 1)', min: 18, max: 34, step: 2, value: 24, unit: '' },
    { key: 'r', label: 'Crank radius', min: 3, max: 10, step: 0.5, value: 7, unit: 'mm' },
    { key: 'L', label: 'Connecting-rod length', min: 26, max: 60, step: 0.5, value: 30, unit: 'mm' },
    { key: 'hw', label: 'Cross-head pins from the centre line', min: 2, max: 14, step: 0.5, value: 6, unit: 'mm' }
  ];
  S[328].feasible = p => {
    const R = p.zt / 2;
    if (p.r > R - 1.5) return 'The crank pin must sit on the wheel’s face: keep the crank radius at least 1.5 mm inside the pitch circle.';
    let hi = -Infinity;
    for (let i = 0; i < 72; i++) { const y = headY(p, i / 72 * 2 * PI); if (y == null) return 'The connecting rods are too short to reach the cross-head from the cranks’ furthest position.'; hi = Math.max(hi, y); }
    if (hi + 3 > Yw - R - 1.5) return 'At the top of its stroke the cross-head would strike the wheels: lengthen the rods.';
    return null;
  };
})();
