/* No. 480: gasometer guided by a central tube: the vessel A carries a tube a that slides on a fixed tube b in the middle of the tank. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the tank B, the vessel A in it, open below; fixed to A's top and running down through it, the tube a, which slides
     on the fixed tube b standing up from the middle of the tank's bottom; the gas pipes come up through the bottom into A, one either
     side. The tubes keep A upright and central without outside guides; with no counterweights the gas's pressure is A's whole weight
     over its area, and the water inside A stands that much below the water outside. The tube a is sealed on b by the water, its foot
     always under the inner water. */
  S[480] = m => {
    const { wA, Wb } = m.params, hw = wA / 2, yo = 4, F = -36, Hb = 42, wt = 0.8, rb = 2, ra = 3.4, La = 40;
    const p = Wb / wA, yi = yo - p;
    const D = [4, 1, 4, 1], C = 10, st = t => K.stages(t, D);
    const rise = 16, yr0 = F + 6;
    const rim = t => { const [i, f] = st(t); return yr0 + rise * (i === 0 ? K.smooth(f) : i === 1 ? 1 : i === 2 ? 1 - K.smooth(f) : 0); };
    const flowIn = t => st(t)[0] === 0, flowOut = t => st(t)[0] === 2;
    const domeH = 7, domeR = (hw * hw + domeH * domeH) / (2 * domeH), domePts = K.arcPts(0, Hb + domeH - domeR, domeR, PI / 2 + Math.asin(hw / domeR), PI / 2 - Math.asin(hw / domeR), 24);
    const yBtop = Hb + domeH + rise + 8 + yr0 - yr0;                         // the fixed tube's top, in A's own height above its lowest rim
    m.baseSpeed = 1;
    const bell = m.kin(0, 0, 0, 3); bell.label = 'vessel A with its tube a';
    m.draw(bell, R => { R.rect(-hw, 0, wt, Hb, 'iron', 1); R.rect(hw - wt, 0, wt, Hb, 'iron', 1); R.polyline(domePts, 'ink', 1.4);
      R.rect(-ra, Hb + domeH - La, ra - rb, La, 'iron', 1); R.rect(rb, Hb + domeH - La, ra - rb, La, 'iron', 1); R.rect(-ra - 1, Hb + domeH - 1, 2 * ra + 2, 1.5, 'iron', 1); });
    m.script(bell, t => ({ x: 0, y: rim(t), a: 0 }));
    m.drawUnder(R => { const t = m.phase(), g = R.g, r = rim(t), tp = r + Hb;
      g.fillStyle = R.colors.water; g.fillRect(-hw - 10, F, 2 * hw + 20, yo - F); g.fillStyle = R.colors.paper; g.fillRect(-hw + wt, yi, 2 * hw - 2 * wt, yo - yi);
      g.save(); g.globalAlpha = 0.2; R.path([[-hw + wt, yi], [hw - wt, yi], [hw - wt, tp]].concat(domePts.map(q => [q[0], q[1] + r])).concat([[-hw + wt, tp]])); g.fillStyle = R.col('steel'); g.fill(); g.restore();
      R.rect(-hw - 12, F - 2, 2 * hw + 24, 2, 'iron', 1); R.rect(-hw - 12, F, 2, yo + 6 - F, 'iron', 1); R.rect(hw + 10, F, 2, yo + 6 - F, 'iron', 1);
      R.ground(-hw - 30, yo + 6, -hw - 12, yo + 6); R.ground(hw + 12, yo + 6, hw + 30, yo + 6);
      R.line(-hw - 10, yo, -hw, yo, 0.7); R.line(hw, yo, hw + 10, yo, 0.7); R.line(-hw + wt, yi, hw - wt, yi, 0.7);
      // the fixed tube b from the tank's bottom, and the gas pipes
      R.rect(-rb, F - 4, 2 * rb, yr0 + yBtop - F + 4 - 6, 'steel', 1);
      for (const x of [-10, 10]) R.rect(x - 1.5, F - 10, 3, yi + 4 - F + 10, 'paper', 1);
      R.text('B', -hw - 6, F + 6, { size: 12 }); R.text('in', -10, F - 14, { size: 8.5 }); R.text('out', 10, F - 14, { size: 8.5 }); });
    m.drawOver(R => { const t = m.phase(), r = rim(t);
      if (flowIn(t)) arrow(R, -10, F - 6, -10, yi + 8); if (flowOut(t)) arrow(R, 10, yi + 8, 10, F - 6);
      R.text('A', -hw / 2, r + Hb - 6, { size: 12 }); R.text('a', ra + 2.5, r + Hb + domeH - 6, { size: 11 }); R.text('b', -rb - 3, yi - 8, { size: 11 });
      R.text(flowIn(t) ? 'gas coming in: A rises, a sliding up b' : flowOut(t) ? 'gas drawn off: A sinks' : '', 0, F - 20, { size: 9.5 });
      R.text('gas pressure: ' + p.toFixed(1) + ' mm of water', 0, yr0 + yBtop + 4, { size: 8.5 }); });
    // ---- what must hold
    m.touch('the water inside A stands lower than outside by A’s weight ÷ its area', () => Math.abs((yo - yi) * wA - Wb), 1e-9);
    m.touch('the tube a keeps on the fixed tube b, its foot under the inner water (sealed)', mm => { const r = rim(mm.phase()), foot = r + Hb + domeH - La, topB = yr0 + yBtop - 6; return Math.max(0, foot - (yi - 1)) + Math.max(0, r + Hb + domeH - topB); }, 1e-9);
    m.touch('A’s rim stays under the inner water (no gas escapes)', mm => Math.max(0, rim(mm.phase()) + 2 - yi), 1e-9);
    m.touch('A rises only while gas comes in and sinks only while it is drawn off', mm => { const t = mm.phase(), v = rim(t + 1e-4) - rim(t); return (v > 1e-6 && !flowIn(t)) || (v < -1e-6 && !flowOut(t)) ? 1 : 0; }, 1e-9);
    m.setView(-hw - 32, F - 26, hw + 32, yr0 + yBtop + 8);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => K.mod(mm.phase(), C) / C }, cycle: C,
      outputs: [{ label: 'Vessel A (rise)', unit: 'mm', fn: mm => rim(mm.phase()) - yr0 }],
      keys: ['travel'],
      extra: [{ label: 'Gas pressure', unit: 'mm of water', reduce: 'value', fn: () => p }],
      notes: ['With no counterweights the pressure is the whole weight of A over its area; the central tubes guide it without outside framing.']
    };
  };
  S[480].params = [
    { key: 'wA', label: 'Vessel A, width', min: 30, max: 50, step: 1, value: 40, unit: 'mm' },
    { key: 'Wb', label: 'Weight of A (as area of water)', min: 20, max: 200, step: 5, value: 80, unit: 'mm²' }
  ];
  S[480].feasible = p => p.Wb / p.wA > 5 ? 'The pressure would push the water inside below the vessel’s rim: gas would escape.' : null;
})();
