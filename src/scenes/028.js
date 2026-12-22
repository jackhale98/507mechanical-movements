/* No. 28: brush wheels: a small wheel rolling on the face of a disk, slid along its shaft. Parametric (Tune panel): disk and wheel radii, range of the slide. */
(function () {
  'use strict';
  const { S, PI, TAU, drumSide } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[28] = m => { // brush wheels, in elevation: the disk turns on an upright shaft; the small wheel's shaft lies along a radius,
    // so its rim rolls on the disk's face. Sliding it outward along its shaft makes it turn faster.
    const { RD, rw, rmin, rmax } = m.params, th = 3, A = (rmin + rmax) / 2, B = (rmax - rmin) / 2, c = 0.12; // the wheel's distance from the centre: A + B sin(c phi)
    const rOf = ph => A + B * Math.sin(c * ph);
    const wheelAng = ph => -(A * ph - B / c * (Math.cos(c * ph) - 1)) / rw; // integral of r/rw: rolls without slip
    m.baseSpeed = 1;
    m.drawUnder(R => { R.rect(-2, -RD - 6, 4, RD + 4, 'steel', 1); R.rect(-6, -RD - 2, 12, 4, 'iron', 1); R.hatchRect(-6, -RD - 2, 12, 4, 1.4); // upright shaft and its bearing
      R.rect(RD + 6, 2 + rw - 4, 6, 8, 'iron', 1); R.hatchRect(RD + 6, 2 + rw - 4, 6, 8, 1.4); });
    m.drawOver(R => { const ph = m.phase(), r = rOf(ph);
      // the disk seen edge on: its near edge moves to the right as it turns anticlockwise seen from above
      drumSide(R, 0, 0, 4, 2 * RD, ph, { vertical: true, r: RD, fill: 'wood', pitch: 3.2, shaft: false });
      // the small wheel's shaft, along the radius, and the wheel on it, seen edge on; its near side moves down
      R.rect(4, 2 + rw - 1, RD + 6, 2, 'steel', 1);
      drumSide(R, r, 2 + rw, th, 2 * rw, wheelAng(ph), { r: rw, fill: 'brass', pitch: 1.6, shaft: false });
      R.text('small wheel turns ' + (r / rw).toFixed(1) + '× as fast as the disk', 0, -RD - 12, { size: 11 }); });
    m.touch('rim rolls on the disk without slip', mm => { const ph = mm.phase(), e = 1e-3; return (wheelAng(ph + e) - wheelAng(ph)) / e * rw + rOf(ph); }, 0.01);
    m.setView(...grow([-34, -46, 44, 20], [-RD - 6, -RD - 18, RD + 16, 2 + 2 * rw + 6]));
    m.analysis = {
      input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Small wheel', unit: '°', fn: mm => -wheelAng(mm.phase()) * deg }, { label: 'Small wheel’s distance from the centre', unit: 'mm', fn: mm => rOf(mm.phase()), force: false /* no force block: the wheel is slid along its shaft to choose a speed, not driven by the disk */ }],
      keys: ['ratio'], cycle: TAU / c,
      extra: [{ label: 'Speed of the small wheel, least', unit: '× the disk', reduce: 'value', fn: () => rmin / rw, digits: 2 }, { label: 'most', unit: '× the disk', reduce: 'value', fn: () => rmax / rw, digits: 2 }]
    };
    m.measure('Speed of the small wheel', () => (rOf(m.phase()) / rw).toFixed(2) + ' × the disk');
  };
  S[28].params = [
    { key: 'RD', label: 'Disk radius', min: 26, max: 48, step: 1, value: 28, unit: 'mm' },
    { key: 'rw', label: 'Small wheel radius', min: 2, max: 12, step: 0.5, value: 6, unit: 'mm' },
    { key: 'rmin', label: 'Small wheel slid in to', min: 4, max: 20, step: 0.5, value: 8, unit: 'mm' },
    { key: 'rmax', label: 'Small wheel slid out to', min: 10, max: 26, step: 0.5, value: 24, unit: 'mm' }
  ];
  S[28].feasible = p => p.rmin >= p.rmax ? 'The wheel must slide out further than it slides in.' : p.rmax + 1.5 > p.RD ? 'Slid that far out the small wheel would run off the edge of the disk.' : p.rmin < 4 ? 'The small wheel cannot come nearer the centre than the disk’s shaft.' : null;
})();
