/* No. 1: open belt between two pulleys one above the other. Parametric (Tune panel): pulley radii, distance between the shafts. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  // open belt: length 2 sqrt(C^2 - d^2) + PI (rA + rB) + 2 d asin(d / C), d = rA - rB; it wraps the smaller pulley through PI - 2 asin(|d| / C)
  const beltLen = (rA, rB, C) => { const d = rA - rB; return 2 * Math.sqrt(C * C - d * d) + PI * (rA + rB) + 2 * d * Math.asin(d / C); };
  S[1] = m => { // two pulleys one above the other, as Brown draws them (equal in his figure), with an open belt
    const { rA, rB, C } = m.params;
    const a = m.pulley({ x: 0, y: C / 2, r: rA, mount: 'up' }), b = m.pulley({ x: 0, y: -C / 2, r: rB });
    a.label = 'upper pulley'; b.label = 'lower pulley';
    m.drive(a, 1.4); m.belt(a, b, { crossed: false, thick: 1.2 });
    m.rel('open belt: the lower pulley turns the same way, rA/rB as fast', a, b, rA / rB);
    m.setView(...grow([-30, -42, 30, 42], [-Math.max(rA, rB) - 8, -C / 2 - rB - 7, Math.max(rA, rB) + 8, C / 2 + rA + 7]));
    m.measure('Lower pulley turns', () => 'the same way, ' + (rA / rB).toFixed(2) + ' × as fast');
    m.analysis = {
      input: { label: 'Upper pulley', unit: '°', fn: () => a.body.getAngle() * deg },
      outputs: [{ label: 'Lower pulley', unit: '°', fn: () => b.body.getAngle() * deg }],
      keys: ['ratio'],
      extra: [
        { label: 'Belt length', unit: 'mm', reduce: 'value', fn: () => beltLen(rA, rB, C) },
        { label: 'Arc of contact on the smaller pulley', unit: '°', reduce: 'value', fn: () => (PI - 2 * Math.asin(Math.abs(rA - rB) / C)) * deg, digits: 0,
          warn: v => v < 120 ? 'The belt wraps less than a third of the small pulley: it will slip under load.' : null }
      ]
    };
  };
  S[1].params = [
    { key: 'rA', label: 'Upper (driving) pulley radius', min: 4, max: 24, step: 0.5, value: 11, unit: 'mm' },
    { key: 'rB', label: 'Lower pulley radius', min: 4, max: 24, step: 0.5, value: 11, unit: 'mm' },
    { key: 'C', label: 'Distance between the shafts', min: 20, max: 90, step: 1, value: 48, unit: 'mm' }
  ];
  S[1].feasible = p => p.C < p.rA + p.rB + 2 ? 'The pulleys would touch: the shafts must be further apart than the two radii together.' : null;
})();
