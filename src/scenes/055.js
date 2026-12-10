/* No. 55. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  S[55] = m => { // pinion D drives the internal gear C and the spur gear A, both on the same centre, at different speeds and in
    // opposite directions: C (internal) turns the same way as D, A (external) the other way. (Brown's text calls the pinion D; his figure letters it B.)
    const C = m.gear({ x: 0, y: 0, z: 40, m: 1.2, internal: true, ro: 28, fill: 'iron', noMount: true }); C.label = 'C';
    const A = m.gear({ x: 0, y: 0, z: 18, m: 1.2, fill: 'steel', noMount: true }); A.label = 'A';
    const D = m.meshGear(C, { z: 11, fill: 'brass' }, PI); D.label = 'D';
    m.mesh(A, D, PI);
    m.drive(D, 1.4);
    m.drawOver(R => { R.text('A', 4, -4, { size: 12 }); R.text('C', 0, -22, { size: 12 }); R.text('D', -18, 8, { size: 12 }); });
    m.rel('A turns against D, 11/18 as fast', D, A, -11 / 18);
    m.rel('C (internal) turns with D, 11/40 as fast', D, C, 11 / 40);
    m.touch('D sits at rA + rD from the centre, which is also rC - rD', () => { const q = D.body.getPosition(), d = Math.hypot(q.x, q.y); return Math.abs(d - (A.r + D.r)) + Math.abs(d - (C.r - D.r)); }, 0.02);
    m.touch('teeth interleave with A', () => { const q = D.body.getPosition(), ang = Math.atan2(q.y, q.x); return wrap(D.zt * (D.body.getAngle() - ang - PI) + PI - A.zt * (ang - A.body.getAngle())); }, 0.05);
    m.touch('teeth interleave with C', () => { const q = D.body.getPosition(), ang = Math.atan2(q.y, q.x); return wrap(D.zt * (D.body.getAngle() - ang) + PI + C.zt * (ang - C.body.getAngle())); }, 0.05);
    m.setView(-32, -32, 32, 32);
    m.measure('A turns', () => (11 / 18).toFixed(2) + ' per turn of D, the other way'); m.measure('C turns', () => (11 / 40).toFixed(2) + ' per turn of D, the same way');
  };
})();
