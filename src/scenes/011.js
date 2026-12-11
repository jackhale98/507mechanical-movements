/* No. 11: belt to a shaft at right angles without guide pulleys. Parametric (Tune panel): pulley and drum radii, height of the drum. */
(function () {
  'use strict';
  const { S, PI, band, drumSide, tangentLine } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[11] = m => { // belt to a shaft at right angles without guide pulleys: the belt runs off each pulley in that pulley's own plane.
    // The lower pulley is seen in face view, the upper drum edge-on; each strand leaves the lower pulley on a true tangent.
    const { rp, rD, H } = m.params, P = [0, -16], Dc = [0, -16 + H];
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
    m.setView(...grow([-30, -30, 30, 36], [-rp - 8, P[1] - rp - 5, rp + 8, Dc[1] + rD + 6]));
    m.analysis = {
      input: { label: 'Lower pulley', unit: '°', fn: () => low.body.getAngle() * deg },
      outputs: [{ label: 'Drum', unit: '°', fn: mm => drumAng(mm) * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Twist of each strand between the pulleys', unit: '°', reduce: 'value', fn: () => 90, digits: 0 },
        { label: 'Free length of a strand', unit: 'mm', reduce: 'value', fn: () => Math.hypot(back[1][0] - back[0][0], back[1][1] - back[0][1]),
          warn: v => v < 4 * Math.max(rp, rD) ? 'The strands are short for a quarter twist: the belt will run off. Set the drum higher.' : null }]
    };
  };
  S[11].params = [
    { key: 'rp', label: 'Lower pulley radius', min: 4, max: 16, step: 0.5, value: 9, unit: 'mm' },
    { key: 'rD', label: 'Drum radius', min: 2, max: 12, step: 0.5, value: 6, unit: 'mm' },
    { key: 'H', label: 'Height of the drum above the pulley', min: 20, max: 80, step: 1, value: 40, unit: 'mm' }
  ];
  S[11].feasible = p => p.H < p.rp + p.rD + 6 ? 'The drum would sit on the pulley: raise it.' : null;
})();
