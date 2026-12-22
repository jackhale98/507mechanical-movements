/* No. 308: a detached pendulum escapement: a click on the pendulum lifts the locking lever Q on the swing to the left, the wheel gives impulse to the one pallet I, and on the return the click folds under the lever. */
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
    function contact(a, t, deep) { // a: the wheel's forward turn; returns true (or the worst overlap when deep)
      const W = sgn * a, cW = Math.cos(W), sW = Math.sin(W), cw = cW, sw = -sW; let worst = 0;
      for (const L of layers) for (const pc of L.pcs) { const P = pc.pose(t), c = Math.cos(P.a), s = Math.sin(P.a);
        const pcx = P.x + pc.c[0] * c - pc.c[1] * s, pcy = P.y + pc.c[0] * s + pc.c[1] * c; if (hyp(pcx, pcy) - pc.r > L.Rt) continue;
        for (const q of pc.s) { const wx = P.x + q[0] * c - q[1] * s, wy = P.y + q[0] * s + q[1] * c; if (wx * wx + wy * wy >= L.Rt * L.Rt) continue;
          const d = inWheel(L, wx * cw - wy * sw, wx * sw + wy * cw, deep); if (d > 0) { if (!deep) return true; worst = Math.max(worst, d); } }
        for (let k = 0; k < z; k++) { const ca = cW * KC[k] - sW * KS[k], sa = sW * KC[k] + cW * KS[k], tcx = L.tC[0] * ca - L.tC[1] * sa, tcy = L.tC[0] * sa + L.tC[1] * ca;
          if (hyp(tcx - pcx, tcy - pcy) > L.tR + pc.r) continue;
          for (const q of L.tS) { const wx = q[0] * ca - q[1] * sa - P.x, wy = q[0] * sa + q[1] * ca - P.y, lx = wx * c + wy * s, ly = -wx * s + wy * c;
            if (lx < pc.b[0] || lx > pc.b[1] || ly < pc.b[2] || ly > pc.b[3] || !inPoly(pc.pts, lx, ly)) continue; if (!deep) return true; worst = Math.max(worst, edgeDist(pc.pts, lx, ly)); } }
      }
      return deep ? worst : false; }
    let nHit = 0; const hit = (a, t) => (nHit++, contact(a, t, false)), eps = cfg.eps || p / 45, tiny = 1e-9;
    let trouble = 0;
    const bis = (lo, hi, t) => { for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (hit(mid, t)) hi = mid; else lo = mid; } return lo - tiny; };
    function settle(a, t) {
      const h0 = hit(a, t); if (!h0 && hit(a + 2e-7, t)) return a;     // still held where it was
      if (h0) { let n = 1; while (n < 600 && hit(a - n * eps, t)) n++; if (n >= 600) { trouble++; return a; } return bis(a - n * eps, a - (n - 1) * eps, t); }   // driven back: it stays against the piece
      let lo = a, n = 0; while (n < 1200 && !hit(lo + eps, t)) { lo += eps; n++; } if (n >= 1200) trouble++;
      return bis(lo, lo + eps, t); }
    let a = cfg.a0 || 0; const periods = [];
    for (let k = 0; k < 180 && contact(a, 0, false); k++) a += p / 90;   // start clear of every piece
    for (let rep = 0; rep < (cfg.reps || 10); rep++) { const tab = new Float64Array(N + 1); for (let i = 0; i <= N; i++) { a = settle(a, rep + i / N); tab[i] = a; } periods.push(tab);
      if (rep >= 1) { const pr = periods[rep - 1], adv = tab[N] - tab[0]; let e = 0; for (let i = 0; i <= N; i++) e = Math.max(e, Math.abs(tab[i] - pr[i] - adv)); if (e < 1e-7 && rep >= 2) break; } }
    const tab = periods[periods.length - 1], prev = periods[periods.length - 2], adv = tab[N] - tab[0], nT = Math.round(adv / p);
    let repErr = 0; for (let i = 0; i <= N; i++) repErr = Math.max(repErr, Math.abs(tab[i] - prev[i] - adv));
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
    m.touch('no tooth inside the ' + label + ' in this frame', mm => E.contact(sgn * wheel.body.getAngle(), mm.phase(), true), 0.05);
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wheel.body.getAngle() - sgn * E.aAt(mm.phase()))) , 1e-6);
  }
  /* Brown 308: "A detached pendulum escapement, leaving the pendulum, P, free or detached from the escape-wheel, except at the time of
     receiving the impulse and unlocking the wheel. There is but one pallet, I, which receives impulse only during the vibrations of the
     pendulum to the left. The lever, Q, locks the escape-wheel until just before the time for giving the impulse, when it is unlocked by
     the click, C, attached to the pendulum. As the pendulum returns to the right, the click, which oscillates on a pivot, will be pushed
     aside by the lever."
     His figure (small and unclear in detail): a wide pendulum frame P P with a crossbar below the escape-wheel; the wheel (hooked teeth,
     turning clockwise) above; the lever Q pivoted at the upper right, its long arm reaching down across the wheel to the crossbar, and a
     curved arm over the wheel's top; on the crossbar the pallet I and the click C on its pivot.
     Built so: the curved arm of the lever carries a stop which holds a tooth at the top of the wheel. Swinging left, the click (held
     rigid by its stop pin) meets the end of the lever's long arm and pushes it aside, lifting the stop out of the tooth's way; the wheel
     goes on, the tooth then at the bottom catches the pallet I and drives the pendulum to the left (the impulse), and leaves it; the end
     of the lever meanwhile has ridden over the click's top and down its sloping back, so the stop is down again to catch the next tooth.
     Swinging right, the click meets the lever's end with its back and, being free to turn that way on its pivot, folds under it and
     springs up again behind it; the lever does not move. One tooth per full swing. The lever's and the click's motions are worked out
     from their shapes (the lever's end is a round tip; the click is turned or the lever lifted just as far as their outlines require);
     the wheel is worked out by contact against the stop and the pallet. */
  const hyp2 = Math.hypot;
  const rotP = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
  function sdPoly(pts, x, y) { const d = edgeDist(pts, x, y); return inPoly(pts, x, y) ? -d : d; }
  const memo = new Map();
  function build(P) {
    const { amp, sI, hc, Lp } = P, z = 8, R = 6, rr = 4.2, p = TAU / z, a = 0.3, rT = 0.3;
    const Pv = [0, Lp], Am = Math.asin(amp / Lp), th = t => Am * Math.sin(TAU * t);
    const toW = (q, t) => { const r = rotP([q[0], q[1] - Lp], th(t)); return [Pv[0] + r[0], Pv[1] + r[1]]; };   // plate frame -> world
    const L = [6.6, 6.0], T0 = [-1.0, -10.5], Cp = [0.5, -12.3];          // lever's pivot, its tip at rest; click's pivot (plate frame)
    // the click (in its own frame, its pivot at the origin at its right-hand end): a vertical left face, a rounded top, a long back
    // sloping gently down to the pivot (so the lever's tip rides down it), and a short tail beyond the pivot that rests on a stop pin
    const click = [[-3.0, -0.4], [-3.0, hc - 0.3]]; for (let i = 1; i <= 5; i++) { const u = PI - PI / 2 * i / 5; click.push([-2.7 + 0.3 * Math.cos(u), hc - 0.3 + 0.3 * Math.sin(u)]); }
    click.push([0.1, hc - 1.05], [0.55, 0.2], [1.3, -0.15], [1.2, -0.5], [0.3, -0.6], [-2.8, -0.6]);
    const clickW = (t, psi) => click.map(q => toW([Cp[0] + rotP(q, psi)[0], Cp[1] + rotP(q, psi)[1]], t));
    const tipAt = lam => { const r = rotP([T0[0] - L[0], T0[1] - L[1]], lam); return [L[0] + r[0], L[1] + r[1]]; };
    // the lever's and the click's motion, over one swing (table), as far as the outlines require
    const NL = 1200, lamT = new Float64Array(NL + 1), psiT = new Float64Array(NL + 1); let jumpLP = 0, trouble = 0;
    const clear = (t, lam, psi) => { const q = tipAt(lam); return sdPoly(clickW(t, psi), q[0], q[1]) >= rT; };
    // worked through the swing in order from the right-hand end (where nothing touches), each from where it was a moment before: if it is
    // now inside the outline it is pushed out just far enough, else it comes back towards rest as far as the outline lets it
    const follow = (v, f, mx, push = true) => { const h = 0.0005; if (!f(v)) { if (!push) return v; let lo = v, hi = v + h; while (!f(hi)) { lo = hi; hi += h; if (hi > mx) { trouble++; return mx; } } for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m)) hi = m; else lo = m; } return hi; }
      while (v > 0 && f(Math.max(0, v - h))) v = Math.max(0, v - h); if (v > 0) { let lo = v - h, hi = v; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (f(m)) hi = m; else lo = m; } v = hi; } return v; };
    let lamS = 0, psS = 0; const i0 = NL / 4;
    for (let n = 0; n <= NL; n++) { const i = (i0 + n) % NL, t = i / NL, left = Math.cos(TAU * t) < 0;
      if (left) { psS = follow(psS, s => clear(t, -lamS, s), 1.2, false); lamS = follow(lamS, l => clear(t, -l, psS), 0.4); }   // going left the click is held by its pin: the lever gives
      else { lamS = follow(lamS, l => clear(t, -l, psS), 0.4, false); psS = follow(psS, s => clear(t, -lamS, s), 1.2); }   // going right the lever stays on its banking: the click gives
      lamT[i] = -lamS; psiT[i] = psS; }
    lamT[NL] = lamT[0]; psiT[NL] = psiT[0];
    for (let i = 1; i <= NL; i++) jumpLP = Math.max(jumpLP, Math.abs(lamT[i] - lamT[i - 1]) * 18);   // (the click, once the lever's tip is past it, springs back up on its own: that may be sudden)
    const look = (T, t) => { const u = (t - Math.floor(t)) * NL, i = Math.min(NL - 1, Math.floor(u)), v = u - i; return T[i] * (1 - v) + T[i + 1] * v; };
    const lev = t => look(lamT, t), psi = t => look(psiT, t);
    let lamMin = 0; for (let i = 0; i <= NL; i++) lamMin = Math.min(lamMin, lamT[i]);
    // the stop on the lever's curved arm (world, lever at rest) and the pallet I (plate frame) on the crossbar
    const thS = 66.2 * D, xs = R * Math.cos(thS), stopW = [[xs, 5.15], [xs + 0.75, 5.15], [xs + 0.75, 6.5], [xs, 6.5]];
    const stopL = stopW.map(q => [q[0] - L[0], q[1] - L[1]]);
    const Ipl = [[sI - 2.6, -7.2], [sI, -7.2], [sI, -(R - a)], [sI - 2.6, -(R - a)]];
    const Iloc = Ipl.map(q => [q[0], q[1] - Lp]);
    const tooth = [pol(rr - 0.8, 0.35 * p), pol(rr, 0.35 * p), [R, 0], pol(rr, -0.03 * p), pol(rr - 0.8, -0.03 * p)];   // hooked forward (the wheel turns clockwise)
    const poseL = t => ({ x: L[0], y: L[1], a: lev(t) }), poseP = t => ({ x: Pv[0], y: Pv[1], a: th(t) });
    const E = escRun({ z, sgn: -1, tooth, rr, Rt: R + 0.01, N: 720, ds: 0.06, pieces: [{ pts: stopL, pose: poseL }, { pts: Iloc, pose: poseP }] });
    // the impulse: where the wheel goes on slowly (not a free run) while touching I
    let imp = 0, impDir = 0; const N = E.N;
    for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a0 = E.aAt(t), da = E.aAt(t + 1 / N) - a0; if (da < 1e-7 || da > 1.5 * D) continue;
      const Pq = poseP(t), c = Math.cos(Pq.a), s = Math.sin(Pq.a); let near = false;
      for (let k = 0; k < z && !near; k++) { const tp = pol(R, -a0 - k * p), lx = (tp[0] - Pq.x) * c + (tp[1] - Pq.y) * s, ly = -(tp[0] - Pq.x) * s + (tp[1] - Pq.y) * c; if (Math.abs(sdPoly(Iloc, lx, ly)) < 0.03) near = true; }
      if (near) { imp += da; impDir += Math.sign(-Math.cos(TAU * t)); } }
    return { z, R, rr, p, a, rT, Pv, Lp, th, toW, L, T0, Cp, click, clickW, tipAt, lev, psi, lamMin, jumpLP, trouble, stopW, stopL, Ipl, tooth, E, imp, impDir, amp, sI, hc };
  }
  const get = P => { const k = [P.amp, P.sI, P.hc, P.Lp].join(); if (!memo.has(k)) { memo.set(k, build(P)); if (memo.size > 12) memo.delete(memo.keys().next().value); } return memo.get(k); };
  S[308] = m => {
    const B = get(m.params), { z, R, rr, p, Pv, Lp, th, L, T0, Cp, click, E, Ipl, stopL, tooth, rT } = B;
    m.baseSpeed = 1 / 2.4;
    // ---- the pendulum: two side bars P and the crossbar carrying I and C (drawn in its own frame, origin at the wheel's centre at mid-swing)
    const pend = m.kin(Pv[0], Pv[1], 0, 1); pend.label = 'pendulum P';
    const lc = q => [q[0], q[1] - Lp];
    const xb = B.amp + R + 2.3;   // half the frame's width: the side bars stay clear of the wheel's teeth at the ends of the swing
    const side = s => { const o = []; for (let i = 0; i <= 20; i++) { const y = -16.5 + 28 * i / 20; o.push([s * (xb - 1.4 * Math.cos(PI * (y + 2.5) / 28)), y]); }
      const b = o.map(q => [q[0] + s * 2.2, q[1]]).reverse(); return o.concat(b).map(lc); };
    const bar = []; for (let i = 0; i <= 24; i++) { const x = (xb - 0.8) * (i / 12 - 1); bar.push([x, -7.0 - 0.5 * Math.cos(PI * (i / 24 - 0.5))]); }
    for (let i = 24; i >= 0; i--) { const x = (xb - 0.8) * (i / 12 - 1); bar.push([x, -14.4 + 0.5 * Math.cos(PI * (i / 24 - 0.5))]); }
    m.draw(pend, R2 => { R2.poly(bar.map(lc), 'brass', 1.1); R2.poly(side(-1), 'brass', 1.1); R2.poly(side(1), 'brass', 1.1);
      R2.poly(Ipl.map(lc), 'steel', 1); for (const f of [0.25, 0.75]) { const q = lc([Ipl[0][0] + (Ipl[1][0] - Ipl[0][0]) * f, (Ipl[0][1] + Ipl[2][1]) / 2]); R2.circle(q[0], q[1], 0.16, 'ink', 0.4); }
      const cp = lc(Cp); R2.circle(cp[0] + 1.05, cp[1] - 0.85, 0.28, 'iron', 0.7); });   // the click's stop pin, under its tail
    m.script(pend, t => ({ x: Pv[0], y: Pv[1], a: th(t) }));
    // ---- the click C on its pivot on the crossbar
    const clk = m.kin(0, 0, 0, 4); clk.label = 'click C';
    m.draw(clk, R2 => { R2.poly(click, 'steel', 1); R2.circle(0, 0, 0.3, 'paper', 0.8); });
    m.script(clk, t => { const q = B.toW(Cp, t); return { x: q[0], y: q[1], a: th(t) + B.psi(t) }; });
    // ---- the escape-wheel
    const outline = []; for (let k = 0; k < z; k++) for (let i = 1; i <= 3; i++) outline.push(rotP(tooth[i], -k * p));
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'escape-wheel';
    m.draw(wheel, R2 => { const g = R2.g; R2.poly(outline, 'brass', 1.05); R2.circle(0, 0, rr - 1.4, 'paper', 0.9);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2 + 0.3); R2.rect(0, -0.45, rr - 1.2, 0.9, 'brass', 0.8); g.restore(); } R2.circle(0, 0, 1.0, 'brass', 1); R2.circle(0, 0, 0.4, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    // ---- the lever Q: a long straight arm to its round tip, a curved arm over the wheel to the stop
    const lev = m.kin(L[0], L[1], 0, 3); lev.label = 'lever Q';
    const tl = [T0[0] - L[0], T0[1] - L[1]], Ll = hyp2(tl[0], tl[1]), ua = [tl[0] / Ll, tl[1] / Ll], na = [-ua[1], ua[0]];
    const arm = [[na[0] * 0.55, na[1] * 0.55], [tl[0] + na[0] * 0.3, tl[1] + na[1] * 0.3], [tl[0] - na[0] * 0.3, tl[1] - na[1] * 0.3], [-na[0] * 0.55, -na[1] * 0.55]];
    const sc = stopL.reduce((a, b) => [a[0] + b[0] / 4, a[1] + b[1] / 4], [0, 0]), curve = [];
    for (let i = 0; i <= 16; i++) { const u = i / 16, mid = [sc[0] * 0.5, sc[1] * 0.5 + 2.6]; const q = [(1 - u) * (1 - u) * 0 + 2 * u * (1 - u) * mid[0] + u * u * sc[0], (1 - u) * (1 - u) * 0 + 2 * u * (1 - u) * mid[1] + u * u * (sc[1] + 0.4)]; curve.push(q); }
    m.draw(lev, R2 => { R2.polyline(curve, 'ink', 3.2); R2.polyline(curve, 'steel', 2.0); R2.poly(arm, 'steel', 1.05); R2.poly(stopL, 'iron', 1);
      R2.circle(tl[0], tl[1], rT, 'steel', 0.9); R2.circle(0, 0, 0.75, 'steel', 1); R2.circle(0, 0, 0.3, 'paper', 0.8); });
    m.script(lev, t => ({ x: L[0], y: L[1], a: B.lev(t) }));
    m.addPin(lev, m.ground, L[0], L[1]);
    // the lever's cock (fixed, above) and its banking pin (the lever's spring keeps it there)
    const bank = (() => { const q = [T0[0] - L[0], T0[1] - L[1]], f = 0.55, b = [L[0] + q[0] * f - na[0] * 0.85, L[1] + q[1] * f - na[1] * 0.85]; return b; })();
    m.drawUnder(R2 => { R2.rect(L[0] - 2.2, L[1] + 0.2, 4.4, 4.6, 'iron', 1); R2.circle(L[0], L[1] + 3, 0.7, 'paper', 0.8); R2.circle(bank[0], bank[1], 0.3, 'iron', 0.8); });
    m.drawOver(R2 => { const t = m.phase(), w = q => B.toW(q, t), I0 = w([Ipl[1][0] + 0.7, Ipl[2][1] + 0.2]), c0 = w([Cp[0] - 1.2, Cp[1] + 2.6]), q0 = B.tipAt(B.lev(t));
      R2.text('I', I0[0], I0[1], { size: 10 }); R2.text('C', c0[0], c0[1], { size: 10 }); R2.text('Q', q0[0] - 1.2, q0[1] + 0.6, { size: 10 });
      const pl = w([-xb - 1.4, -15.6]), pr = w([xb + 1.4, -15.6]); R2.text('P', pl[0] - 1.6, pl[1], { size: 11 }); R2.text('P', pr[0] + 1.6, pr[1], { size: 11 }); });
    // ---- what must hold
    escChecks(m, E, wheel, -1, 'stop or pallet I');
    m.touch('the impulse: a tooth drives I only with the pendulum going left (at least 10° of the wheel per swing)', () => (B.imp > 10 * D ? 0 : 1) + (B.impDir > 0 ? 0 : 1), 0.5);
    m.touch('the lever’s tip is never inside the click, and the lever moves without a jump (the click springs back freely once the tip is past)', mm => { const t = mm.phase(), q = B.tipAt(B.lev(t)), d = sdPoly(B.clickW(t, B.psi(t)), q[0], q[1]); return Math.max(0, rT - d - 1e-6) + (B.jumpLP > 0.4 ? 1 : 0) + B.trouble; }, 0.01);
    m.touch('the lever moves only on the swing to the left, the click only on the swing to the right', mm => { const t = mm.phase(), left = Math.cos(TAU * t) < 0; return left ? B.psi(t) : Math.abs(B.lev(t)); }, 1e-9);
    m.touch('the pendulum is free (no part touching it but the wheel at I and the lever at C) at the ends of its swing', () => Math.abs(B.lev(0.75)) + B.psi(0.25) + B.psi(0.75) + Math.abs(B.lev(0.25)), 1e-9);
    m.measure('Wheel turned while driving I (impulse)', () => (B.imp / D).toFixed(1) + '° of the 45° per swing');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Pendulum', unit: '°', fn: mm => th(mm.phase()) / D },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => E.aAt(mm.phase()) / D }, { label: 'Lever Q', unit: '°', fn: mm => -B.lev(mm.phase()) / D }, { label: 'Click C', unit: '°', fn: mm => B.psi(mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['The pendulum is touched only while the click lifts the lever and while I takes the impulse, both on the swing to the left; for the rest of its swing it is free.'] };
    const vx = xb + B.amp + 3.8; m.setView(-vx, -17.5, vx, 9);
    m.touch('the frame’s side bars stay clear of the wheel’s teeth', () => Math.max(0, R + 0.3 - (xb - 1.4 - B.amp)), 0.01);
  };
  S[308].params = [
    { key: 'amp', label: 'Swing of the pendulum at the wheel (each way)', min: 4, max: 6, step: 0.1, value: 4.5, unit: 'mm' },
    { key: 'sI', label: 'Pallet I’s working face right of the wheel’s centre (mid-swing)', min: 0.6, max: 1.7, step: 0.05, value: 1.2, unit: 'mm' },
    { key: 'hc', label: 'Height of the click', min: 2.4, max: 2.75, step: 0.05, value: 2.6, unit: 'mm' },
    { key: 'Lp', label: 'Pendulum length', min: 150, max: 600, step: 10, value: 300, unit: 'mm' }
  ];
  S[308].feasible = p => { const B = get(p), E = B.E;
    if (B.trouble || B.jumpLP > 0.4) return 'The click cannot pass the lever’s tip smoothly with this height.';
    if (E.trouble || E.nT !== 1 || E.repErr > 1e-6) return 'The wheel does not go on exactly one tooth per swing with these proportions.';
    if (E.worst > 0.03) return 'A tooth runs into the stop or the pallet.';
    if (B.imp < 10 * D || B.impDir <= 0) return 'The tooth does not drive I on the swing to the left.';
    return null; };
  S[308].note = 'Brown’s figure is too small to show the working shapes. The lever’s stop is taken to hold a tooth at the top of the wheel, and the click to have a sloping back, so that the lever’s end rides over it and lets the stop down again in time to catch the next tooth; on the return the click folds under the lever’s end, which stays put (its spring is taken to be stronger than the click’s).';
})();
