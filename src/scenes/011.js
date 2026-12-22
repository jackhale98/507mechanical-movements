/* No. 11: belt to a shaft at right angles without guide pulleys. Parametric (Tune panel): pulley and drum radii, height of the drum. */
(function () {
  'use strict';
  const { S, PI, band, drumSide, tangentLine } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[11] = m => { // belt to a shaft at right angles without guide pulleys. The belt stays on only if each strand leaves its pulley in the other
    // pulley's own plane. So the drum stands with its middle over the lower pulley's left edge, where the front strand leaves it, going straight
    // up; it runs up the drum's near face and over the top, and leaves the drum's far face in the lower pulley's plane, slanting down to its
    // right side. That needs the lower pulley to turn clockwise: turned the other way, the belt would run off.
    const { rp, rD, H } = m.params, P = [0, -16], x0 = -rp, Dc = [x0, -16 + H], w = 14;
    const low = m.kin(P[0], P[1], 0, 1); low.label = 'lower pulley'; m.draw(low, R => R.pulley(rp, 'iron', 4)); m.mount(P[0], P[1]); m.addPin(low, m.ground, P[0], P[1]);
    m.script(low, t => ({ x: P[0], y: P[1], a: -t })); m.baseSpeed = 1.2;
    const front = [[x0, P[1]], [x0, Dc[1] + rD]], back = tangentLine([x0, Dc[1]], 0, P, -rp); // the back strand leaves the drum's far face at the height of its axis
    const drumAng = mm => mm.phase() * rp / rD, travel = () => m.phase() * rp;
    m.drawUnder(R => band(R, back, travel()));
    m.drawOver(R => { drumSide(R, Dc[0], Dc[1], w, 2 * rD, drumAng(m), { r: rD }); band(R, front, travel()); });
    // the front strand runs up (the pulley's left side, turning clockwise), so the drum's near face must rise at the belt's speed
    m.rel('drum near face rises with the front strand', low, mm => drumAng(mm) * rD, -rp);
    m.rel('the lower pulley turns clockwise, or the belt would run off', mm => mm.phase(), low, -1);
    m.touch('strands leave the pulley on tangents', () => Math.max(...[[front[0], front[1]], [back[1], back[0]]].map(([T, Q]) => Math.abs((T[0] - P[0]) * (Q[0] - T[0]) + (T[1] - P[1]) * (Q[1] - T[1])) / Math.hypot(Q[0] - T[0], Q[1] - T[1]))), 0.01);
    m.setView(...grow([-34, -30, 26, 36], [-rp - w / 2 - 8, P[1] - rp - 5, rp + 6, Dc[1] + rD + 6]));
    const Lf = Math.hypot(H, 2 * rD), Lb = Math.hypot(back[1][0] - back[0][0], back[1][1] - back[0][1]); // true lengths: the front strand also comes forward by the drum's diameter
    m.analysis = {
      input: { label: 'Lower pulley', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Drum', unit: '°', fn: mm => drumAng(mm) * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Twist of each strand between the pulleys', unit: '°', reduce: 'value', fn: () => 90, digits: 0 },
        { label: 'Free length of the front strand', unit: 'mm', reduce: 'value', fn: () => Lf },
        { label: 'and of the back strand', unit: 'mm', reduce: 'value', fn: () => Lb,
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
