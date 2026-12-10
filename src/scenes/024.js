/* No. 24. */
(function () {
  'use strict';
  const { S, PI, TAU, wrap } = window.SceneKit;
  S[24] = m => { // a pair of spur gears on fixed shafts, 32 and 18 teeth
    const a = m.gear({ x: -16, y: 0, z: 32, m: 1.5, fill: 'brass' }); a.label = 'large gear';
    const b = m.meshGear(a, { z: 18, fill: 'steel' }, 0); b.label = 'pinion';
    m.drive(a, 0.9);
    m.rel('the pinion turns the other way, 32/18 as fast', a, b, -32 / 18);
    m.touch('pitch circles touch: centres r1 + r2 apart', () => { const p = a.body.getPosition(), q = b.body.getPosition(); return Math.hypot(q.x - p.x, q.y - p.y) - (a.r + b.r); }, 0.02);
    // a tooth of one meets a gap of the other on the line of centres (the tooth-phase condition, as in mesh())
    m.touch('teeth interleave', () => { const p = a.body.getPosition(), q = b.body.getPosition(), ang = Math.atan2(q.y - p.y, q.x - p.x);
      return wrap(b.zt * (b.body.getAngle() - ang - PI) + PI - a.zt * (ang - a.body.getAngle())); }, 0.05);
    m.setView(-46, -28, 42, 28);
    m.measure('Ratio', () => '32 : 18');
  };
})();
