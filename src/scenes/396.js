/* No. 396: G. P. Reed's anchor-and-lever escapement: a lever whose one pallet gives impulse to the balance going one way, and a chronometer impulse pallet on the balance's roller that takes the impulse straight from the wheel going the other way; the wheel is unlocked and locked once for each impulse. */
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
    let last = null;   // the point last found in contact: tried first, as a held wheel is mostly held at the same place
    function contact(a, t, deep, only) { // a: the wheel's forward turn; returns true (or the worst overlap when deep); only: the one piece to try
      const W = sgn * a, cW = Math.cos(W), sW = Math.sin(W), cw = cW, sw = -sW; let worst = 0;
      if (last && !deep && !only) { const { L, pc, q, k } = last, P = pc.pose(t), c = Math.cos(P.a), s = Math.sin(P.a);
        if (k < 0) { const wx = P.x + q[0] * c - q[1] * s, wy = P.y + q[0] * s + q[1] * c; if (inWheel(L, wx * cw - wy * sw, wx * sw + wy * cw, false)) return true; }
        else { const ca = cW * KC[k] - sW * KS[k], sa = sW * KC[k] + cW * KS[k], wx = q[0] * ca - q[1] * sa - P.x, wy = q[0] * sa + q[1] * ca - P.y; if (inPoly(pc.pts, wx * c + wy * s, -wx * s + wy * c)) return true; } }
      for (const L of layers) for (const pc of L.pcs) { if (only && pc.pts !== only) continue; const P = pc.pose(t), c = Math.cos(P.a), s = Math.sin(P.a);
        const pcx = P.x + pc.c[0] * c - pc.c[1] * s, pcy = P.y + pc.c[0] * s + pc.c[1] * c, dc = hyp(pcx, pcy); if (dc - pc.r > L.Rt) continue;
        let near = dc - pc.r < L.rr; for (let k = 0; k < z && !near; k++) { const ca = cW * KC[k] - sW * KS[k], sa = sW * KC[k] + cW * KS[k]; near = hyp(L.tC[0] * ca - L.tC[1] * sa - pcx, L.tC[0] * sa + L.tC[1] * ca - pcy) <= L.tR + pc.r; }
        if (!near) continue;
        for (const q of pc.s) { const wx = P.x + q[0] * c - q[1] * s, wy = P.y + q[0] * s + q[1] * c; if (wx * wx + wy * wy >= L.Rt * L.Rt) continue;
          const d = inWheel(L, wx * cw - wy * sw, wx * sw + wy * cw, deep); if (d > 0) { if (!deep) { last = { L, pc, q, k: -1 }; return true; } worst = Math.max(worst, d); } }
        for (let k = 0; k < z; k++) { const ca = cW * KC[k] - sW * KS[k], sa = sW * KC[k] + cW * KS[k], tcx = L.tC[0] * ca - L.tC[1] * sa, tcy = L.tC[0] * sa + L.tC[1] * ca;
          if (hyp(tcx - pcx, tcy - pcy) > L.tR + pc.r) continue;
          for (const q of L.tS) { const wx = q[0] * ca - q[1] * sa - P.x, wy = q[0] * sa + q[1] * ca - P.y, lx = wx * c + wy * s, ly = -wx * s + wy * c;
            if (lx < pc.b[0] || lx > pc.b[1] || ly < pc.b[2] || ly > pc.b[3] || !inPoly(pc.pts, lx, ly)) continue; if (!deep) { last = { L, pc, q, k }; return true; } worst = Math.max(worst, edgeDist(pc.pts, lx, ly)); } }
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
    for (let k = 0; k < 180 && contact(a, 0, false); k++) a += p / 90;   // start clear of every piece, so the run cannot settle into running backwards
    for (let rep = 0; rep < (cfg.reps || 10); rep++) { const tab = new Float64Array(N + 1); for (let i = 0; i <= N; i++) { a = settle(a, rep + i / N); tab[i] = a; } periods.push(tab);
      if (rep >= 1) { const pr = periods[rep - 1], adv = tab[N] - tab[0]; let e = 0; for (let i = 0; i <= N; i++) e = Math.max(e, Math.abs(tab[i] - pr[i] - adv)); if (e < 1e-7) break; } }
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
    m.touch('no tooth ever inside the ' + label + ' over a full swing (worst overlap, drawing units)', () => E.worst, 0.02);
    m.touch('no tooth inside the ' + label + ' in this frame', mm => E.contact(sgn * wheel.body.getAngle(), mm.phase(), true), 0.05);   // looser: between two rows of the table a drop is drawn in a straight line
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wheel.body.getAngle() - sgn * E.aAt(mm.phase()))) , 1e-6);
  }
  /* Brown 396: "G. P. Reed's patent anchor and lever escapement for watches. The lever is so applied in combination with chronometer
     escapement that the whole impulse given balance in one direction is transmitted through lever, and whole impulse in opposite
     direction is transmitted directly to chronometer impulse pallet, locking and unlocking the escape-wheel but once at each impulse."
     His figure: the balance (a large plain ring) at the left with a notched roller on its arbor; the lever lying straight across from the
     roller to its pivot at the right, over the escape-wheel, which turns clockwise; a stirrup-shaped anchor round the wheel's right side.
     The figure does not show which pallet does what. Read so, as the text asks: the lever is that of the lever escapement (No. 296),
     the balance's pin swinging it from banking to banking at each vibration; of its two pallets, one (the one that frees the wheel as the
     balance turns clockwise) has a full impulse face, the other only a slight release bevel, so that it only locks. When the balance
     turns clockwise the lever unlocks the wheel and the tooth on the impulse pallet drives the lever, which drives the balance by its
     pin: the impulse through the lever. When the balance turns anticlockwise the lever unlocks the wheel again, but the tooth slips
     off the locking pallet at once and the next tooth on the left of the wheel catches the pallet C on the balance's roller, which has
     just come round, and drives it: the chronometer impulse, straight to the balance. Each impulse thus follows one unlocking and ends in
     one locking. The balance is set closer to the wheel than Brown draws it, so that C can reach the teeth.
     C has to come in among the teeth and out again both ways without touching the wheel except to be driven, so the parts are set out
     from C's bite (depth): be is the balance's turn, ga the wheel's, over half the time C is inside the circle of the teeth. When the
     wheel is held for the C impulse a tooth stands just short of where C comes in; let go, it follows C right across and lets it out;
     the wheel then falls to the lever's pallet with that tooth just clear of where C will come back in, going the other way. What is
     left of the tooth-space goes to the lever's impulse. That fixes the pallets' span, the balance's place and C's place on its roller.
     Built from No. 314 (same contact engine, pallets cut the same way). */
  function pallets(c) { // canonical: wheel anticlockwise at the origin, anchor centre P = (0, d); c.imp = [entry, exit] impulse angles
    const { z, R, d, n, Al } = c, p = TAU / z, P = [0, d], span = n * p, phE = PI / 2 - span / 2, phX = PI / 2 + span / 2, ext = 1.5 * D;
    const tip = f => pol(R, f), loc = (q, th) => rot([q[0] - P[0], q[1] - P[1]], -th);
    return [0, 1].map(side => {
      const imp = c.imp[side], dl = c.dl[side], lam = c.lam[side], thick = c.thick[side], g = side ? -1 : 1, ph0 = side ? phX : phE, knots = [[-g * (Al + ext), ph0], [g * lam, ph0], [g * (lam + imp), ph0 + dl]], face = [], nrm = [];
      for (let j = 0; j + 1 < knots.length; j++) { const [ta, fa] = knots[j], [tb, fb] = knots[j + 1], m2 = Math.max(2, Math.ceil(Math.abs(tb - ta) / (0.12 * D)));
        for (let i = j ? 1 : 0; i <= m2; i++) { const t = ta + (tb - ta) * i / m2, f = fa + (fb - fa) * i / m2; face.push(loc(tip(f), t)); nrm.push(rot([-Math.sin(f), Math.cos(f)], -t)); } }
      const back = [];
      for (let i = face.length - 1; i >= 0; i--) { const a = face[Math.max(0, i - 1)], b = face[Math.min(face.length - 1, i + 1)]; let nx = a[1] - b[1], ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1;
        nx /= l; ny /= l; if (nx * nrm[i][0] + ny * nrm[i][1] < 0) { nx = -nx; ny = -ny; } back.push([face[i][0] + nx * thick, face[i][1] + ny * thick]); }
      return face.concat(back);
    });
  }
  function build(P) {
    const { Ab, imp, depth } = P, z = 14, R = 10, rr = 6.6, d = 12, lam = 1.2, rel = 0.4, ri = 3.6, rq = 2.9, p = TAU / z;
    const Dw = R + ri - depth, bi = Math.acos((Dw * Dw + ri * ri - R * R) / (2 * Dw * ri)), ga = Math.asin(ri * Math.sin(bi) / R);   // C inside the circle of the teeth: ± bi of the balance, ± ga of the wheel
    const impS = [rel * D, imp * D];   // entry: a slight release bevel only; exit: the lever's impulse face
    const Al = (lam + imp + 1.2) * D;
    const x1 = ga + 1.4 * D, A1 = x1 + ga + 2.4 * D, dlS = [0.12 * p, 0.5 * (p - A1)];   // the waiting tooth, short of the line of centres; the wheel's turn at the C impulse; its turn on each pallet's bevel
    // the locking-only pallet lets the tooth go before the lever's half-way, so that the tooth it frees meets C as it comes in
    const l1 = 2.2 * D, lamS = [-l1, lam * D];
    const c = { z, R, d, n: 2 + A1 / p, lam: lamS, imp: impS, dl: dlS, Al, thick: [0.8, Math.min(0.8, 0.38 * (p - A1) * R)] };
    const bw = t => -Ab * D * Math.cos(TAU * t);                        // the balance’s angle (anticlockwise positive)
    // the balance's centre: at Dw from the wheel's (so that C reaches the teeth), and where the waiting tooth stands x1 short of the line of centres
    const psi = (K.mod((PI / 2 - c.n * p / 2 + x1 + PI / 2) / p + 0.5, 1) - 0.5) * p / D, Pa = [d, 0], Cb = [-Dw * Math.cos(psi * D), Dw * Math.sin(psi * D)], Lc = Math.hypot(Cb[0] - Pa[0], Cb[1] - Pa[1]);
    const be = Math.atan2(Pa[1] - Cb[1], Pa[0] - Cb[0]), l0 = Math.atan2(Cb[1] - Pa[1], Cb[0] - Pa[0]);
    const pinAt = b => [Cb[0] + rq * Math.cos(b + be), Cb[1] + rq * Math.sin(b + be)];
    const lever = t => { const b = Math.max(-PI / 2, Math.min(PI / 2, bw(t))), q = pinAt(b); return Math.max(-Al, Math.min(Al, K.wrap(Math.atan2(q[1] - Pa[1], q[0] - Pa[0]) - l0))); };
    // canonical frame of No. 296 turned a quarter and mirrored (as in No. 314): anchor at (d, 0) on the wheel's right, wheel clockwise
    const Wm = q => [q[1], q[0]];
    const pal = pallets(c).map(pp => pp.map(q => { const w = Wm([q[0], q[1] + d]); return [w[0] - d, w[1]]; }));
    const toothC = [pol(rr - 0.8, -0.35 * p), pol(rr, -0.35 * p), pol(R, 0), pol(rr, 0.03 * p), pol(rr - 0.8, 0.03 * p)], tooth = toothC.map(Wm);
    const poseL = t => ({ x: Pa[0], y: Pa[1], a: lever(t) });
    let b1 = -PI / 2, b2 = 0; for (let i = 0; i < 40; i++) { const b = (b1 + b2) / 2, q = pinAt(b); if (Math.abs(K.wrap(Math.atan2(q[1] - Pa[1], q[0] - Pa[0]) - l0)) > l1) b1 = b; else b2 = b; }   // the balance's place as the wheel is let go for C
    const off = (-bi - b1) / D + 5.5;   // C is then just inside the circle of the teeth
    const cA = Math.atan2(-Cb[1], -Cb[0]) - be + off * D, roller = [];   // in the roller's frame (turned by be, so the pin is at angle 0)
    for (let i = 0; i <= 44; i++) { const a = cA + 0.12 + (TAU - 0.3) * i / 44; roller.push(pol(ri - depth - 0.6, a)); }
    const C = [pol(ri - depth - 1.0, cA - 0.05), pol(ri, cA - 0.05), pol(ri, cA + 0.06), pol(ri - depth - 1.0, cA + 0.1)];
    const poseB = t => ({ x: Cb[0], y: Cb[1], a: bw(t) + be });
    const palP = pal.map(pp => ({ pts: pp, pose: poseL }));
    const E = escRun({ z, sgn: -1, tooth, rr, Rt: R + 0.01, N: 600, ds: 0.09, pieces: palP.concat([{ pts: roller, pose: poseB }, { pts: C, pose: poseB }]) });
    // the impulses: where the wheel goes on held back by C (C driven), or by a pallet while the lever moves (the lever driven)
    // (a drop is a quick run of the wheel, more than 1.2° in one step of the table; while it is driving the lever or C it goes slower;
    // the slight push on the locking pallet's release bevel is not counted)
    let impC = 0, dirC = 0, impL = 0, dirL = 0; const N = E.N;
    for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a = E.aAt(t), da = E.aAt(t + 1 / N) - a; if (da < 1e-7 || da > 1.2 * D) continue;
      const vb = Math.sign(Math.sin(TAU * t));
      if (E.contact(a + 3e-4, t, false, C)) { impC += da; dirC += vb; }
      else if (Math.abs(lever(t + 1 / N) - lever(t)) > 1e-9 && E.contact(a + 3e-4, t, false, pal[1])) { impL += da; dirL += vb; } }
    return { off, psi, A1, dlS, pinAt, be, l0, z, R, rr, d, Al, Lc, rq, ri, p, Pa, Cb, pal, tooth, roller, C, cA, bw, lever, poseL, poseB, E, impC, dirC, impL, dirL };
  }
  const memo = new Map();
  const get = P => { const k = [P.Ab, P.imp, P.depth].join(); if (!memo.has(k)) { memo.set(k, build(P)); if (memo.size > 16) memo.delete(memo.keys().next().value); } return memo.get(k); };
  S[396] = m => {
    const B = get(m.params), { z, R, rr, Pa, Cb, pal, tooth, roller, C, ri, rq, Lc, E, p } = B;
    m.baseSpeed = 1 / 3.2;
    const outline = []; for (let k = 0; k < z; k++) for (let i = 1; i <= 3; i++) outline.push(rot(tooth[i], -k * p));
    // the balance: a plain ring on the roller's arbor (it lies above the wheel and lever, as in Brown's figure, so it is drawn faint)
    const bal = m.kin(Cb[0], Cb[1], 0, 1); bal.label = 'balance with the roller and pallet C';
    const Rb = 15.5;
    m.draw(bal, R2 => { const g = R2.g; g.save(); g.globalAlpha = 0.55; g.beginPath(); g.arc(0, 0, Rb, 0, TAU); g.moveTo(Rb - 1.3, 0); g.arc(0, 0, Rb - 1.3, 0, TAU, true); R2.fillStroke('brass', 1);
      R2.rect(-Rb + 1.2, -0.55, 2 * Rb - 2.4, 1.1, 'brass', 0.8); g.restore(); });
    m.script(bal, B.poseB);
    m.addPin(bal, m.ground, Cb[0], Cb[1]);
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'escape-wheel';
    m.draw(wheel, R2 => { const g = R2.g; R2.poly(outline, 'brass', 1.05); R2.circle(0, 0, rr - 1.6, 'paper', 0.9);
      for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3 + 0.4); g.beginPath(); g.moveTo(0.9, 0.5); g.quadraticCurveTo(2.6, 2.8, rr - 1.4, 1.6); g.lineTo(rr - 1.4, 0.2); g.quadraticCurveTo(2.6, 1.6, 0.9, -0.5); g.closePath(); R2.fillStroke('brass', 0.8); g.restore(); }
      R2.circle(0, 0, 1.4, 'brass', 1); R2.circle(0, 0, 0.5, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const bal2 = m.kin(Cb[0], Cb[1], 0, 3); bal2.label = 'roller';
    m.draw(bal2, R2 => { R2.poly(roller, 'steel', 1); R2.poly(C, 'iron', 1.05); R2.circle(0, 0, rq + 0.6, 'steel', 0.9); R2.circle(rq, 0, 0.42, 'iron', 0.9); R2.circle(0, 0, 0.55, 'paper', 0.9); });
    m.script(bal2, B.poseB);
    const lev = m.kin(Pa[0], Pa[1], 0, 4); lev.label = 'lever with its anchor';
    const arms = pal.map(q => q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]));
    const Lf = Lc - rq;   // the fork's mouth
    m.draw(lev, R2 => { R2.g.save(); R2.g.rotate(B.l0 - PI);
      R2.poly([[3.2, -0.7], [5.2, -1.2], [6.2, 0], [5.2, 1.2], [3.2, 0.7], [-Lf + 2.2, 0.55], [-Lf + 0.9, 1.25], [-Lf - 0.6, 1.25], [-Lf - 0.6, 0.42], [-Lf + 0.9, 0.42], [-Lf + 0.9, -0.42], [-Lf - 0.6, -0.42], [-Lf - 0.6, -1.25], [-Lf + 0.9, -1.25], [-Lf + 2.2, -0.55]], 'steel', 1.05); R2.g.restore();
      for (const c0 of arms) R2.line(0, 0, c0[0], c0[1], 2.6, 'ink'), R2.line(0, 0, c0[0], c0[1], 1.6, 'steel');
      for (const q of pal) R2.poly(q, 'steel', 1.05); R2.circle(0, 0, 1.0, 'paper', 1); R2.circle(0, 0, 0.4, 'ink', 0.5); });
    m.script(lev, B.poseL);
    m.addPin(lev, m.ground, Pa[0], Pa[1]);
    m.drawUnder(R2 => { for (const s of [-1, 1]) R2.circle(Pa[0] - 7.5, s * 1.55, 0.45, 'iron', 0.8); });   // banking pins
    m.drawOver(R2 => { const t = m.phase(), cq = pol(ri + 1.1, B.cA + B.bw(t) + B.be);
      { const g = R2.g; g.save(); g.translate(Cb[0], Cb[1]); g.rotate(B.bw(t) + B.be); R2.poly(C, 'iron', 1.05); R2.circle(rq, 0, 0.42, 'brass', 0.9); g.restore(); }   /* C (in its own plane, below the lever's fork) and the pin drawn so they show */
      R2.text('C', Cb[0] + cq[0], Cb[1] + cq[1], { size: 10 }); R2.arrowArc(0, 0, R + 1.6, -2.1, -2.6); });
    escChecks(m, E, wheel, -1, 'pallets, roller and C');
    m.touch('impulse through the lever with the balance going one way, straight to C going the other way (at least 1° of the wheel each)',
      () => (B.impL > 1 * D ? 0 : 1) + (B.impC > 1 * D ? 0 : 1) + (Math.sign(B.dirL) * Math.sign(B.dirC) < 0 ? 0 : 1), 0.5);
    m.touch('the wheel is let go and locked twice per full swing: once for each impulse', () => { let n = 0; const T = E.tab, N = E.N, mv = i => Math.abs(T[(i % N) + 1] - T[i % N]) >= 1e-6; for (let i = 0; i < N; i++) if (mv(i) && !mv(i + 1)) n++; return Math.abs(n - 2); }, 1e-9);
    m.touch('while the lever moves, the balance’s pin is in its fork (on the fork’s centre line)', mm => { const t = mm.phase(), l = B.lever(t), l2 = B.lever(t + 1e-4); if (Math.abs(l2 - l) < 1e-12 || Math.abs(l) > B.Al - 1e-9) return 0;
      const pin = B.pinAt(B.bw(t)), u = [Math.cos(l + B.l0), Math.sin(l + B.l0)], v = [pin[0] - Pa[0], pin[1] - Pa[1]]; return Math.abs(u[0] * v[1] - u[1] * v[0]); }, 1e-9);
    const dn = v => v > 0 ? 'anticlockwise' : 'clockwise';
    m.measure('Impulse through the lever', () => (B.impL / D).toFixed(1) + '° of the wheel (balance going ' + dn(B.dirL) + ')');
    m.measure('Impulse straight to C', () => (B.impC / D).toFixed(1) + '° of the wheel (balance going ' + dn(B.dirC) + ')');
    m.analysis = { input: { label: 'Balance', unit: '°', fn: mm => mm.phase() * 360 },
      force: false, // no force block: an escapement: the mainspring drives the wheel, and the balance only times and releases it
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => -E.aAt(mm.phase()) / D }, { label: 'Lever', unit: '°', fn: mm => B.lever(mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      extra: [{ label: 'Impulse through the lever (wheel)', unit: '°', reduce: 'value', fn: () => B.impL / D }, { label: 'Impulse to C (wheel)', unit: '°', reduce: 'value', fn: () => B.impC / D }],
      notes: ['One impulse each way: through the lever going one way, straight from the wheel to the balance going the other.'] };
    m.setView(Cb[0] - Rb - 1, -Rb - 1.5, Pa[0] + 7.5, Rb + 1.5);
  };
  S[396].params = [
    { key: 'Ab', label: 'Swing of the balance (each way)', min: 140, max: 280, step: 5, value: 220, unit: '°' },
    { key: 'imp', label: 'Impulse angle of the lever’s impulse pallet', min: 2, max: 3.8, step: 0.1, value: 3, unit: '°' },
    { key: 'depth', label: 'C’s reach into the wheel', min: 0.1, max: 0.3, step: 0.05, value: 0.25, unit: 'mm' }
  ];
  S[396].feasible = p => { const B = get(p), E = B.E;
    if (E.trouble || E.nT !== 1 || E.repErr > 1e-6) return 'The wheel does not go on exactly one tooth per swing with these proportions.';
    if (E.worst > 0.02) return 'A tooth runs into a pallet or the roller.';
    if (B.impL < D || B.impC < D || Math.sign(B.dirL) * Math.sign(B.dirC) >= 0) return 'The impulses are not one through the lever and one to C, in opposite directions, with these proportions.';
    if (B.Al + 0.3 * D >= Math.asin(2.9 / B.Lc)) return 'The lever’s swing would be more than the balance’s pin can give it: less impulse.';
    return null; };
  S[396].note = 'Brown’s figure does not show which pallets lock and which give impulse; their functions here are inferred from his text. One lever pallet has a full impulse face and gives the impulse with the balance turning one way; the other only locks, with its lock cut short so that it frees the wheel early in the other swing, and the tooth so freed gives the impulse straight to the pallet C on the balance’s roller. The balance is set nearer the wheel than he draws it so that C can reach the teeth, and the parts are spaced so that C passes between two teeth on its way back.';
})();
