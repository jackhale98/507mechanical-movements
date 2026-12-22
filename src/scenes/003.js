/* No. 3: belt from a pulley to a drum on a shaft at right angles, over two guide pulleys. Parametric (Tune panel): pulley, drum and guide radii. */
(function () {
  'use strict';
  const { S, PI, arcPts, band, drumSide, pulleyAt, tangentLine } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[3] = m => { // a belt from a pulley in face view to a drum on a shaft at right angles, over two guide pulleys side by side,
    // one for each leaf. The leaves move opposite ways, so the guides turn opposite ways.
    const { rB, rd, rg } = m.params, B = [22, 18], G1 = [-14, 24], G2 = [-11.5, 26], D = [-15.5, -28];
    m.baseSpeed = 1.2;
    const front = (() => { const [T1, T2] = tangentLine(B, rB, G1, rg), a0 = Math.atan2(T2[1] - G1[1], T2[0] - G1[0]); return [T1].concat(arcPts(G1[0], G1[1], rg, a0, PI, 10), [[G1[0] - rg, D[1]]]); })();
    const rear = (() => { const [U1, U2] = tangentLine(G2, -rg, B, rB), a1 = Math.atan2(U1[1] - G2[1], U1[0] - G2[0]); return [[G2[0] - rg, D[1] + rd]].concat(arcPts(G2[0], G2[1], rg, PI, a1, 10), [U2]); })();
    m.drawOver(R => { const ph = m.phase(), sv = ph * rB;
      R.line(G1[0], G1[1], G1[0], 36, 1.4); R.line(G2[0], G2[1], G2[0], 36, 1.4); R.ground(-24, 36, -2, 36);
      band(R, rear, sv); pulleyAt(R, G2[0], G2[1], rg, -sv / rg, 'steel', 0);
      drumSide(R, D[0], D[1], 18, 2 * rd, -sv / rd, { r: rd });
      pulleyAt(R, B[0], B[1], rB, ph, 'iron', 4);
      band(R, front, sv); pulleyAt(R, G1[0], G1[1], rg, sv / rg, 'steel', 0);
      R.text('two guide pulleys, one behind the other', 0, Math.min(-44, D[1] - rd - 6), { size: 10.5 }); });
    // the drum's near face moves down with the front run at the belt's speed: it turns rB/rd as fast as the pulley
    const drumAng = ph => -ph * rB / rd;
    m.rel('drum turns rB/rd as fast as the pulley, its near face running down with the belt', mm => mm.phase(), mm => drumAng(mm.phase()), -rB / rd);
    m.touch('both runs come down onto the drum', () => Math.max(0, Math.abs(G1[0] - rg - D[0]) - 8, Math.abs(G2[0] - rg - D[0]) - 8), 0.001);
    // the belt's length: the two runs over their guides, the way round the pulley's far side, and half round the drum
    const run = pts => pts.reduce((s, q, i) => i ? s + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0, 0), at = q => Math.atan2(q[1] - B[1], q[0] - B[0]);
    let over = at(front[0]) - at(rear[rear.length - 1]); while (over < 0) over += 2 * PI;
    const beltL = run(front) + run(rear) + rd + rB * over + PI * rd;
    m.setView(...grow([-40, -48, 40, 38], [G1[0] - rg - 12, D[1] - rd - 12, B[0] + rB + 4, Math.max(36, B[1] + rB) + 2]));
    m.analysis = {
      input: { label: 'Pulley', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Drum', unit: '°', fn: mm => drumAng(mm.phase()) * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Belt speed per turn of the pulley', unit: 'mm', reduce: 'value', fn: () => 2 * PI * rB },
        { label: 'Belt length', unit: 'mm', reduce: 'value', fn: () => beltL, digits: 0 }]
    };
  };
  S[3].params = [
    { key: 'rB', label: 'Driving pulley radius', min: 5, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'rd', label: 'Drum radius', min: 3, max: 14, step: 0.5, value: 8, unit: 'mm' },
    { key: 'rg', label: 'Guide pulley radius', min: 2.5, max: 8, step: 0.5, value: 5, unit: 'mm' }
  ];
})();
