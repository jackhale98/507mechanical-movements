/* No. 314: the lever chronometer escapement: pallets on a lever, like those of the lever escapement, only lock the wheel; the impulse is given by the wheel's teeth straight to a pallet C on the balance. */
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
  /* Brown's figure: the escape-wheel at the left; the balance's roller (a large disc with a notch) at the upper right with the pallet C
     standing out from it towards the wheel; the lever A hangs below the balance, its fork at the top taking the balance's pin, and its
     curved arm B at the bottom carrying the two pallets among the wheel's teeth on the right. Brown: the pallets look like those of the
     lever escapement (No. 296) but only lock the wheel, without impulse; the impulse is given by the wheel's teeth straight to C.
     Built from No. 296: the same lever and pallets (their locking faces struck from the lever's centre), with the impulse faces left
     off (each pallet ends where its lock ends, so a tooth leaving it drops freely to the other); the layout turned so the pallets work
     on the wheel's right side and the lever stands up to the balance; the wheel turns clockwise. The balance's pin swings the lever at
     each vibration (the lever's angle is exactly where the fork's centre line passes through the pin). On one of the two drops in each
     full swing a tooth at the upper right catches C, which has just come round, and drives it: the impulse, given to the balance
     going anticlockwise; on the other drop C is clear of the teeth. Worked out by contact (see the engine above). */
  function pallets(c) { // canonical: wheel anticlockwise at the origin, anchor centre P = (0, d); returns the two pallet outlines (anchor frame)
    const { z, R, d, n, lam, imp, Al, drop, thick } = c, p = TAU / z, P = [0, d], span = n * p, phE = PI / 2 - span / 2, phX = PI / 2 + span / 2, dl = p / 2 - drop * p, ext = 1.5 * D;
    const tip = f => pol(R, f), loc = (q, th) => rot([q[0] - P[0], q[1] - P[1]], -th);
    return [0, 1].map(side => {
      const g = side ? -1 : 1, ph0 = side ? phX : phE, knots = [[-g * (Al + ext), ph0], [g * lam, ph0], [g * (lam + imp), ph0 + dl]], face = [], nrm = [];
      for (let j = 0; j + 1 < knots.length; j++) { const [ta, fa] = knots[j], [tb, fb] = knots[j + 1], m2 = Math.max(2, Math.ceil(Math.abs(tb - ta) / (0.12 * D)));
        for (let i = j ? 1 : 0; i <= m2; i++) { const t = ta + (tb - ta) * i / m2, f = fa + (fb - fa) * i / m2; face.push(loc(tip(f), t)); nrm.push(rot([-Math.sin(f), Math.cos(f)], -t)); } }
      const back = [];
      for (let i = face.length - 1; i >= 0; i--) { const a = face[Math.max(0, i - 1)], b = face[Math.min(face.length - 1, i + 1)]; let nx = a[1] - b[1], ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1;
        nx /= l; ny /= l; if (nx * nrm[i][0] + ny * nrm[i][1] < 0) { nx = -nx; ny = -ny; } back.push([face[i][0] + nx * thick, face[i][1] + ny * thick]); }
      return face.concat(back);
    });
  }
  S[314] = m => {
    const { Ab, off, depth } = m.params, z = 15, R = 10, rr = 6.6, d = 11.6, lam = 1.6, imp = 0.5, Al = (lam + imp + 1.2) * D, rho = 30 * D, Lc = 14.9, rq = 2;
    const c = { z, R, d, n: 2.5, lam: lam * D, imp: imp * D, Al, drop: 0.1, thick: 0.8 }, p = TAU / z;
    const thB = t => Ab * D * Math.sin(TAU * t);
    const fPin = tb => Math.atan2(-rq * Math.sin(tb), Lc - rq * Math.cos(tb));
    const lever = t => { let tb = thB(t); tb = Math.max(-PI / 2, Math.min(PI / 2, tb)); return Math.max(-Al, Math.min(Al, fPin(tb))); };
    // canonical frame of No. 296 (wheel anticlockwise, anchor above at (0, d), lever along +x); world = canonical turned +90 degrees and
    // mirrored left to right, then turned clockwise by rho, as Brown has it: anchor low on the wheel's right, lever up, balance above, wheel clockwise
    const W = q => rot([q[1], q[0]], -rho);                           // (x, y) -> (y, x) is a quarter turn and a mirror
    const pal = escCached('p', () => pallets(c).map(pp => pp.map(q => { return W(q); })));   // anchor frame (origin at its centre)
    const toothC = [pol(rr - 0.8, -0.35 * p), pol(rr, -0.35 * p), pol(R, 0), pol(rr, 0.03 * p), pol(rr - 0.8, 0.03 * p)], tooth = toothC.map(W);
    const Pa = rot([d, 0], -rho), Cb = [Pa[0], Pa[1] + Lc];
    // the balance: anticlockwise angle th; in the canonical frame the lever's angle for balance angle tb; mirrored: world lever angle
    const leverW = t => -lever(t), poseL = t => ({ x: Pa[0], y: Pa[1], a: leverW(t) });
    const ri = Math.hypot(Cb[0], Cb[1]) - R + depth, cA = Math.atan2(-Cb[1], -Cb[0]) + off * D, roller = [];
    for (let i = 0; i <= 44; i++) { const a = cA + 0.12 + (TAU - 0.3) * i / 44; roller.push(pol(ri - depth - 0.6, a)); }
    const C = [pol(ri - depth - 1.0, cA - 0.05), pol(ri, cA - 0.05), pol(ri, cA + 0.06), pol(ri - depth - 1.0, cA + 0.1)];
    const poseB = t => ({ x: Cb[0], y: Cb[1], a: -thB(t) });
    const E = m._E = escCached([Ab, off, depth].join(), () => escRun({ z, sgn: -1, tooth, rr, Rt: R + 0.01, N: 960, ds: 0.08,
      pieces: pal.map(pp => ({ pts: pp, pose: poseL })).concat(depth > 0 ? [{ pts: roller, pose: poseB }, { pts: C, pose: poseB }] : []) }));
    // the same run without C: where the two differ, C held the wheel back, i.e. a tooth was driving C (the impulse)
    const E0 = escCached('noC' + Ab, () => escRun({ z, sgn: -1, tooth, rr, Rt: R + 0.01, N: 960, ds: 0.08, pieces: pal.map(pp => ({ pts: pp, pose: poseL })) }));
    let impW = 0, impDir = 0; { const N = 720; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a = E.aAt(t), b = E0.aAt(t) - E0.aAt(0) + E.aAt(0); if (b - a > 1e-4 && E.aAt(t + 1 / N) - a > 1e-7) { impW += E.aAt(t + 1 / N) - a; impDir += Math.sign(-Math.cos(TAU * t)); } } }
    m._impW = impW;
    m.baseSpeed = 1 / 3.2;
    const outline = []; for (let k = 0; k < z; k++) for (let i = 1; i <= 3; i++) outline.push(rot(tooth[i], -k * p));
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'escape-wheel';
    m.draw(wheel, R2 => { const g = R2.g; R2.poly(outline, 'brass', 1.05); R2.circle(0, 0, rr - 1.6, 'paper', 0.9);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2 + 0.3); R2.rect(0, -0.7, rr - 1.4, 1.4, 'brass', 0.8); g.restore(); } R2.circle(0, 0, 1.4, 'brass', 1); R2.circle(0, 0, 0.5, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const lev = m.kin(Pa[0], Pa[1], 0, 3); lev.label = 'lever A with the pallets B';
    const arms = pal.map(q => q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]));
    const y1 = Lc - rq, body = [[-0.9, -5.6], [0.9, -5.6], [0.7, y1 - 1.6], [1.3, y1 + 0.5], [0.42, y1 + 0.5], [0.42, y1 - 0.7], [-0.42, y1 - 0.7], [-0.42, y1 + 0.5], [-1.3, y1 + 0.5], [-0.7, y1 - 1.6]];
    const armPolys = arms.map(q => { const L = Math.hypot(q[0], q[1]), n = [-q[1] / L * 0.55, q[0] / L * 0.55]; return [[n[0], n[1]], [q[0] + n[0], q[1] + n[1]], [q[0] - n[0], q[1] - n[1]], [-n[0], -n[1]]]; });
    m.draw(lev, R2 => { K.onePiece(R2, [body, ...armPolys, ...pal]); R2.circle(0, 0, 1.0, 'paper', 1); R2.circle(0, 0, 0.4, 'ink', 0.5); });
    m.script(lev, poseL);
    m.addPin(lev, m.ground, Pa[0], Pa[1]);
    const bal = m.kin(Cb[0], Cb[1], 0, 2); bal.label = 'balance’s roller with the pallet C';
    m.draw(bal, R2 => { R2.poly(roller, 'steel', 1); R2.poly(C, 'iron', 1.05); R2.circle(0, 0, rq + 0.5, 'steel', 0.9); R2.circle(0, -rq, 0.38, 'iron', 0.9); R2.circle(0, 0, 0.5, 'paper', 0.9); });
    m.script(bal, poseB);
    m.addPin(bal, m.ground, Cb[0], Cb[1]);
    m.drawUnder(R2 => { for (const s of [-1, 1]) R2.circle(Pa[0] + s * (0.9 + 5 * Math.tan(Al) + 0.45), Pa[1] - 5, 0.45, 'iron', 0.8); });   // banking pins
    m.drawOver(R2 => { const t = m.phase(), a = -thB(t), cq = pol(ri + 1.0, cA + a); R2.text('C', Cb[0] + cq[0], Cb[1] + cq[1], { size: 10 }); const la = leverW(t), at = q => { const w = rot(q, la); return [Pa[0] + w[0], Pa[1] + w[1]]; }, qa = at([1.9, 4]), low = arms[0][1] < arms[1][1] ? arms[0] : arms[1], qb = at([low[0] - 0.6, low[1] - 2]);
      R2.text('A', qa[0], qa[1], { size: 10 }); R2.text('B', qb[0], qb[1], { size: 10 }); });
    escChecks(m, E, wheel, -1, 'pallets');
    m.touch('on one drop in each full swing a tooth drives C (the impulse), with the balance going anticlockwise', () => (impW > 6 * D ? 0 : 1) + (impDir > 0 ? 0 : 1), 0.5);
    m.touch('C never strikes a tooth back, on either swing (recoil of the wheel, degrees)', () => E.rec / D, 0.3);
    m.touch('while the lever moves, the balance’s pin is in its fork (on the fork’s centre line)', mm => { const t = mm.phase(), l = lever(t), l2 = lever(t + 1e-4); if (Math.abs(l2 - l) < 1e-12 || Math.abs(l) > Al - 1e-9) return 0;
      const tb = thB(t), pin = [Cb[0] - rq * Math.sin(tb), Cb[1] - rq * Math.cos(tb)], u = [Math.sin(l), Math.cos(l)], v = [pin[0] - Pa[0], pin[1] - Pa[1]]; return Math.abs(u[0] * v[1] - u[1] * v[0]); }, 1e-9);
    m.measure('Wheel per full swing', () => E.nT + ' tooth'); m.measure('Wheel’s travel driving C (impulse)', () => (impW / D).toFixed(1) + '° of its 12° beat (balance going ' + (impDir > 0 ? 'anticlockwise' : 'clockwise') + ')');
    m.measure('Balance free of the escapement', () => (E.still * 100).toFixed(0) + '% of the time (wheel at rest)');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Balance angle (anticlockwise)', unit: '°', fn: mm => -thB(mm.phase()) / D },
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => -E.aAt(mm.phase()) / D }, { label: 'Lever', unit: '°', fn: mm => leverW(mm.phase()) / D }],
      extra: [{ label: 'Impulse: wheel’s travel driving C', unit: '°', reduce: 'value', fn: () => impW / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['The pallets only lock: the balance itself does the unlocking at each vibration, and receives impulse at C only once in each full swing, as in the chronometer (No. 313).'] };
    m.setView(-12, -12, 20, 16);
  };
  S[314].params = [
    { key: 'Ab', label: 'Swing of the balance (each way)', min: 160, max: 260, step: 5, value: 220, unit: '°' },
    { key: 'off', label: 'Pallet C from the line of centres (balance at rest)', min: -29, max: -14, step: 1, value: -27, unit: '°' },
    { key: 'depth', label: 'C’s reach into the wheel', min: 0.14, max: 0.2, step: 0.01, value: 0.18, unit: 'mm' }
  ];
  S[314].feasible = p => { const m = K.probe(S[314], p); return K.escWhy(m._E) || (m._E.rec > 0.3 * D ? 'At these settings C strikes a locked tooth and knocks the wheel back: less reach, or C a little further round.' : m._impW < 6 * D ? 'At these settings C misses its tooth and gets little or no impulse: more reach, or C a little further round.' : null); };
  S[314].note = 'Brown gives no proportions. The lever and its pallets are those of No. 296 with the impulse faces cut down to a slight release bevel (half a degree of the lever), so that they only lock; they are set low on the wheel’s right side under the balance, as he draws them, and the pallet C on the balance’s roller is placed so that the tooth let go on the anticlockwise vibration drives it, while on the other vibration it is clear of the teeth.';
})();
