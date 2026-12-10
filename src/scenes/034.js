/* No. 34. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  S[34] = m => { // internal gear and pinion: both turn on fixed shafts, in the same direction; Brown shows the pinion's shaft as the driver
    const ring = m.gear({ x: 0, y: 0, z: 48, m: 1.3, internal: true, ro: 36, fill: 'iron', noMount: true }); ring.label = 'annular wheel';
    const p = m.meshGear(ring, { z: 18, fill: 'brass', noMount: true }, PI); p.label = 'pinion';
    m.drive(p, 1.6);
    m.drawOver(R => { const q = p.body.getPosition(); for (const [x, y] of [[0, 0], [q.x, q.y]]) { R.circle(x, y, 2.6, 'paper', 1.2); R.hatchPoly(window.MechKit.circlePts(2.4, 24, x, y), 0.9); R.circle(x, y, 2.6, null, 1.2); } });
    m.rel('internal gear turns the same way as the pinion, 18/48 as fast', p, ring, 18 / 48);
    m.touch('pinion inside the ring: centres R - r apart', () => { const q = p.body.getPosition(), o = ring.body.getPosition(); return Math.hypot(q.x - o.x, q.y - o.y) - (ring.r - p.r); }, 0.02);
    m.touch('teeth interleave (internal tooth-phase condition)', () => { const q = p.body.getPosition(), o = ring.body.getPosition(), ang = Math.atan2(q.y - o.y, q.x - o.x);
      return wrap(p.zt * (p.body.getAngle() - ang) + PI + ring.zt * (ang - ring.body.getAngle())); }, 0.05);
    m.setView(-42, -40, 42, 40);
    m.measure('Both shafts', () => 'fixed; both gears turn the same way');
    m.measure('Ring turns per turn of the pinion', () => (18 / 48).toFixed(3));
  };
})();
