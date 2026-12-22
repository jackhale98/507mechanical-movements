/* No. 53. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU, bellCrank, bevelTrio, drumSide, jawFace, smooth, wrap } = window.SceneKit;
  S[53] = m => { // the upright shaft drives the two loose bevels on the horizontal shaft opposite ways; the double clutch between them,
    // on a feather, locks the shaft to one or the other, or to neither
    const Li = 11, Lo = 21, z = 24, n = 4, P = TAU / n, u = 0.8, w = P / u, out = 2, meet = 0.4;
    // stages in units u: [length, where the clutch slides to, the shaft's speed at the end (1: with the left bevel, -1: with the right)]. The clutch
    // slides till the jaws meet, is rubbed up to the bevel's speed, and slides home once jaws and gaps are in line; the times are chosen for that.
    const D = [[2.3, 0, 0, 0], [0.3, -meet, 0, 0], [0.8, -meet, 1, 2], [0.4, -out, 1, 3], [2, -out, 1, 1], [1, 0, 1, 1], [1, 0, 0, 0],
      [3.2, 0, 0, 0], [0.3, meet, 0, 0], [0.8, meet, -1, 2], [0.4, out, -1, 3], [2, out, -1, -1], [1, 0, -1, -1], [1, 0, 0, 0], [0.5, 0, 0, 0]], C = D.reduce((a, d) => a + d[0], 0) * u;
    const half = x => x * x * x - x * x * x * x / 2; // the integral of smooth()
    const st = t => { const c = Math.floor(t / C); let v = (t - c * C) / u, x = 0, sp = 0, psi = 0;
      for (const [d, x1, s1, mode] of D) { const f = Math.min(1, v / d); psi += d * (sp * f + (s1 - sp) * half(f));
        if (v < d) return { gam: w * t, x: x + (x1 - x) * smooth(f), psi: psi * P, mode }; v -= d; x = x1; sp = s1; }
      return { gam: w * t, x: 0, psi: psi * P, mode: 0 }; };
    const F = [0, -20], up = -3 - F[1]; // the shifting lever's fulcrum, and its upright arm's length
    m.baseSpeed = 1;
    m.drawOver(R => { const q = st(m.phase()), x = q.x, gl = q.gam, gr = -q.gam;
      R.rect(-44, -1.4, 88, 2.8, 'steel', 1);
      bevelTrio(R, [0, 0], Li, Lo, z, q.gam);
      // the bevels' hubs reach in towards the middle, each with jaws on its end
      R.rect(-11, -5, 4, 10, 'brass', 1); jawFace(R, -7, 1, 1.6, 5, gl, n, false, 'brass');
      R.rect(7, -5, 4, 10, 'brass', 1); jawFace(R, 7, -1, 1.6, 5, gr, n, false, 'brass');
      // the double clutch, jaws on both faces and a groove round its middle, turning with the shaft
      const cx = x; R.rect(cx - 1.4, -2.8, 2.8, 5.6, 'iron', 1); R.rect(cx - 3.4, -4.4, 2, 8.8, 'iron', 1); R.rect(cx + 1.4, -4.4, 2, 8.8, 'iron', 1); jawFace(R, cx - 3.4, -1, 1.6, 4.4, q.psi, n, true, 'iron'); jawFace(R, cx + 3.4, 1, 1.6, 4.4, q.psi, n, true, 'iron');
      bellCrank(R, F, up, 18, Math.PI, cx);
      drumSide(R, 34, 0, 16, 2.8, -q.psi / 1.4, { r: 1.4, fill: 'steel', shaft: false });
      R.text(q.mode === 0 ? 'clutch in the middle: the shaft stands' : q.mode === 1 ? 'clutch to the left: shaft turns with the left bevel' : q.mode === -1 ? 'clutch to the right: shaft turns the other way' : q.mode === 2 ? 'the jaws rub till they meet the gaps' : 'and slide home into gear', 0, -33, { size: 10.5 });
    });
    m.rel('clutch left: shaft turns with the left bevel', mm => st(mm.phase()).gam, mm => st(mm.phase()).psi, 1, 0.02, mm => st(mm.phase()).mode === 1);
    m.rel('clutch right: shaft turns with the right bevel', mm => -st(mm.phase()).gam, mm => st(mm.phase()).psi, 1, 0.02, mm => st(mm.phase()).mode === -1);
    m.touch('the jaws only slide into one another when they are in line with the gaps', mm => { const q = st(mm.phase()); return Math.abs(q.x) > meet + 0.01 ? wrap((q.psi + Math.sign(q.x) * q.gam) * n) / n : 0; }, 0.01);
    m.touch('the shaft and the bevels come round together over the cycle', () => wrap((st(C - 1e-9).psi - st(0).psi) * n) / n, 0.01);
    m.setView(-46, -38, 46, 40);
  };
})();
