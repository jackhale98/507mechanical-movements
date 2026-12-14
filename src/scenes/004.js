/* No. 4: crossed belt from a pulley to a drum on an upright shaft, over two guide pulleys. Parametric (Tune panel): radii. */
(function () {
  'use strict';
  const { S, PI, band, drumSide, loopPath, pulleyAt } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[4] = m => { // crossed belt from a pulley in face view to a drum on an upright shaft, over two guide pulleys
    const { rT, rg, rD } = m.params, Dy = -17, T = [0, 30], GL = [-24, Dy + rg], GR = [24, Dy + rg]; // the bottom run passes through the drum's axis line
    m.baseSpeed = 1.2;
    const nodes = [{ c: T, r: rT, s: 1 }, { c: GR, r: rg, s: -1 }, { c: GL, r: rg, s: -1 }];
    const loop = loopPath(nodes);
    const pts = loop.pts.concat([loop.pts[0]]);
    // the belt travels forward along the loop (T -> GR -> GL) at sv; a pulley wrapped with sense s turns at s * sv / r
    const sv = ph => ph * rT, angT = ph => ph, angG = ph => -sv(ph) / rg;
    // the bottom run goes from GR to GL (-x) and passes behind the drum, so the drum's far face moves -x and its near face +x
    const drumAng = ph => sv(ph) / rD;
    m.drawOver(R => { const ph = m.phase();
      band(R, pts, sv(ph));
      drumSide(R, 0, Dy, 9, 2 * rD, drumAng(ph), { vertical: true, r: rD }); R.rect(-1, Dy - 15, 2, 10, 'steel', 0.9);
      pulleyAt(R, T[0], T[1], rT, angT(ph), 'iron', 4); R.line(T[0], T[1], T[0], 42, 1.4);
      pulleyAt(R, GL[0], GL[1], rg, angG(ph), 'steel', 0); pulleyAt(R, GR[0], GR[1], rg, angG(ph), 'steel', 0); });
    const P = mm => mm.phase();
    m.rel('guide pulleys: the crossed belt turns them against the driver', mm => angT(P(mm)), mm => angG(P(mm)), nodes[1].s * rT / rg);
    m.rel('drum: near face moves +x at belt speed (belt runs -x behind it)', mm => angT(P(mm)), mm => drumAng(P(mm)) * rD, rT);
    m.touch('bottom run passes through the drum axis line', () => Math.abs((GL[1] - rg) - Dy), 0.01);
    m.setView(...grow([-36, -34, 36, 42], [-24 - rg - 6, Dy - 17, 24 + rg + 6, T[1] + rT + 3]));
    m.analysis = {
      input: { label: 'Driving pulley', unit: '°', fn: mm => angT(P(mm)) * deg },
      outputs: [{ label: 'Drum on the upright shaft', unit: '°', fn: mm => drumAng(P(mm)) * deg }, { label: 'Guide pulleys', unit: '°', fn: mm => angG(P(mm)) * deg, force: false /* no force block: idlers that only lead the belt; they carry no load */ }],
      keys: ['ratio'],
      extra: [{ label: 'Belt length', unit: 'mm', reduce: 'value', fn: () => loop.len }]
    };
  };
  S[4].params = [
    { key: 'rT', label: 'Driving pulley radius', min: 4, max: 16, step: 0.5, value: 9, unit: 'mm' },
    { key: 'rD', label: 'Drum radius', min: 2, max: 8, step: 0.5, value: 3.5, unit: 'mm' },
    { key: 'rg', label: 'Guide pulley radius', min: 2.5, max: 9, step: 0.5, value: 5, unit: 'mm' }
  ];
})();
