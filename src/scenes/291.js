/* No. 291: Arnold's detent escapement: a stud on the balance lifts the detent spring A by a lighter spring hooked under its end, the stop d lets a tooth go, and another tooth gives impulse in the notch g of the balance's roller. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, D = PI / 180;
  const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)], rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
  /* ---- contact-built escapement (the same small engine is copied into each escapement of this group) ----
     The wheel (one tooth outline repeated every pitch p, solid inside radius rr) turns about the origin and is always urged
     forward (sgn: +1 anticlockwise, -1 clockwise). The escaping piece (polygons in its own frame) is moved by a given law
     pose(t) (or each its own), t = phase (one full swing per unit). At each instant the wheel stands as far forward as the piece lets it: if the
     piece has moved into a tooth the wheel is driven back (recoil); then it goes forward until a tooth meets the piece. Swing after
     swing is run until one repeats the one before; that swing is played back, made exactly periodic. */
  const hyp = (x, y) => Math.sqrt(x * x + y * y);
  function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function edgeDist(pts, x, y) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0] - ax, by = pts[i][1] - ay;
    const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, hyp(x - ax - u * bx, y - ay - u * by)); } return d; }
  const sampleEdges = (pts, d) => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / d));
    for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  const boxOf = pts => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, x1, y0, y1]; };
  function escRun(cfg) {
    // cfg.layers: [{ tooth, off, rr, Rt, pieces }]: teeth in different planes (front and back studs, crown and spur teeth), each met
    // only by its own pieces; or tooth / rr / Rt / pieces given once for a plain wheel
    const t0 = Date.now(), { z, sgn, pose } = cfg, p = 2 * Math.PI / z, N = cfg.N || 300, ds = cfg.ds || 0.1;
    const KC = [], KS = []; for (let k = 0; k < z; k++) { KC.push(Math.cos(k * p)); KS.push(Math.sin(k * p)); }
    const layers = (cfg.layers || [{ tooth: cfg.tooth, rr: cfg.rr, Rt: cfg.Rt, pieces: cfg.pieces, off: 0 }]).map(L => {
      const tooth = L.off ? L.tooth.map(q => [q[0] * Math.cos(L.off) - q[1] * Math.sin(L.off), q[0] * Math.sin(L.off) + q[1] * Math.cos(L.off)]) : L.tooth;
      const tB = boxOf(tooth), tC = [(tB[0] + tB[1]) / 2, (tB[2] + tB[3]) / 2], tA = tooth.map(q => Math.atan2(q[1], q[0]));
      return { tooth, rr: L.rr || 0, Rt: L.Rt, tB, tS: sampleEdges(tooth, ds), tC, tR: Math.max(...tooth.map(q => hyp(q[0] - tC[0], q[1] - tC[1]))), aLo: Math.min(...tA), aHi: Math.max(...tA),
        pcs: L.pieces.map(pc0 => { const pts = pc0.pts || pc0, b = boxOf(pts), c = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2]; return { pts, pose: pc0.pose || pose, s: sampleEdges(pts, ds), b, c, r: Math.max(...pts.map(q => hyp(q[0] - c[0], q[1] - c[1]))) }; }) }; });
    function inWheel(L, x, y, deep) { // a wheel-frame point against layer L's teeth: 0 outside, else (deep) how far inside
      const r = hyp(x, y); if (r >= L.Rt) return 0; if (r <= L.rr) return deep ? L.rr - r + 1e-3 : 1;
      const ang = Math.atan2(y, x); let best = 0;
      for (let k = Math.ceil((ang - L.aHi) / p); k * p <= ang - L.aLo; k++) { const j = ((k % z) + z) % z, c = KC[j], s = KS[j], qx = x * c + y * s, qy = y * c - x * s;
        if (qx < L.tB[0] || qx > L.tB[1] || qy < L.tB[2] || qy > L.tB[3] || !inPoly(L.tooth, qx, qy)) continue; if (!deep) return 1; best = Math.max(best, edgeDist(L.tooth, qx, qy)); }
      return best; }
    let hint = null;   // the points that touched last time: tried first, since most answers are the same as the one before
    function contact(a, t, deep) { // a: the wheel's forward turn; returns true (or the worst overlap when deep)
      const W = sgn * a, cW = Math.cos(W), sW = Math.sin(W), cw = cW, sw = -sW; let worst = 0;
      if (!deep && hint) { const { L, pc, q, k } = hint, P = pc.pose(t), c = Math.cos(P.a), s = Math.sin(P.a);
        if (k < 0) { const wx = P.x + q[0] * c - q[1] * s, wy = P.y + q[0] * s + q[1] * c; if (wx * wx + wy * wy < L.Rt * L.Rt && inWheel(L, wx * cw - wy * sw, wx * sw + wy * cw, false)) return true; }
        else { const ca = cW * KC[k] - sW * KS[k], sa = sW * KC[k] + cW * KS[k], wx = q[0] * ca - q[1] * sa - P.x, wy = q[0] * sa + q[1] * ca - P.y; if (inPoly(pc.pts, wx * c + wy * s, -wx * s + wy * c)) return true; } }
      for (const L of layers) for (const pc of L.pcs) { const P = pc.pose(t), c = Math.cos(P.a), s = Math.sin(P.a);
        const pcx = P.x + pc.c[0] * c - pc.c[1] * s, pcy = P.y + pc.c[0] * s + pc.c[1] * c; if (hyp(pcx, pcy) - pc.r > L.Rt) continue;
        for (const q of pc.s) { const wx = P.x + q[0] * c - q[1] * s, wy = P.y + q[0] * s + q[1] * c; if (wx * wx + wy * wy >= L.Rt * L.Rt) continue;
          const d = inWheel(L, wx * cw - wy * sw, wx * sw + wy * cw, deep); if (d > 0) { if (!deep) { hint = { L, pc, q, k: -1 }; return true; } worst = Math.max(worst, d); } }
        for (let k = 0; k < z; k++) { const ca = cW * KC[k] - sW * KS[k], sa = sW * KC[k] + cW * KS[k], tcx = L.tC[0] * ca - L.tC[1] * sa, tcy = L.tC[0] * sa + L.tC[1] * ca;
          if (hyp(tcx - pcx, tcy - pcy) > L.tR + pc.r) continue;
          for (const q of L.tS) { const wx = q[0] * ca - q[1] * sa - P.x, wy = q[0] * sa + q[1] * ca - P.y, lx = wx * c + wy * s, ly = -wx * s + wy * c;
            if (lx < pc.b[0] || lx > pc.b[1] || ly < pc.b[2] || ly > pc.b[3] || !inPoly(pc.pts, lx, ly)) continue; if (!deep) { hint = { L, pc, q, k }; return true; } worst = Math.max(worst, edgeDist(pc.pts, lx, ly)); } }
      }
      return deep ? worst : false; }
    let nHit = 0; const hit = (a, t) => (nHit++, contact(a, t, false)), eps = cfg.eps || p / 45, tiny = 1e-9;
    let trouble = 0;
    const bis = (lo, hi, t) => { while (hi - lo > 2e-9) { const mid = (lo + hi) / 2; if (hit(mid, t)) hi = mid; else lo = mid; } return lo - tiny; };
    function settle(a, t) {
      const h0 = hit(a, t); if (!h0 && hit(a + 2e-7, t)) return a;     // still held where it was
      if (h0) { for (let f = eps / 256, g = 0; f < eps; g = f, f *= 4) if (!hit(a - f, t)) return bis(a - f, a - g, t);   // usually only a hair
        let n = 1; while (n < 600 && hit(a - n * eps, t)) n++; if (n >= 600) { trouble++; return a; } return bis(a - n * eps, a - (n - 1) * eps, t); }   // driven back: it stays against the piece
      for (let f = eps / 256, g = 0; f < eps; g = f, f *= 4) if (hit(a + f, t)) return bis(a + g, a + f, t);
      let lo = a, n = 0; while (n < 1200 && !hit(lo + eps, t)) { lo += eps; n++; } if (n >= 1200) trouble++;
      return bis(lo, lo + eps, t); }
    let a = cfg.a0 || 0; const periods = [];
    for (let rep = 0; rep < (cfg.reps || 10); rep++) { const M = rep ? N : N / 4, tab = new Float64Array(M + 1); for (let i = 0; i <= M; i++) { if (trouble < 9) a = settle(a, rep + i / M); tab[i] = a; } periods.push(tab);   // (the first swing, in coarse steps, only brings the wheel into its round)
     
      if (rep >= 1) { const pr = periods[rep - 1], adv = tab[N] - tab[0], q = N / (pr.length - 1); let e = 0; for (let i = 0; i < pr.length; i++) e = Math.max(e, Math.abs(tab[i * q] - pr[i] - adv)); if (e < 1e-7) break; } }
    const tab = periods[periods.length - 1], prev = periods[periods.length - 2], adv = tab[N] - tab[0], nT = Math.round(adv / p);
    let repErr = 0; const q0 = N / (prev.length - 1); for (let i = 0; i < prev.length; i++) repErr = Math.max(repErr, Math.abs(tab[i * q0] - prev[i] - adv));
    const ex = adv - nT * p, tabP = Float64Array.from(tab); { let i0 = 1; while (i0 < N && Math.abs(tab[i0] - tab[i0 - 1]) < 1e-6) i0++; for (let i = i0; i <= N; i++) tabP[i] -= ex * (i - i0 + 1) / (N - i0 + 1); }
    const aAt = t => { const k = Math.floor(t), f = (t - k) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i; return k * nT * p + tabP[i] * (1 - v) + tabP[i + 1] * v; };
    let rec = 0, hi = -1e9; for (let i = 0; i <= N; i++) { hi = Math.max(hi, tab[i]); rec = Math.max(rec, hi - tab[i]); }
    let worst = 0; for (let i = 0; i < N; i += 2) { const u = (i + 0.5) / N; worst = Math.max(worst, contact(aAt(u), u, true)); }
    let still = 0; for (let i = 0; i < N; i++) if (Math.abs(tabP[i + 1] - tabP[i]) < 1e-5) still++;
    return { nHit, p, N, aAt, tab: tabP, adv, nT, repErr, trouble, rec, worst, still: still / N, contact, ms: Date.now() - t0, periods: periods.length };
  }
  const escMemo = new Map();
  const escCached = (key, mk) => { if (!escMemo.has(key)) { escMemo.set(key, mk()); if (escMemo.size > 24) escMemo.delete(escMemo.keys().next().value); } return escMemo.get(key); };
  // the declared checks every contact-built escapement makes
  function escChecks(m, E, wheel, sgn, label) {
    m.touch('contact run: the wheel goes on exactly ' + (E.nT === 1 ? 'one tooth' : E.nT + ' teeth') + ' per full swing, the same every swing (' + (sgn > 0 ? 'anticlockwise' : 'clockwise') + ')',
      () => E.repErr / E.p + E.trouble + (E.nT >= 1 ? 0 : 1), 1e-6);
    m.touch('no tooth ever inside the ' + label + ' over a full swing (worst overlap, drawing units)', () => E.worst, 0.03);
    m.touch('no tooth inside the ' + label + ' in this frame', mm => E.contact(sgn * wheel.body.getAngle(), mm.phase(), true), 0.05);   // (a little more, for the moments between the table’s steps)
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wheel.body.getAngle() - sgn * E.aAt(mm.phase()))) , 1e-6);
  }
  /* Brown's figure (units: a thirtieth of his figure's width; the escape-wheel B's centre at the origin): the detent spring A is screwed
     at b on the right and lies across over the wheel to the hook k near the balance's axis a; under A hangs the stop d, against which
     the teeth come; on A stands the stud i holding the lighter spring, which runs on under the hook k and ends in the path of the stud on
     the balance's axis. The roller on the balance has a notch g. Brown: going the way of his arrow (clockwise) the stud presses the light
     spring down and passes (it bends away from A, which does not move); coming back it lifts the light spring, and with it A and the
     stop d, and a tooth escapes; at the same time another tooth strikes the side of the notch g and gives the balance its impulse (so
     the impulse is anticlockwise, the way the balance is then going; the wheel turns clockwise). Built so, with the stud on a short arm
     at the axis, the notch cut into the roller, and the wheel worked by contact with the stop and the roller (see the engine above). The
     roller's rim reaches only a little inside the circle of the teeth's points, and the locked wheel leaves a space opposite it. */
  S[291] = m => {
    const { Ab, off, reach } = m.params, z = 16, p = TAU / z, R = 7.3, rr = 6.2;
    const Cb = [-4.0, 8.83], dist = Math.hypot(Cb[0], Cb[1]), rg = dist - R + reach;      // the roller's radius
    const Bp = [19.8, 8.0], yA = 8.0, rs = 1.7, xTip = 1.4, y0 = 0.16;                    // A's spring at b; the stud's radius; the light spring's end
    const dX = 4.1, dBot = 5.75, dW = 0.5;                                                // the stop d
    const th = t => Ab * D * Math.sin(TAU * t), dth = t => Math.cos(TAU * t);
    const stud = t => { const a = -th(t); return [rs * Math.cos(a), rs * Math.sin(a)]; };   // relative to the axis; the stud points right at the balance's middle
    // the light spring's lift at its end, and A's turn about b (clockwise lifts the stop)
    const lift = t => { if (dth(t) >= 0) return 0; const s = stud(t); if (s[0] < xTip) return 0; return Math.max(0, s[1] - y0); };
    const Ls = Math.hypot(Cb[0] + xTip - Bp[0], Cb[1] + y0 - Bp[1]);
    const det = t => Math.asin(Math.min(0.2, lift(t) / Ls));
    const stop = [[dX - dW / 2, dBot], [dX + dW / 2, dBot], [dX + dW / 2, yA], [dX - dW / 2, yA]].map(q => [q[0] - Bp[0], q[1] - Bp[1]]);
    const g0 = -PI / 2 + off * D, gw = 26 * D, gd = 0.7, roller = [];
    for (let i = 0; i <= 48; i++) { const a = g0 + gw + (TAU - gw) * i / 48; roller.push(pol(rg, a)); }
    roller.push(pol(rg - gd, g0), pol(rg - gd, g0 + gw));
    const poseB = t => ({ x: Cb[0], y: Cb[1], a: -th(t) }), poseD = t => ({ x: Bp[0], y: Bp[1], a: -det(t) });
    const tooth = [pol(rr - 0.5, -0.12 * p), pol(rr, -0.12 * p), pol(R, 0), pol(rr, 0.7 * p), pol(rr - 0.5, 0.7 * p)];
    const E = m._E = escCached([Ab, off, reach].join(), () => escRun({ z, sgn: -1, tooth, rr, Rt: R + 0.01, N: 720, ds: 0.06, a0: 0.05,
      pieces: [{ pts: stop, pose: poseD }, { pts: roller, pose: poseB }] }));
    m.baseSpeed = 1 / 2.4;
    const outline = []; for (let k = 0; k < z; k++) for (let i = 1; i <= 3; i++) outline.push(rot(tooth[i], k * p));
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'escape-wheel B';
    m.draw(wheel, R2 => { R2.poly(outline, 'brass', 1.05); R2.circle(0, 0, 0.5, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const bal = m.kin(Cb[0], Cb[1], 0, 3); bal.label = 'balance’s roller';
    m.draw(bal, R2 => { R2.poly(roller, 'steel', 1.1); R2.link(rs, 0.5, 'steel', [0], null, []); R2.circle(rs, 0, 0.32, 'iron', 0.9); R2.circle(0, 0, 0.45, 'paper', 0.9); });
    m.script(bal, poseB);
    m.addPin(bal, m.ground, Cb[0], Cb[1]);
    const dA = m.kin(Bp[0], Bp[1], 0, 2); dA.label = 'detent spring A';
    const kX = Cb[0] + 3.6 - Bp[0];
    m.draw(dA, R2 => { R2.poly([[kX, -0.0], [0, 0], [0, 0.4], [kX + 0.6, 0.62], [kX + 0.6, 0.98], [kX, 0.98]], 'steel', 1); R2.poly(stop, 'iron', 1);
      R2.rect(10.8 - Bp[0] + Bp[0] - 19.8 + 0, 0.4, 1.2, 1.6, 'steel', 0.9); });
    m.script(dA, poseD);
    m.drawUnder(R2 => { R2.rect(Bp[0] - 0.2, Bp[1] - 1, 2.4, 2.2, 'iron', 1); R2.circle(Bp[0] + 1, Bp[1] + 0.1, 0.45, 'paper', 0.8); });
    m.drawOver(R2 => { const t = m.phase(), a = det(t), s = stud(t), ax = Cb[0] + s[0], ay = Cb[1] + s[1];
      // the light spring: from the stud i on A to its end under the hook k; pressed down (bent) by the stud going clockwise, lifted with A going back
      const tipX = Cb[0] + xTip, iP = [10.8, yA + 0.4 + 0.2]; const c = Math.cos(-a), sn = Math.sin(-a), Aw = q => [Bp[0] + (q[0] - Bp[0]) * c - (q[1] - Bp[1]) * sn, Bp[1] + (q[0] - Bp[0]) * sn + (q[1] - Bp[1]) * c];
      let tip = Aw([tipX, Cb[1] + y0]); if (dth(t) > 0 && s[0] >= xTip && ay < tip[1] && ay > Cb[1] - rs) tip = [tip[0], ay];
      const ii = Aw(iP); R2.polyline([ii, [ii[0] - 4, ii[1] - 0.2], tip], 'ink', 0.8);
      R2.text('a', Cb[0] - 0.9, Cb[1] + 1.0, { size: 10 }); R2.text('b', Bp[0] + 1, Bp[1] + 2.0, { size: 10 }); R2.text('d', dX + 0.9, dBot + 0.1, { size: 10 }); R2.text('A', 12, yA - 1.0, { size: 10 }); // letters on moving parts go with them: g and h either side of the notch, n the tooth that drives it and m the next, B and C on the wheel
      const onB = (r, u, s) => { const q = pol(r, u - th(t)); R2.text(s, Cb[0] + q[0], Cb[1] + q[1], { size: 10 }); }, W = -E.aAt(t) + E.aAt(0), onW = (r, u, s) => { const q = pol(r, u + W); R2.text(s, q[0], q[1], { size: 10 }); };
      onB(rg - 1.3, g0 - 0.12, 'g'); onB(rg - 1.1, g0 + gw + 0.35, 'h'); onW(2.5, -PI / 2, 'B'); onW(2.5, PI / 2, 'C');
      const kn = Math.round((Math.atan2(Cb[1], Cb[0]) + E.aAt(0)) / p), one = -(E.aAt(t) - Math.floor(t) * p); for (const [k, s] of [[kn, 'n'], [kn - 1, 'm']]) { const q = pol(rr - 0.7, k * p + one + 0.12); R2.text(s, q[0], q[1], { size: 10 }); }
      R2.text('i', ii[0] - 0.9, ii[1] + 1.2, { size: 10 }); R2.text('f', ii[0] + 2.0, ii[1] + 1.2, { size: 10 }); R2.text('k', Cb[0] + 3.6, Cb[1] + 1.6, { size: 10 });
      if (a > 1e-4) R2.text('the stud lifts A: a tooth escapes and another drives the notch g', 4, -9.2, { size: 10 }); else if (dth(t) > 0 && s[0] >= xTip && Math.abs(s[1]) < rs) R2.text('the stud presses the light spring down and passes', 4, -9.2, { size: 10 }); });
    escChecks(m, E, wheel, -1, 'stop and roller');
    m.touch('A is lifted only while the balance turns back (anticlockwise)', mm => { const t = mm.phase(); return dth(t) >= 0 ? det(t) : 0; }, 1e-12);
    m.touch('the wheel turns only while the balance turns back (anticlockwise), so the impulse goes with it', mm => { const t = mm.phase(), w0 = E.aAt(t), w1 = E.aAt(t + 1e-3); return w1 - w0 > 1e-7 && dth(t) >= 0 ? 1 : 0; }, 1e-9);
    m.measure('Wheel per full swing', () => E.nT + ' tooth (one impulse)');
    m.measure('Balance free of the escapement', () => (E.still * 100).toFixed(0) + '% of the time');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Balance angle (clockwise)', unit: '°', fn: mm => th(mm.phase()) / D },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => E.aAt(mm.phase()) / D }, { label: 'Detent A', unit: '°', fn: mm => det(mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['Only at one point of each swing is the balance’s free motion opposed: the stud meets the light spring once each way, and the impulse comes once, as Brown says.'] };
    m.setView(-9, -10, 23, 13);
  };
  S[291].params = [
    { key: 'Ab', label: 'Swing of the balance (each way)', min: 150, max: 270, step: 5, value: 220, unit: '°' },
    { key: 'off', label: 'Notch g behind the stud', min: -46, max: -32, step: 1, value: -40, unit: '°' },
    { key: 'reach', label: 'Roller’s reach inside the teeth’s points', min: 0.15, max: 0.35, step: 0.05, value: 0.3, unit: 'mm' }
  ];
  S[291].feasible = p => K.escWhy(K.probe(S[291], p)._E);
  S[291].note = 'Brown’s figure does not show where the stud stands or how deep the notch g is. The stud is put on a short arm at the balance’s axis, the light spring’s end in its path, and the notch cut so that the roller reaches only a little inside the circle of the teeth’s points; the wheel is taken to turn clockwise, so that the impulse in the notch goes the way the balance is turning when the stud lifts A.';
})();
