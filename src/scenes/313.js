/* No. 313: the chronometer (spring-detent) escapement: the balance's discharging tooth V lifts the detent by its passing-spring, the wheel is let go a tooth and gives impulse to the pallet P; on the return V passes the spring without moving the detent. */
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
  /* Brown's figure (units: a thirtieth of his figure's width; the escape-wheel's centre at the origin): the wheel turns clockwise; above
     and to its right the balance (anticlockwise in his arrow) carries the large impulse roller with its pallet P and the small
     discharging roller with its tooth V; the detent D is a straight blade standing on a spring foot below, carrying the locking stone
     on which a tooth rests, the light passing-spring running up from its end to V, and the banking E against which it lies.
     Built so: the detent stands under the balance's centre, so that its passing-spring's end points up at the small roller and V crosses
     it square-on at the bottom of its turn. Going anticlockwise, V pushes the spring's end to the right, and the spring, lying against
     the detent's horn, carries the detent with it: the stone draws out from under the tooth, the wheel runs, and a tooth at the top
     catches P (which has just come round) and drives it on: the impulse. V passes the spring's end, the detent springs back to E and
     the next tooth falls on the stone. Coming back, V pushes the spring's end to the left, away from the horn: the light spring bends
     and the detent does not move. So the balance is free except for the unlocking and the impulse, once in each full swing, and the
     wheel goes on one tooth. Worked out by contact (see the engine above): the detent's angle from V's sweep, the wheel from the
     stone and the pallet. */
  S[313] = m => {
    const { Ab, off, depth } = m.params, z = 15, p = TAU / z, R = 9.5, rr = 8.0;
    const Cb = [9.6, 11.67], ri = 5.0, rp = Math.hypot(Cb[0], Cb[1]) - R + depth, rd = 2.0;
    const Dp = [9.6, -10.5], L = Cb[1] - rd + 0.15 - Dp[1];                          // detent foot; length from the foot to the passing-spring's end
    const yS = 2.32, stoneW = 0.62;
    const th = t => Ab * D * Math.sin(TAU * t), dth = t => Math.cos(TAU * t);
    const Vat = t => { const a = th(t) - PI / 2; return [Cb[0] + rd * Math.cos(a), Cb[1] + rd * Math.sin(a)]; };   // V points straight down at the balance's middle
    // the detent's turn (clockwise, about its foot): only while the balance goes anticlockwise and V is under the spring's end, right of it
    const det = t => { if (dth(t) <= 0) return 0; const v = Vat(t), sTop = Dp[1] + L; if (v[1] > sTop) return 0; const dx = v[0] - Dp[0]; return dx > 0 ? Math.asin(Math.min(0.2, dx / Math.hypot(L, 0))) : 0; };
    // pieces: the stone (detent frame, origin at the foot) and the impulse roller with its pallet (balance frame)
    const stone = [[-stoneW, yS - Dp[1] - 0.5], [0, yS - Dp[1] - 0.5], [0, yS - Dp[1]], [-stoneW, yS - Dp[1]]].map(q => [q[0] + 0, q[1]]);
    const pa = -PI / 2 + off * D, roller = []; for (let i = 0; i <= 40; i++) { const a = pa + 0.09 + (TAU - 0.24) * i / 40; roller.push(pol(ri, a)); }
    const pallet = [pol(ri - 0.6, pa - 0.05), pol(rp, pa - 0.05), pol(rp, pa + 0.04), pol(ri - 0.6, pa + 0.1)];
    const poseB = t => ({ x: Cb[0], y: Cb[1], a: th(t) }), poseD = t => ({ x: Dp[0], y: Dp[1], a: -det(t) });
    const tooth = [pol(rr - 0.5, -0.12 * p), pol(rr, -0.12 * p), pol(R, 0), pol(rr, 0.7 * p), pol(rr - 0.5, 0.7 * p)];
    m._det = det; m._th = th;
    const E = m._E = escCached([Ab, off, depth].join(), () => escRun({ z, sgn: -1, tooth, rr, Rt: R + 0.01, N: 720, ds: 0.08, a0: 0.05,
      pieces: [{ pts: stone, pose: poseD }, { pts: roller, pose: poseB }, { pts: pallet, pose: poseB }] }));
    m.baseSpeed = 1 / 2.4;
    const outline = []; for (let k = 0; k < z; k++) for (let i = 1; i <= 3; i++) outline.push(rot(tooth[i], k * p));
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'escape-wheel';
    m.draw(wheel, R2 => { R2.poly(outline, 'brass', 1.05); const g = R2.g; g.beginPath(); g.arc(0, 0, rr - 1.2, 0, TAU); g.moveTo(1.4, 0); g.arc(0, 0, 1.4, 0, TAU, true); R2.fillStroke('paper', 0.9);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); R2.rect(0, -0.6, rr - 1.4, 1.2, 'brass', 0.8); g.restore(); } R2.circle(0, 0, 1.4, 'brass', 0.9); R2.circle(0, 0, 0.4, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const bal = m.kin(Cb[0], Cb[1], 0, 3); bal.label = 'balance (rollers)';
    m.draw(bal, R2 => { const g = R2.g; g.save(); g.globalAlpha = 0.35; g.beginPath(); g.arc(0, 0, 8.6, 0, TAU); g.moveTo(8.0, 0); g.arc(0, 0, 8.0, 0, TAU, true); R2.fillStroke('brass', 0.8); g.restore();
      R2.poly(roller, 'steel', 1); R2.poly(pallet, 'steel', 1.1); R2.circle(0, 0, rd, 'steel', 1); R2.poly([pol(rd - 0.1, -PI / 2 - 0.12), pol(rd + 0.35, -PI / 2), pol(rd - 0.1, -PI / 2 + 0.12)], 'steel', 0.9); R2.circle(0, 0, 0.5, 'paper', 0.9); });
    m.script(bal, poseB);
    m.addPin(bal, m.ground, Cb[0], Cb[1]);
    const dtt = m.kin(Dp[0], Dp[1], 0, 2); dtt.label = 'detent';
    m.draw(dtt, R2 => { R2.poly([[0, 0], [0.7, 0.3], [0.5, yS - Dp[1] + 1.6], [0, yS - Dp[1] + 1.6]], 'steel', 1); R2.rect(-0.25, 0, 0.5, 2.2, 'steel', 0.8); R2.poly(stone, 'iron', 1); });
    m.script(dtt, poseD);
    m.drawUnder(R2 => { R2.rect(Dp[0] - 1.5, Dp[1] - 2, 3, 2, 'iron', 1); R2.hatchRect(Dp[0] - 1.5, Dp[1] - 2, 3, 2, 1); R2.circle(Dp[0] - 0.85, 0.5, 0.42, 'iron', 0.9); });   // the foot, and the banking E
    m.drawOver(R2 => { const t = m.phase(), a = det(t), v = Vat(t), top = Dp[1] + L, h = [Dp[0] + Math.sin(a) * (yS - Dp[1] + 1.6), Dp[1] + Math.cos(a) * (yS - Dp[1] + 1.6)];
      // the passing-spring: from the detent's horn up to its end; bent aside by V on the return
      let ex = Dp[0] + L * Math.sin(a), ey = Dp[1] + L * Math.cos(a); if (dth(t) < 0 && v[1] < top && v[0] < ex) ex = v[0];
      R2.polyline([h, [h[0] + (ex - h[0]) * 0.2, h[1] + (ey - h[1]) * 0.2], [ex, ey]], 'ink', 0.8);
      const onB = (r, u, s) => { const q = pol(r, u + th(t)); R2.text(s, Cb[0] + q[0], Cb[1] + q[1], { size: 10 }); };   // V and P are on the balance and go round with it
      onB(rd + 1.3, -PI / 2, 'V'); onB(ri - 1.3, pa, 'P'); R2.text('E', Dp[0] - 2.0, 0.2, { size: 10 }); R2.text('D', Dp[0] + 1.4, Dp[1] + 1.4, { size: 10 }); 
      if (a > 1e-4) R2.text('V lifts the detent: the wheel is let go', 0, -12.6, { size: 10 }); else if (dth(t) < 0 && v[1] < top && Math.abs(v[0] - Dp[0]) < 1.2) R2.text('V passes the light spring: the detent stays', 0, -12.6, { size: 10 }); });
    escChecks(m, E, wheel, -1, 'stone and pallet');
    m.touch('the detent is moved only while the balance turns anticlockwise', mm => { const t = mm.phase(); return dth(t) <= 0 ? det(t) : 0; }, 1e-12);
    m.touch('the impulse is given while the detent is lifted or just after (the wheel turns only then)', mm => { const t = mm.phase(), w0 = E.aAt(t), w1 = E.aAt(t + 1e-3); return w1 - w0 > 1e-7 && dth(t) <= 0 ? 1 : 0; }, 1e-9);
    m.measure('Wheel per full swing', () => E.nT + ' tooth (one impulse)');
    m.measure('Balance free of the escapement', () => (E.still * 100).toFixed(0) + '% of the time');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Balance angle (anticlockwise)', unit: '°', fn: mm => th(mm.phase()) / D },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => E.aAt(mm.phase()) / D }, { label: 'Detent', unit: '°', fn: mm => det(mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['A detached escapement: the balance meets the detent and the wheel only near the middle of its swing, and gets impulse only one way; P is the only pallet.'] };
    m.setView(-11, -14, 20, 21);
  };
  S[313].params = [
    { key: 'Ab', label: 'Swing of the balance (each way)', min: 150, max: 270, step: 5, value: 220, unit: '°' },
    { key: 'off', label: 'Pallet P behind the tooth V', min: -64, max: -46, step: 1, value: -55, unit: '°' },
    { key: 'depth', label: 'Pallet’s reach into the wheel', min: 0.25, max: 0.45, step: 0.05, value: 0.35, unit: 'mm' }
  ];
  S[313].feasible = p => K.escWhy(K.probe(S[313], p)._E);
  S[313].note = 'Brown’s detent stands a little to the right of the balance’s centre; here it stands right under it, so that the passing-spring’s end points up at the small roller and V crosses it square-on, as in the usual spring detent. The banking E is on the wheel’s side of the detent.';
})();
