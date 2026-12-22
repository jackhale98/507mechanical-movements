/* No. 221: an elliptical spur wheel C turning about D drives a pinion B carried on an arm that swings about A; a wheel on B's arbor turns
   wheel A with an irregular motion. A pin on the arm, concentric with B, runs in an elliptical groove g h that keeps the teeth at depth. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, wrap } = K;

  /* Brown's figure: wheel A (upper left) on a fixed centre; an arm from A's centre carries, at its other end, the pinion B and, fast with it,
     a larger wheel that gears with A; below, the elliptical wheel C turns on the centre D (set off from the ellipse's middle along its long
     axis), and a plate behind it carries the groove g h, of the same elliptical form, in which a pin concentric with B runs.
     Exact here: B's centre lies on the curve parallel to C's pitch ellipse at B's pitch radius (the groove's middle line) and at the arm's
     length from A; B rolls on C without slip (its turning in C's frame is the pitch-curve tangent's turning plus arc / rB), and the wheel on
     B's arbor gears with A, whose centre is fixed, so A's angle follows from B's and the arm's. C's teeth are spaced equally along its
     pitch ellipse (36 of them), and B's teeth are phased to fall between them. */
  const ellipticIdler = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), ea = q.a ?? 22, eb = q.b ?? 16, ex = -(q.off ?? 6.6), NC = q.zC ?? 36, zB = q.zB ?? 12;
    const zA = o.zA ?? 24, zW = o.zW ?? 22;
    const D = [0, 0], aA = (o.angA ?? 143) * PI / 180;
    // C's pitch ellipse, in C's frame (D at the origin), by arc length
    const NS = 4096, tab = [], E = t => [ex + ea * Math.cos(t), eb * Math.sin(t)];
    let per = 0; for (let i = 0; i <= NS; i++) { const t = i / NS * TAU; if (i) { const p = E(t), q = E((i - 1) / NS * TAU); per += Math.hypot(p[0] - q[0], p[1] - q[1]); } tab.push(per); }
    const pitch = per / NC, mC = pitch / PI, rB = zB * pitch / TAU;
    const dA = q.dA ?? ea - ex + rB + 12, A = [D[0] + dA * Math.cos(aA), D[1] + dA * Math.sin(aA)]; // A stands clear of C's far end
    // the arm must be long enough to bring B to C's lowest side: A's and B's wheels are made larger where C's throw needs it
    let near = Infinity; for (let i = 0; i < 180; i++) { const t = i / 180 * TAU, e = E(t), l = Math.hypot(eb * Math.cos(t), ea * Math.sin(t)); near = Math.min(near, Math.hypot(e[0] + rB * eb * Math.cos(t) / l, e[1] + rB * ea * Math.sin(t) / l)); }
    const mAW = Math.max(o.mAW ?? 1.5, 1.1 * (dA - near) * 2 / (zA + zW)), rA = mAW * zA / 2, rW = mAW * zW / 2, L = rA + rW;
    const tOf = s => { s = mod(s, per); let lo = 0, hi = NS; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (tab[mid] <= s) lo = mid; else hi = mid; } return (lo + (s - tab[lo]) / (tab[hi] - tab[lo])) / NS * TAU; };
    const sOf = t => { const u = mod(t, TAU) / TAU * NS, i = Math.min(NS - 1, Math.floor(u)); return tab[i] + (tab[i + 1] - tab[i]) * (u - i); };
    const tau = t => Math.atan2(eb * Math.cos(t), -ea * Math.sin(t)); // tangent direction (anticlockwise)
    const nrm = t => { const a = tau(t) - PI / 2; return [Math.cos(a), Math.sin(a)]; }; // outward normal: right of the direction of travel
    const Q = t => { const e = E(t), n = nrm(t); return [e[0] + rB * n[0], e[1] + rB * n[1]]; }; // B's centre (the groove's middle line)
    // teeth of C: centres at s = k pitch, a gear-like profile laid along the curve
    const U = [-0.5, -0.305, -0.25, -0.155, 0.155, 0.25, 0.305], H = [-1.25, -1.25, 0, 1, 1, 0, -1.25];
    const cPts = []; for (let k = 0; k < NC; k++) for (let j = 0; j < 7; j++) { const t = tOf((k + U[j]) * pitch), e = E(t), n = nrm(t); cPts.push([e[0] + H[j] * mC * n[0], e[1] + H[j] * mC * n[1]]); }
    const offPts = (d) => { const o2 = []; for (let i = 0; i < 200; i++) { const t = i / 200 * TAU, e = E(t), n = nrm(t); o2.push([e[0] + d * n[0], e[1] + d * n[1]]); } return o2; };
    const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    // pose at C's angle phi: B's parameter t on the groove, chosen on the side of the line A-D away from C's middle (as Brown draws it)
    const side = o.side ?? 1;
    const solveFull = phi => { const Al = rot([A[0] - D[0], A[1] - D[1]], -phi), f = t => { const q = Q(t); return Math.hypot(q[0] - Al[0], q[1] - Al[1]) - L; };
      let best = null; const N = 360; let f0 = f(0);
      for (let i = 1; i <= N; i++) { const t1 = i / N * TAU, f1 = f(t1); if (f0 * f1 <= 0) { let lo = (i - 1) / N * TAU, hi = t1, flo = f0; for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2, fm = f(mid); if (fm * flo <= 0) hi = mid; else { lo = mid; flo = fm; } }
          const t = (lo + hi) / 2, q = Q(t), cr = (0 - Al[0]) * (q[1] - Al[1]) - (0 - Al[1]) * (q[0] - Al[0]); if (Math.sign(cr) === side) best = t; } f0 = f1; }
      return best; };
    // B's parameter counted on through C's turns (the contact stays on one side of D, so t + phi stays within a half turn of its start)
    const c0 = solveFull(0), tU = (t, phi) => -phi + c0 + wrap(t + phi - c0);
    // a table of the solution round one turn, then each pose found from the table by Newton's method (falls back to the full search)
    const NT = 120, tTab = []; for (let i = 0; i <= NT; i++) { const ph = i / NT * TAU, t = solveFull(ph); tTab.push(t === null ? NaN : tU(t, ph) + ph); }
    const solve = phi => { const c = Math.floor(phi / TAU), f0 = phi - c * TAU, u = f0 / TAU * NT, i = Math.min(NT - 1, Math.floor(u)), g = tTab[i] + (tTab[i + 1] - tTab[i]) * (u - i) - f0;
      if (!isFinite(g)) return solveFull(phi);
      const Al = rot([A[0] - D[0], A[1] - D[1]], -phi), fn = t => { const q2 = Q(t); return Math.hypot(q2[0] - Al[0], q2[1] - Al[1]) - L; };
      let t = g; for (let k = 0; k < 8; k++) { const v = fn(t), dv = (fn(t + 1e-6) - fn(t - 1e-6)) / 2e-6; if (!dv) break; const dt = v / dv; t -= dt; if (Math.abs(dt) < 1e-13) break; }
      return Math.abs(fn(t)) < 1e-9 && Math.abs(wrap(t - g)) < 0.2 ? t : solveFull(phi); };
    const tauU = t => t + wrap(tau(t) - t - PI / 2) + PI / 2, sU = t => sOf(mod(t, TAU)) + per * Math.floor(t / TAU);
    const pose = phi => { const t = tU(solve(phi), phi), q = rot(Q(t), phi), s = sU(t), Bc = [D[0] + q[0], D[1] + q[1]];
      const thB = phi + tauU(t) + s / rB + PI / 2 - PI / zB; // rolling: B's angle in C's frame (tangent's turning + arc / rB), plus C's turning
      const lam = Math.atan2(Bc[1] - A[1], Bc[0] - A[0]);
      const thW = thB; // the larger wheel is fast on B's arbor
      const thA = lam - (PI - zW * (lam + PI - thW)) / zA; // mesh() in mech.js, solved for A
      return { t, Bc, thB, lam, thA, s }; };
    m.baseSpeed = o.speed ?? 0.5;
    const cache = { ph: NaN }; const P = ph => { if (ph !== cache.ph) { cache.ph = ph; cache.v = pose(ph); } return cache.v; };
    // C and its grooved plate
    const gIn = offPts(rB - 1.3), gOut = offPts(rB + 1.3), plate = offPts(rB + 3.2);
    const cC = m.kin(D[0], D[1], 0, 0); cC.label = 'elliptical wheel C';
    m.draw(cC, R => { const g = R.g; R.poly(plate, 'iron', 0.9); g.save(); g.setLineDash([R.lw(4), R.lw(2.5)]); R.polyline(gIn, 'ink', 0.9, true); R.polyline(gOut, 'ink', 0.9, true); g.restore();
      R.poly(cPts, 'brass', 1.1); R.circle(0, 0, 2.6, 'iron', 1); R.circle(0, 0, 1, 'paper', 0.8); });
    m.script(cC, ph => ({ x: D[0], y: D[1], a: ph }));
    const gA = m.kin(A[0], A[1], 0, 1); gA.label = 'wheel A';
    const oA = window.MechKit.gearOutline(zA, rA, mAW, false), oW = window.MechKit.gearOutline(zW, rW, mAW, false), oB = window.MechKit.gearOutline(zB, rB, mC, false);
    m.draw(gA, R => R.gearBody(oA, rA, mAW, 'brass', 'solid', 1.5));
    m.script(gA, ph => ({ x: A[0], y: A[1], a: P(ph).thA }));
    m.addPin(gA, m.ground, A[0], A[1]);
    const arm = m.kin(A[0], A[1], 0, 3); arm.label = 'arm';
    m.draw(arm, R => R.link(L, 2.4, 'steel', [0, L], null, []));
    m.script(arm, ph => ({ x: A[0], y: A[1], a: P(ph).lam }));
    const wB = m.kin(0, 0, 0, 2); wB.label = 'pinion B';
    m.draw(wB, R => { const g = R.g; g.save(); g.globalAlpha = 0.85; R.gearBody(oW, rW, mAW, 'steel', 'solid', 1.2); g.restore(); R.poly(oB, 'brass', 1.1); R.circle(0, 0, 1.3, 'iron', 0.8); });
    m.script(wB, ph => { const p = P(ph); return { x: p.Bc[0], y: p.Bc[1], a: p.thB }; });
    m.drawOver(R => { R.pinAt(D[0], D[1]); R.text('C', D[0] + ex * 0.5, D[1] - eb * 0.45, { size: 11 });
      const p = P(m.phase()); R.text('A', A[0], A[1] + rA * 0.45, { size: 11 }); R.text('B', p.Bc[0], p.Bc[1] + (rB + rW) / 2, { size: 11 });
      for (const [s, t] of [['g', PI / 2], ['h', -PI / 2]]) { const e = E(t), n = nrm(t), w = rot([e[0] + (rB + 5.6) * n[0], e[1] + (rB + 5.6) * n[1]], m.phase()); R.text(s, D[0] + w[0], D[1] + w[1], { size: 10 }); } R.text('D', D[0] + 3.2, D[1] + 3.2, { size: 10 }); });
    // checks
    m.touch('B\'s centre stays on the groove line, rB from C\'s pitch ellipse', mm => { const p = P(mm.phase()), q = rot([p.Bc[0] - D[0], p.Bc[1] - D[1]], -mm.phase()), e = E(p.t); return Math.abs(Math.hypot(q[0] - e[0], q[1] - e[1]) - rB); }, 1e-6);
    m.touch('the arm reaches B all round (A to B stays rA + rW)', mm => { const p = P(mm.phase()); return Math.abs(Math.hypot(p.Bc[0] - A[0], p.Bc[1] - A[1]) - L); }, 1e-6);
    m.touch('B rolls on C: its teeth fall between C\'s at the contact', mm => { const p = P(mm.phase()), n = nrm(p.t), dir = Math.atan2(-n[1], -n[0]) + mm.phase();
      return Math.abs(wrap(dir - p.thB - (PI / zB - p.s / rB))); }, 1e-6); // C has a tooth centre where s / pitch is whole: B shows a gap there
    m.touch('the pose moves smoothly (no change of branch)', mm => { const a = P(mm.phase()).Bc, b = pose(mm.phase() + 1e-3).Bc; return Math.max(0, Math.hypot(a[0] - b[0], a[1] - b[1]) - 0.2); }, 1e-6);
    const ratioA = ph => { const h = 1e-4; return (pose(ph + h).thA - pose(ph - h).thA) / (2 * h); }, mean = NC / zB * zW / zA;
    m.touch('A turns the same way as C (C to B reverses, B\'s wheel to A reverses again)', mm => Math.max(0, -ratioA(mm.phase())), 1e-9);
    m.touch('A makes ' + mean.toFixed(3) + ' turns for each turn of C', mm => { const ph = mm.phase(); return Math.abs(pose(ph + TAU).thA - pose(ph).thA - mean * TAU); }, 1e-6);
    m.measure('Speed of A / speed of C', () => ratioA(m.phase()).toFixed(2));
    m.analysis = {
      input: { label: 'Elliptical wheel C', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Wheel A', unit: '°', fn: () => P(m.phase()).thA * 180 / PI }, { force: false /* no force block: the arm only carries B to keep it in mesh: not loaded */, label: 'Arm', unit: '°', fn: () => P(m.phase()).lam * 180 / PI }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Mean turns of A per turn of C', unit: '', reduce: 'value', fn: () => mean, digits: 3 }]
    };
    let x1 = 0, y1 = A[1] + rA; for (let i = 0; i < 60; i++) { const b = P(i / 60 * TAU).Bc; x1 = Math.max(x1, b[0] + rW); y1 = Math.max(y1, b[1] + rW); }
    const rm = ea + Math.abs(ex) + rB + 6; m.setView(A[0] - rA - 4, -rm, Math.max(rm, x1 + 4), y1 + mAW + 3);
  };
  S[221] = ellipticIdler();
  S[221].params = [
    { key: 'a', label: 'Elliptical wheel, half the long axis', min: 12, max: 34, step: 0.5, value: 22, unit: 'mm' },
    { key: 'b', label: 'Elliptical wheel, half the short axis', min: 8, max: 34, step: 0.5, value: 16, unit: 'mm' },
    { key: 'off', label: 'Centre D, off the middle along the long axis', min: 0, max: 14, step: 0.5, value: 6.6, unit: 'mm' },
    { key: 'zB', label: 'Teeth, pinion B', min: 8, max: 18, step: 1, value: 12, unit: '' }
  ];
  S[221].feasible = p => { if (p.b > p.a) return 'The short axis is longer than the long one: swap them.';
    if (p.off > 0.75 * p.a) return 'Centre D is set so far out that it lies near the end of the wheel; keep it within about three quarters of the half axis.';
    const rc = p.b * p.b / p.a; // the pitch ellipse's tightest bend (radius of curvature at the ends of the long axis)
    if (rc < 1.25 * (p.zB * 2 * Math.PI * p.b / 36 / (2 * Math.PI)) * 0.9 && rc < 6) return 'The ends of the ellipse bend more tightly than the pinion can roll round: make the wheel rounder or the pinion smaller.';
    return null; };
})();
