/* No. 60: two speeds by belts on a large and a small drum, with fast and loose pulleys. Parametric (Tune panel): drum and pulley radii, distance between the shafts. */
(function () {
  'use strict';
  const { S, PI, band, drumSide, piecewise, shiftScene, stages } = window.SceneKit;
  const deg = 180 / PI;
  S[60] = m => { // two speeds by belts: on the upper (driving) shaft a large and a small drum; on the lower shaft, for each band, a fast and a
    // loose pulley. One band always runs on a fast pulley, the other on its loose one; shifting both changes which drum drives.
    const { rL, rS, rp, H } = m.params, w0 = 0.9, yU = 24, yD = 24 - H;
    const st = (quick, label) => { const w = { up: w0, out: w0 * (quick ? rL : rS) / rp }; w.looseL = quick ? 0 : w0 * rL / rp; w.looseR = quick ? w0 * rS / rp : 0; return { w, band: quick ? [-16, 24] : [-24, 16], label }; };
    const stg = [st(false, 'small drum drives: slow'), st(true, 'large drum drives: quick')];
    shiftScene(m, { view: [-40, Math.min(-24, yD - rp - 11), 40, Math.max(40, yU + rL + 4)], labelY: Math.min(-20, yD - rp - 7),
      stages: stg,
      checks: [['slow: ' + rS + ' : ' + rp, 'up', 'out', rS / rp, s2 => s2 === 0], ['quick: ' + rL + ' : ' + rp, 'up', 'out', rL / rp, s2 => s2 === 1]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-38, yU - 1.2, 76, 2.4, 'steel', 0.9); R.rect(-38, yD - 1.2, 76, 2.4, 'steel', 0.9);
        drumSide(R, -20, yU, 18, 2 * rL, -A('up'), { r: rL, shaft: false }); drumSide(R, 20, yU, 18, 2 * rS, -A('up'), { r: rS, shaft: false });
        drumSide(R, -24, yD, 7.6, 2 * rp, -A('looseL'), { r: rp, shaft: false, fill: 'steel' }); drumSide(R, -16, yD, 7.6, 2 * rp, -A('out'), { r: rp, shaft: false });
        drumSide(R, 16, yD, 7.6, 2 * rp, -A('out'), { r: rp, shaft: false }); drumSide(R, 24, yD, 7.6, 2 * rp, -A('looseR'), { r: rp, shaft: false, fill: 'steel' });
        const bl = pv.band[0] + (st2.band[0] - pv.band[0]) * f, br = pv.band[1] + (st2.band[1] - pv.band[1]) * f;
        R.rect(bl - 2.6, yD + rp, 5.2, yU - rL - yD - rp, 'band', 1); R.rect(br - 2.6, yD + rp, 5.2, yU - rS - yD - rp, 'band', 1);
        R.text('loose', -24, yD - rp - 4, { size: 9 }); R.text('fast', -16, yD - rp - 4, { size: 9 }); R.text('fast', 16, yD - rp - 4, { size: 9 }); R.text('loose', 24, yD - rp - 4, { size: 9 }); }
    });
    const D = stg.map(() => 3.6), ang = (t, k) => piecewise(t, D, stg.map(q => q.w[k] || 0));
    const belt = r => 2 * Math.sqrt(H * H - (r - rp) ** 2) + PI * (r + rp) + 2 * (r - rp) * Math.asin((r - rp) / H); // an open belt's length
    m.analysis = {
      input: { label: 'Driving shaft', unit: '°', fn: mm => ang(mm.phase(), 'up') * deg },
      outputs: [{ label: 'Driven shaft', unit: '°', fn: mm => ang(mm.phase(), 'out') * deg }],
      keys: ['ratio'], cycle: 3.6 * stg.length,
      extra: [{ label: 'Slow speed, driven ÷ driving', unit: '', reduce: 'value', fn: () => rS / rp, digits: 3 }, { label: 'Quick speed', unit: '', reduce: 'value', fn: () => rL / rp, digits: 3 },
        { label: 'Belt from the small drum, length', unit: 'mm', reduce: 'value', fn: () => belt(rS), digits: 0 }, { label: 'and from the large drum', unit: 'mm', reduce: 'value', fn: () => belt(rL), digits: 0 }]
    };
  };
  S[60].params = [
    { key: 'rL', label: 'Large drum radius', min: 6.5, max: 16, step: 0.5, value: 9, unit: 'mm' },
    { key: 'rS', label: 'Small drum radius', min: 3, max: 8.5, step: 0.5, value: 6, unit: 'mm' },
    { key: 'rp', label: 'Pulleys on the driven shaft, radius', min: 3, max: 12, step: 0.5, value: 7, unit: 'mm' },
    { key: 'H', label: 'Distance between the shafts', min: 20, max: 60, step: 1, value: 30, unit: 'mm' }
  ];
  S[60].feasible = p => p.rS >= p.rL ? 'The small drum must be smaller than the large one.' : p.H < p.rL + p.rp + 4 ? 'The large drum would touch the pulleys below: set the shafts further apart.' : null;
})();
