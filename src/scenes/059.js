/* No. 59. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, band, drumSide, gearEdge, shiftScene, stages } = window.SceneKit;
  S[59] = m => { // two speeds by gearing: the middle pulley is fast on the shaft of the small pinion (left), the right-hand pulley on a hollow
    // shaft carrying the large gear (right). Each meshes with a gear on the shaft below.
    const v = 1.2, rp = 7, L = [-30, 6, 16], Rg = [30, 16, 6], PX = [-6, 3, 12];
    const st = (k, label) => { const w = { band: v / rp }; if (k === 0) { w.p0 = v / rp; return { w, band: PX[0], label }; }
      const wTop = v / rp, out = k === 1 ? -wTop * L[1] / L[2] : -wTop * Rg[1] / Rg[2]; w.out = out; w.gL = -out * L[2] / L[1]; w.gR = -out * Rg[2] / Rg[1]; w.p1 = w.gL; w.p2 = w.gR; return { w, band: PX[k], label }; };
    shiftScene(m, { view: [-46, -46, 46, 42], labelY: -44,
      stages: [st(0, 'band on the loose pulley: the shaft below stands'), st(1, 'slow: the small pinion drives the large gear'), st(2, 'quick: the large gear drives the small one')],
      checks: [['slow: 6 : 16', 'p1', 'out', -6 / 16, s2 => s2 === 1], ['quick: 16 : 6', 'p2', 'out', -16 / 6, s2 => s2 === 2]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-36, -1.2, 72, 2.4, 'steel', 0.9); R.rect(-36, -23.2, 72, 2.4, 'steel', 0.9);
        gearEdge(R, L[0], 0, L[1], A('gL'), 'brass'); gearEdge(R, L[0], -22, L[2], A('out'), 'steel');
        gearEdge(R, Rg[0], 0, Rg[1], A('gR'), 'brass'); gearEdge(R, Rg[0], -22, Rg[2], A('out'), 'steel');
        PX.forEach((x, j) => drumSide(R, x, 0, 8, 2 * rp, -A('p' + j), { r: rp, shaft: false, fill: j === 0 ? 'steel' : 'iron' }));
        drumSide(R, 3, 30, 30, 12, -A('band'), { r: 6, shaft: false }); R.rect(-16, 29, 4, 2, 'steel', 1); R.rect(18, 29, 4, 2, 'steel', 1);
        const bx = pv.band + (st2.band - pv.band) * f; R.rect(bx - 3, rp, 6, 24 - rp, 'band', 1); }
    });
  };
})();
