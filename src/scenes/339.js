/* No. 339. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): length of the radius bar, swing. */
(function () {
  'use strict';
  const { S, deg, PI } = window.SceneKit;
  S[339] = m => { // Scott Russell straight line: one end slides, the far end moves in a straight line
    // Exact: the radius bar FA swings to and fro (amp sin t); the bar BC and the slide B are placed from its angle.
    const { L, amp } = m.params, A0 = deg(amp);
    const th = t => A0 * Math.sin(t);
    const crank = m.kin(0, 0, 0, 1);
    m.draw(crank, R => R.arm(L, 3.2, 'iron')); m.addPin(crank, m.ground, 0, 0); m.mount(0, 0);
    m.script(crank, t => ({ x: 0, y: 0, a: th(t) }));
    m.baseSpeed = 0.7 / A0 * 1.0; // about Brown's pace: the radius bar moves at up to 0.7 rad/s
    const bar = m.bar({ x1: 2 * L, y1: 0, x2: -0.01, y2: 0, w: 3, fill: 'brass', holes: [0, L, 2 * L], type: 'kinematic' });
    m.script(bar, t => { const a = th(t); return { x: 2 * L * Math.cos(a), y: 0, a: PI - a }; });
    m.addPin(bar, crank, L, 0);
    const sl = m.kin(2 * L, 0, 0, 2); m.draw(sl, R => R.rect(-3.5, -2.5, 7, 5, 'steel'));
    m.script(sl, t => ({ x: 2 * L * Math.cos(th(t)), y: 0, a: 0 }));
    m.addPin(sl, bar, 2 * L, 0);
    const gx0 = 2 * L * Math.cos(A0) - 6, gx1 = 2 * L + 6;
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(Math.min(gx0, 2 * L - 56), s * 3.1, Math.max(gx1, 2 * L + 56), s * 3.1, s); });
    m.trail(bar, 2 * L, 0, { max: 400 });
    bar.z = 3;
    m.drawUnder(R => R.dash(0, -2 * L - 2, 0, 2 * L + 2));
    crank.label = 'radius bar FA'; bar.label = 'bar BC'; sl.label = 'slide B';
    // checks: A is the middle of BC and FA = AB = AC, so C (the piston rod end) runs on the straight line through F square to the slot:
    // x = 0, y = 2 L sin(angle of FA)
    const C = () => bar.body.getWorldPoint({ x: 2 * L, y: 0 });
    m.touch('C moves in a straight line through F', () => C().x, 0.05);
    m.touch('B stays in its slot', () => sl.body.getPosition().y, 0.02);
    m.touch('A is where FA puts it: BC pinned to the radius bar', () => { const a = crank.body.getAngle(), p = bar.body.getWorldPoint({ x: L, y: 0 }); return Math.hypot(p.x - L * Math.cos(a), p.y - L * Math.sin(a)); }, 0.02);
    m.rel('C travels 2 L x d(sin of FA)', mm => Math.sin(crank.body.getAngle()), mm => C().y, 2 * L, 0.03, mm => Math.cos(mm.phase()) > 0.05);
    const ym = Math.max(54, 2 * L * Math.sin(A0) + 6);
    m.setView(Math.min(-30, -L - 4), -ym, Math.max(60, 2 * L + 8), ym);
    m.analysis = {
      input: { label: 'Radius bar FA', unit: '°', fn: () => crank.body.getAngle() * 180 / PI },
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
