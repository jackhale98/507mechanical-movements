/* No. 32: friction wheels: plain rims pressed together. Parametric (Tune panel): the two radii. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[32] = m => { // friction wheels: plain rims pressed together, driven by friction alone; they touch at x = -8 as in Brown's figure
    const { ra, rb } = m.params;
    const a = m.pulley({ x: -8 - ra, y: 0, r: ra, spokes: 0, fill: 'iron' }), b = m.pulley({ x: -8 + rb, y: 0, r: rb, spokes: 0, fill: 'iron' });
    a.label = 'small wheel'; b.label = 'large wheel';
    m.draw(a, R => { R.circle(0, 0, 0.4 * ra, 'steel', 1); R.circle(0, 0, ra - 0.8, null, 2.2); }); m.draw(b, R => { R.circle(0, 0, Math.min(5, 0.3 * rb), 'steel', 1); R.circle(0, 0, rb - 0.8, null, 2.2); });
    m.gearJoint(a, a.pivotJ, b, b.pivotJ, rb / ra); m.drive(a, 1.4);
    m.rel('rims roll without slipping: the second wheel turns the other way at ra/rb', a, b, -ra / rb);
    m.touch('rims in contact: centres ra + rb apart', () => { const p = a.body.getPosition(), q = b.body.getPosition(); return Math.hypot(q.x - p.x, q.y - p.y) - (ra + rb); }, 0.02);
    m.setView(...grow([-32, -22, 32, 22], [-8 - 2 * ra - 4, -Math.max(ra, rb) - 4, -8 + 2 * rb + 4, Math.max(ra, rb) + 4]));
    m.analysis = {
      input: { label: 'Driving wheel', unit: '°', fn: () => a.body.getAngle() * deg },
      outputs: [{ label: 'Driven wheel', unit: '°', fn: () => b.body.getAngle() * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => ra + rb }]
    };
  };
  S[32].params = [
    { key: 'ra', label: 'Driving wheel radius', min: 4, max: 24, step: 0.5, value: 10, unit: 'mm' },
    { key: 'rb', label: 'Driven wheel radius', min: 4, max: 24, step: 0.5, value: 18, unit: 'mm' }
  ];
})();
