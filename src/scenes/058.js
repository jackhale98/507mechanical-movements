/* No. 58: three speeds by gearing, chosen by shifting a band. Parametric (Tune panel): gear radii and the distance between the shafts. */
(function () {
  'use strict';
  const { S, PI, band, drumSide, gearEdge, piecewise, shiftScene, stages } = window.SceneKit;
  const deg = 180 / PI;
  S[58] = m => { // three speeds by gearing: pulleys fast on the main shaft and on two hollow shafts carry spur gears of three sizes,
    // each meshing with a gear on the shaft below. The band picks which pair drives; the other gears and pulleys are carried round idly.
    const { r0, dr, C } = m.params, v = 1.2, rp = 7, G = [0, 1, 2].map(i => [-38 + 8 * i, r0 + i * dr, C - r0 - i * dr]); // x, radius on the pulley shaft, radius on the shaft below
    const PX = [-12, -3, 6, 15]; // left to right: hollow shaft 2, hollow shaft 1, main shaft, loose
    const own = [2, 1, 0]; // gear index driven by pulley 0..2
    const st = (drvPulley, label) => { const w = {}; w.band = v / rp;
      if (drvPulley === 3) { w.p3 = v / rp; return { w, band: PX[3], label }; }
      const gi = own[drvPulley], wTop = v / rp, wOut = -wTop * G[gi][1] / G[gi][2];
      w.out = wOut; G.forEach((g, j) => { w['g' + j] = -wOut * g[2] / g[1]; }); w.p0 = w.g2; w.p1 = w.g1; w.p2 = w.g0; return { w, band: PX[drvPulley], label }; };
    const stg = [st(3, 'band on the loose pulley: the shaft below stands'), st(2, 'first speed: small gear drives'), st(1, 'second speed'), st(0, 'third speed: large gear drives')];
    const big = Math.max(...G.map(g => g[2])), yLow = -C - big - 5;
    shiftScene(m, { view: [-46, Math.min(-46, yLow - 3), 40, 42], labelY: Math.min(-44, yLow),
      stages: stg,
      checks: [['first speed: ' + G[0][1] + ' : ' + G[0][2], 'p2', 'out', -G[0][1] / G[0][2], s2 => s2 === 1], ['second speed: ' + G[1][1] + ' : ' + G[1][2], 'p1', 'out', -G[1][1] / G[1][2], s2 => s2 === 2],
        ['third speed: ' + G[2][1] + ' : ' + G[2][2], 'p0', 'out', -G[2][1] / G[2][2], s2 => s2 === 3]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-44, -1.2, 66, 2.4, 'steel', 0.9); R.rect(-44, -C - 1.2, 26, 2.4, 'steel', 0.9);
        G.forEach((g, j) => { gearEdge(R, g[0], 0, g[1], A('g' + j), 'brass'); gearEdge(R, g[0], -C, g[2], A('out'), 'steel'); });
        PX.forEach((x, j) => drumSide(R, x, 0, 8, 2 * rp, -A('p' + j), { r: rp, shaft: false, fill: j === 3 ? 'steel' : 'iron' }));
        drumSide(R, 1.5, 30, 38, 12, -A('band'), { r: 6, shaft: false }); R.rect(-20, 29, 3, 2, 'steel', 1); R.rect(20.5, 29, 5, 2, 'steel', 1);
        const bx = pv.band + (st2.band - pv.band) * f; R.rect(bx - 3, rp, 6, 24 - rp, 'band', 1);
        R.text('main shaft', 6, -10, { size: 9 }); }
    });
    const D = stg.map(() => 3.6), ang = (t, k) => piecewise(t, D, stg.map(q => q.w[k] || 0));
    m.analysis = {
      input: { label: 'Pulley that the band is on', unit: '°', fn: mm => v * mm.phase() / rp * deg },
      outputs: [{ label: 'Shaft below', unit: '°', fn: mm => ang(mm.phase(), 'out') * deg }],
      keys: ['ratio', 'dwell'], cycle: 3.6 * stg.length,
      extra: G.map((g, j) => ({ label: ['First', 'Second', 'Third'][j] + ' speed, shaft below ÷ pulley', unit: '', reduce: 'value', fn: () => g[1] / g[2], digits: 3 }))
    };
  };
  S[58].params = [
    { key: 'r0', label: 'Smallest gear on the pulley shaft, radius', min: 3, max: 10, step: 0.5, value: 6, unit: 'mm' },
    { key: 'dr', label: 'Step in radius from gear to gear', min: 1, max: 8, step: 0.5, value: 4, unit: 'mm' },
    { key: 'C', label: 'Distance between the shafts', min: 16, max: 40, step: 0.5, value: 24, unit: 'mm' }
  ];
  S[58].feasible = p => p.C - (p.r0 + 2 * p.dr) < 3 ? 'The largest gear above leaves no room for its partner below: set the shafts further apart or use smaller gears.' : null;
})();
