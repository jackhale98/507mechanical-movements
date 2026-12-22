/* No. 339. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): length of the radius bar, swing. */
(function () {
  'use strict';
  const { S, deg, PI } = window.SceneKit;
  /* Brown's figure: a direct-acting engine: the cylinder below, C on the piston rod's end, the connecting rod going up from C to the crank;
     the fixed pivot F stands in the frame on the line of the piston rod; the slot D, level with F, is on a bracket at the left; the bar
     B C has its end B in the slot and its middle A on the radius bar F A. */
  S[339] = m => { // Scott Russell straight line: one end slides, the far end moves in a straight line
    // Exact: the radius bar FA swings to and fro (amp sin t); the bar BC and the slide B are placed from its angle (up from the slot's line).
    const { L, amp } = m.params, A0 = deg(amp), half = 2 * L * Math.sin(A0);   // half: half the stroke of C
    const th = t => A0 * Math.sin(t), Cy = t => 2 * L * Math.sin(th(t));
    const crank = m.kin(0, 0, PI, 1);
    m.draw(crank, R => R.arm(L, 3.2, 'iron')); m.addPin(crank, m.ground, 0, 0); m.mount(0, 0);
    m.script(crank, t => ({ x: 0, y: 0, a: PI - th(t) }));
    m.baseSpeed = 0.7 / A0 * 1.0; // about Brown's pace: the radius bar moves at up to 0.7 rad/s
    const bar = m.bar({ x1: -2 * L, y1: 0, x2: 0.01, y2: 0, w: 3, fill: 'brass', holes: [0, L, 2 * L], type: 'kinematic' });
    m.script(bar, t => { const a = th(t); return { x: -2 * L * Math.cos(a), y: 0, a }; });
    m.addPin(bar, crank, -L, 0);
    const sl = m.kin(-2 * L, 0, 0, 2); m.draw(sl, R => R.rect(-3.5, -2.5, 7, 5, 'steel'));
    m.script(sl, t => ({ x: -2 * L * Math.cos(th(t)), y: 0, a: 0 }));
    m.addPin(sl, bar, -2 * L, 0);
    // the slot D takes B's whole travel; the cylinder's cover stands clear below C's lowest place
    const gx0 = -2 * L - 6, gx1 = -2 * L * Math.cos(A0) + 6, yc = -half - 14, yb = yc - 20, yTop = half + 24;
    m.drawUnder(R => { R.rect(gx0 - 4, -6.5, gx1 - gx0 + 4, 13, 'iron', 1.1); R.rect(gx0, -3.1, gx1 - gx0, 6.2, 'paper', 1);
      R.dash(0, yb, 0, yTop);
      R.rect(-13, yb, 26, yc - yb, 'iron', 1.1); R.rect(-11.4, yb, 22.8, yc - yb, 'paper', 0.8); R.rect(-17, yc, 34, 2.4, 'iron', 1.1); R.rect(-3.4, yc + 2.4, 6.8, 2.6, 'brass', 1); });
    // the piston rod down from C, and the connecting rod up from C to the crank (above the picture): the crank's radius is half the stroke
    const Lc = 3 * half, Lr = half - yc + 4;
    m.drawUnder(R => { const t = m.phase(), y = Cy(t), s = Lc - y, cs = Math.max(-1, Math.min(1, (half * half + s * s - Lc * Lc) / (2 * half * s))), pn = Math.sqrt(1 - cs * cs) * (Math.cos(t) < 0 ? -1 : 1);
      const px = half * pn, py = Lc - half * cs;
      R.rect(-1.2, Math.max(yb, y - Lr), 2.4, y - Math.max(yb, y - Lr), 'steel', 1); if (y - Lr > yb + 3) R.rect(-11.2, y - Lr - 3, 22.4, 3, 'brass', 1);
      R.line(0, y, px, py, 3.4); R.line(0, y, px, py, 2.2, 'steel'); });
    m.drawOver(R => { const t = m.phase(), a = th(t), y = Cy(t);
      R.text('B', -2 * L * Math.cos(a), 9.5, { size: 11 }); R.text('A', -L * Math.cos(a) - 3, L * Math.sin(a) + (a > 0 ? 4 : -4), { size: 11 }); R.text('C', 5, y, { size: 11 }); R.text('F', 6, 2.5, { size: 11 }); R.text('D', gx0 - 7, 0, { size: 11 }); });
    m.trail(bar, 2 * L, 0, { max: 400 });
    bar.z = 3;
    crank.label = 'radius bar FA'; bar.label = 'bar BC'; sl.label = 'slide B';
    // checks: A is the middle of BC and FA = AB = AC, so C (the piston rod end) runs on the straight line through F square to the slot:
    // x = 0, y = 2 L sin(angle of FA)
    const C = () => bar.body.getWorldPoint({ x: 2 * L, y: 0 }), fa = () => PI - crank.body.getAngle();
    m.touch('C moves in a straight line through F', () => C().x, 0.05);
    m.touch('B stays in its slot', () => { const q = sl.body.getPosition(); return Math.abs(q.y) + Math.max(0, gx0 + 3.5 - q.x, q.x + 3.5 - gx1); }, 0.02);
    m.touch('A is where FA puts it: BC pinned to the radius bar', () => { const a = fa(), p = bar.body.getWorldPoint({ x: L, y: 0 }); return Math.hypot(p.x + L * Math.cos(a), p.y - L * Math.sin(a)); }, 0.02);
    m.rel('C travels 2 L x d(sin of FA)', mm => Math.sin(fa()), mm => C().y, 2 * L, 0.03, mm => Math.cos(mm.phase()) > 0.05);
    m.setView(gx0 - 12, yb, 26, yTop);
    m.analysis = {
      input: { label: 'Radius bar FA', unit: '°', fn: () => fa() * 180 / PI },
      outputs: [{ label: 'Piston-rod end C', kind: 'path', unit: 'mm', x: () => C().x, y: () => C().y, origin: [0, 0], originLabel: 'x, y in mm from the fixed pivot F', line: true },
        { force: false /* no force block: the slide only guides the bar; no load along the slot */, label: 'Slide B', unit: 'mm', fn: () => sl.body.getPosition().x }],
      keys: ['travel', 'ratio', 'accel'],
      extra: [{ label: 'Stroke of C', unit: 'mm', reduce: 'range', fn: () => C().y }]
    };
  };
  S[339].params = [
    { key: 'L', label: 'FA = AB = AC', min: 12, max: 40, step: 0.5, value: 26, unit: 'mm' },
    { key: 'amp', label: 'Swing of FA each way', min: 10, max: 80, step: 1, value: 70, unit: '°' }
  ];
})();
