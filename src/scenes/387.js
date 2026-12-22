/* No. 387: self-adjusting step-ladder for wharves with a rise and fall of tide: the steps stay level whatever the ladder's slope. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  /* Brown's figure, at high and low water: the string-pieces (lower bars) are pivoted to the wharf and their outer ends rest on a float
     in the water; the hand-rail bars are pivoted to the wharf directly above, are as long, and are joined to the string-pieces at the
     outer end by an upright post, so each rail stays exactly over its string-piece (a parallelogram). Each step is pivoted along one
     edge in the string-pieces; its other edge hangs by a rod from the rail, from the point straight above the step's pivot. Step, rod
     and the upright between the two bars make a triangle of fixed sides with one side always upright: so the step keeps its angle
     (level) as the ladder rises and falls with the tide. The tide here rises and falls continuously. */
  S[387] = m => {
    const { hgt, Lb, range } = m.params, A = [32, 8], Bp = [A[0], A[1] + hgt], n = 7, ws = 4.5, lr = Math.hypot(ws, hgt), Tc = 12;
    m.baseSpeed = 1;
    const water = t => -2 - range * (0.5 - 0.5 * Math.cos(TAU * t / Tc));
    const beta = t => PI - Math.asin((water(t) + 2.5 - A[1]) / Lb);              // the string-piece's angle (pointing out over the water)
    const along = (t, s) => { const b = beta(t); return [A[0] + s * Math.cos(b), A[1] + s * Math.sin(b)]; };
    const stepAt = (t, k) => { const s = Lb * (k + 0.7) / (n + 0.6), P = along(t, s), Pr = [P[0], P[1] + hgt];
      const Q = K.cc(Pr, lr, P, ws, 1); return { P, Pr, Q }; };                      // the step's free edge: on the rod (from the rail) and a step's width from its pivot
    m.drawUnder(R => { const t = m.phase(), wy = water(t), g = R.g;
      R.rect(-50, -34, 100, wy + 34, 'water', 0); R.line(-50, wy, A[0] - 2, wy, 0.8);
      R.poly([[A[0], A[1] - 3], [52, A[1] - 3], [52, -34], [A[0] + 2, -34]], 'paper', 1.2); R.hatchPoly([[A[0], A[1] - 3], [52, A[1] - 3], [52, -34], [A[0] + 2, -34]], 1.6);
      R.rect(A[0] - 1.2, A[1] - 3, 2.4, hgt + 8, 'wood', 1); R.circle(A[0], Bp[1] + 6, 1.6, 'wood', 1);
      const E = along(t, Lb); R.poly([[E[0] - 7, wy + 0.6], [E[0] + 7, wy + 0.6], [E[0] + 5, wy - 2.5], [E[0] - 5, wy - 2.5]], 'wood', 1.1); });
    m.drawOver(R => { const t = m.phase(), E = along(t, Lb), Er = [E[0], E[1] + hgt];
      for (let k = 0; k < n; k++) { const q = stepAt(t, k); const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(2)]); R.line(q.Pr[0], q.Pr[1], q.Q[0], q.Q[1], 0.7); g.restore(); R.rect(q.P[0] - 0.2, q.P[1] - 0.6, q.Q[0] - q.P[0] + 0.4, 1.2, 'wood', 0.9); }
      R.line(A[0], A[1], E[0], E[1], 2.6); R.line(Bp[0], Bp[1], Er[0], Er[1], 2.2); R.line(E[0], E[1] - 1, Er[0], Er[1] + 2.5, 2.2); R.circle(Er[0], Er[1] + 3.2, 1.3, 'wood', 1);
      R.pinAt(A[0], A[1]); R.pinAt(Bp[0], Bp[1]); R.circle(E[0], E[1], R.lw(3), 'paper', 1); R.circle(Er[0], Er[1], R.lw(3), 'paper', 1); });
    // ---- what must hold
    m.touch('every step stays level (its free edge as high as its pivot)', mm => { let e = 0; for (let k = 0; k < n; k++) { const q = stepAt(mm.phase(), k); e = Math.max(e, Math.abs(q.Q[1] - q.P[1])); } return e; }, 1e-9);
    m.touch('the rail stays straight above the string-piece (equal bars and an upright post: a parallelogram)', mm => { const t = mm.phase(), E = along(t, Lb), b = beta(t), Er = [Bp[0] + Lb * Math.cos(b), Bp[1] + Lb * Math.sin(b)]; return Math.hypot(Er[0] - E[0], Er[1] - E[1] - hgt); }, 1e-9);
    m.touch('the ladder’s foot rides on the float', mm => { const t = mm.phase(); return along(t, Lb)[1] - (water(t) + 2.5); }, 1e-9);
    m.measure('Slope of the ladder', () => { const a = (PI - beta(m.phase())) * 180 / PI; return Math.abs(a) < 0.05 ? 'level' : Math.abs(a).toFixed(1) + '° ' + (a < 0 ? 'down' : 'up') + ' from the wharf; the steps stay level'; });
    m.analysis = { cycle: Tc, input: { label: 'Tide', unit: 'mm', fn: mm => water(mm.phase()) },
      force: false, // no force block: the tide moves the ladder through its float; the steps only level themselves, and no load is passed
      outputs: [{ label: 'Ladder’s slope', unit: '°', fn: mm => (PI - beta(mm.phase())) * 180 / PI }, { label: 'Tilt of a step', unit: '°', fn: mm => { const q = stepAt(mm.phase(), 3); return Math.atan2(q.Q[1] - q.P[1], q.Q[0] - q.P[0]) * 180 / PI; } },
        { label: 'Ladder’s foot', kind: 'path', unit: 'mm', x: mm => along(mm.phase(), Lb)[0], y: mm => along(mm.phase(), Lb)[1], origin: A, originLabel: 'x, y in mm from the wharf pivot' }],
      keys: ['travel'], notes: ['The steps hang from the rail like a parallel ruler: any slope from level down to the steepest leaves them level.'] };
    m.setView(-30, -34, 52, A[1] + hgt + 10);
  };
  S[387].params = [
    { key: 'hgt', label: 'Rail above the string-piece', min: 8, max: 16, step: 0.5, value: 11, unit: 'mm' },
    { key: 'Lb', label: 'Length of the ladder', min: 40, max: 60, step: 1, value: 52, unit: 'mm' },
    { key: 'range', label: 'Rise and fall of the tide', min: 6, max: 26, step: 1, value: 22, unit: 'mm' }
  ];
  S[387].feasible = p => p.range + 2.5 + 8 > p.Lb * 0.85 ? 'The ladder is too short for so great a fall of tide.' : null;
})();
