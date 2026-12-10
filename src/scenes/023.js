/* No. 23. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, arcPts, band, loopPath, pulleyAt } = window.SceneKit;
  S[23] = m => { // the lower pulley D is raised and lowered; tension pulley A, in a frame sliding in upright guides, hangs from a rope
    // over the fixed pulleys B, B to the balance weight C, and rises or falls to keep the belt tight
    const Lc = [-30, 8], rL = 9, rA = 4, xA = 6, xD = 16, rD = 6, B1 = [6, 30], B2 = [24, 30], rB = 2.5;
    const Dy = t => -20 + 5 * Math.sin(t * 0.35);
    const loopAt = (yA, dy) => loopPath([{ c: Lc, r: rL, s: 1 }, { c: [xD, dy], r: rD, s: 1 }, { c: [xA, yA], r: rA, s: 1 }]);
    const yA0 = 8, L0 = loopAt(yA0, Dy(0)).len, yC0 = 4;
    const yAof = t => { const dy = Dy(t); let lo = -24, hi = 26; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (loopAt(mid, dy).len > L0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    m.baseSpeed = 1.3;
    m.drawOver(R => { const t = m.phase(), yA = yAof(t), dy = Dy(t), sv = t * rL, lp = loopAt(yA, dy), yC = yC0 - (yA - yA0);
      R.line(xA - 6, -2, xA - 6, 22, 1.4); R.line(xA + 6, -2, xA + 6, 22, 1.4); // the guides for A's frame
      R.rect(xA - 5, yA - 5, 10, 10, null, 1.2);
      band(R, lp.pts.concat([lp.pts[0]]), sv);
      pulleyAt(R, Lc[0], Lc[1], rL, t, 'iron', 4); pulleyAt(R, xD, dy, rD, sv / rD, 'iron', 4); pulleyAt(R, xA, yA, rA, sv / rA, 'steel', 0);
      // the weight's rope: from A's frame up over B, across to B, down to C
      const rope = [[xA, yA + 5], [xA, B1[1]]].concat(arcPts(B1[0], B1[1], rB, PI, PI / 2, 6), arcPts(B2[0], B2[1], rB, PI / 2, 0, 6), [[B2[0] + rB, yC]]);
      R.rope(rope, 1); pulleyAt(R, B1[0], B1[1], rB, (yA - yA0) / rB, 'steel', 0); pulleyAt(R, B2[0], B2[1], rB, (yA - yA0) / rB, 'steel', 0);
      R.line(B1[0], B1[1], B1[0], 36, 1.2); R.line(B2[0], B2[1], B2[0], 36, 1.2); R.ground(0, 36, 30, 36);
      R.weight(B2[0] + rB, yC, 7, 6);
      R.text('A', xA - 9, yA + 3, { size: 11 }); R.text('B', B1[0] - 5, 34, { size: 10 }); R.text('B', B2[0] + 4, 34, { size: 10 }); R.text('C', B2[0] + 9, yC - 3, { size: 11 });
    });
    m.touch('belt length stays constant', mm => { const t = mm.phase(); return loopAt(yAof(t), Dy(t)).len - L0; }, 0.05);
    m.setView(-42, -32, 36, 40);
  };
})();
