/* No. 59: two speeds by gearing, chosen by shifting a band. Parametric (Tune panel): the small and large gear radii. */
(function () {
  'use strict';
  const { S, PI, band, drumSide, gearEdge, piecewise, shiftScene, stages } = window.SceneKit;
  const deg = 180 / PI;
  S[59] = m => { // two speeds by gearing: the middle pulley is fast on the shaft of the small pinion (left), the right-hand pulley on a hollow
    // shaft carrying the large gear (right). Each meshes with a gear on the shaft below.
    const { rs, rl } = m.params, C = rs + rl, yD = Math.max(30, rl + 14), v = 1.2, rp = 7, L = [-30, rs, rl], Rg = [30, rl, rs], PX = [-6, 3, 12];
    const st = (k, label) => { const w = { band: v / rp }; if (k === 0) { w.p0 = v / rp; return { w, band: PX[0], label }; }
      const wTop = v / rp, out = k === 1 ? -wTop * L[1] / L[2] : -wTop * Rg[1] / Rg[2]; w.out = out; w.gL = -out * L[2] / L[1]; w.gR = -out * Rg[2] / Rg[1]; w.p1 = w.gL; w.p2 = w.gR; return { w, band: PX[k], label }; };
    const stg = [st(0, 'band on the loose pulley: the shaft below stands'), st(1, 'slow: the small pinion drives the large gear'), st(2, 'quick: the large gear drives the small one')], yLow = -C - rl - 6;
    shiftScene(m, { view: [-46, Math.min(-46, yLow - 2), 46, Math.max(42, rl + 26)], labelY: Math.min(-44, yLow),
      stages: stg,
      checks: [['slow: ' + rs + ' : ' + rl, 'p1', 'out', -rs / rl, s2 => s2 === 1], ['quick: ' + rl + ' : ' + rs, 'p2', 'out', -rl / rs, s2 => s2 === 2]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-36, -1.2, 72, 2.4, 'steel', 0.9); R.rect(-36, -C - 1.2, 72, 2.4, 'steel', 0.9);
        gearEdge(R, L[0], 0, L[1], A('gL'), 'brass'); gearEdge(R, L[0], -C, L[2], A('out'), 'steel');
        gearEdge(R, Rg[0], 0, Rg[1], A('gR'), 'brass'); gearEdge(R, Rg[0], -C, Rg[2], A('out'), 'steel');
        PX.forEach((x, j) => drumSide(R, x, 0, 8, 2 * rp, -A('p' + j), { r: rp, shaft: false, fill: j === 0 ? 'steel' : 'iron' }));
        drumSide(R, 3, yD, 30, 12, -A('band'), { r: 6, shaft: false }); R.rect(-16, yD - 1, 4, 2, 'steel', 1); R.rect(18, yD - 1, 4, 2, 'steel', 1);
        const bx = pv.band + (st2.band - pv.band) * f; R.rect(bx - 3, rp, 6, yD - 6 - rp, 'band', 1); }
    });
    const D = stg.map(() => 3.6), ang = (t, k) => piecewise(t, D, stg.map(q => q.w[k] || 0));
    m.analysis = {
      input: { label: 'Pulley that the band is on', unit: '°', fn: mm => v * mm.phase() / rp * deg },
      outputs: [{ label: 'Shaft below', unit: '°', fn: mm => ang(mm.phase(), 'out') * deg }],
      keys: ['ratio', 'dwell'], cycle: 3.6 * stg.length,
      extra: [{ label: 'Slow speed, shaft below ÷ pulley', unit: '', reduce: 'value', fn: () => rs / rl, digits: 3 }, { label: 'Quick speed', unit: '', reduce: 'value', fn: () => rl / rs, digits: 3 }]
    };
  };
  S[59].params = [
    { key: 'rs', label: 'Small gears, radius', min: 3, max: 12, step: 0.5, value: 6, unit: 'mm' },
    { key: 'rl', label: 'Large gears, radius', min: 8, max: 24, step: 0.5, value: 16, unit: 'mm' }
  ];
  S[59].feasible = p => p.rs >= p.rl ? 'The small gears must be smaller than the large ones.' : null;
})();
