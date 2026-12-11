/* No. 144. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): number of crosses, lever length, swing of the levers. */
(function () {
  'use strict';
  const { S, deg } = window.SceneKit;
  S[144] = m => { // lazy tongs, as Brown draws them: three crosses of levers pinned at their middles and ends, with a pair of half-length
    // links at each end meeting at a joint where a rod is fastened. The middle pin of the right-hand cross is held on a post. Moving the
    // rod at the right a little in and out moves the rod at the left the other way, three times as far.
    const { n, amp } = m.params, l = m.params.L / 2, P = [30, 6];
    const ang = t => deg(38) + deg(amp) * Math.sin(t); // half-angle of the levers to the horizontal
    const dx = t => 2 * l * Math.cos(ang(t)), hh = t => l * Math.sin(ang(t));
    const cx = (t, i) => P[0] - i * dx(t);              // middle pin of cross i (i = 0 on the post)
    const Rx = t => P[0] + dx(t), Lx = t => P[0] - n * dx(t); // end joints where the rods are fastened
    const bars = [];
    for (let i = 0; i < n; i++) for (const up of [true, false]) { const b = m.kin(0, 0, 0, up ? 2 : 1); b.label = 'lever ' + (i + 1) + (up ? 'a' : 'b');
      m.draw(b, R => R.link(2 * l, 2.2, up ? 'brass' : 'steel', [0, l, 2 * l], null, [])); bars.push({ b, i, up });
      m.script(b, t => { const a = ang(t); return up ? { x: cx(t, i) - l * Math.cos(a), y: P[1] - l * Math.sin(a), a } : { x: cx(t, i) - l * Math.cos(a), y: P[1] + l * Math.sin(a), a: -a }; }); }
    // the half links: from the end joints to the outer ends of the end crosses
    const halves = [];
    for (const side of ['R', 'L']) for (const up of [true, false]) { const b = m.kin(0, 0, 0, up ? 2 : 1); m.draw(b, R => R.link(l, 2.2, up ? 'brass' : 'steel', [0, l], null, [])); halves.push({ b, side, up });
      m.script(b, t => { const a = ang(t), s = up ? 1 : -1; return side === 'R' ? { x: Rx(t), y: P[1], a: Math.PI + s * a } : { x: Lx(t), y: P[1], a: s * a }; }); }
    m.baseSpeed = 1;
    m.drawUnder(R => { R.rect(P[0] - 3, -18, 6, P[1] + 18 - 2, 'wood', 1); R.ground(-50, -18, 74, -18); });
    m.drawOver(R => { const t = m.phase(), r = Rx(t), lx = Lx(t);
      R.rect(r, P[1] - 1.4, 18, 2.8, 'steel', 1); R.rect(lx - 18, P[1] - 1.4, 18, 2.8, 'steel', 1); // the rods
      R.guide(r + 8, P[1] - 2.2, r + 18, P[1] - 2.2, 1); R.guide(lx - 18, P[1] - 2.2, lx - 8, P[1] - 2.2, 1);
      for (let i = 0; i < n; i++) { R.circle(cx(t, i), P[1], R.lw(3.2), 'paper', 1); for (const s of [1, -1]) { R.circle(cx(t, i) + dx(t) / 2, P[1] + s * hh(t), R.lw(3.2), 'paper', 1); R.circle(cx(t, i) - dx(t) / 2, P[1] + s * hh(t), R.lw(3.2), 'paper', 1); } }
      R.circle(r, P[1], 1.2, 'paper', 1); R.circle(lx, P[1], 1.2, 'paper', 1); R.pinAt(P[0], P[1]); });
    const end = (b, s) => { const q = b.body.getPosition(), a = b.body.getAngle(), L = s * 2 * l; return [q.x + L * Math.cos(a), q.y + L * Math.sin(a)]; };
    const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    // checks, from the parts' own poses: every pin joins the levers it should (middles, the shared ends of neighbouring crosses, the half
    // links); the post pin does not move; the left rod moves n times as far as the right rod, the other way
    m.touch('levers joined at their pins', () => { let w = 0;
      for (let i = 0; i < n; i++) { const A = bars[2 * i].b, B = bars[2 * i + 1].b; w = Math.max(w, dist(end(A, 0.5), end(B, 0.5)));
        if (i + 1 < n) { const A2 = bars[2 * i + 2].b, B2 = bars[2 * i + 3].b; w = Math.max(w, dist(end(A, 0), end(B2, 1)), dist(end(B, 0), end(A2, 1))); } }
      const [hRa, hRb, hLa, hLb] = halves.map(h => h.b), t = m.phase(), RL = [Rx(t), P[1]], LL = [Lx(t), P[1]];
      const half = (b, s) => { const q = b.body.getPosition(), a = b.body.getAngle(); return [q.x + s * l * Math.cos(a), q.y + s * l * Math.sin(a)]; };
      w = Math.max(w, dist(half(hRa, 0), RL), dist(half(hRb, 0), RL), dist(half(hLa, 0), LL), dist(half(hLb, 0), LL));
      w = Math.max(w, dist(half(hRa, 1), end(bars[1].b, 1)), dist(half(hRb, 1), end(bars[0].b, 1)), dist(half(hLa, 1), end(bars[2 * n - 1].b, 0)), dist(half(hLb, 1), end(bars[2 * n - 2].b, 0)));
      return w; }, 0.02);
    m.touch('the post pin stays put', () => dist(end(bars[0].b, 0.5), P), 0.01);
    m.rel('left rod moves ' + n + ' times as far as the right rod, the other way', mm => Rx(mm.phase()), mm => Lx(mm.phase()), -n, 0.03, mm => Math.cos(mm.phase()) > 0.05); // one way: in and out sum to nothing
    const dxMax = 2 * l * Math.cos(deg(38 - amp)), hMax = l * Math.sin(deg(38 + amp));
    m.setView(Math.min(-50, P[0] - n * dxMax - 22), Math.min(-20, P[1] - hMax - 4), Math.max(74, P[0] + dxMax + 22), Math.max(22, P[1] + hMax + 4));
    m.analysis = {
      input: { label: 'Right rod', unit: 'mm', fn: mm => Rx(mm.phase()) },
      outputs: [{ label: 'Left rod', unit: 'mm', fn: mm => Lx(mm.phase()) }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Left rod’s travel ÷ right rod’s', unit: '', reduce: 'value', fn: () => n, digits: 0 }],
      notes: ['The force at the left rod is only 1/' + n + ' of that at the right (less friction at ' + (4 * n + 2) + ' pins): the tongs trade force for reach.']
    };
    m.measure('Left rod moves', () => n + ' times the right rod, the other way');
  };
  S[144].params = [
    { key: 'n', label: 'Crosses of levers', min: 1, max: 6, step: 1, value: 3, unit: '' },
    { key: 'L', label: 'Length of each lever', min: 12, max: 32, step: 1, value: 24, unit: 'mm' },
    { key: 'amp', label: 'Swing of the levers each way (about 38° to the line)', min: 4, max: 30, step: 1, value: 14, unit: '°' }
  ];
})();
