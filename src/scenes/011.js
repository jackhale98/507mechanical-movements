/* No. 11. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, band, drumSide, tangentLine } = window.SceneKit;
  S[11] = m => { // belt to a shaft at right angles without guide pulleys: the belt runs off each pulley in that pulley's own plane.
    // The lower pulley is seen in face view, the upper drum edge-on; each strand leaves the lower pulley on a true tangent.
    const P = [0, -16], rp = 9, Dc = [0, 24], rD = 6;
    const low = m.pulley({ x: P[0], y: P[1], r: rp, spokes: 4 }); low.label = 'lower pulley';
    m.drive(low, 1.2);
    // the back strand reaches the drum at x = -3 behind it; the front strand leaves the drum's near face at x = 5, its lowest point
    const Bk = [-3, Dc[1]], Fr = [5, Dc[1] - rD];
    const back = tangentLine(Bk, 0, P, rp), front = tangentLine(Fr, 0, P, -rp); // the pulley turning anticlockwise: left strand runs down, right strand up
    const drumAng = mm => low.body.getAngle() * rp / rD;
    m.drawUnder(R => { const tr = low.body.getAngle() * rp; band(R, back, tr); band(R, [front[1], front[0]], tr); });
    m.drawOver(R => drumSide(R, Dc[0], Dc[1], 14, 2 * rD, drumAng(m), { r: rD }));
    // the front strand runs up (pulley's right side, anticlockwise), so the drum's near face must rise at the belt's speed
    m.rel('drum near face rises with the front strand', low, mm => drumAng(mm) * rD, rp);
    m.touch('strands leave the pulley on tangents', () => Math.max(...[[back[1], back[0]], [front[1], front[0]]].map(([T, Q]) => Math.abs((T[0] - P[0]) * (Q[0] - T[0]) + (T[1] - P[1]) * (Q[1] - T[1])) / Math.hypot(Q[0] - T[0], Q[1] - T[1]))), 0.01);
    m.setView(-30, -30, 30, 36);
  };
})();
