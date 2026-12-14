/* No. 243: one band from a pulley on a horizontal shaft, over two guide pulleys, drives the drums of two vertical shafts. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  // a thin band along a polyline, with marks that travel `travel` along it (in the order of its points)
  function bandLine(R, pts, travel) { const g = R.g; R.polyline(pts, 'ink', 3.4); R.polyline(pts, 'wood', 1.6);
    g.save(); R.path(pts, false); g.setLineDash([0.7, 5]); g.lineDashOffset = -travel; g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(3.4); g.lineCap = 'butt'; g.stroke(); g.restore(); }
  /* Brown's front view: the driving pulley (centre) and the two guide pulleys are seen face on; the vertical shafts' drums are seen
     from the side. The band leaves the front of the left drum, runs level to the top of the left guide pulley, down round the
     bottom of the driving pulley, up over the right guide pulley and level to the front of the right drum; its other run passes
     straight across behind, from the back of one drum to the back of the other (drawn behind the pulleys, a little lower, as it
     winds across the drums). The driving pulley turns clockwise, so the band under it runs to the left: both guide pulleys turn
     anticlockwise and the near faces of both drums move to the left, at the band's speed. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), Rc = P.Rc, rg = P.rg, rd = P.rd, gx = P.gx, xd = P.xd, yb = Rc - 0.2, w = o.w ?? 0.7;
    const GL = [-gx, yb - rg], GR = [gx, yb - rg], C = [0, 0], yd = yb - 2, hd = 13.5, slant = 1.5;
    const s = t => Rc * w * t;                                             // band travel (towards the left under the driving pulley)
    const run = K.loopPath([{ c: [-xd + rd, yb], r: 0 }, { c: GL, r: rg, s: -1 }, { c: C, r: Rc, s: 1 }, { c: GR, r: rg, s: -1 }, { c: [xd - rd, yb], r: 0 }], false);
    const front = [[-xd - rd, yb - slant]].concat(run.pts, [[xd + rd, yb - slant]]);
    m.baseSpeed = 1;
    const mk = (c, r, label, a, fill, spokes) => { const p = m.kin(c[0], c[1], 0, 1); p.label = label; m.draw(p, R => { R.pulley(r, fill, spokes); }); m.script(p, t => ({ x: c[0], y: c[1], a: a(t) })); return p; };
    const big = mk(C, Rc, 'driving pulley', t => -w * t, 'iron', 5);
    m.draw(big, R => { R.circle(0, 0, Rc * 0.68, null, 0.8); });
    const gl = mk(GL, rg, 'left guide pulley', t => s(t) / rg, 'iron', 0), gr = mk(GR, rg, 'right guide pulley', t => s(t) / rg, 'iron', 0);
    for (const g of [gl, gr]) m.draw(g, R => { R.circle(0, 0, 1.3, 'paper', 1); R.line(1.3, 0, rg - 1.4, 0, 1.4); });
    const drumAng = t => -s(t) / rd;                                       // near face moves to the left
    m.drawUnder(R => { const t = m.phase();
      bandLine(R, [[-xd + rd, yb - slant], [xd - rd, yb - slant]], s(t));    // the back run (its marks move to the right)
      for (const x of [-xd, xd]) {
        R.rect(x - 1.6, -19.5, 3.2, yd + hd / 2 + 1.6 + 19.5 + 14, 'steel', 1);
        K.drumSide(R, x, yd, hd, 2 * rd, drumAng(t), { vertical: true, r: rd, shaft: false, fill: 'wood' });
        R.rect(x - rd - 1, yd + hd / 2, 2 * rd + 2, 1.6, 'wood', 1); R.rect(x - rd - 1, yd - hd / 2 - 1.6, 2 * rd + 2, 1.6, 'wood', 1);
      }
    });
    m.drawOver(R => { const t = m.phase();
      bandLine(R, front, -s(t));
      for (const g of [GL, GR, C]) R.pinAt(g[0], g[1]);
      R.arrowArc(C[0], C[1], Rc + 3, PI * 0.8, PI * 0.45);
    });
    m.rel('guide pulleys turn the other way to the driving pulley, at Rc/rg', big, gl, -Rc / rg, 0.01);
    m.rel('the right guide pulley turns with the left', gl, gr, 1, 0.01);
    m.rel('near faces of the drums move with the band: drum turns Rc/rd as fast', big, mm => drumAng(mm.phase()), Rc / rd, 0.01);
    m.touch('the band leaves the guide pulleys level with the drums', () => Math.abs(run.pts[0][1] - yb) + Math.abs(run.pts[run.pts.length - 1][1] - yb) + Math.abs(run.pts[1][1] - yb), 1e-6);
    m.measure('Drum speed', () => (Rc / rd).toFixed(2) + ' × the driving pulley');
    m.setView(...(o.view || [Math.min(-50, -xd - rd - 5), -22, Math.max(50, xd + rd + 5), Math.max(32, yd + hd / 2 + 18)]));
    const deg = 180 / PI;
    m.analysis = { input: { label: 'Driving pulley (clockwise)', unit: '°', fn: () => -big.body.getAngle() * deg }, outputs: [{ label: 'Each drum', unit: '°', fn: mm => -drumAng(mm.phase()) * deg }, { force: false /* no force block: idlers: they only lead the band */, label: 'Guide pulleys', unit: '°', fn: mm => s(mm.phase()) / rg * deg }], keys: ['ratio'],
      notes: ['Both drums are driven at once: each figure is for that drum taking the whole of the driving pulley’s torque; with both loaded it is shared between them.', 'Both vertical shafts turn the same way at the same speed, Rc/rd times the driving pulley; the guide pulleys only lead the band.'] };
  };
  S[243] = fn();
  S[243].note = "Brown draws the band's straight return run level with the other runs; here it is drawn behind the pulleys, a little lower, as it winds round the drums.";
  S[243].params = [
    { key: 'Rc', label: 'Driving pulley radius', min: 5, max: 12, step: 0.1, value: 8.5, unit: 'mm' },
    { key: 'rg', label: 'Guide pulley radius', min: 2.5, max: 7, step: 0.1, value: 4.8, unit: 'mm' },
    { key: 'gx', label: 'Guide pulleys from the centre', min: 12, max: 28, step: 0.5, value: 20, unit: 'mm' },
    { key: 'rd', label: 'Drum radius', min: 4, max: 12, step: 0.1, value: 7.5, unit: 'mm' },
    { key: 'xd', label: 'Vertical shafts from the centre', min: 30, max: 50, step: 0.5, value: 38, unit: 'mm' }
  ];
  S[243].feasible = p => p.gx < p.Rc + p.rg + 0.5 ? 'The guide pulleys would run into the driving pulley.' : p.xd - p.rd < p.gx + p.rg + 1 ? 'The drums would run into the guide pulleys.' : null;
})();
