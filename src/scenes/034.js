/* No. 34: internal (annular) gear and pinion on fixed shafts. Parametric (Tune panel): teeth on each, module. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[34] = m => { // internal gear and pinion: both turn on fixed shafts, in the same direction; Brown shows the pinion's shaft as the driver
    const { zR, zP, mod } = m.params, ro = mod * zR / 2 + 4.8;
    const ring = m.gear({ x: 0, y: 0, z: zR, m: mod, internal: true, ro, fill: 'iron', noMount: true }); ring.label = 'annular wheel';
    const p = m.meshGear(ring, { z: zP, fill: 'brass', noMount: true }, PI); p.label = 'pinion';
    m.drive(p, 1.6);
    m.drawOver(R => { const q = p.body.getPosition(); for (const [x, y] of [[0, 0], [q.x, q.y]]) { R.circle(x, y, 2.6, 'paper', 1.2); R.hatchPoly(window.MechKit.circlePts(2.4, 24, x, y), 0.9); R.circle(x, y, 2.6, null, 1.2); } });
    m.rel('internal gear turns the same way as the pinion, zP/zR as fast', p, ring, zP / zR);
    m.touch('pinion inside the ring: centres R - r apart', () => { const q = p.body.getPosition(), o = ring.body.getPosition(); return Math.hypot(q.x - o.x, q.y - o.y) - (ring.r - p.r); }, 0.02);
    m.touch('teeth interleave (internal tooth-phase condition)', () => { const q = p.body.getPosition(), o = ring.body.getPosition(), ang = Math.atan2(q.y - o.y, q.x - o.x);
      return wrap(p.zt * (p.body.getAngle() - ang) + PI + ring.zt * (ang - ring.body.getAngle())); }, 0.05);
    m.setView(...grow([-42, -40, 42, 40], [-ro - 6, -ro - 4, ro + 6, ro + 4]));
    m.measure('Both shafts', () => 'fixed; both gears turn the same way');
    m.measure('Ring turns per turn of the pinion', () => (zP / zR).toFixed(3));
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: () => p.body.getAngle() * deg },
      outputs: [{ label: 'Annular wheel', unit: '°', fn: () => ring.body.getAngle() * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => mod * (zR - zP) / 2 }]
    };
  };
  S[34].params = [
    { key: 'zR', label: 'Teeth on the annular wheel', min: 24, max: 80, step: 1, value: 48, unit: '' },
    { key: 'zP', label: 'Teeth on the pinion', min: 8, max: 60, step: 1, value: 18, unit: '' },
    { key: 'mod', label: 'Module (tooth size)', min: 0.6, max: 2, step: 0.1, value: 1.3, unit: 'mm' }
  ];
  S[34].feasible = p => p.zR - p.zP < 10 ? 'The annular wheel needs ten teeth or more than the pinion, or their tips foul each other as they leave the mesh.' : null;
})();
