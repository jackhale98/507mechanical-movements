/* No. 53. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU, bevelTrio, clutch, drumSide, jawFace, smooth } = window.SceneKit;
  S[53] = m => { // the upright shaft drives the two loose bevels on the horizontal shaft opposite ways; the double clutch between them,
    // on a feather, locks the shaft to one or the other, or to neither
    const Li = 11, Lo = 21, z = 24, n = 4, P = TAU / n, u = 0.8, w = P / u, C = 12 * u;
    const st = t => { const c = Math.floor(t / C), v = t - c * C, gam = w * t;
      const x = v < 2 * u ? 0 : v < 3 * u ? -2 * smooth(v - 2 * u) / 1 * (1 / u) * u : v < 5 * u ? -2 : v < 6 * u ? -2 + 2 * smooth((v - 5 * u) / u) : v < 8 * u ? 0 : v < 9 * u ? 2 * smooth((v - 8 * u) / u) : v < 11 * u ? 2 : 2 - 2 * smooth((v - 11 * u) / u);
      const psi = v < 3 * u ? 0 : v < 6 * u ? w * (v - 3 * u) : v < 9 * u ? 3 * P : 3 * P - w * (v - 9 * u);
      return { gam, x, psi, mode: v < 3 * u ? 0 : v < 6 * u ? 1 : v < 9 * u ? 0 : -1 }; };
    const xs = (v) => v; m.baseSpeed = 1;
    m.drawOver(R => { const t = m.phase(), q = st(t), x = q.x === undefined ? 0 : q.x, gl = q.gam, gr = -q.gam;
      R.rect(-44, -1.4, 88, 2.8, 'steel', 1);
      bevelTrio(R, [0, 0], Li, Lo, z, q.gam);
      // the bevels' hubs reach in towards the middle, each with jaws on its end
      R.rect(-11, -5, 4, 10, 'brass', 1); jawFace(R, -7, 1, 1.6, 5, gl, n, false, 'brass');
      R.rect(7, -5, 4, 10, 'brass', 1); jawFace(R, 7, -1, 1.6, 5, gr, n, false, 'brass');
      // the double clutch, jaws on both faces, turning with the shaft
      const cx = x; R.rect(cx - 3.4, -4.4, 6.8, 8.8, 'iron', 1); jawFace(R, cx - 3.4, -1, 1.6, 4.4, q.psi, n, true, 'iron'); jawFace(R, cx + 3.4, 1, 1.6, 4.4, q.psi, n, true, 'iron');
      R.line(cx, -4.4, cx, -24, 2); R.circle(cx, -25, 1.4, 'paper', 1);
      drumSide(R, 34, 0, 16, 2.8, -q.psi / 1.4, { r: 1.4, fill: 'steel', shaft: false });
      R.text(q.mode === 0 ? 'clutch in the middle: the shaft stands' : q.mode > 0 ? 'clutch to the left: shaft turns with the left bevel' : 'clutch to the right: shaft turns the other way', 0, -32, { size: 10.5 });
    });
    m.rel('clutch left: shaft turns with the left bevel', mm => st(mm.phase()).gam, mm => st(mm.phase()).psi, 1, 0.02, mm => st(mm.phase()).mode === 1);
    m.rel('clutch right: shaft turns with the right bevel', mm => -st(mm.phase()).gam, mm => st(mm.phase()).psi, 1, 0.02, mm => st(mm.phase()).mode === -1);
    m.setView(-46, -38, 46, 40);
  };
})();
