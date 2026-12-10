/* No. 28. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, drumSide } = window.SceneKit;
  S[28] = m => { // brush wheels, in elevation: the disk turns on an upright shaft; the small wheel's shaft lies along a radius,
    // so its rim rolls on the disk's face. Sliding it outward along its shaft makes it turn faster.
    const RD = 28, rw = 6, th = 3, A = 16, B = 8, c = 0.12; // the wheel's distance from the centre: A + B sin(c phi)
    const rOf = ph => A + B * Math.sin(c * ph);
    const wheelAng = ph => -(A * ph - B / c * (Math.cos(c * ph) - 1)) / rw; // integral of r/rw: rolls without slip
    m.baseSpeed = 1;
    m.drawUnder(R => { R.rect(-2, -34, 4, 32, 'steel', 1); R.rect(-6, -30, 12, 4, 'iron', 1); R.hatchRect(-6, -30, 12, 4, 1.4); // upright shaft and its bearing
      R.rect(RD + 6, 2 + rw - 4, 6, 8, 'iron', 1); R.hatchRect(RD + 6, 2 + rw - 4, 6, 8, 1.4); });
    m.drawOver(R => { const ph = m.phase(), r = rOf(ph);
      // the disk seen edge on: its near edge moves to the right as it turns anticlockwise seen from above
      drumSide(R, 0, 0, 4, 2 * RD, ph, { vertical: true, r: RD, fill: 'wood', pitch: 3.2, shaft: false });
      // the small wheel's shaft, along the radius, and the wheel on it, seen edge on; its near side moves down
      R.rect(4, 2 + rw - 1, RD + 6, 2, 'steel', 1);
      drumSide(R, r, 2 + rw, th, 2 * rw, wheelAng(ph), { r: rw, fill: 'brass', pitch: 1.6, shaft: false });
      R.text('small wheel turns ' + (r / rw).toFixed(1) + '× as fast as the disk', 0, -40, { size: 11 }); });
    m.touch('rim rolls on the disk without slip', mm => { const ph = mm.phase(), e = 1e-3; return (wheelAng(ph + e) - wheelAng(ph)) / e * rw + rOf(ph); }, 0.01);
    m.setView(-34, -46, 44, 20);
    m.measure('Speed of the small wheel', () => (rOf(m.phase()) / rw).toFixed(2) + ' × the disk');
  };
})();
