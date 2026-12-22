/* No. 326: a slide in a planed vertical slot of the engine frame guides the piston rod; crank and flywheel on top. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, deg = 180 / PI;
  /* Brown 326: "A simple means of guiding or obtaining a parallel motion of the piston-rod of an engine. The slide, A, moves in and is
     guided by the vertical slot in the frame, which is planed to a true surface." His figure: a tapering column with a long slot; the
     slide A in it carries the crosshead pin; the connecting rod (dotted, behind the column's face) runs up to the crank at the top,
     whose shaft carries the flywheel. The piston rod goes down from A to the cylinder below. The crank drives here (in the engine the
     piston drives the crank: the motion is the same). */
  S[326] = m => {
    const { r, L, Rf } = m.params, C = [0, 30], sw = 3.6, bh = 6;
    const yOf = a => C[1] + r * Math.sin(a) - Math.sqrt(L * L - (r * Math.cos(a)) ** 2);
    const yMin = C[1] - L - r, yMax = C[1] - L + r;
    const s0 = yMin - bh / 2 - 3, s1 = yMax + bh / 2 + 3, base = Math.min(-40, s0 - 12), Lpr = yMax - base + 10;
    // the flywheel behind everything
    const fly = m.kin(C[0], C[1], 0, 0); fly.label = 'flywheel';
    m.draw(fly, R => { R.g.beginPath(); R.g.arc(0, 0, Rf, 0, 2 * PI); R.g.arc(0, 0, Rf - 3.2, 0, 2 * PI, true); R.fillStroke('iron', 1.2);
      for (let i = 0; i < 6; i++) { R.g.save(); R.g.rotate(i * PI / 3); R.rect(0, -1.2, Rf - 3, 2.4, 'iron', 1); R.g.restore(); } R.circle(0, 0, 4, 'iron', 1.1); });
    // the column with its slot (left open), drawn over the flywheel; the rod and the slide's pin show through the slot
    const col = m.kin(0, 0, 0, 2); col.label = 'frame';
    const top = C[1] - 6, shape = [[-15, base], [15, base], [8, top], [-8, top]];
    m.draw(col, R => { R.g.beginPath(); R.path(shape); const g = R.g; g.moveTo(sw / 2, s0); g.arc(0, s1, sw / 2, 0, PI); g.arc(0, s0, sw / 2, PI, 2 * PI); g.closePath(); R.fillStroke('iron', 1.2);
      R.rect(-11, top - 1, 22, 2.4, 'iron', 1.1); R.rect(-18, base - 4, 36, 4, 'iron', 1.1); R.rect(-3.2, top + 1.4, 6.4, C[1] - top - 1.4, 'iron', 1); });
    const rod = m.kin(0, 0, 0, 1); rod.label = 'connecting rod';
    m.draw(rod, R => R.link(L, 2.2, 'steel', [0, L], null, []));
    const sl = m.kin(0, yOf(0), 0, 3); sl.label = 'slide A';
    m.draw(sl, R => { R.rect(-sw / 2 + 0.05, -bh / 2, sw - 0.1, bh, 'brass', 1); R.circle(0, 0, 0.8, 'paper', 0.9); });
    const pr = m.kin(0, yOf(0), 0, 1); pr.label = 'piston rod';   // behind the column's face: seen only in the slot and below the base
    m.draw(pr, R => R.rect(-0.8, -Lpr, 1.6, Lpr, 'steel', 0.8));
    const c = m.crank({ x: C[0], y: C[1], r, layer: 4, w: 3.4, fill: 'steel', noMount: true }); c.label = 'crank';
    m.drive(c, 1.3);
    m.script(fly, a => ({ x: C[0], y: C[1], a }));
    const pin = a => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)];
    m.script(sl, a => ({ x: 0, y: yOf(a), a: 0 }));
    m.script(pr, a => ({ x: 0, y: yOf(a), a: 0 }));
    m.script(rod, a => { const p = pin(a), y = yOf(a); return { x: 0, y, a: Math.atan2(p[1] - y, p[0]) }; });
    m.addPin(rod, c, pin(0)[0], pin(0)[1]); m.addPin(sl, rod, 0, yOf(0));
    m.drawOver(R => { const a = m.phase(), p = pin(a), y = yOf(a); R.g.save(); R.g.setLineDash([R.lw(3), R.lw(2.5)]); R.line(0, y, p[0], p[1], 0.8, 'ink'); R.g.restore();
      R.text('A', -sw / 2 - 2.6, y, { size: 11 }); });
    m.touch('the slide keeps to the slot’s line', () => Math.abs(sl.body.getPosition().x) + Math.abs(sl.body.getAngle()), 1e-9);
    m.touch('the rod keeps its length between crank pin and slide', mm => { const p = pin(c.body.getAngle()), q = sl.body.getPosition(); return Math.hypot(p[0] - q.x, p[1] - q.y) - L; }, 1e-6);
    m.touch('the slide stays within the slot', () => { const y = sl.body.getPosition().y; return Math.max(0, s0 - (y - bh / 2), (y + bh / 2) - s1); }, 1e-9);
    m.measure('Stroke', () => (2 * r).toFixed(1) + ' mm (twice the crank)');
    m.analysis = { notes: ['In the engine the piston drives the crank: the force block takes the thrust on the slide (from the piston rod) and gives the torque on the crank. Taken as double-acting, the steam pushing on both strokes.'],
      input: { label: 'Crank angle', unit: '°', fn: () => c.body.getAngle() * deg },
      outputs: [{ label: 'Slide A', unit: 'mm', fn: () => sl.body.getPosition().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel', 'ma'],
      ma: { label: 'Rod thrust ÷ crank-pin force, least', scale: r },
      extra: [{ label: 'Greatest lean of the rod', unit: '°', reduce: 'max', fn: () => Math.abs(PI / 2 - Math.abs(rod.body.getAngle())) * deg }]
    };
    m.setView(-Rf - 3, base - 6, Rf + 3, C[1] + Rf + 3);
  };
  S[326].params = [
    { key: 'r', label: 'Crank radius', min: 2, max: 12, step: 0.5, value: 6, unit: 'mm' },
    { key: 'L', label: 'Connecting rod', min: 15, max: 60, step: 0.5, value: 34, unit: 'mm' },
    { key: 'Rf', label: 'Flywheel radius', min: 20, max: 60, step: 1, value: 40, unit: 'mm' }
  ];
  S[326].feasible = p => p.L < 2.5 * p.r ? 'The rod is too short for the crank: it must be well over twice the crank.' : p.Rf < p.r + 8 ? 'The flywheel must be larger than the crank.' : null;
})();
