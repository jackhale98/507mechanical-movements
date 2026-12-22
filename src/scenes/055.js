/* No. 55: a pinion drives an internal gear and a spur gear on the same centre, opposite ways at different speeds. Parametric (Tune panel): teeth, module. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[55] = m => { // pinion D drives the internal gear C and the spur gear A, both on the same centre, at different speeds and in
    // opposite directions: C (internal) turns the same way as D, A (external) the other way. (Brown's text calls the pinion D; his figure letters it B.)
    // D meshes with both, so rC - rD = rA + rD: the internal gear has zA + 2 zD teeth.
    const { zA, zD, mod } = m.params, zC = zA + 2 * zD, rA = mod * zA / 2, rD = mod * zD / 2, rC = mod * zC / 2, ro = rC + 4;
    const C = m.gear({ x: 0, y: 0, z: zC, m: mod, internal: true, ro, fill: 'iron', noMount: true, kin: true }); C.label = 'C';
    const A = m.gear({ x: 0, y: 0, z: zA, m: mod, fill: 'steel', noMount: true, web: 'solid', kin: true }); A.label = 'A';
    // the teeth are set in mesh with C's and A's at the start; C and A then follow D exactly, tooth for tooth
    const D = m.gear({ x: -(rA + rD), y: 0, z: zD, m: mod, fill: 'brass', a: PI - PI * (1 + zC) / zD }); D.label = 'D';
    const d0 = D.body.getAngle(), a0 = PI + (PI - zD * (PI - d0 - PI)) / zA;
    m.addPin(C, m.ground, 0, 0); m.addPin(A, m.ground, 0, 0);
    m.script(C, ph => ({ x: 0, y: 0, a: ph * zD / zC })); m.script(A, ph => ({ x: 0, y: 0, a: a0 - ph * zD / zA }));
    m.drive(D, 1.4);
    m.drawOver(R => { R.text('A', 0.56 * rA, 0, { size: 12 }); R.text('C', 0, -(rA + rC) / 2, { size: 12 }); R.text('D', -(rA + rD), rD + 2.5, { size: 12 }); });
    m.rel('A turns against D, zD/zA as fast', D, A, -zD / zA);
    m.rel('C (internal) turns with D, zD/zC as fast', D, C, zD / zC);
    m.touch('D sits at rA + rD from the centre, which is also rC - rD', () => { const q = D.body.getPosition(), d = Math.hypot(q.x, q.y); return Math.abs(d - (A.r + D.r)) + Math.abs(d - (C.r - D.r)); }, 0.02);
    m.touch('teeth interleave with A', () => { const q = D.body.getPosition(), ang = Math.atan2(q.y, q.x); return wrap(D.zt * (D.body.getAngle() - ang - PI) + PI - A.zt * (ang - A.body.getAngle())); }, 0.05);
    m.touch('teeth interleave with C', () => { const q = D.body.getPosition(), ang = Math.atan2(q.y, q.x); return wrap(D.zt * (D.body.getAngle() - ang) + PI + C.zt * (ang - C.body.getAngle())); }, 0.05);
    m.setView(...grow([-32, -32, 32, 32], [-ro - 4, -ro - 4, ro + 4, ro + 4]));
    m.measure('A turns', () => (zD / zA).toFixed(2) + ' of a turn for each turn of D, the other way'); m.measure('C turns', () => (zD / zC).toFixed(2) + ' of a turn for each turn of D, the same way');
    m.analysis = {
      input: { label: 'Pinion D', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Spur gear A', unit: '°', fn: () => (A.body.getAngle() - a0) * deg }, { label: 'Internal gear C', unit: '°', fn: () => C.body.getAngle() * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Teeth on the internal gear C', unit: '', reduce: 'value', fn: () => zC, digits: 0 }, { label: 'Speed of A ÷ speed of C', unit: '', reduce: 'value', fn: () => -zC / zA, digits: 2 }]
    };
  };
  S[55].params = [
    { key: 'zA', label: 'Teeth on the spur gear A', min: 8, max: 40, step: 1, value: 18, unit: '' },
    { key: 'zD', label: 'Teeth on the pinion D', min: 6, max: 24, step: 1, value: 11, unit: '' },
    { key: 'mod', label: 'Module (tooth size)', min: 0.6, max: 1.8, step: 0.1, value: 1.2, unit: 'mm' }
  ];
})();
