/* No. 474. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU } = window.SceneKit;
  S[474] = m => { // aeolipile (Hero's engine). Brown draws it in perspective, the ball turning on the two steam pipes that rise from the
    // boiler at its sides. Here we look along that pivot axis so the turning shows: the near pipe comes up from the boiler and enters the
    // ball at its centre; the bent arms lie in the plane of the page and blow steam backwards, so the ball turns the other way.
    m.baseSpeed = 1.6;
    const { n, stub, ku } = m.params, C = [0, 8], Rb = 12, noz = 4.5, vr = Math.sqrt(1 + ku * ku), eff = 2 * ku * (vr - ku);
    // arm k: radial out to Rb + stub at angle th, then the nozzle bent back against the turning (anticlockwise): direction (sin th, -cos th)
    const th = (ph, k) => ph + k * TAU / n;
    const tipAt = (ph, k) => { const t = th(ph, k); return [C[0] + (Rb + stub) * Math.cos(t), C[1] + (Rb + stub) * Math.sin(t)]; };
    const nozDir = (ph, k) => { const t = th(ph, k); return [Math.sin(t), -Math.cos(t)]; };
    m.drawUnder(R => { // the boiler on its legs, and the far pipe (hidden behind the near one)
      R.line(-13, -27, -18, -38, 2.4); R.line(13, -27, 18, -38, 2.4); R.line(0, -30, 0, -38, 2.4); R.ground(-24, -38, 24, -38);
      R.poly([[-20, -14], [20, -14], [18, -24], [10, -31], [-10, -31], [-18, -24]], 'iron', 1.2); R.rect(-22, -15.5, 44, 3, 'iron', 1.1); });
    m.drawOver(R => { const ph = m.phase(), g = R.g;
      R.circle(C[0], C[1], Rb, 'brass', 1.2); R.circle(C[0], C[1], Rb * 0.72, null, 0.5);
      for (let k = 0; k < n; k++) { const t = th(ph, k), c = Math.cos(t), s = Math.sin(t), [x, y] = tipAt(ph, k), [dx, dy] = nozDir(ph, k);
        R.line(C[0] + Rb * c, C[1] + Rb * s, x, y, 2.6); R.line(x, y, x + noz * dx, y + noz * dy, 2.6);
        g.save(); g.fillStyle = R.colors.faint; for (let j = 1; j <= 3; j++) { g.globalAlpha = 0.45 - 0.1 * j; g.beginPath(); g.arc(x + (noz + 2.2 * j) * dx, y + (noz + 2.2 * j) * dy, 0.9 + 0.6 * j, 0, TAU); g.fill(); } g.restore(); }
      R.rect(-1.6, -14, 3.2, 14 + C[1], 'steel', 1); R.circle(C[0], C[1], 2.4, 'steel', 1.1); R.circle(C[0], C[1], R.lw(1.4), 'ink', 0.5); // the near pipe and pivot
    });
    // checks: every jet leaves against its arm's motion (cosine of the angle between them is -1), and the ball keeps turning one way
    m.touch('each jet points against its arm’s motion', mm => { const ph = mm.phase(), e = 1e-3; let w = 0;
      for (let k = 0; k < n; k++) { const a = tipAt(ph - e, k), b = tipAt(ph + e, k), v = [b[0] - a[0], b[1] - a[1]], vl = Math.hypot(v[0], v[1]), d = nozDir(ph, k);
        w = Math.max(w, (v[0] * d[0] + v[1] * d[1]) / vl + 1); } return w; }, 0.001);
    m.setView(-38, -40, 38, 36);
    m.analysis = {
      force: false, // no force block: the jets' reaction is the effort, worked out in the figures and notes
      input: { label: 'Ball', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Nozzles’ travel round', unit: 'mm', fn: mm => mm.phase() * (Rb + stub) }],
      keys: ['ratio'],
      extra: [{ label: 'Turning effort of the jets ÷ that with the ball held', unit: '%', reduce: 'value', fn: () => 100 * (vr - ku) * vr }, { label: 'Steam’s energy given to the ball (ideal)', unit: '%', reduce: 'value', fn: () => 100 * eff }],
      notes: ['The jets push the ball back as they leave. Per weight of steam, the effort is the speed the jet leaves the ball’s surroundings with × the arm: greatest with the ball held, when it does no work.', 'To take a good share of the steam’s energy the nozzles would have to move nearly as fast as the steam does, hundreds of metres a second; at the speeds such a ball can stand nearly all of it is lost, blown away in the jets.']
    };
  };
  S[474].params = [
    { key: 'n', label: 'Bent arms', min: 2, max: 6, step: 1, value: 4, unit: '' },
    { key: 'stub', label: 'Arms’ length beyond the ball', min: 3, max: 10, step: 0.5, value: 5, unit: 'mm' },
    { key: 'ku', label: 'Nozzles’ speed ÷ speed of the steam', min: 0, max: 1, step: 0.05, value: 0.1, unit: '' }
  ];
})();
