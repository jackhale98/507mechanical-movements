/* No. 58. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, band, drumSide, gearEdge, shiftScene, stages } = window.SceneKit;
  S[58] = m => { // three speeds by gearing: pulleys fast on the main shaft and on two hollow shafts carry spur gears of three sizes,
    // each meshing with a gear on the shaft below. The band picks which pair drives; the other gears and pulleys are carried round idly.
    const v = 1.2, rp = 7, G = [[-38, 6, 18], [-30, 10, 14], [-22, 14, 10]]; // x, radius on the pulley shaft, radius on the shaft below
    const PX = [-12, -3, 6, 15]; // left to right: hollow shaft 2, hollow shaft 1, main shaft, loose
    const own = [2, 1, 0]; // gear index driven by pulley 0..2
    const st = (drvPulley, label) => { const w = {}; w.band = v / rp;
      if (drvPulley === 3) { w.p3 = v / rp; return { w, band: PX[3], label }; }
      const gi = own[drvPulley], wTop = v / rp, wOut = -wTop * G[gi][1] / G[gi][2];
      w.out = wOut; G.forEach((g, j) => { w['g' + j] = -wOut * g[2] / g[1]; }); w.p0 = w.g2; w.p1 = w.g1; w.p2 = w.g0; return { w, band: PX[drvPulley], label }; };
    shiftScene(m, { view: [-46, -46, 40, 42], labelY: -44,
      stages: [st(3, 'band on the loose pulley: the shaft below stands'), st(2, 'first speed: small gear drives'), st(1, 'second speed'), st(0, 'third speed: large gear drives')],
      checks: [['first speed: 6 : 18', 'p2', 'out', -6 / 18, s2 => s2 === 1], ['third speed: 14 : 10', 'p0', 'out', -14 / 10, s2 => s2 === 3]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-44, -1.2, 66, 2.4, 'steel', 0.9); R.rect(-44, -25.2, 18, 2.4, 'steel', 0.9);
        G.forEach((g, j) => { gearEdge(R, g[0], 0, g[1], A('g' + j), 'brass'); gearEdge(R, g[0], -24, g[2], A('out'), 'steel'); });
        PX.forEach((x, j) => drumSide(R, x, 0, 8, 2 * rp, -A('p' + j), { r: rp, shaft: false, fill: j === 3 ? 'steel' : 'iron' }));
        drumSide(R, 1.5, 30, 38, 12, -A('band'), { r: 6, shaft: false }); R.rect(-20, 29, 3, 2, 'steel', 1); R.rect(20.5, 29, 5, 2, 'steel', 1);
        const bx = pv.band + (st2.band - pv.band) * f; R.rect(bx - 3, rp, 6, 24 - rp, 'band', 1);
        R.text('main', 0, -10, { size: 9 }); }
    });
  };
})();
