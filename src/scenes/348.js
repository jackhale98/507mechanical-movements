/* No. 348: Snyder's two strokes of a rod per turn of a shaft: a disk with two slots crossing at right angles, and two slides pivoted on the connecting rod, one in each slot. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the disk A on the shaft, with two straight slots a, a crossing at its centre at a right angle; the
     connecting-rod B carries two slides c, c (pivoted on it, a fixed distance apart, seen dotted behind the rod), one in each
     slot. Relative to the disk the rod is an elliptic trammel; with the rod's far end kept to a straight vertical guide (here
     a cross-head at the top of the figure, where Brown's rod runs off) the rod goes up and down twice for each turn of the
     disk, its stroke the distance between the slides, while it leans a little to either side.
     Solved exactly: with slide c1 at distance p along slot 1 and c2 at q along slot 2, p = d sin(theta − phi), q = −d cos(theta − phi),
     and phi (the rod's lean) is found from the cross-head staying on its vertical line. */
  S[348] = m => {
    const { d, L, Rd } = m.params, sl = d + 3.4;
    const disk = m.body(0, 0, 0); m.hitCircle(disk, 3); m.pivot(disk, 0, 0, m.ground, { hidden: true, noMount: true }); disk.label = 'disk A';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'iron', 1.2);
      for (const a of [0, PI / 2]) { R.g.save(); R.g.rotate(a); R.rect(-sl, -2.6, 2 * sl, 5.2, 'paper', 1); R.g.restore(); }
      R.circle(0, 0, 1.4, 'ink', 0.5); });
    disk.z = 0;
    m.drive(disk, 0.7);
    const lean = th => { const f = ph => d * Math.sin(th - ph) * Math.cos(th) - L * Math.sin(ph); let lo = -0.9, hi = 0.9; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const pose = th => { const ph = lean(th), p = d * Math.sin(th - ph), q = -d * Math.cos(th - ph), u1 = [Math.cos(th), Math.sin(th)], u2 = [-Math.sin(th), Math.cos(th)], dir = [-Math.sin(ph), Math.cos(ph)];
      const c1 = [p * u1[0], p * u1[1]], c2 = [q * u2[0], q * u2[1]]; return { th, ph, p, q, c1, c2, dir, T: [c1[0] + L * dir[0], c1[1] + L * dir[1]] }; };
    const rod = m.kin(0, 0, 0, 2); rod.label = 'connecting-rod B';
    m.draw(rod, R => { R.g.save(); R.g.globalAlpha = 0.92; R.rect(-4.6, -d - 6, 9.2, L + d + 6, 'steel', 1.1); R.g.restore(); R.circle(0, L, 1.3, 'paper', 1); });
    m.script(rod, th => { const q = pose(th); return { x: q.c1[0], y: q.c1[1], a: q.ph }; });
    const xh = m.kin(0, 0, 0, 3); xh.label = 'cross-head';
    m.draw(xh, R => { R.rect(-3.5, -2.5, 7, 5, 'brass', 1.1); R.circle(0, 0, 1.2, 'paper', 1); });
    m.script(xh, th => ({ x: 0, y: pose(th).T[1], a: 0 }));
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(s * 3.5, L - 4, s * 3.5, L + d + 6, -s); });
    m.drawOver(R => { const q = pose(disk.body.getAngle()), g = R.g;
      for (const [c, a] of [[q.c1, q.th], [q.c2, q.th + PI / 2]]) { g.save(); g.translate(c[0], c[1]); g.rotate(a); g.setLineDash([R.lw(3), R.lw(2)]); R.rect(-2.8, -2.3, 5.6, 4.6, null, 0.9); g.restore(); R.circle(c[0], c[1], 1.1, 'paper', 0.9); }
      R.text('A', -Rd * 0.6, -Rd * 0.25, { size: 12 }); R.text('B', q.T[0] + 7, q.T[1] - 8, { size: 12 });
      R.text('c', q.c1[0] + 6, q.c1[1] + 2, { size: 11 }); R.text('c', q.c2[0] + 6, q.c2[1] - 2, { size: 11 });
      R.arrowArc(0, 0, Rd + 2.5, 0.6 * PI, 0.85 * PI); });
    // ---- what must hold
    const at = () => pose(disk.body.getAngle());
    m.touch('slide c1 stays in slot 1 and c2 in slot 2 (on their centre lines, within their ends)', () => { const q = at(); const off1 = q.c1[0] * Math.sin(q.th) - q.c1[1] * Math.cos(q.th), off2 = q.c2[0] * Math.cos(q.th) + q.c2[1] * Math.sin(q.th);
      return Math.abs(off1) + Math.abs(off2) + Math.max(0, Math.abs(q.p) + 2.8 - sl) + Math.max(0, Math.abs(q.q) + 2.8 - sl); }, 1e-6);
    m.touch('the slides keep their distance on the rod', () => { const q = at(); return Math.hypot(q.c1[0] - q.c2[0], q.c1[1] - q.c2[1]) - d; }, 1e-9);
    m.touch('the rod’s end keeps to its vertical guide', () => at().T[0], 1e-6);
    m.touch('two strokes per turn: the rod is where it was after half a turn of the disk', () => { const th = disk.body.getAngle(); return pose(th).T[1] - pose(th + PI).T[1]; }, 1e-6);
    const yTop = pose(PI / 2).T[1], yBot = pose(0).T[1];
    m.touch('each stroke is the distance between the slides', () => (yTop - yBot - d) / d, 0.06);
    m.rel('the rod rises a whole stroke while slot 1 turns from level to upright (mean rate)', disk, () => at().T[1], (yTop - yBot) / (PI / 2), 0.25, () => { const f = K.mod(disk.body.getAngle(), PI); return f > 0.02 && f < PI / 2 - 0.02; });
    m.setView(-Rd - 6, -Rd - 4, Rd + 6, L + d + 8);
    m.analysis = {
      input: { label: 'Disk A', unit: '°', fn: () => m.angleOf(disk) * 180 / PI },
      outputs: [{ label: 'Rod B (height of its end)', unit: 'mm', fn: () => at().T[1] }, { label: 'Lean of the rod', unit: '°', force: false /* the lean carries no load */, fn: () => at().ph * 180 / PI }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['Two strokes per turn, each nearly as long as the slides are apart (exactly so with an infinitely long rod, when the motion is harmonic at twice the shaft’s speed).']
    };
  };
  S[348].params = [
    { key: 'd', label: 'Slides apart on the rod', min: 10, max: 30, step: 0.5, value: 23, unit: 'mm' },
    { key: 'L', label: 'Upper slide to the rod’s guided end', min: 30, max: 90, step: 1, value: 50, unit: 'mm' },
    { key: 'Rd', label: 'Disk A, radius', min: 20, max: 45, step: 0.5, value: 32, unit: 'mm' }
  ];
  S[348].feasible = p => p.Rd < p.d + 7 ? 'The disk is too small for slots that long.' : p.L < 1.6 * p.d ? 'The rod is too short beyond the slides: it would lean too far.' : null;
  S[348].note = 'Brown’s rod runs off the figure; its end is shown kept to a vertical guide by a cross-head, which is what makes the rod go up and down (it leans a little to either side as it does).';
})();
