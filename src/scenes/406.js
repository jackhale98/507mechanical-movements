/* No. 406: describing a parabola with a straight edge on the directrix, a square sliding on it, and a thread from the blade's end to the focus, the pencil in the bight against the blade. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the straight edge laid along the directrix (at the top), the square's stock against it and its blade hanging
     down parallel to the axis; the parabola below, opening away from the directrix, the focus a pin inside it. A thread as long
     as the blade (from the directrix to the blade's end) runs from the blade's end to the focus; the pencil holds it tight
     against the blade. Then pencil-to-focus = thread - pencil-to-end = pencil-to-directrix: a parabola. The square is slid out
     to one side and back; for the other side it is turned over, as in No. 405. */
  S[406] = m => {
    const { q, Lb } = m.params, yD = 30, F = [0, yD - 2 * q], X = Math.sqrt(4 * q * (Lb - q - 1.5)), wb = 3.4;
    const xs = t => X * 0.95 * Math.sin(t), uOf = x => (x * x + 4 * q * q) / (4 * q);   // u: the pencil's distance below the directrix
    const P = t => [xs(t), yD - uOf(xs(t))], E = t => [xs(t), yD - Lb];
    m.baseSpeed = 0.45;
    const sq = m.kin(0, yD, 0, 2); sq.label = 'square';
    m.draw(sq, R => { R.rect(-12, -4.5, 24, 4.5, 'wood', 1.1); });
    m.script(sq, t => ({ x: xs(t), y: yD, a: 0 }));
    const par = []; for (let i = 0; i <= 80; i++) { const x = -X * 1.05 + 2.1 * X * i / 80; par.push([x, yD - uOf(x)]); }
    m.drawUnder(R => { R.rect(-X - 16, yD, 2 * X + 32, 5, 'wood', 1.1); R.line(-X - 16, yD, X + 16, yD, 1.2);
      R.dash(0, yD + 12, 0, yD - Lb - 6); R.text('directrix (near side of the straight edge)', X + 14, yD + 8, { size: 9, align: 'right' });
      R.g.save(); R.g.setLineDash([R.lw(2), R.lw(2.5)]); R.polyline(par, 'faint', 0.8); R.g.restore();
      const t = m.phase(), cyc = Math.floor(t / PI), t0 = cyc * PI, pts = []; for (let i = 0; i <= 40; i++) pts.push(P(t0 + (t - t0) * i / 40)); R.polyline(pts, 'accent', 1.5); });
    m.drawOver(R => { const t = m.phase(), p = P(t), e = E(t), s = Math.sin(t) >= 0 ? 1 : -1;
      // turned over for the left side: the blade's working edge stays toward the focus
      R.rect(s > 0 ? p[0] : p[0] - wb, yD - Lb, wb, Lb - 4.5, 'wood', 1.1);
      R.line(F[0], F[1], p[0], p[1], 0.9, 'accent'); R.line(p[0], p[1], e[0], e[1] + 0.3, 0.9, 'accent');
      R.circle(F[0], F[1], 1.1, 'steel', 1); R.circle(p[0], p[1], 0.9, 'ink', 0.6); R.text('focus', 2, F[1] - 3, { size: 9, align: 'left' }); });
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    m.touch('the pencil is as far from the focus as from the directrix (a parabola)', mm => { const p = P(mm.phase()); return d(p, F) - (yD - p[1]); }, 1e-9);
    m.touch('the thread is as long as the blade (focus to pencil, pencil down the blade to its end)', mm => { const p = P(mm.phase()); return d(p, F) + (p[1] - E(mm.phase())[1]) - Lb; }, 1e-9);
    m.touch('the pencil stays on the blade, between the stock and the blade’s end', mm => Math.max(0, E(mm.phase())[1] + 1 - P(mm.phase())[1], P(mm.phase())[1] - (yD - 5)), 1e-9);
    m.touch('the square’s stock stays on the straight edge', () => sq.body.getPosition().y - yD, 1e-9);
    m.measure('Thread', () => 'as long as the blade, ' + Lb.toFixed(0) + ' mm');
    m.setView(-X - 18, yD - Lb - 8, X + 18, yD + 14);
    m.analysis = {
      input: { label: 'Square (from the axis)', unit: 'mm', fn: mm => xs(mm.phase()) }, cycle: TAU,
      outputs: [{ label: 'Pencil', kind: 'path', unit: 'mm', x: mm => P(mm.phase())[0], y: mm => P(mm.phase())[1], origin: [0, yD - q], originLabel: 'x, y in mm from the vertex' }],
      keys: ['travel'],
      notes: ['The focus lies as far inside the vertex as the directrix lies outside it (' + q.toFixed(1) + ' mm here). The width the curve can be drawn to is set by the blade: x = ±2√(q(L − q)).']
    };
  };
  S[406].params = [
    { key: 'q', label: 'Vertex to focus', min: 5.5, max: 14, step: 0.5, value: 7, unit: 'mm' },
    { key: 'Lb', label: 'Blade, directrix to its end', min: 30, max: 60, step: 1, value: 46, unit: 'mm' }
  ];
  S[406].feasible = p => p.Lb < 2 * p.q + 6 ? 'The blade must reach well past the focus.' : null;
})();
