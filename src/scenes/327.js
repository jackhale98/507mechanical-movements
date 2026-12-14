/* No. 327: cross-head with rollers running between straight guide bars, crank and connecting rod above. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, deg = 180 / PI;
  /* Brown 327: "Differs from 326 in having rollers substituted for the slides on the cross-head, said rollers working against straight
     guide-bars, A, A, attached to the frame." His figure: two columns under a top beam carrying the crank shaft (flywheel behind); on
     the inside of each column a long loop of bar A, a roller on each end of the cross-head running in it; the connecting rod goes up from
     the cross-head to the crank, the piston rod down to the cylinder. The rod's side thrust presses each roller against one bar of its
     loop; here each roller is drawn rolling on the outer bar (turn = travel ÷ radius), with a little clearance to the inner one. */
  S[327] = m => {
    const { r, L, rr, half } = m.params, C = [0, 34], cl = 0.3, gw = 2 * rr + cl;
    const yOf = a => C[1] + r * Math.sin(a) - Math.sqrt(L * L - (r * Math.cos(a)) ** 2);
    const yMin = C[1] - L - r, yMax = C[1] - L + r, g0 = yMin - rr - 3, g1 = yMax + rr + 3, base = g0 - 14, Rf = C[1] - (g0 + g1) / 2;
    const fly = m.kin(C[0], C[1], 0, 0); fly.label = 'flywheel';
    m.draw(fly, R => { R.g.beginPath(); R.g.arc(0, 0, Rf, 0, 2 * PI); R.g.arc(0, 0, Rf - 3, 0, 2 * PI, true); R.fillStroke('iron', 1.2);
      for (let i = 0; i < 4; i++) { R.g.save(); R.g.rotate(i * PI / 2 + PI / 4); R.rect(0, -1.1, Rf - 2.8, 2.2, 'iron', 1); R.g.restore(); } });
    const frame = m.kin(0, 0, 0, 1); frame.label = 'frame';
    const xc = half + rr + cl / 2;                                    // roller centres' line
    m.draw(frame, R => {
      R.rect(-half - 12, C[1] - 4, 2 * half + 24, 3, 'iron', 1.1);   // top beam
      for (const s of [-1, 1]) { R.rect(s * (half + 6) - 2.2, base, 4.4, C[1] - 4 - base, 'iron', 1.1);
        // the guide A: a loop of flat bar, outer bar at |x| = xc + rr, inner at xc - rr - cl, closed at both ends
        const xo = s * (xc + rr), xi = s * (xc - rr - cl), w = 1.0;
        R.rect(Math.min(xo, xo + s * w), g0, w, g1 - g0, 'steel', 0.9); R.rect(Math.min(xi, xi - s * w), g0, w, g1 - g0, 'steel', 0.9);
        R.g.beginPath(); R.g.arc(s * xc, g1, gw / 2 + w, 0, PI); R.g.arc(s * xc, g1, gw / 2, PI, 0, true); R.g.closePath(); R.fillStroke('steel', 0.9);
        R.g.beginPath(); R.g.arc(s * xc, g0, gw / 2 + w, PI, 2 * PI); R.g.arc(s * xc, g0, gw / 2, 2 * PI, PI, true); R.g.closePath(); R.fillStroke('steel', 0.9);
        for (const y of [g0 + 2, g1 - 2]) R.rect(Math.min(xo + s * w, s * (half + 6) - s * 2.2), y - 0.8, Math.abs(s * (half + 6) - s * 2.2 - xo - s * w), 1.6, 'iron', 0.8);   // brackets to the column
        R.text('A', s * (xc + rr + 4.5), (g0 + g1) / 2 - 6, { size: 11 }); }
      R.rect(-8, base - 3, 16, 3, 'iron', 1.1); R.rect(-5, base, 10, 2, 'iron', 1);
    });
    const rod = m.kin(0, 0, 0, 2); rod.label = 'connecting rod';
    m.draw(rod, R => R.link(L, 2.2, 'steel', [0, L], null, []));
    const ch = m.kin(0, yOf(0), 0, 3); ch.label = 'cross-head';
    m.draw(ch, R => { R.rect(-xc, -0.9, 2 * xc, 1.8, 'steel', 1); R.rect(-2, -2.2, 4, 4.4, 'steel', 1); R.rect(-0.8, -(yOf(0) - base) - 6, 1.6, (yOf(0) - base) + 4, 'steel', 0.8); });
    const rolls = [-1, 1].map(s => { const b = m.kin(s * xc, yOf(0), 0, 4); b.label = 'roller'; m.draw(b, R => { R.circle(0, 0, rr, 'brass', 1); R.circle(0, 0, 0.5, 'paper', 0.8); R.line(0, 0.7, 0, rr - 0.3, 0.8); }); return b; });
    const c = m.crank({ x: C[0], y: C[1], r, layer: 5, w: 3.2, fill: 'steel', noMount: true }); c.label = 'crank';
    m.drive(c, 1.3);
    const pin = a => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)], y0 = yOf(0);
    m.script(fly, a => ({ x: C[0], y: C[1], a }));
    m.script(ch, a => ({ x: 0, y: yOf(a), a: 0 }));
    // rolling on the outer bar: right roller (bar on its right) turns -dy/rr, left one +dy/rr
    rolls.forEach((b, i) => { const s = i ? 1 : -1; m.script(b, a => ({ x: s * xc, y: yOf(a), a: -s * (yOf(a) - y0) / rr })); });
    m.script(rod, a => { const p = pin(a), y = yOf(a); return { x: 0, y, a: Math.atan2(p[1] - y, p[0]) }; });
    m.addPin(rod, c, pin(0)[0], pin(0)[1]); m.addPin(rod, ch, 0, y0);
    m.touch('the rollers bear on the outer bars (centre a roller radius inside them)', () => Math.abs(rolls[1].body.getPosition().x + rr - (xc + rr)) + Math.abs(rolls[0].body.getPosition().x - rr + (xc + rr)) + Math.abs(ch.body.getAngle()), 1e-9);
    m.touch('the right roller rolls on its bar without slipping (turn = −travel ÷ radius)', () => K.wrap(rolls[1].body.getAngle() + (ch.body.getPosition().y - y0) / rr), 1e-9);
    m.touch('the left roller turns the other way, as much', () => K.wrap(rolls[0].body.getAngle() + rolls[1].body.getAngle()), 1e-9);
    m.touch('the rod keeps its length', () => { const p = pin(c.body.getAngle()), q = ch.body.getPosition(); return Math.hypot(p[0] - q.x, p[1] - q.y) - L; }, 1e-6);
    m.touch('the rollers stay within the guide loops', () => { const y = ch.body.getPosition().y; return Math.max(0, g0 - (y - rr), (y + rr) - g1); }, 1e-9);
    m.analysis = { notes: ['In the engine the piston drives the crank: the force block takes the thrust on the cross-head (from the piston rod) and gives the torque on the crank, the steam taken as pushing on both strokes (double-acting).'],
      input: { label: 'Crank angle', unit: '°', fn: () => c.body.getAngle() * deg },
      outputs: [{ label: 'Cross-head', unit: 'mm', fn: () => ch.body.getPosition().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }, { force: false /* the guide rollers carry the side thrust but transmit no work */, label: 'Roller turn', unit: '°', fn: () => rolls[1].body.getAngle() * deg }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Greatest lean of the rod', unit: '°', reduce: 'max', fn: () => Math.abs(PI / 2 - Math.abs(rod.body.getAngle())) * deg }]
    };
    m.setView(-half - 16, base - 5, half + 16, C[1] + 12);
  };
  S[327].params = [
    { key: 'r', label: 'Crank radius', min: 2, max: 12, step: 0.5, value: 7, unit: 'mm' },
    { key: 'L', label: 'Connecting rod', min: 15, max: 60, step: 0.5, value: 30, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 1, max: 4, step: 0.1, value: 2.4, unit: 'mm' },
    { key: 'half', label: 'Half the cross-head (to the inner bars)', min: 6, max: 20, step: 0.5, value: 10, unit: 'mm' }
  ];
  S[327].feasible = p => p.L < 2.5 * p.r ? 'The rod is too short for the crank: it must be well over twice the crank.' : null;
})();
