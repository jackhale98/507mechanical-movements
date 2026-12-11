/* No. 410: bisecting gauge: two equal bars centred in the two cheeks and pivoted together at a marking point, which stays midway between the cheeks however far apart they are. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure is a view in perspective of the gauge on a board. Shown here in plan (looking down on the board) so the bars
     and the point can be followed: the fixed cheek bears on the board's straight edge, the loose cheek is left free on the cross-bar
     and kept against the other edge, which tapers; the two equal bars are centred in the cheeks and pivoted together at the
     marking point. Drawn along the board, the point marks its centre line, the cheeks closing in as the board narrows. */
  S[410] = m => {
    const { l, w0, w1 } = m.params, Y = 46, xL = -w0 / 2;
    const xR = y => -w0 / 2 + w0 + (w1 - w0) * (Y - y) / (2 * Y);                    // the tapering edge: w0 wide at y = Y, w1 at y = -Y
    const yg = t => (Y - 14) * Math.cos(t);                                             // the gauge drawn along and back
    const P = t => { const y = yg(t), xr = xR(y), hw = (xr - xL) / 2; return [xL + hw, y - Math.sqrt(l * l - hw * hw)]; };
    m.baseSpeed = 0.5;
    const bar = m.kin(0, 0, 0, 2); bar.label = 'cross-bar with the fixed cheek';
    m.draw(bar, R => { R.rect(xL - 8, -2, w1 + 20, 4, 'wood', 1.1); R.rect(xL - 7, -4, 7, 8, 'wood', 1.2); R.circle(xL, 0, 0.8, 'iron', 0.6); });
    m.script(bar, t => ({ x: 0, y: yg(t), a: 0 }));
    const cheek = m.kin(0, 0, 0, 3); cheek.label = 'loose cheek';
    m.draw(cheek, R => { R.rect(0, -4, 7, 8, 'wood', 1.2); R.circle(0, 0, 0.8, 'iron', 0.6); R.circle(5, 2.6, 1.2, 'steel', 0.8); });
    m.script(cheek, t => ({ x: xR(yg(t)), y: yg(t), a: 0 }));
    const mk = s => { const b = m.kin(0, 0, 0, 4); b.label = 'bar'; m.draw(b, R => R.link(l, 1.8, 'steel', [0, l], null, []));
      m.script(b, t => { const y = yg(t), p = P(t), x0 = s < 0 ? xL : xR(y); return { x: x0, y, a: Math.atan2(p[1] - y, p[0] - x0) }; }); return b; };
    mk(-1); mk(1);
    m.drawUnder(R => { const edgeR = [[xR(Y + 4), Y + 4], [xR(-Y - 4), -Y - 4]];
      R.poly([[xL, Y + 4], edgeR[0], edgeR[1], [xL, -Y - 4]], 'wood', 1); R.text('board', xL + 3, -Y, { size: 9, align: 'left' });
      R.dash((xL + xR(Y + 4)) / 2, Y + 4, (xL + xR(-Y - 4)) / 2, -Y - 4);
      const t = m.phase(), y1 = P(t)[1], y0 = P(0)[1]; R.line(P(0)[0], y0, P(t)[0], y1, 1.4, 'accent'); });   // the line marked so far (straight, along the centre)
    m.drawOver(R => { const p = P(m.phase()); R.circle(p[0], p[1], 1.2, 'steel', 1); R.circle(p[0], p[1], 0.4, 'ink', 0.4); });
    const mid = t => (xL + xR(yg(t))) / 2;
    m.touch('the point stays midway between the cheeks', mm => P(mm.phase())[0] - mid(mm.phase()), 1e-9);
    m.touch('the loose cheek is kept against the tapering edge', mm => cheek.body.getPosition().x - xR(cheek.body.getPosition().y), 1e-9);
    m.touch('the bars keep their length', mm => { const t = mm.phase(), p = P(t), y = yg(t); return Math.hypot(p[0] - xL, p[1] - y) - l + Math.hypot(p[0] - xR(y), p[1] - y) - l; }, 1e-9);
    m.setView(xL - 14, -Y - 6, xL + Math.max(w0, w1) + 20, Y + 6);
    m.analysis = {
      input: { label: 'Gauge along the board', unit: 'mm', fn: mm => -yg(mm.phase()) }, cycle: TAU,
      outputs: [{ label: 'Point', kind: 'path', unit: 'mm', x: mm => P(mm.phase())[0], y: mm => P(mm.phase())[1], origin: [(xL + xR(0)) / 2, 0], originLabel: 'x, y in mm from the centre of the board' }],
      keys: ['travel'],
      notes: ['With equal bars the point is always on the perpendicular bisector of the line between the cheeks’ pivots, i.e. midway. On a tapering board the marked line is the true centre line only where the cheeks bear square across it; on a gentle taper the error is negligible.']
    };
  };
  S[410].params = [
    { key: 'l', label: 'Bars, length', min: 18, max: 40, step: 1, value: 26, unit: 'mm' },
    { key: 'w0', label: 'Board width at the far end', min: 14, max: 40, step: 1, value: 34, unit: 'mm' },
    { key: 'w1', label: 'Board width at the near end', min: 14, max: 40, step: 1, value: 22, unit: 'mm' }
  ];
  S[410].feasible = p => Math.max(p.w0, p.w1) / 2 > p.l - 3 ? 'The bars are too short for the board’s width.' : null;
})();
