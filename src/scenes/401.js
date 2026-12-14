/* No. 401: Brownell's crank-motion against dead centres: the wrist is on a slide A that the treadle's pull carries forward past the centre; the spring B then puts it back against its stops. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the wheel (turning anticlockwise, his arrow), on its face the slotted slide A carrying the wrist, held on two
     pins through its slots, the spring B by the hub; the rod from the wrist down to the treadle, which is pivoted at its right.
     At the dead centre the rod's line passes through the shaft and the treadle's pull can give no turn. Here the slide moves
     along the wheel's face square to the crank: as the wrist comes up to the dead centre the pull (the rod leans that way) carries
     the slide and wrist forward, so the wrist is past the centre while the rod still pulls; the spring then returns the slide to
     its stops for the rest of the turn. The slide's travel is shown as a smooth law about the dead centre (its exact timing depends
     on the treadle force and the spring); everything else follows exactly from it. */
  S[401] = m => {
    const { r, sm, L } = m.params, Rw = 22, T = [-28, -44], a = 22;           // wheel radius; treadle pivot (its left end) and its arm to the rod's joint
    const W0 = (th, sg) => [-sg * Math.cos(th) - r * Math.sin(th), -sg * Math.sin(th) + r * Math.cos(th)];   // wrist: local (-sg, r) on the wheel turned th
    const J0 = (th, sg) => { const p = K.cc(W0(th, sg), L, T, a, 1), q = K.cc(W0(th, sg), L, T, a, -1); return p[0] > q[0] ? p : q; };
    // the dead centre (the pulling one, wrist above): rod's line through the shaft, with the slide at its stops
    const dcf = th => { const w = W0(th, 0), j = J0(th, 0); return (w[0] - j[0]) * (0 - j[1]) - (w[1] - j[1]) * (0 - j[0]); };
    let thDC = 0; { let lo = -1, hi = 1; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (dcf(lo) * dcf(mid) <= 0) hi = mid; else lo = mid; } thDC = (lo + hi) / 2; }
    const sig = th => { const u = K.wrap(th - thDC); return u < -0.5 || u > 1.1 ? 0 : u < 0 ? sm * K.smooth((u + 0.5) / 0.42) : sm * (1 - K.smooth((u - 0.25) / 0.85)); };
    const th = t => t, Wr = t => W0(th(t), sig(th(t))), J = t => J0(th(t), sig(th(t)));
    const arm = t => { const w = Wr(t), j = J(t); return (w[0] * (j[1] - w[1]) - w[1] * (j[0] - w[0])) / L; };   // the pull's moment arm about the shaft (+: anticlockwise)
    m.baseSpeed = 1.0;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'wheel';
    m.draw(wheel, R => { R.circle(0, 0, Rw, 'iron', 1.2); R.circle(0, 0, Rw - 3.5, 'paper', 0.8); R.circle(0, 0, 4, 'iron', 1); R.circle(0, 0, 1.5, 'paper', 0.8);
      R.rect(-11, r - 2.8, 22, 5.6, 'iron', 0.9);                                // the guide for the slide
      for (const x of [-5.5, 5.5]) R.circle(x, r, 0.8, 'steel', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const slide = m.kin(0, 0, 0, 2); slide.label = 'slide A';
    m.draw(slide, R => { R.rect(-9, -2.2, 18, 4.4, 'brass', 1.1); for (const x of [-5.5, 5.5]) { const g = R.g; g.beginPath(); g.moveTo(x - 0.9, -0.9); g.lineTo(x - 0.9 + sm, -0.9); g.arc(x + sm - 0.9 + 0.9, 0, 0.9, -PI / 2, PI / 2); g.lineTo(x - 0.9, 0.9); g.arc(x - 0.9 + 0.0, 0, 0.9, PI / 2, PI * 1.5); g.closePath(); R.fillStroke('paper', 0.7); } R.circle(0, 0, 1.6, 'steel', 1); });
    m.script(slide, t => { const w = Wr(t); return { x: w[0], y: w[1], a: th(t) }; });
    const rod = m.kin(0, 0, 0, 3); rod.label = 'rod';
    m.draw(rod, R => R.link(L, 1.8, 'wood', [0, L], null, []));
    m.script(rod, t => { const w = Wr(t), j = J(t); return { x: w[0], y: w[1], a: Math.atan2(j[1] - w[1], j[0] - w[0]) }; });
    const tr = m.kin(T[0], T[1], 0, 3); tr.label = 'treadle';
    m.draw(tr, R => { R.poly([[-2, -1.2], [-2, 1.2], [a + 7, 1], [a + 7, -1]], 'wood', 1.1); R.rect(a + 1, 1, 6, 1.2, 'wood', 0.8); R.circle(0, 0, 1.3, 'paper', 0.9); R.circle(a, 0, 1, 'paper', 0.8); });
    m.script(tr, t => { const j = J(t); return { x: T[0], y: T[1], a: Math.atan2(j[1] - T[1], j[0] - T[0]) }; });
    m.addPin(tr, m.ground, T[0], T[1]);
    m.drawUnder(R => { R.ground(-36, T[1] - 16, 44, T[1] - 16); R.poly([[T[0] - 2, T[1]], [T[0] + 2, T[1]], [T[0] + 4, T[1] - 16], [T[0] - 4, T[1] - 16]], 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), a2 = th(t), s = sig(a2);
      // the spring B: from the hub to the slide's back end, pressing it back to its stops
      const c = Math.cos(a2), sn = Math.sin(a2), P = q => [q[0] * c - q[1] * sn, q[0] * sn + q[1] * c];
      const e = [9 - s + 0.2, r - 0.5], pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push(P([4 * Math.cos(-0.3 + u * 0.9) + (e[0] - 4 * Math.cos(0.6)) * u * u, 4 * Math.sin(-0.3 + u * 0.9) * (1 - u) + e[1] * u * u])); }
      R.polyline(pts, 'ink', 1.6); R.polyline(pts, 'steel', 0.7);
      R.dash(0, 0, 0, Rw + 6); R.text('A', P([-9, r + 4.5])[0], P([-9, r + 4.5])[1], { size: 11 }); R.text('B', P([3, r - 7])[0], P([3, r - 7])[1], { size: 11 });
      R.arrowArc(0, 0, Rw + 3, PI * 0.35, PI * 0.65);
      if (s > 0.02) R.text('slide carried forward past the centre', 0, Rw + 9, { size: 9 }); });
    // ---- what must hold
    m.touch('the rod keeps its length (wrist to treadle)', mm => { const w = Wr(mm.phase()), j = J(mm.phase()); return Math.hypot(j[0] - w[0], j[1] - w[1]) - L; }, 1e-9);
    m.touch('the treadle’s end keeps to its arc', mm => { const j = J(mm.phase()); return Math.hypot(j[0] - T[0], j[1] - T[1]) - a; }, 1e-9);
    m.touch('the slide stays within its slots (between its stops and the slots’ ends)', mm => { const s = sig(th(mm.phase())); return Math.max(0, -s, s - sm); }, 1e-9);
    m.touch('at the dead centre the slide has the wrist past the centre: the pull still turns the wheel forward', () => Math.max(0, 0.5 * sm - arm(thDC)), 1e-9);
    m.touch('away from the dead centre the slide is back on its stops', mm => { const u = K.wrap(th(mm.phase()) - thDC); return u > 1.2 || u < -0.6 ? sig(th(mm.phase())) : 0; }, 1e-9);
    m.measure('Pull’s moment arm at the dead centre', () => arm(thDC).toFixed(2) + ' mm (0 without the slide)');
    m.setView(-36, T[1] - 18, 32, Rw + 12);
    const foot = t => { const j = J(t); return T[1] + (a + 4) * Math.sin(Math.atan2(j[1] - T[1], j[0] - T[0])); };   // the middle of the foot plate
    m.analysis = {
      input: { label: 'Wheel', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Moment arm of the rod’s pull', force: false /* a length, not a load */, unit: 'mm', fn: mm => arm(mm.phase()) },
        { label: 'Foot on the treadle (height)', unit: 'mm', fn: mm => foot(mm.phase()), reverse: true, effort: { value: 300, label: 'Foot on the treadle' }, driven: mm => foot(mm.phase() + 1e-4) < foot(mm.phase() - 1e-4) },
        { label: 'Slide A, forward', force: false /* moved by the pull and put back by the spring B: it stores and returns work, it is not the drive */, unit: 'mm', fn: mm => sig(th(mm.phase())) }],
      keys: ['travel'],
      notes: ['Without the slide the moment arm of the rod’s pull falls to nothing at the dead centre; with the wrist carried ' + sm.toFixed(1) + ' mm forward it is about that much there, so a press on the treadle can start the wheel from rest.', 'The foot presses on the down stroke only, so the force block for the foot counts the down strokes alone: it takes the foot’s force on the plate and gives the torque on the wheel (ideal, the spring’s small store and return of work on the slide left out). The foot itself still stops at the top and bottom of its stroke, so those are dead points of the foot; what the slide does is keep the wheel from ever resting with the rod’s line through the shaft, so a press can always start it.']
    };
  };
  S[401].feasible = p => { const d = Math.hypot(28, 44); return p.r + d > p.L + 22 || p.r + p.L > d + 22 ? 'The treadle cannot follow the crank round.' : null; };
  S[401].note = 'Brown does not say which end of the treadle is pivoted; it is drawn pivoted at its left end so that pressing it pulls the rod down, with the rod leaning back so that its pull carries the slide forward. The slide\u2019s travel is shown as a smooth law about the top dead centre, its exact timing depending on the treadle force and the spring.';
  S[401].params = [
    { key: 'r', label: 'Crank radius (wrist at its stops)', min: 7, max: 15, step: 0.5, value: 11, unit: 'mm' },
    { key: 'sm', label: 'Slide’s travel', min: 1, max: 5, step: 0.25, value: 3, unit: 'mm' },
    { key: 'L', label: 'Rod length', min: 40, max: 50, step: 1, value: 44, unit: 'mm' }
  ];
})();
