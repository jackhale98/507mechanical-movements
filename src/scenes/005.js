/* No. 5. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, band, loopPath, pulleyAt } = window.SceneKit;
  S[5] = m => { // tightening pulley B presses the slack side of the belt inward; drawn back, it would leave the belt slack
    const A = [0, 26], rA = 10, Dp = [0, -26], rD = 8, Bc = [-10.2, 0], rb = 4, P = [-28, -6];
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
    m.setView(-42, -40, 30, 40);
  };
})();
