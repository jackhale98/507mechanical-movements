/* No. 232: vibrating the arm B: lifting it first raises the pawl C out of the teeth and carries it back over the wheel; lowering it drops C between two teeth and draws the wheel with it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, cc, pointIn } = K;

  /* Brown's figure: a spur wheel; on its arbor, loose, an upright plate A carrying at its top the pivot of the curved pawl C, which reaches
     round over the teeth and hooks down between two of them; the hand lever B, also on the arbor, is joined to C by a short upright link.
     As a four-bar (seen from A): B's arm, the link and C's tail. Lifting B first turns C up about its pivot on A until it stands clear of the
     teeth (A stays, held by its friction); then, C being at the top of its travel, B carries A and C back over the wheel. Lowering B first
     drops C into the space now below its hook, then draws A, C and the wheel round together. The swing of B is set so that A goes back
     exactly one tooth each stroke, so C always drops into a space; the wheel stands (held by its load) while C goes back. */
  const leverPawl = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), z = q.z ?? 22, nStep = q.step ?? 1, Rt = q.Rt ?? 24, Rr = q.Rr ?? 20.4, pitch = TAU / z, tw = pitch * 0.46; // square teeth, tw wide (angle)
    const rB = q.rB ?? 8.3, Pc = [0.5, 27.6], Lb0 = [rB, 0], Lc0 = [8.4, 27.4], lk = Math.hypot(Lc0[0] - Lb0[0], Lc0[1] - Lb0[1]), rC = Math.hypot(Lc0[0] - Pc[0], Lc0[1] - Pc[1]);
    // in A's frame: C's turn about Pc for B's angle d relative to A (four-bar O - Lb - Lc - Pc)
    const gam0 = Math.atan2(Lc0[1] - Pc[1], Lc0[0] - Pc[0]);
    const Lc = d => cc([rB * Math.cos(d), rB * Math.sin(d)], lk, Pc, rC, -1);
    const gam = d => { const q = Lc(d); return Math.atan2(q[1] - Pc[1], q[0] - Pc[0]) - gam0; };
    // the hook's tip (A's frame, engaged): between radii 21.2 and 25, angles aT - a1 .. aT + a2
    const aT = 45 * PI / 180, a1 = 0.122 * pitch, a2 = 0.26 * pitch, rot = (p, c, a) => { const dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)]; };
    const P = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
    const tip = [P(21.2, aT - a1), P(25.4, aT - a1), P(25.6, aT + a2), P(21.2, aT + a2)];
    const cBody = [P(26.4, 1.66), P(29.2, 1.66)]; for (let i = 0; i <= 16; i++) cBody.push(P(29.2, 1.66 - (1.66 - aT + 0.16) * i / 16));
    cBody.push(P(25.4, aT - a1 - 0.02), ...tip.slice(0, 1).concat([P(21.2, aT + a2)]), P(25.2, aT + a2 + 0.06)); for (let i = 0; i <= 14; i++) cBody.push(P(26.4, aT + a2 + 0.16 + (1.66 - aT - a2 - 0.16) * i / 14));
    // raised: C turned until the tip's lowest corner is clear of the tooth tips
    const tipR = d => Math.min(...tip.map(q => Math.hypot(...rot(q, Pc, gam(d)))));
    let dr = 0; while (tipR(dr) < Rt + 0.9) dr += 0.002; const de = 0;
    const Dd = dr - de, Sw = nStep * pitch + Dd; // B's swing: the teeth of travel plus the lost motion
    // the wheel when C is home: the tooth just clockwise of the hook has its anticlockwise face on the tip's clockwise face
    const wRel = aT - a1 - tw / 2;
    const bLo = o.bLo ?? -0.18, bHi = bLo + Sw;
    const st = t => { const n = Math.floor(t / TAU), u = t - n * TAU, b = bLo + Sw * (1 - Math.cos(u)) / 2, aS = bLo - de, aTop = bHi - dr;
      let a, Wd = 0; // A's angle, and how far the wheel has been drawn round in this cycle
      if (u < PI) a = b - aS < dr ? aS : b - dr; else { a = b - aTop > de ? aTop : b - de; Wd = Math.min(0, a - aTop); }
      return { b, a, d: b - a, W: aS + wRel - n * nStep * pitch + Wd, n }; };
    m.baseSpeed = o.speed ?? 0.9;
    // wheel
    const wo = []; for (let k = 0; k < z; k++) { const c = k * pitch; wo.push(P(Rr, c - pitch / 2), P(Rr, c - tw / 2 - 0.0), P(Rt, c - tw / 2), P(Rt, c + tw / 2), P(Rr, c + tw / 2)); }
    const wh = m.kin(0, 0, 0, 0); wh.label = 'wheel';
    m.draw(wh, R => { R.poly(wo, 'iron', 1.2); R.circle(0, 0, 3.2, 'iron', 1); R.line(3.2, 0, 10, 0, 1.6); });
    m.script(wh, t => ({ x: 0, y: 0, a: st(t).W }));
    // A: the upright plate with its lobe
    const Apts = [[-3.2, -1.5], [-3.6, 20], [-2.6, 28.4], [0.5, 30.4], [3.0, 28.6], [2.6, 8.4], [6, 7.6], [10.4, 6.4], [11.8, 2], [11.4, -4.2], [7, -5.6], [-1.5, -5.3]];
    const A = m.kin(0, 0, 0, 2); A.label = 'plate A';
    m.draw(A, R => { R.poly(Apts, 'steel', 1.2); R.circle(9, 4.2, 0.6, 'paper', 0.7); R.circle(9, -3.2, 0.6, 'paper', 0.7); });
    m.script(A, t => ({ x: 0, y: 0, a: st(t).a - PI / 2 + PI / 2 }));
    // C, the link and B are drawn from the state
    m.drawOver(R => { const s = st(m.phase()), g = R.g, ca = Math.cos(s.a), sa = Math.sin(s.a), toW = q => [q[0] * ca - q[1] * sa, q[0] * sa + q[1] * ca];
      const gC = gam(s.d), Cw = cBody.map(q => toW(rot(q, Pc, gC))); R.poly(Cw, 'brass', 1.2);
      const lb = toW([rB * Math.cos(s.d), rB * Math.sin(s.d)]), lc = toW(Lc(s.d)), pc = toW(Pc);
      g.save(); g.translate(0, 0); g.rotate(s.b); R.link(26, 3.4, 'iron', [0], null, []); g.restore(); R.text('B', 24 * Math.cos(s.b) - 2.4 * Math.sin(s.b), 24 * Math.sin(s.b) + 2.4 * Math.cos(s.b), { size: 10 });
      g.save(); g.translate(lb[0], lb[1]); g.rotate(Math.atan2(lc[1] - lb[1], lc[0] - lb[0])); R.link(lk, 1.8, 'steel', [], null, []); g.restore();
      for (const q of [lb, lc, pc]) { g.save(); g.translate(q[0], q[1]); R.pinDot(0); g.restore(); }
      R.pinAt(0, 0); const ap = toW([-1.2, 16]); R.text('A', ap[0], ap[1], { size: 10 }); const cp = toW(P(27.8, 0.95)); R.text('C', cp[0], cp[1] - 0.3, { size: 9 }); });
    // checks
    const wheelPts = s => wo.map(q => rot(q, [0, 0], s.W));
    const tipW = s => tip.map(q => rot(rot(q, Pc, gam(s.d)), [0, 0], s.a));
    m.touch('the hook never cuts into the teeth', mm => { const s = st(mm.phase()), wp = wheelPts(s), tp = tipW(s); let pen = 0;
      for (const q of tp) if (pointIn(wp, q[0], q[1]) && Math.hypot(q[0], q[1]) > Rr) { let best = 1e9; for (let i = 0; i < wp.length; i++) { const a = wp[i], b = wp[(i + 1) % wp.length], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2)); best = Math.min(best, Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy)); } pen = Math.max(pen, best); }
      return pen; }, 0.05);
    m.touch('while the wheel moves, the hook bears on the face of a tooth', mm => { const t = mm.phase(), s = st(t); if (Math.abs(st(t + 1e-6).W - st(t - 1e-6).W) < 1e-12) return 0;
      const q = tipW(s)[0], qa = Math.atan2(q[1], q[0]), face = mod(qa - s.W - tw / 2 + pitch / 2, pitch) - pitch / 2; return Math.abs(face) * Math.hypot(q[0], q[1]); }, 1e-6);
    m.touch('raised, the hook clears the tooth tips while it goes back', mm => { const s = st(mm.phase()); if (Math.abs(s.d - dr) > 1e-9) return 0; return Math.max(0, Rt + 0.5 - Math.min(...tipW(s).map(q => Math.hypot(q[0], q[1])))); }, 1e-9);
    m.touch('the wheel only goes clockwise, ' + nStep + ' tooth' + (nStep > 1 ? ' spaces' : '') + ' for each stroke of B', mm => { const t = mm.phase(), s = st(t), s2 = st(t + 0.01), sN = st(t + TAU); return Math.max(0, s2.W - s.W) + Math.abs(sN.W - s.W + nStep * pitch); }, 1e-9);
    m.touch('the wheel is drawn round only as B is lowered', mm => { const t = mm.phase(), s = st(t), s2 = st(t + 0.01); return s2.W < s.W - 1e-9 && s2.b > s.b ? 1 : 0; }, 0);
    m.measure('Pawl C', () => { const s = st(m.phase()), u = mod(m.phase(), TAU); return u < PI ? (s.d < dr - 1e-9 ? 'rising out of the teeth' : 'carried back over the teeth') : (s.d > de + 1e-9 ? 'dropping between two teeth' : 'drawing the wheel round'); });
    m.analysis = {
      input: { label: 'Arm B', unit: '°', fn: () => st(m.phase()).b * 180 / PI }, // B's own angle (not the phase), so the force block reads B's torque in, the wheel's out
      outputs: [{ label: 'Wheel', unit: '°', fn: () => st(m.phase()).W * 180 / PI }, { force: false /* no force block: B is the input itself */, label: 'Arm B', unit: '°', fn: () => st(m.phase()).b * 180 / PI }, { force: false /* no force block: A only carries the pawl */, label: 'Plate A', unit: '°', fn: () => st(m.phase()).a * 180 / PI }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Swing of B', unit: '°', reduce: 'value', fn: () => Sw * 180 / PI, digits: 1 }, { label: 'Lost motion (C lifting or dropping)', unit: '°', reduce: 'value', fn: () => Dd * 180 / PI, digits: 1 }]
    };
    m.setView(-27, -27, 30, 32);
  };
  S[232] = leverPawl();
  S[232].params = [
    { key: 'z', label: 'Teeth on the wheel', min: 14, max: 30, step: 1, value: 22, unit: '' },
    { key: 'step', label: 'Teeth moved each stroke', min: 1, max: 3, step: 1, value: 1, unit: '' },
    { key: 'rB', label: 'Link on B, from the centre', min: 5, max: 12, step: 0.1, value: 8.3, unit: 'mm' }
  ];
})();
