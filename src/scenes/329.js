/* No. 329. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): teeth on the wheel B (the ring D has twice as many), module. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[329] = m => { // wheel B rolls inside a fixed ring of twice its size; the wrist on its rim moves straight up and down
    const { zb, mo } = m.params, rb = mo * zb / 2; // Brown's: B of 24 teeth, module 1.2 (pitch radius 14.4); D of 48
    const ring = m.gear({ x: 0, y: 0, z: 2 * zb, m: mo, internal: true, ro: 2 * rb + 5.2, fixed: true, fill: 'iron' });
    m.fixJoint(ring);
    const arm = m.crank({ x: 0, y: 0, r: rb, w: 3, fill: 'iron', noMount: true, a: PI / 2 }); arm.z = 3;
    // exact: the plate is driven; B is placed from its angle, carried round at rb and turning back as fast (it rolls inside D, twice its size)
    const p = m.gear({ x: 0, y: rb, z: zb, m: mo, fill: 'brass', kin: true }); m.addPin(p, arm, 0, rb);
    m.mesh(ring, p, PI / 2);
    const pa0 = p.body.getAngle();
    m.script(p, ph => ({ x: -rb * Math.sin(ph), y: rb * Math.cos(ph), a: pa0 - ph }));
    m.drive(arm, 0.7);
    const w = p.body.getLocalPoint({ x: 0, y: 2 * rb });
    m.draw(p, R => R.circle(w.x, w.y, 1.4, 'accent', 1));
    m.trail(p, w.x, w.y, { max: 400 });
    // as Brown draws it: the fly-wheel behind on the same shaft as the plate, the ring D held on two legs, the rod going down to the cylinder
    const Ro = 2 * rb + 5.2, Rf = 1.75 * Ro, yc = -Ro - 7, yB = -Rf - 4, Lr = 2 * rb - yc + 3;   // yc: the cylinder’s cover; the rod is long enough to keep the piston under it at the top of the stroke
    m.drawUnder(R => { const g = R.g; g.save(); g.rotate(arm.body.getAngle()); R.circle(0, 0, Rf, 'iron', 1.2); R.circle(0, 0, Rf - 4, 'paper', 0.9);
      for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * PI / 3); R.rect(4, -1.4, Rf - 7.5, 2.8, 'iron', 0.8); g.restore(); } g.restore();
      for (const s of [-1, 1]) { R.poly([[s * (Ro - 3), 0], [s * (Ro + 1.5), 0], [s * (Ro + 15), yB], [s * (Ro + 9), yB]], 'wood', 1); }
      R.rect(-11, yB, 22, yc - yB, 'iron', 1.1); R.rect(-9.5, yB, 19, yc - yB, 'paper', 0.8); R.rect(-15, yc, 30, 2.2, 'iron', 1.1); });
    m.drawOver(R => { const q = p.body.getWorldPoint(w), e = q.y - Lr, a = arm.body.getAngle(), c = p.body.getPosition();
      R.rect(-1.6, Math.max(yB, e), 3.2, q.y - Math.max(yB, e), 'steel', 1.1); if (e > yB + 3) R.rect(-9.4, e - 3, 18.8, 3, 'brass', 1);   // (the cylinder is broken off short, as in his figure)
      R.rect(-3.4, yc + 2.2, 6.8, 2.6, 'brass', 1); R.circle(q.x, q.y, 2.4, 'steel', 1); R.circle(q.x, q.y, R.lw(3.2), 'paper', 1);
      R.text('A', 4, q.y - 4.5, { size: 11 }); R.text('B', c.x + 0.6 * rb * Math.cos(a + 0.9), c.y + 0.6 * rb * Math.sin(a + 0.9), { size: 11 });
      R.text('C', -4.6 * Math.cos(a) + 3.2 * Math.sin(a), -4.6 * Math.sin(a) - 3.2 * Math.cos(a), { size: 11 }); R.text('D', (Ro - 2) * Math.SQRT1_2, -(Ro - 2) * Math.SQRT1_2, { size: 11 }); });
    arm.label = 'plate C'; p.label = 'wheel B';
    // checks: B rolls inside D (twice its size), so it turns backwards as fast as the plate carries it round, and the wrist on its pitch
    // circle runs on a straight line through the centre: the piston rod is kept upright
    m.rel('B turns back as fast as the plate carries it (1 - 48/24)', arm, p, -1);
    m.touch('wrist moves in a straight line', () => p.body.getWorldPoint(w).x, 0.05);
    m.touch('B in mesh with D: centres R - r apart', () => Math.hypot(p.body.getPosition().x, p.body.getPosition().y) - (ring.r - p.r), 0.05);
    m.touch('the piston rod keeps the piston below the cylinder’s cover', () => Math.max(0, p.body.getWorldPoint(w).y - Lr - yc), 0.01);
    m.setView(-Rf - 3, yB, Rf + 3, Rf + 3);
    const wr = () => p.body.getWorldPoint(w);
    m.analysis = { notes: ['In the engine the piston drives the plate C and its shaft: the force block takes the thrust on the piston rod and gives the torque on the plate, the steam taken as pushing on both strokes (double-acting). With no rod angularity the torque is the thrust × the ring’s pitch radius × |cos| of the plate’s angle from upright.'],
      input: { label: 'Plate C', unit: '°', fn: () => arm.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Wrist (piston-rod end)', kind: 'path', unit: 'mm', x: () => wr().x, y: () => wr().y, origin: [0, 0], originLabel: 'x, y in mm from the shaft', line: true },
        { label: 'Piston rod', unit: 'mm', fn: () => wr().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Stroke (the ring’s pitch diameter)', unit: 'mm', reduce: 'range', fn: () => wr().y }]
    };
  };
  S[329].params = [
    { key: 'zb', label: 'Teeth on the wheel B', min: 12, max: 36, step: 1, value: 24, unit: '' },
    { key: 'mo', label: 'Module (pitch diameter ÷ teeth)', min: 0.6, max: 1.6, step: 0.1, value: 1.2, unit: 'mm' }
  ];
  S[329].feasible = p => p.zb * p.mo / 2 < 4 ? 'The wheel B is too small to carry its crank pin and wrist: make it larger.' : null;
})();
