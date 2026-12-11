/* No. 2: crossed belt between two pulleys one above the other. Parametric (Tune panel): pulley radii, distance between the shafts. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  // crossed belt: length 2 sqrt(C^2 - s^2) + (PI + 2 asin(s / C)) s, s = rA + rB; it wraps both pulleys through PI + 2 asin(s / C)
  const beltLen = (rA, rB, C) => { const s = rA + rB; return 2 * Math.sqrt(C * C - s * s) + (PI + 2 * Math.asin(s / C)) * s; };
  S[2] = m => { // two pulleys one above the other, as Brown draws them (equal in his figure), with a crossed belt
    const { rA, rB, C } = m.params;
    const a = m.pulley({ x: 0, y: C / 2, r: rA, mount: 'up' }), b = m.pulley({ x: 0, y: -C / 2, r: rB });
    a.label = 'upper pulley'; b.label = 'lower pulley';
    m.drive(a, 1.4); m.belt(a, b, { crossed: true, thick: 1.2 });
    m.rel('crossed belt: the lower pulley turns the opposite way, rA/rB as fast', a, b, -rA / rB);
    m.setView(...grow([-30, -42, 30, 42], [-Math.max(rA, rB) - 8, -C / 2 - rB - 7, Math.max(rA, rB) + 8, C / 2 + rA + 7]));
    m.measure('Lower pulley turns', () => 'the opposite way, ' + (rA / rB).toFixed(2) + ' × as fast');
    m.analysis = {
      input: { label: 'Upper pulley', unit: '°', fn: () => a.body.getAngle() * deg },
      outputs: [{ label: 'Lower pulley', unit: '°', fn: () => b.body.getAngle() * deg }],
      keys: ['ratio'],
      extra: [
        { label: 'Belt length', unit: 'mm', reduce: 'value', fn: () => beltLen(rA, rB, C) },
        { label: 'Arc of contact on each pulley', unit: '°', reduce: 'value', fn: () => (PI + 2 * Math.asin((rA + rB) / C)) * deg, digits: 0 },
        { label: 'Angle at which the two runs cross', unit: '°', reduce: 'value', fn: () => 2 * Math.asin((rA + rB) / C) * deg, digits: 0,
          warn: v => v > 60 ? 'The runs cross steeply and rub hard where they meet: set the shafts further apart.' : null }
      ]
    };
  };
  S[2].params = [
    { key: 'rA', label: 'Upper (driving) pulley radius', min: 4, max: 24, step: 0.5, value: 11, unit: 'mm' },
    { key: 'rB', label: 'Lower pulley radius', min: 4, max: 24, step: 0.5, value: 11, unit: 'mm' },
    { key: 'C', label: 'Distance between the shafts', min: 20, max: 90, step: 1, value: 48, unit: 'mm' }
  ];
  S[2].feasible = p => p.C < p.rA + p.rB + 2 ? 'The pulleys would touch: the shafts must be further apart than the two radii together.' : null;
})();
