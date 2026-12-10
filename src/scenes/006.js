/* No. 6. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, band, tangentLine, arcPts } = window.SceneKit;
  S[6] = m => { // a segment rocked by a lever drives two pulleys back and forth: one belt, fastened at both ends of the segment's arc,
    // crosses down to the outer side of each pulley, and the two pulleys are joined by an open run underneath
    const C = [0, 24], rs = 14, rp = 8, PL = [-18, -16], PR = [18, -16];
    const seg = m.body(C[0], C[1], 0); m.hitCircle(seg, rs); m.pivot(seg, C[0], C[1], m.ground, { noMount: true }); seg.label = 'segment';
    m.draw(seg, R => { const g = R.g; g.beginPath(); g.arc(0, 0, rs, PI, TAU); g.closePath(); R.fillStroke('wood', 1.1); for (const a of [PI * 1.25, PI * 1.5, PI * 1.75]) R.line(0, 0, 12 * Math.cos(a), 12 * Math.sin(a), 1.6); R.rect(-30, -1.6, 60, 3.2, 'iron', 1.1); R.circle(-30, 0, 2.6, 'iron', 1); R.circle(30, 0, 2.6, 'iron', 1); R.circle(0, 0, 4, 'iron', 1); });
    const L = m.pulley({ x: PL[0], y: PL[1], r: rp, spokes: 4 }), Rr = m.pulley({ x: PR[0], y: PR[1], r: rp, spokes: 4 });
    L.label = 'left pulley'; Rr.label = 'right pulley';
    // the segment turning anticlockwise pays the belt out at its left end and winds it in at its right: both pulleys turn clockwise
    m.gearJoint(seg, seg.pivotJ, L, L.pivotJ, rp / rs); m.gearJoint(seg, seg.pivotJ, Rr, Rr.pivotJ, rp / rs);
    m.drive(seg, 0.9); m.swing = [-0.5, 0.5];
    // true tangents: from the segment (wrapped anticlockwise from its left end) to the right pulley's outer side (clockwise), and
    // from the segment (clockwise from its right end) to the left pulley's outer side (anticlockwise)
    const t1 = tangentLine(C, rs, PR, -rp), t2 = tangentLine(C, -rs, PL, rp);
    const a1 = Math.atan2(t1[0][1] - C[1], t1[0][0] - C[0]) + TAU, a2 = Math.atan2(t2[0][1] - C[1], t2[0][0] - C[0]) + TAU;
    m.drawUnder(R => { const a = seg.body.getAngle(), tr = a * rs;
      band(R, arcPts(C[0], C[1], rs, PI + a, a1, 10).concat([t1[1]]), tr);
      band(R, arcPts(C[0], C[1], rs, TAU + a, a2, 10).concat([t2[1]]), -tr);
      band(R, [[PR[0], PR[1] - rp], [PL[0], PL[1] - rp]], tr); });
    m.rel('left pulley turns against the segment, rs/rp as fast', seg, L, -rs / rp);
    m.rel('right pulley turns against the segment, rs/rp as fast', seg, Rr, -rs / rp);
    m.touch('belt wraps the arc at both ends through the whole swing', mm => { const a = seg.body.getAngle(); return Math.max(0, PI + a - a1 + 0.05) + Math.max(0, a2 - TAU - a + 0.05); }, 0.001);
    m.setView(-38, -30, 38, 34);
  };
})();
