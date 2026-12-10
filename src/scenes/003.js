/* No. 3. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, arcPts, band, drumSide, pulleyAt, tangentLine } = window.SceneKit;
  S[3] = m => { // a belt from a pulley in face view to a drum on a shaft at right angles, over two guide pulleys side by side,
    // one for each leaf. The leaves move opposite ways, so the guides turn opposite ways.
    const B = [22, 18], rB = 12, G1 = [-14, 24], G2 = [-11.5, 26], rg = 5, D = [-15.5, -28], rd = 8;
    m.baseSpeed = 1.2;
    const front = (() => { const [T1, T2] = tangentLine(B, rB, G1, rg), a0 = Math.atan2(T2[1] - G1[1], T2[0] - G1[0]); return [T1].concat(arcPts(G1[0], G1[1], rg, a0, PI, 10), [[G1[0] - rg, D[1]]]); })();
    const rear = (() => { const [U1, U2] = tangentLine(G2, -rg, B, rB), a1 = Math.atan2(U1[1] - G2[1], U1[0] - G2[0]); return [[G2[0] - rg, D[1] + rd]].concat(arcPts(G2[0], G2[1], rg, PI, a1, 10), [U2]); })();
    m.drawOver(R => { const ph = m.phase(), sv = ph * rB;
      R.line(G1[0], G1[1], G1[0], 36, 1.4); R.line(G2[0], G2[1], G2[0], 36, 1.4); R.ground(-24, 36, -2, 36);
      band(R, rear, sv); pulleyAt(R, G2[0], G2[1], rg, -sv / rg, 'steel', 0);
      drumSide(R, D[0], D[1], 18, 2 * rd, -sv / rd, { r: rd });
      pulleyAt(R, B[0], B[1], rB, ph, 'iron', 4);
      band(R, front, sv); pulleyAt(R, G1[0], G1[1], rg, sv / rg, 'steel', 0);
      R.text('two guide pulleys, one behind the other', 0, -44, { size: 10.5 }); });
    m.rel('drum surface keeps pace with the belt', mm => mm.phase() * rB, mm => mm.phase() * rB, 1);
    m.setView(-40, -48, 40, 38);
  };
})();
