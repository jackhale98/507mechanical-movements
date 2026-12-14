/* No. 5: tightening pulley pressing on the slack side of a belt. Parametric (Tune panel): pulley radii, how far the tightener presses in. */
(function () {
  'use strict';
  const { S, PI, TAU, band, loopPath, pulleyAt, tangentLine } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[5] = m => { // tightening pulley B presses the slack side of the belt inward; drawn back, it would leave the belt slack
    const { rA, rD, rb, push } = m.params, A = [0, 26], Dp = [0, -26], P = [-28, -6];
    // B is set so that its rim stands `push` inside the straight line the slack side would take between the pulleys (Brown: 2.8)
    const xLine = (Dp[0] - rD) + (0 - Dp[1]) / (A[1] - Dp[1]) * ((A[0] - rA) - (Dp[0] - rD)), Bc = [xLine + push - rb, 0];
    m.baseSpeed = 1.3;
    const nodes = [{ c: A, r: rA, s: 1 }, { c: Bc, r: rb, s: -1 }, { c: Dp, r: rD, s: 1 }];
    const loop = loopPath(nodes);
    const pts = loop.pts.concat([loop.pts[0]]);
    // the belt runs forward along the loop at sv; each pulley turns at s * sv / r
    const sv = ph => ph * rA, angA = ph => ph, angD = ph => sv(ph) / rD, angB = ph => -sv(ph) / rb;
    m.drawOver(R => { const ph = m.phase();
      band(R, pts, sv(ph));
      pulleyAt(R, A[0], A[1], rA, angA(ph), 'iron', 4); pulleyAt(R, Dp[0], Dp[1], rD, angD(ph), 'iron', 4);
      // B on its lever, the handle reaching out to the left
      const g = R.g, L = Math.hypot(Bc[0] - P[0], Bc[1] - P[1]), a = Math.atan2(Bc[1] - P[1], Bc[0] - P[0]);
      g.save(); g.translate(P[0], P[1]); g.rotate(a); R.link(L + 8, 2.6, 'iron', [0, L], null, []); g.restore();
      pulleyAt(R, Bc[0], Bc[1], rb, angB(ph), 'steel', 0); R.pinAt(P[0], P[1]); R.mount(P[0], P[1], 'down');
      R.text('B', Bc[0] - 2, Bc[1] + 7, { size: 12 }); });
    const ph = mm => mm.phase();
    m.rel('open belt: the lower pulley turns the same way, rA/rD as fast', mm => angA(ph(mm)), mm => angD(ph(mm)), rA / rD);
    m.rel('B, pressing on the outside of the belt, turns against the pulleys', mm => angA(ph(mm)), mm => angB(ph(mm)), nodes[1].s * rA / rb);
    // B presses on the outside of the slack side: its inner rim stands inside the straight run from A to D, so the belt is bent inward
    m.touch('B deflects the slack side inward', () => { const u = (Bc[1] - Dp[1]) / (A[1] - Dp[1]), xl = (Dp[0] - rD) + u * ((A[0] - rA) - (Dp[0] - rD));
      return Math.max(0, xl + 1 - (Bc[0] + rb)); }, 0.01);
    m.setView(...grow([-42, -40, 30, 40], [-42, Dp[1] - rD - 6, Math.max(rA, rD) + 8, A[1] + rA + 4]));
    // the arc of contact on the lower pulley: from where the run from B arrives to where the run to A leaves (anticlockwise)
    const wrapD = (() => { const t1 = tangentLine(Bc, -rb, Dp, rD)[1], t2 = tangentLine(Dp, rD, A, rA)[0];
      let a = Math.atan2(t2[1] - Dp[1], t2[0] - Dp[0]) - Math.atan2(t1[1] - Dp[1], t1[0] - Dp[0]); while (a < 0) a += TAU; return a; })();
    m.analysis = {
      input: { label: 'Upper pulley', unit: '°', fn: mm => angA(ph(mm)) * deg },
      outputs: [{ label: 'Lower pulley', unit: '°', fn: mm => angD(ph(mm)) * deg }, { label: 'Tightening pulley B', unit: '°', fn: mm => angB(ph(mm)) * deg, force: false /* no force block: an idler pressed on the slack side; it carries no load */ }],
      keys: ['ratio'],
      extra: [{ label: 'Arc of contact on the lower pulley', unit: '°', reduce: 'value', fn: () => wrapD * deg, digits: 0 },
        { label: 'Belt length', unit: 'mm', reduce: 'value', fn: () => loop.len }]
    };
  };
  S[5].params = [
    { key: 'rA', label: 'Upper (driving) pulley radius', min: 5, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'rD', label: 'Lower pulley radius', min: 4, max: 16, step: 0.5, value: 8, unit: 'mm' },
    { key: 'rb', label: 'Tightening pulley B radius', min: 2, max: 7, step: 0.5, value: 4, unit: 'mm' },
    { key: 'push', label: 'How far B presses the belt in', min: 0, max: 10, step: 0.1, value: 2.8, unit: 'mm' }
  ];
  S[5].feasible = p => p.push < 1 ? 'B must press the slack side in by a millimetre or more, or the belt hangs loose and does not drive.' : null;
})();
