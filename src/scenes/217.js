/* No. 217: wool-comb roller motion, the cam: a grooved heart-cam swings an arm whose catch turns the roller's notched wheel back a third, on two thirds, then rests. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  const deg = PI / 180;
  /* Nos. 217 and 218 are two parts of one movement (Brown). The roller's wheel F (218) is fast on the roller-shaft H; an arm turns
     loose on H, with the stud A at its lower end working in the groove of the cam (217, on its own shaft, behind) and the catch G
     jointed to its upper end, its hook lying in a notch of F. Turning the cam: from C to D the groove swings the arm a third of a turn
     back, from D (by B) to e two thirds on; the catch carries F with it, so the roller goes a third back and two thirds forward.
     At e a projection on the back of the cam wheel lifts the catch out of its notch; from e to C the groove swings the arm a third
     back again while the catch slides over F's plain rim, and at C it drops into the next notch. Net: the roller goes on a third of a
     turn each turn of the cam, then rests.
     Here the groove is worked out from that motion: the arm's angle is laid down against the cam's angle (cycloidal swings between
     the stops C, D, e), and the groove is the path of the stud's centre seen from the turning cam. Brown's F shows eight notches,
     but a catch that drops into the next notch after F has gone on a third of a turn, sliding over plain rim on the way, needs
     notches a third of a turn apart: F has three. The cam turns clockwise (Brown's arrow); the roller's forward
     turn is anticlockwise, against the cam, which keeps the groove free of sharp turns; the cam shaft stands above and a little to the right of the
     roller shaft, a place where the groove comes out as one smooth closed curve that does not cross itself. */
  const SEG = [110, 140, 110].map(x => x * deg), A_C = -90 * deg, A_D = -210 * deg, A_E = 30 * deg, QDIR = 75 * deg;
  // the swings: steady speed in the middle, sine blends over the first and last quarter (lower peak speed than a cycloid)
  const trap = u => { const b = 0.25, v = 1 / (1 - b); if (u < b) return v * (u - b / PI * Math.sin(PI * u / b)) / 2; if (u > 1 - b) return 1 - trap(1 - u); return v * (u - b / 2); };
  const cyc = trap;
  // the groove's centre line as seen from the cam, for a layout: is it a simple closed curve, smooth enough for the stud?
  function groovePath(h, l, N = 600) {
    const t1 = SEG[0], t2 = SEG[0] + SEG[1], Q = [h * Math.cos(QDIR), h * Math.sin(QDIR)];
    const alpha = th => { const g = mod(th, TAU); if (g < t1) return A_C + (A_D - A_C) * cyc(g / t1); if (g < t2) return A_D + (A_E - A_D) * cyc((g - t1) / SEG[1]); return A_E + (A_C - A_E) * cyc((g - t2) / SEG[2]); };
    const P = []; for (let i = 0; i < N; i++) { const th = i / N * TAU, a = alpha(th), x = l * Math.cos(a) - Q[0], y = l * Math.sin(a) - Q[1], c = Math.cos(th), s = Math.sin(th); P.push([x * c - y * s, x * s + y * c]); }
    return P;
  }
  function grooveOk(h, l) {
    const P = groovePath(h, l), N = P.length, rs = 0.085 * l;
    const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    for (let i = 0; i < N; i++) for (let j = i + 2; j < N; j++) { if (i === 0 && j === N - 1) continue; const a = P[i], b = P[(i + 1) % N], c = P[j], d = P[(j + 1) % N]; if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return 'cross'; }
    for (let i = 0; i < N; i++) { const a = P[(i + N - 1) % N], b = P[i], c = P[(i + 1) % N], ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ca = Math.hypot(a[0] - c[0], a[1] - c[1]);
      const cr = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); if (ab * bc * ca / (cr + 1e-12) < 2 * rs) return 'sharp'; if (Math.hypot(b[0], b[1]) < 0.12 * l + 2 * rs) return 'hub'; }
    return null;
  }
  function make(view) {
    const build = m => {
      const p = m.params, h = p.h, l = p.l, H = [0, 0], dirQ = QDIR, Q = [h * Math.cos(dirQ), h * Math.sin(dirQ)];
      const RF = 0.78 * l, lG = 0.9 * l, gG = PI - 0.35, rs = 0.085 * l, nd = 0.12 * l, nw = 0.2 * l, Rc = h + l + 2.5 * rs;
      // the arm's angle against the cam's angle th (the cam turns by -th)
      const t1 = SEG[0], t2 = SEG[0] + SEG[1];
      const stage = th => { const g = mod(th, TAU); return g < t1 ? 0 : g < t2 ? 1 : 2; };
      const alpha = th => { const g = mod(th, TAU); if (g < t1) return A_C + (A_D - A_C) * cyc(g / t1); if (g < t2) return A_D + (A_E - A_D) * cyc((g - t1) / SEG[1]); return A_E + (A_C - A_E) * cyc((g - t2) / SEG[2]); };
      const Fang = th => { const n = Math.floor(th / TAU), st = stage(th); return n * TAU / 3 + (st < 2 ? alpha(th) - A_C : A_E - A_C); };
      const stud = a => [H[0] + l * Math.cos(a), H[1] + l * Math.sin(a)];
      const camFrame = (P, th) => { const x = P[0] - Q[0], y = P[1] - Q[1], c = Math.cos(th), s = Math.sin(th); return [x * c - y * s, x * s + y * c]; };   // cam turned by -th
      const path = []; for (let i = 0; i <= 720; i++) { const th = i / 720 * TAU; path.push(camFrame(stud(alpha(th)), th)); }
      // the catch: pivot on the arm's upper end; its hook in the notch at 117 deg (Brown's) when the arm is at C
      const tau0 = 117 * deg, T0 = [(RF - 0.6 * nd) * Math.cos(tau0), (RF - 0.6 * nd) * Math.sin(tau0)], PG0 = [lG * Math.cos(A_C + gG), lG * Math.sin(A_C + gG)];
      const Lc = Math.hypot(T0[0] - PG0[0], T0[1] - PG0[1]), kE = Math.atan2(T0[1] - PG0[1], T0[0] - PG0[0]) - A_C;
      const tipR = lam => { const a = A_C + kE + lam; return Math.hypot(PG0[0] + Lc * Math.cos(a), PG0[1] + Lc * Math.sin(a)); };
      const sg = tipR(0.01) > tipR(0) ? 1 : -1; let lo = 0, hi = 0.6 * sg; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (tipR(mid) < RF) lo = mid; else hi = mid; } const lamR = hi;   // the hook on the rim
      const lamLift = lamR * 1.35;                                                                                                // lifted clear by the projection
      // the catch: a bar from its pivot to a square tooth (the hook) that drops into F's notches; the pin G on its back is what the
      // cam's projection strikes. sO: the side of the catch's line away from F's centre
      const dx = T0[0] - PG0[0], dy = T0[1] - PG0[1], sO = (dx * (0 - T0[1]) - dy * (0 - T0[0])) > 0 ? -1 : 1, wB = 0.07 * l, yT = sO * (0.6 * nd + 0.45);
      const hook = [[0, -wB], [Lc + 0.3 * nw, yT - wB], [Lc + 0.3 * nw, -sO * 0.05], [Lc - 0.3 * nw, -sO * 0.05], [Lc - 0.3 * nw, yT - sO * wB * 0.9], [0, wB]];
      const gLocal = [0.45 * Lc, 0.45 * yT + sO * 0.75 * wB];
      const lam = th => { if (stage(th) < 2) return 0; const u = (mod(th, TAU) - t2) / SEG[2]; if (u < 0.05) return lamLift * K.smooth(u / 0.05); if (u < 0.12) return lamLift + (lamR - lamLift) * K.smooth((u - 0.05) / 0.07); if (u < 0.95) return lamR; return lamR * (1 - K.smooth((u - 0.95) / 0.05)); };
      const PG = th => { const a = alpha(th) + gG; return [lG * Math.cos(a), lG * Math.sin(a)]; };
      const tip = th => { const P = PG(th), a = alpha(th) + kE + lam(th); return [P[0] + Lc * Math.cos(a), P[1] + Lc * Math.sin(a)]; };
      const gLoc = gLocal; const gPin = th => { const P = PG(th), a = alpha(th) + kE + lam(th); return [P[0] + gLoc[0] * Math.cos(a) - gLoc[1] * Math.sin(a), P[1] + gLoc[0] * Math.sin(a) + gLoc[1] * Math.cos(a)]; };
      const proj = camFrame(gPin(t2), t2);                                                                                       // the cam's projection meets G's pin at e
      m.baseSpeed = 0.55;
      // ---- the cam (behind)
      const cam = m.kin(Q[0], Q[1], 0, view === 217 ? 1 : -2); cam.label = 'cam wheel';
      const lab = { C: path[0], D: path[Math.round(t1 / TAU * 720)], B: path[Math.round((t1 + SEG[1] / 2) / TAU * 720)], e: path[Math.round(t2 / TAU * 720)] };
      m.draw(cam, R => { const g = R.g;
        if (view === 217) { R.circle(0, 0, Rc, 'iron', 1.2); g.save(); R.path(path, true); g.lineJoin = 'round'; g.strokeStyle = R.col('ink'); g.lineWidth = 2 * rs + R.lw(2.4); g.stroke(); g.strokeStyle = R.col('paper'); g.lineWidth = 2 * rs; g.stroke(); g.restore();
          R.circle(0, 0, 0.12 * l, 'steel', 1); R.circle(0, 0, 0.05 * l, 'paper', 0.8);
          for (const [k, q] of Object.entries(lab)) { const r = Math.hypot(q[0], q[1]), f = (r + 2.6 * rs) / r; g.save(); g.translate(q[0] * f, q[1] * f); g.rotate(-cam.body.getAngle()); R.text(k, 0, 0, { size: 11 }); g.restore(); } }
        else { g.save(); g.setLineDash([R.lw(5), R.lw(3)]); g.beginPath(); g.arc(0, 0, Rc, 0, TAU); g.strokeStyle = R.col('faint'); g.lineWidth = R.lw(1); g.stroke(); R.path(path, true); g.stroke(); g.restore(); }
        R.rect(proj[0] - 0.08 * l, proj[1] - 0.08 * l, 0.16 * l, 0.16 * l, 'brass', 1); });
      m.script(cam, th => ({ x: Q[0], y: Q[1], a: -th }));
      // ---- F, the arm, the catch
      const notch = []; const NN = 360;
      for (let i = 0; i <= NN; i++) { const t = i / NN * TAU; let r = RF; for (let j = 0; j < 3; j++) { const c = tau0 + j * TAU / 3; if (Math.abs(K.wrap(t - c)) * RF < nw / 2) r = RF - nd; } notch.push([r * Math.cos(t), r * Math.sin(t)]); }
      const F = m.kin(0, 0, 0, view === 218 ? 2 : 2); F.label = 'notch wheel F (roller)';
      m.draw(F, R => { if (view === 217) { R.g.globalAlpha = 0.35; } R.poly(notch, 'brass', 1.1); R.circle(0, 0, 0.16 * l, 'steel', 1); R.circle(0, 0, 0.08 * l, 'paper', 1); R.g.globalAlpha = 1; });
      m.script(F, th => ({ x: 0, y: 0, a: Fang(th) }));
      const arm = m.kin(0, 0, 0, 4); arm.label = 'arm';
      const Pg = [lG * Math.cos(gG), lG * Math.sin(gG)];
      m.draw(arm, R => { const g = R.g; if (view === 217) g.globalAlpha = 0.45;
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.5 * l, -0.18 * l, l, 0); g.strokeStyle = R.col('ink'); g.lineWidth = 0.14 * l + R.lw(2.2); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = 0.14 * l; g.stroke();
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Pg[0] * 0.5 + 0.12 * l * Math.sin(gG), Pg[1] * 0.5 - 0.12 * l * Math.cos(gG), Pg[0], Pg[1]); g.strokeStyle = R.col('ink'); g.lineWidth = 0.14 * l + R.lw(2.2); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = 0.14 * l; g.stroke();
        R.circle(0, 0, 0.13 * l, 'steel', 1.1); R.circle(0, 0, 0.07 * l, 'paper', 1); R.circle(Pg[0], Pg[1], 0.1 * l, 'steel', 1.1); R.circle(Pg[0], Pg[1], 0.04 * l, 'paper', 1);
        R.circle(l, 0, rs, 'steel', 1.1); R.circle(l, 0, 0.4 * rs, 'paper', 0.8); g.globalAlpha = 1; });
      m.script(arm, th => ({ x: 0, y: 0, a: alpha(th) }));
      const cat = m.kin(0, 0, 0, 5); cat.label = 'catch G';
      m.draw(cat, R => { if (view === 217) R.g.globalAlpha = 0.45; R.poly(hook, 'steel', 1.1); R.circle(gLocal[0], gLocal[1], 0.06 * l, 'brass', 1); R.circle(0, 0, 0.05 * l, 'paper', 1); R.g.globalAlpha = 1; });
      m.script(cat, th => { const P = PG(th); return { x: P[0], y: P[1], a: alpha(th) + kE + lam(th) }; });
      m.drawOver(R => { const th = m.phase(), Ps = stud(alpha(th));
        if (view === 217) { R.circle(Ps[0], Ps[1], rs * 0.92, 'steel', 1.1); R.text('A', Ps[0] + 1.6 * rs, Ps[1] - 1.6 * rs, { size: 11 }); R.arrowArc(Q[0], Q[1], Rc + 2, PI * 1.15, PI * 0.85); }
        else { R.text('A', Ps[0] + 1.8 * rs, Ps[1] - 1.2 * rs, { size: 11 }); R.text('F', 0.45 * RF, -0.12 * RF, { size: 11 }); R.text('H', 0, 0.22 * l, { size: 9 }); const q = gPin(th); R.text('G', q[0], q[1] + 0.2 * l, { size: 10 }); } });
      // ---- what must hold
      const stW = () => { const a = arm.body.getAngle(); return [l * Math.cos(a), l * Math.sin(a)]; };
      m.touch('the stud A runs in the groove (its centre on the groove’s centre line)', mm => { const th = mm.phase(), c = camFrame(stW(), -cam.body.getAngle()), i = mod(th, TAU) / TAU * 720, j = Math.floor(i), u = i - j, a = path[j], b = path[Math.min(720, j + 1)];
        return Math.hypot(c[0] - a[0] - (b[0] - a[0]) * u, c[1] - a[1] - (b[1] - a[1]) * u); }, 0.02);
      m.touch('the stud never comes onto the cam’s hub', () => { const s = stW(); return Math.max(0, 0.12 * l + rs - Math.hypot(s[0] - Q[0], s[1] - Q[1])); }, 1e-9);
      m.rel('F turns with the arm while the catch is in its notch (C to D, D to e)', arm, F, 1, 0.001, mm => stage(mm.phase()) < 2);
      m.rel('F stands while the catch slides back over its rim (e to C)', arm, F, 0, 0.001, mm => stage(mm.phase()) === 2);
      m.touch('engaged, the hook lies in a notch of F', mm => { const th = mm.phase(); if (stage(th) === 2) return 0; const t = tip(th), fa = F.body.getAngle(); let best = 1e9;
        for (let j = 0; j < 3; j++) { const c = fa + tau0 + j * TAU / 3; best = Math.min(best, Math.hypot(t[0] - (RF - 0.6 * nd) * Math.cos(c), t[1] - (RF - 0.6 * nd) * Math.sin(c))); } return best; }, 1e-6);
      m.touch('sliding back, the hook never cuts into F (it rests on the plain rim, clear of the notches)', mm => { const th = mm.phase(), u = (mod(th, TAU) - t2) / SEG[2]; if (stage(th) < 2 || u < 0.12 || u > 0.95) return 0; const t = tip(th), fa = F.body.getAngle();
        const r = Math.hypot(t[0], t[1]), ang = Math.atan2(t[1], t[0]); for (let j = 0; j < 3; j++) if (Math.abs(K.wrap(ang - fa - tau0 - j * TAU / 3)) * RF < nw / 2) return Math.max(0, RF - r); return Math.abs(r - RF); }, 1e-6);
      m.touch('each turn of the cam the roller goes a third back, two thirds on: net a third of a turn on', mm => Math.abs(Fang(mm.phase() + TAU) - Fang(mm.phase()) - TAU / 3), 1e-9);
      m.measure('Roller', mm => ['a third back (C to D)', 'two thirds on (D to e)', 'at rest; the catch slides back (e to C)'][stage(mm.phase())]);
      m.setView(...(view === 217 ? [Q[0] - Rc - 5, Q[1] - Rc - 5, Q[0] + Rc + 5, Q[1] + Rc + 5] : [-l - 6, -l - 6, l + 6, l + 6]));
      m.analysis = {
        input: { label: 'Cam', unit: '°', fn: mm => mm.phase() * 180 / PI },
        outputs: [{ label: 'Roller (F), on = anticlockwise', unit: '°', fn: mm => Fang(mm.phase()) * 180 / PI }, { force: false /* no force block: the arm only passes the drive on to the roller */, label: 'Arm', unit: '°', fn: mm => (alpha(mm.phase()) - A_C) * 180 / PI }],
        keys: ['travel', 'dwell', 'accel'],
        notes: ['Each turn of the cam the roller goes 120° back, 240° on, and rests while the arm returns: a net third of a turn delivered.']
      };
    };
    return build;
  }
  S[217] = make(217);
  S[217].make = make;
  S[217].note = 'The groove is laid out from the motion Brown gives (a third of a turn back, two thirds on, then the return with the catch lifted), so its shape follows from where the arm and cam shafts stand rather than copying his heart exactly. The notch wheel is given three notches, a third of a turn apart, so the catch falls into the next notch after sliding over plain rim (Brown draws eight).';
  S[217].params = [
    { key: 'h', label: 'Distance from the roller shaft to the cam shaft', min: 12, max: 30, step: 0.5, value: 18, unit: 'mm' },
    { key: 'l', label: 'Arm, roller shaft to stud A', min: 10, max: 18, step: 0.5, value: 14, unit: 'mm' }
  ];
  S[217].feasible = p => { const r = grooveOk(p.h, p.l); return r === 'cross' ? 'With the shafts so placed the groove would cross itself.' : r === 'sharp' ? 'With the shafts so placed the groove would turn too sharply for the stud.' : r === 'hub' ? 'The stud would run onto the cam’s hub.' : null; };
})();
