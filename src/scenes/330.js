/* No. 330: piston rod prolonged through a guide above the cross-head; the connecting rod forked to let it pass. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, deg = 180 / PI;
  /* Brown 330 (his text is printed under the misprint "220"): "The piston-rod is prolonged and works in a guide, A, which is in line with
     the center of the cylinder. The lower part of the connecting-rod is forked to permit the upper part of the piston-rod to pass
     between." His figure: an upright engine, the cylinder at the foot, the crank shaft running across the top; the piston rod rises through the cross-head and on up into a
     sleeve A carried on an arm from the column; the connecting rod is a long U open at the bottom, its two cheeks pinned to the ends of
     the cross-head, its top joined at the crank pin of an overhung crank at the top. The cylinder below and the rod's guide above keep
     the piston rod upright, so the cross-head needs no slides of its own. (The heavy hanging piece at the right of Brown's figure,
     beyond the shaft's far bearing, is left out.) */
  S[330] = m => {
    const { r, L, w } = m.params, ext = 2 * r + 6 + m.params.up * (L - 15 - 4 * r), C = [0, 46], yoke = L - 9;          // yoke: where the cheeks meet, measured from the cross-head pin
    const yOf = a => C[1] + r * Math.sin(a) - Math.sqrt(L * L - (r * Math.cos(a)) ** 2);
    const yMin = C[1] - L - r, yMax = C[1] - L + r, gA = [yMax + 3, yMin + ext - 3];   // the sleeve A: the rod's top end passes right through it
    const cyl = yMin - 16;
    const col = m.kin(0, 0, 0, 0); col.label = 'column and cylinder';
    m.draw(col, R => {
      R.rect(14, cyl - 8, 5, C[1] - cyl + 8, 'iron', 1.1); R.rect(12, C[1] - 4.5, 9, 3, 'iron', 1);   // column and its cap
      R.rect(0, C[1] - 1.6, 36, 3.2, 'steel', 1); R.rect(14.5, C[1] - 3.2, 4, 6.4, 'iron', 1);       // the shaft and its bearing
      R.rect(-9, cyl - 12, 18, 10, 'iron', 1.1); R.rect(-6, cyl - 2, 12, 2, 'iron', 1);              // cylinder top and stuffing box
      R.rect(1.8, (gA[0] + gA[1]) / 2 - 1.2, 12.2, 2.4, 'iron', 1);                                   // the arm carrying A
      R.text('A', 6, (gA[0] + gA[1]) / 2 + 3.2, { size: 11 });
    });
    const pr = m.kin(0, yOf(0), 0, 1); pr.label = 'piston rod';
    m.draw(pr, R => { R.rect(-0.8, cyl - 2 - yMax, 1.6, -(cyl - 2 - yMax) + ext, 'steel', 0.9); R.rect(-2.4, -1.4, 4.8, 2.8, 'steel', 1); R.rect(-w - 1.2, -0.7, 2 * w + 2.4, 1.4, 'steel', 1); });
    const sleeve = m.kin(0, 0, 0, 2); sleeve.label = 'guide A';
    m.draw(sleeve, R => { R.rect(-1.8, gA[0], 0.9, gA[1] - gA[0], 'brass', 0.9); R.rect(0.9, gA[0], 0.9, gA[1] - gA[0], 'brass', 0.9); });
    // Brown's view looks along the plane in which the crank turns: the shaft runs across the page, the crank and the connecting rod
    // swing towards and away from us. So the rod always looks upright and the fork's two cheeks (spread across the page) keep their
    // places either side of the piston rod; the rod looks shorter as it leans (by cos of its lean). The crank is seen edge-on.
    const lean = a => Math.acos(Math.sqrt(L * L - (r * Math.cos(a)) ** 2) / L);
    const rod = m.kin(0, 0, 0, 3); rod.label = 'connecting rod (forked)';
    const cw = 1.3;
    m.draw(rod, (R, mm) => { const k = Math.cos(lean(mm.phase()));
      R.g.save(); R.g.scale(1, k);
      for (const s of [-1, 1]) R.rect(s * w - cw / 2, 0, cw, yoke, 'steel', 1);
      R.g.beginPath(); R.g.arc(0, yoke, w + cw / 2, 0, PI); R.g.arc(0, yoke, w - cw / 2, PI, 0, true); R.g.closePath(); R.fillStroke('steel', 1);
      R.rect(-0.9, yoke + w, 1.8, L - yoke - w, 'steel', 1);
      R.g.restore();
      for (const s of [-1, 1]) R.circle(s * w, 0, 0.8, 'paper', 0.9); R.circle(0, L * k, 1.4, 'steel', 1); R.circle(0, L * k, 0.6, 'paper', 0.8); });
    const c = m.kin(C[0], C[1], 0, 4); c.label = 'crank (edge-on)';
    m.draw(c, (R, mm) => { const a = mm.phase(), h = r * Math.sin(a); R.rect(-1.9, Math.min(0, h) - 1.6, 3.8, Math.abs(h) + 3.2, Math.cos(a) > 0 ? 'steel' : 'iron', 1); R.rect(-2.6, -2.2, 5.2, 4.4, 'steel', 1); });
    m.baseSpeed = 1.3;                                                    // the phase is the crank angle
    const pinY = a => C[1] + r * Math.sin(a);
    m.script(c, a => ({ x: C[0], y: C[1], a: 0 }));
    m.script(pr, a => ({ x: 0, y: yOf(a), a: 0 }));
    m.script(rod, a => ({ x: 0, y: yOf(a), a: 0 }));
    // in the rod's own plane: the prolongation's top must stay below the inside of the fork's yoke, the guide A between its cheeks
    let least = 1e9; for (let i = 0; i < 720; i++) { const a = i / 720 * 2 * PI, b = lean(a);
      least = Math.min(least, (yoke + w - cw / 2) - (ext * Math.cos(b) + 0.8), (w - cw / 2) - 1.8); }
    m.touch('the prolongation and the guide A stay inside the fork (least clearance ≥ 0)', () => least >= 0 ? 0 : -least, 1e-9);
    m.touch('the rod’s top end stays in the guide A all the stroke', mm => { const y = yOf(mm.phase()); return Math.max(0, gA[1] - (y + ext), y - gA[0]); }, 1e-9);
    m.touch('the rod keeps its length: seen height² + (crank’s reach towards us)² = rod²', mm => { const a = mm.phase(); return Math.hypot(pinY(a) - pr.body.getPosition().y, r * Math.cos(a)) - L; }, 1e-9);
    m.touch('the piston rod stays upright, in line with the cylinder', () => Math.abs(pr.body.getPosition().x) + Math.abs(pr.body.getAngle()), 1e-12);
    m.measure('Piston rod prolonged by', () => ext.toFixed(1) + ' mm above the cross-head');
    m.measure('Least clearance inside the fork', () => least.toFixed(2) + ' mm');
    m.analysis = { notes: ['In the engine the piston drives the crank: the force block takes the thrust on the piston rod and gives the torque on the crank, the steam taken as pushing on both strokes (double-acting).'],
      input: { label: 'Crank angle', unit: '°', fn: mm => (mm.phase() % (2 * PI)) * deg },
      outputs: [{ label: 'Cross-head', unit: 'mm', fn: () => pr.body.getPosition().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Least clearance inside the fork', unit: 'mm', reduce: 'value', fn: () => least }]
    };
    m.setView(-22, cyl - 14, 38, C[1] + 10);
  };
  S[330].params = [
    { key: 'r', label: 'Crank radius', min: 2, max: 7, step: 0.25, value: 5, unit: 'mm' },
    { key: 'L', label: 'Connecting rod (cross-head to crank pin)', min: 35, max: 70, step: 0.5, value: 44, unit: 'mm' },
    { key: 'w', label: 'Half the width of the fork', min: 2.6, max: 10, step: 0.1, value: 4.2, unit: 'mm' },
    { key: 'up', label: 'Prolongation (0: just enough for the guide A; 1: all the fork has room for)', min: 0, max: 1, step: 0.05, value: 0.9, unit: '' }
  ];
  S[330].feasible = p => p.L < 15 + 4 * p.r ? 'The fork is too short for the stroke: the prolonged piston rod would strike its yoke. Lengthen the connecting rod or shorten the crank.' : null;
  S[330].note = 'Brown’s view looks along the plane in which the crank turns (the shaft runs across the page), so the crank is seen edge-on and the forked rod swings towards and away from the viewer: it only looks shorter as it leans. The heavy hanging piece at the right of his figure is left out.';
})();
