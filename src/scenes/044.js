/* No. 44: stepped gearing: each wheel is several spur gears side by side, each set on from the last. Parametric (Tune panel): number of steps, pitch radii. */
(function () {
  'use strict';
  const { S, PI, drumSide } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[44] = m => { // stepped gearing: each wheel is n spur gears side by side, each set 1/n of a tooth on from the last, so some
    // tooth is always in full contact (Brown: four). Seen edge-on, the two wheels one above the other, as Brown draws them.
    const { n, rU, rL } = m.params, pitch = 2.6, x0 = -(n - 1) * 4;
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 0.8);
    // near-face travel of section k: the upper wheel's rises, the lower's falls; step offsets of 1/n pitch, mirrored on the lower
    const up = (ph, k) => ph * rU + k * pitch / n, lo = (ph, k) => -ph * rU - k * pitch / n;
    m.drawOver(R => { const a = m.phase(); for (let k = 0; k < n; k++) { drumSide(R, x0 + k * 8, rU, 7.6, 2 * rU, up(a, k) / 6, { r: 6, fill: 'brass', teeth: true, pitch, shaft: false }); drumSide(R, x0 + k * 8, -rL, 7.6, 2 * rL, lo(a, k) / 6, { r: 6, fill: 'brass', teeth: true, pitch, shaft: false }); }
      for (const y of [rU, -rL]) { R.rect(x0 - 16, y - 1.6, 12, 3.2, 'steel', 1); R.rect(x0 + (n - 1) * 8 + 4, y - 1.6, 12, 3.2, 'steel', 1); } });
    const ph = mm => mm.phase();
    m.rel('the lower wheel turns the other way, rU/rL as fast', mm => up(ph(mm), 0) / rU, mm => lo(ph(mm), 0) / rL, -rU / rL);
    // each section's teeth meet at the pitch line: the upper's surface from the contact upward equals the lower's from the contact downward
    m.touch('every section in mesh (teeth meet at the pitch line)', mm => Math.max(...[...Array(n).keys()].map(k => Math.abs(up(ph(mm), k) + lo(ph(mm), k)))), 0.001);
    m.touch('steps 1/n of a tooth apart', mm => Math.max(0, ...[...Array(n).keys()].slice(1).map(k => Math.abs(up(ph(mm), k) - up(ph(mm), k - 1) - pitch / n))), 0.001);
    m.setView(...grow([-32, -30, 32, 30], [x0 - 20, -2 * rL - 4, -x0 + 20, 2 * rU + 4]));
    m.analysis = {
      input: { label: 'Upper wheel', unit: '°', fn: mm => ph(mm) * deg },
      outputs: [{ label: 'Lower wheel', unit: '°', fn: mm => lo(ph(mm), 0) / rL * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Steps in each wheel', unit: '', reduce: 'value', fn: () => n, digits: 0 }, { label: 'Offset from step to step', unit: 'of a tooth', reduce: 'value', fn: () => 1 / n, digits: 2 }]
    };
  };
  S[44].params = [
    { key: 'n', label: 'Steps (gears side by side)', min: 2, max: 6, step: 1, value: 4, unit: '' },
    { key: 'rU', label: 'Upper (driving) wheel, pitch radius', min: 6, max: 24, step: 0.5, value: 13, unit: 'mm' },
    { key: 'rL', label: 'Lower wheel, pitch radius', min: 6, max: 24, step: 0.5, value: 13, unit: 'mm' }
  ];
})();
