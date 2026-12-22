/* No. 479: gasometer: the open-bottomed vessel A floats in the tank B, partly counterbalanced by the weights C; gas coming in raises it, gas drawn off lets it sink, at a pressure set by the weights. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the tank B of water; the vessel A, open below, standing in it; chains from A over two pulleys on posts to the weights
     C, C; two pipes up through the tank's bottom into A, one bringing gas in and one taking it off. The gas's pressure (above the
     atmosphere) is the part of A's weight the weights do not take, over A's area; it holds the water inside A that much lower than the
     water outside, which is drawn so. A rises as gas comes in, sinks as it is drawn off; the weights move the other way, the chains
     turning the pulleys without slipping. (The walls' loss of buoyancy as A rises is neglected: the pressure is taken as constant.) */
  S[479] = m => {
    const { wA, Wb, Wc } = m.params, hw = wA / 2, yo = 2, F = -36, Hb = 40, dome = 6, rp = 7, yPul = 52, wt = 0.8;
    const p = (Wb - 2 * Wc) / wA;                                            // gas pressure, in height of water
    const yi = yo - p;                                                       // the water inside A
    const D = [4, 1, 4, 1], C = 10, st = t => K.stages(t, D);
    const rise = 16, yr0 = F + 6;                                            // A's rim: lowest, and how far it rises
    const rim = t => { const [i, f] = st(t); return yr0 + rise * (i === 0 ? K.smooth(f) : i === 1 ? 1 : i === 2 ? 1 - K.smooth(f) : 0); };
    const flowIn = t => st(t)[0] === 0, flowOut = t => st(t)[0] === 2;
    const top = t => rim(t) + Hb;
    m.baseSpeed = 1;
    const bell = m.kin(0, 0, 0, 3); bell.label = 'vessel A';
    const domePts = K.arcPts(0, Hb - 30 + 0, Math.hypot(hw, 30), PI / 2 + Math.atan2(hw, 30), PI / 2 - Math.atan2(hw, 30), 24);
    m.draw(bell, R => { R.rect(-hw, 0, wt, Hb, 'iron', 1); R.rect(hw - wt, 0, wt, Hb, 'iron', 1); R.polyline(domePts.map(q => [q[0], q[1] + dome * 0]), 'ink', 1.4); });
    m.script(bell, t => ({ x: 0, y: rim(t), a: 0 }));
    const pul = []; for (const sg of [-1, 1]) { const P = m.kin(sg * (hw + rp), yPul, 0, 4); P.label = 'pulley'; m.draw(P, R => R.pulley(rp, 'iron', 4)); pul.push(P);
      m.script(P, t => ({ x: sg * (hw + rp), y: yPul, a: -sg * (rim(t) - yr0) / rp })); }
    const yW0 = yPul - 18, yW = t => yW0 - (rim(t) - yr0);                  // the weights hang on the outer side: down as A rises
    m.drawUnder(R => { const t = m.phase(), g = R.g, r = rim(t), tp = top(t);
      // the tank and its water: outside A to its level, inside A held down by the gas's pressure; the gas above
      g.fillStyle = R.colors.water; g.fillRect(-hw - 6, F, 2 * hw + 12, yo - F); g.fillStyle = R.colors.paper; g.fillRect(-hw + wt, yi, 2 * hw - 2 * wt, yo - yi);
      g.save(); g.globalAlpha = 0.2; R.path([[-hw + wt, yi], [hw - wt, yi], [hw - wt, tp]].concat(domePts.map(q => [q[0], q[1] + r])).concat([[-hw + wt, tp]])); g.fillStyle = R.col('steel'); g.fill(); g.restore();
      R.rect(-hw - 8, F - 2, 2 * hw + 16, 2, 'iron', 1); R.rect(-hw - 8, F, 2, yo + 6 - F, 'iron', 1); R.rect(hw + 6, F, 2, yo + 6 - F, 'iron', 1);
      R.ground(-hw - 30, yo + 6, -hw - 8, yo + 6); R.ground(hw + 8, yo + 6, hw + 30, yo + 6);
      R.line(-hw - 6, yo, -hw, yo, 0.7); R.line(hw, yo, hw + 6, yo, 0.7); R.line(-hw + wt, yi, hw - wt, yi, 0.7);
      // the posts carrying the pulleys
      for (const sg of [-1, 1]) R.rect(sg * (hw + rp) - 1, yo + 6, 2, yPul - yo - 6, 'wood', 1);
      // the gas pipes up through the tank's bottom, their mouths above the inner water
      for (const x of [-4, 4]) { R.rect(x - 1.5, F - 10, 3, yi + 4 - F + 10, 'paper', 1); }
      R.text('A', 0, top(t) - 6, { size: 12 }); R.text('B', -hw - 3, F + 6, { size: 12 }); R.text('in', -8, F - 7, { size: 8.5 }); R.text('out', 8.5, F - 7, { size: 8.5 }); });
    m.drawOver(R => { const t = m.phase(), tp = top(t), yw = yW(t);
      for (const sg of [-1, 1]) { const cx = sg * (hw + rp); R.rope([[sg * hw * 0.98, tp - 0.5], [sg * hw * 0.98, yPul]], 0.9); R.rope(K.arcPts(cx, yPul, rp, sg > 0 ? PI : 0, PI / 2, 8).concat(K.arcPts(cx, yPul, rp, PI / 2, sg > 0 ? 0 : PI, 8)), 0.9);
        const xo = cx + sg * rp; R.rope([[xo, yPul], [xo, yw + 6]], 0.9); R.circle(xo, yw, 5, 'iron', 1.1); R.text('C', xo + sg * 8, yw, { size: 11 }); }
      if (flowIn(t)) arrow(R, -4, F - 4, -4, yi + 8); if (flowOut(t)) arrow(R, 4, yi + 8, 4, F - 4);
      R.text(flowIn(t) ? 'gas coming in: A rises' : flowOut(t) ? 'gas drawn off: A sinks' : '', 0, F - 16, { size: 9.5 });
      R.text('gas pressure: ' + p.toFixed(1) + ' mm of water', 0, yPul + 6, { size: 8.5 }); });
    // ---- what must hold
    const up = mm => rim(mm.phase() + 1e-3) > rim(mm.phase() - 1e-3) + 1e-9;
    m.rel('the weights go down as A rises (the chains keep their length)', mm => rim(mm.phase()), mm => yW(mm.phase()), -1, 1e-6, up);
    m.rel('the chains turn the pulleys without slipping', mm => rim(mm.phase()), pul[0], 1 / rp, 1e-6, up);
    m.touch('the water inside A stands lower than outside by the gas’s pressure: (A’s weight − the weights) ÷ A’s area', () => Math.abs((yo - yi) * wA - (Wb - 2 * Wc)), 1e-9);
    m.touch('A’s rim stays under the inner water (no gas escapes) and the pipes’ mouths stay above it', mm => Math.max(0, rim(mm.phase()) + 2 - yi) + Math.max(0, yi + 1 - (yi + 4)), 1e-9);
    m.touch('the weights hang clear of the posts', () => Math.max(0, 1 + 5 + 0.5 - rp), 1e-9);
    m.touch('A rises only while gas comes in and sinks only while it is drawn off', mm => { const t = mm.phase(), v = rim(t + 1e-4) - rim(t); return (v > 1e-6 && !flowIn(t)) || (v < -1e-6 && !flowOut(t)) ? 1 : 0; }, 1e-9);
    m.setView(-hw - 32, F - 22, hw + 32, yPul + 10);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => K.mod(mm.phase(), C) / C }, cycle: C,
      outputs: [{ label: 'Vessel A (rise)', unit: 'mm', fn: mm => rim(mm.phase()) - yr0 }, { label: 'Gas held (section)', unit: 'mm²', fn: mm => (2 * hw - 2 * wt) * (top(mm.phase()) - yi) }],
      keys: ['travel'],
      extra: [{ label: 'Gas pressure', unit: 'mm of water', reduce: 'value', fn: () => p }],
      notes: ['Adding to the weights C lowers the pressure; taking from them raises it. The pressure does not change as A rises or sinks (but for the small loss of the walls’ buoyancy as they come out of the water).']
    };
  };
  S[479].params = [
    { key: 'wA', label: 'Vessel A, width', min: 30, max: 50, step: 1, value: 40, unit: 'mm' },
    { key: 'Wb', label: 'Weight of A (as area of water)', min: 100, max: 240, step: 5, value: 160, unit: 'mm²' },
    { key: 'Wc', label: 'Each weight C (same units)', min: 0, max: 75, step: 5, value: 40, unit: 'mm²' }
  ];
  S[479].feasible = p => p.Wb - 2 * p.Wc <= 0 ? 'The weights would lift the vessel out: they must weigh less than it.' : (p.Wb - 2 * p.Wc) / p.wA > 6 ? 'The pressure would push the water inside below the vessel’s rim: gas would escape.' : null;
})();
