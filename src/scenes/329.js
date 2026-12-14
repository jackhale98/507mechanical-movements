/* No. 329. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): teeth on the wheel B (the ring D has twice as many), module. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[329] = m => { // wheel B rolls inside a fixed ring of twice its size; the wrist on its rim moves straight up and down
    const { zb, mo } = m.params, rb = mo * zb / 2, off = 2 * rb - 28.8; // Brown's: B of 24 teeth, module 1.2 (pitch radius 14.4); D of 48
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
    m.drawUnder(R => { R.dash(0, -40 - off, 0, 64 + off); R.guide(-3.4, 44 + off, -3.4, 62 + off, -1); R.guide(3.4, 44 + off, 3.4, 62 + off, 1); });
    m.drawOver(R => { const q = p.body.getWorldPoint(w); R.rect(-1.6, q.y, 3.2, 66 + off - q.y, 'steel', 1.1); R.rect(-3.2, q.y - 1.5, 6.4, 3, 'steel', 1); R.circle(q.x, q.y, R.lw(3.2), 'paper', 1); });
    arm.label = 'plate C'; p.label = 'wheel B';
    // checks: B rolls inside D (twice its size), so it turns backwards as fast as the plate carries it round, and the wrist on its pitch
    // circle runs on a straight line through the centre: the piston rod is kept upright
    m.rel('B turns back as fast as the plate carries it (1 - 48/24)', arm, p, -1);
    m.touch('wrist moves in a straight line', () => p.body.getWorldPoint(w).x, 0.05);
    m.touch('B in mesh with D: centres R - r apart', () => Math.hypot(p.body.getPosition().x, p.body.getPosition().y) - (ring.r - p.r), 0.05);
    const xm = Math.max(46, 2 * rb + 17.2);
    m.setView(-xm, Math.min(-38, -2 * rb - 9.2), xm, Math.max(66, 66 + off));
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
