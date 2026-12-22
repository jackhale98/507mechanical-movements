/* No. 309: Mudge's gravity escapement: two weighted pallets on separate arbors are lifted by the wheel and released by the pendulum, whose impulse is the pallet's weight falling with it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, D = PI / 180;
  const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  /* ---- gravity escapement engine (a copy in each of Nos. 309-312) ----
     The wheel (teeth, and/or pins, in layers) is urged forward (sgn: +1 anticlockwise). Each weighted arm turns on its own pivot C; its
     angle al >= 0 is "raised" (world turn = sig * al). An arm falls by its weight as low as it can: to its banking (al = 0), or onto the
     pendulum's rod (its pin must stay on its own side of the rod), or onto a tooth (it is lifted by the wheel as far as needed to clear
     it). A tooth that could only be cleared by lifting the arm more than `liftMax` (it bears on a dead stop) blocks the wheel. At each
     instant the wheel stands as far forward as the arms allow; swing after swing is run until one repeats the one before. */
  const ghyp = (x, y) => Math.sqrt(x * x + y * y);
  function gInPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function gEdge(pts, x, y) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0] - ax, by = pts[i][1] - ay;
    const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, ghyp(x - ax - u * bx, y - ay - u * by)); } return d; }
  const gSamp = (pts, d) => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = ghyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / d));
    for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  const gBox = pts => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, x1, y0, y1]; };
  function gravRun(cfg) {
    const { z, sgn, arms, pend } = cfg, p = 2 * Math.PI / z, N = cfg.N || 360, ds = cfg.ds || 0.1, liftMax = cfg.liftMax, dA = cfg.dA || liftMax / 24;
    const layers = {}; for (const [k, L] of Object.entries(cfg.layers)) { const tA = L.tooth.map(q => Math.atan2(q[1], q[0])), tB = gBox(L.tooth);
      layers[k] = { tooth: L.tooth, tB, tS: gSamp(L.tooth, ds), Rt: L.Rt, rr: L.rr || 0, aLo: Math.min(...tA), aHi: Math.max(...tA), tR: Math.max(...L.tooth.map(q => ghyp(q[0], q[1]))) }; }
    for (const A of arms) for (const pc of A.pieces) { pc.s = gSamp(pc.pts, ds); pc.b = gBox(pc.pts); pc.rad = ghyp(pc.b[1] - pc.b[0], pc.b[3] - pc.b[2]) / 2; const cx = (pc.b[0] + pc.b[1]) / 2, cy = (pc.b[2] + pc.b[3]) / 2, rc = ghyp(cx, cy);
      pc.ang = Math.atan2(cy, cx); pc.half = Math.min(Math.PI, Math.asin(Math.min(1, ghyp(pc.b[1] - pc.b[0], pc.b[3] - pc.b[2]) / 2 / Math.max(rc, 1e-6))) + 0.35); }
    const inW = (L, x, y) => { const r = ghyp(x, y); if (r >= L.Rt) return false; if (r <= L.rr) return true; const ang = Math.atan2(y, x);
      for (let k = Math.ceil((ang - L.aHi) / p); k * p <= ang - L.aLo; k++) { const c = Math.cos(k * p), s = Math.sin(k * p), qx = x * c + y * s, qy = y * c - x * s;
        if (qx < L.tB[0] || qx > L.tB[1] || qy < L.tB[2] || qy > L.tB[3]) continue; if (gInPoly(L.tooth, qx, qy)) return true; } return false; };
    // does arm A at angle al meet the wheel at forward turn a?
    function meets(A, al, a, deep) { const W = sgn * a, cW = Math.cos(W), sW = Math.sin(W), g = A.sig * al, c = Math.cos(g), s = Math.sin(g); let worst = 0;
      for (const pc of A.pieces) { const L = layers[pc.layer];
        // nothing to do if no tooth's box comes near the piece's circle
        const bx = (pc.b[0] + pc.b[1]) / 2 - A.C[0], by = (pc.b[2] + pc.b[3]) / 2 - A.C[1], wx0 = A.C[0] + bx * c - by * s, wy0 = A.C[1] + bx * s + by * c, dc = ghyp(wx0, wy0), rc = pc.rad;
        if (dc - rc > L.Rt) continue;
        if (dc - rc > L.rr) { let near = false; for (let k = 0; k < z && !near; k++) { const ca = Math.cos(W + k * p), sa = Math.sin(W + k * p), qx = wx0 * ca + wy0 * sa, qy = wy0 * ca - wx0 * sa;
          near = qx > L.tB[0] - rc && qx < L.tB[1] + rc && qy > L.tB[2] - rc && qy < L.tB[3] + rc; } if (!near) continue; }
        for (const q of pc.s) { const dx = q[0] - A.C[0], dy = q[1] - A.C[1], x = A.C[0] + dx * c - dy * s, y = A.C[1] + dx * s + dy * c; if (x * x + y * y >= L.Rt * L.Rt) continue;
          if (inW(L, x * cW + y * sW, y * cW - x * sW)) { if (!deep) return 1; worst = Math.max(worst, 0.02); } }
        for (let k = 0; k < z; k++) { const dk = Math.atan2(Math.sin(W + k * p - pc.ang), Math.cos(W + k * p - pc.ang)); if (Math.abs(dk) > pc.half + 0.6) continue; const ca = Math.cos(W + k * p), sa = Math.sin(W + k * p);
          for (const q of L.tS) { const wx = q[0] * ca - q[1] * sa - A.C[0], wy = q[0] * sa + q[1] * ca - A.C[1], lx = A.C[0] + wx * c + wy * s, ly = A.C[1] - wx * s + wy * c;
            if (lx < pc.b[0] || lx > pc.b[1] || ly < pc.b[2] || ly > pc.b[3] || !gInPoly(pc.pts, lx, ly)) continue; if (!deep) return 1; worst = Math.max(worst, gEdge(pc.pts, lx, ly)); } } }
      return deep ? worst : 0; }
    // the arm's lowest angle allowed by its banking and the pendulum's rod
    function base(A, t) { const th = pend.th(t), dir = [Math.sin(th), -Math.cos(th)], clear = al => { const g = A.sig * al, dx = A.pin[0] - A.C[0], dy = A.pin[1] - A.C[1];
        const x = A.C[0] + dx * Math.cos(g) - dy * Math.sin(g) - pend.S[0], y = A.C[1] + dx * Math.sin(g) + dy * Math.cos(g) - pend.S[1]; return A.side * (x * dir[1] - y * dir[0]) * -1 >= pend.hw + A.pr; };
      if (clear(0)) return 0; let lo = 0, hi = 0.02; while (!clear(hi) && hi < 1) { lo = hi; hi *= 2; } for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (clear(m)) hi = m; else lo = m; } return hi; }
    // a stateful run: each step the arms first fall (by their weight) as far as their banking, the rod or a tooth lets them, or are
    // pushed up by the rod; then the wheel goes forward in small steps, lifting any arm whose sloping face a tooth bears on (a little
    // at a time); a tooth that could only be cleared by a sudden large lift is on a dead stop, and the wheel stops there.
    const eps = cfg.eps || p / 240, dMax = cfg.dMax || liftMax / 6;   // dMax: the most an arm may be lifted for one step eps of the wheel (a steeper face is a stop)
    let trouble = 0;
    const fall = (A, al, b, a) => { if (b >= al) return b; if (al - b > 1e-5 && meets(A, al - 1e-5, a) && !meets(A, al, a)) return al;   // (still resting where it was)
      if (meets(A, b, a)) { let lo = b, hi = al; if (meets(A, al, a)) return al; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (meets(A, m, a)) lo = m; else hi = m; } return hi; } return b; };
    const liftOff = (A, al, a, cap) => { if (!meets(A, al, a)) return al; if (meets(A, al + cap, a)) return null; let lo = al, hi = al + cap; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (meets(A, m, a)) lo = m; else hi = m; } return hi; };
    function step(st, t) { const al = st.al.map((v, j) => fall(arms[j], v, base(arms[j], t), st.a));
      let a = st.a, n = 0; const aMax = st.a + (cfg.vmax ? cfg.vmax / N : 1e9);   // a fly may limit the wheel's speed
      while (n++ < 2400) { if (a >= aMax) break; const na = Math.min(a + eps, aMax), nl = al.map((v, j) => liftOff(arms[j], v, na, dMax)); if (nl.some(v => v === null)) {
          if (al.some((v, j) => liftOff(arms[j], v, a + eps / 50, dMax / 50) === null)) break;   // held where it is: no need to look closer
          let lo = a, hi = na; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2, ml = al.map((v, j) => liftOff(arms[j], v, m, dMax * (m - a) / eps)); if (ml.some(v => v === null)) hi = m; else { lo = m; for (let j = 0; j < al.length; j++) al[j] = ml[j]; } } a = lo; break; }
        a = na; for (let j = 0; j < al.length; j++) al[j] = nl[j]; }
      if (n >= 2400) trouble++; return { a, al }; }
    let st = { a: cfg.a0 || 0, al: arms.map(() => 0) }; const periods = [], alT = [];
    for (let rep = 0; rep < (cfg.reps || 12); rep++) { const tab = new Float64Array(N + 1), at = arms.map(() => new Float64Array(N + 1));
      for (let i = 0; i <= N; i++) { st = step(st, rep + i / N); tab[i] = st.a; for (let j = 0; j < arms.length; j++) at[j][i] = st.al[j]; } periods.push(tab); alT.push(at);
      if (rep >= 1) { const pr = periods[rep - 1], adv = tab[N] - tab[0]; let e = 0; for (let i = 0; i <= N; i++) e = Math.max(e, Math.abs(tab[i] - pr[i] - adv)); if (e < 2.5e-3 * p) break; } }   // (the small steps of the run need not fall alike every swing)
    const tab = periods[periods.length - 1], prev = periods[periods.length - 2], adv = tab[N] - tab[0], nT = Math.round(adv / p), AT = alT[alT.length - 1];
    let repErr = 0; for (let i = 0; i <= N; i++) repErr = Math.max(repErr, Math.abs(tab[i] - prev[i] - adv));
    const ex = adv - nT * p, tabP = Float64Array.from(tab, (v, i) => v - ex * i / N);
    const aAt = t => { const k = Math.floor(t), f = (t - k) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i; return k * nT * p + tabP[i] * (1 - v) + tabP[i + 1] * v; };
    const alAt = (j, t) => { const u = t - Math.floor(t), f = u * N, i = Math.min(N - 1, Math.floor(f)), v = f - i, A = AT[j]; return A[i] * (1 - v) + A[i + 1] * v; };
    let worst = 0; for (let i = 0; i <= N; i += 2) for (let j = 0; j < arms.length; j++) worst = Math.max(worst, meets(arms[j], AT[j][i] + 1e-9, tabP[i], true));
    // an arm falling from one instant to the next must not have come down through a tooth or pin
    for (let j = 0; j < arms.length; j++) for (let i = 1; i <= N; i++) { const u = AT[j][i - 1], v = AT[j][i]; if (u - v > 1e-3) for (let f = 1; f < 10; f++) if (meets(arms[j], u + (v - u) * f / 10, tab[i - 1])) worst = Math.max(worst, u - v); }
    let still = 0; for (let i = 0; i < N; i++) if (Math.abs(tabP[i + 1] - tabP[i]) < 1e-6) still++;
    return { p, N, aAt, alAt, AT, tab: tabP, adv, nT, repErr, trouble, worst, still: still / N, meets, base, liftOff, fall, periods: periods.length };
  }
  const gMemo = new Map();
  const gCached = (key, mk) => { if (!gMemo.has(key)) { gMemo.set(key, mk()); if (gMemo.size > 16) gMemo.delete(gMemo.keys().next().value); } return gMemo.get(key); };
  /* Brown's figure (units: a thirtieth of his figure's width; the wheel's centre at the origin): the two pallet arbors at C side by side
     near the pendulum's point of suspension; from each, an arm with a weight runs out and down to its pallet (B on the left, A on the
     right, among the wheel's upper teeth), and a long rod hangs down to a fork pin (Q, P) beside the pendulum's rod. Read so: the wheel
     turns anticlockwise; each pallet has, on the side the teeth come from, a sloping lifting face, ending in a hook whose face is an
     arc about the arm's own arbor (a dead stop). A tooth lifts the pallet along the sloping face and is stopped by the hook, which then
     holds the arm up by resting on it. The pendulum, swinging towards that side, meets the arm's pin, lifts the arm a little further
     and frees the tooth; the wheel runs half a tooth and lifts the other pallet. The freed arm rides on the pendulum to the end of its
     swing and comes back down with it to its banking: it falls further than the pendulum lifted it, by just the lift the wheel gave it,
     and that difference of weight is the impulse, the same whatever the wheel's force. Worked out by contact (see the engine above). */
  const P = (x, y) => [(x - 395) / 30, -(y - 535) / 30];
  const CL = P(370, 65), CR = P(430, 65), Sp = P(400, 45);
  S[309] = m => {
    const { amp, lift } = m.params, hk = m.params.hk ?? 0.45, z = 30, p = TAU / z, R = 9.7, rr = 8.5, Lp = 26.5, hw = 0.3, pr = 0.4, lam = lift * D, unl = 1.4 * D, dLift = 4 * D;
    const tooth = [pol(rr - 0.4, -0.36 * p), pol(rr, -0.36 * p), pol(R, 0), pol(rr, -0.1 * p), pol(rr - 0.4, -0.1 * p)];
    const rotAbout = (C, q, g) => { const dx = q[0] - C[0], dy = q[1] - C[1]; return [C[0] + dx * Math.cos(g) - dy * Math.sin(g), C[1] + dx * Math.sin(g) + dy * Math.cos(g)]; };
    // a pallet built from the lift it is to have: the tooth's point goes from phi1 - dLift (arm at rest) to phi1 (arm raised lam)
    const pallet = (C, sig, phi1) => {
      // the lifting face is the path of the tooth's point relative to the arm, the arm rising evenly as the wheel goes on: an even lift
      const face = []; for (let i = 0; i <= 10; i++) { const f = i / 10; face.push(rotAbout(C, pol(R, phi1 - dLift + f * dLift), -sig * f * lam)); }
      const P0 = face[0], P1 = face[10], r = [P1[0] - C[0], P1[1] - C[1]], rl = Math.hypot(r[0], r[1]), rh = [r[0] / rl, r[1] / rl], perp = [-rh[1] * sig, rh[0] * sig];
      const v0 = [-Math.sin(phi1), Math.cos(phi1)], v = [v0[0] * Math.cos(-sig * lam) - v0[1] * Math.sin(-sig * lam), v0[0] * Math.sin(-sig * lam) + v0[1] * Math.cos(-sig * lam)];
      const sg = Math.sign(v[0] * rh[0] + v[1] * rh[1]), mm = [sg * rh[0], sg * rh[1]], s = unl * rl, h = hk, ht = sig > 0 ? 0.24 : hk;   // the right-hand hook is thinner, so that its arm can fall past the next tooth to its banking
      const P2 = [P1[0] - perp[0] * s, P1[1] - perp[1] * s];       // the hook's face: an arc about the arbor (straight, it is short), dead to the tooth
      // the body behind the lifting face: off the face square to it, on the side the tooth pushes it
      const f0 = [face[1][0] - P0[0], face[1][1] - P0[1]], fl = Math.hypot(f0[0], f0[1]); let n0 = [-f0[1] / fl, f0[0] / fl]; if (n0[0] * perp[0] + n0[1] * perp[1] < 0) n0 = [-n0[0], -n0[1]];
      return face.concat([P2, [P2[0] + mm[0] * ht, P2[1] + mm[1] * ht], [P0[0] + n0[0] * h, P0[1] + n0[1] * h]]); };
    const palA = pallet(CR, 1, 45 * D), palB = pallet(CL, -1, 135 * D);
    const pinQ = [Sp[0] - hw - pr, CL[1] - Lp], pinP = [Sp[0] + hw + pr, CR[1] - Lp];
    const th = t => amp * D * Math.sin(TAU * t);
    const arms = [{ C: CR, sig: 1, side: 1, pin: pinP, pr, pieces: [{ pts: palA, layer: 'teeth' }] }, { C: CL, sig: -1, side: -1, pin: pinQ, pr, pieces: [{ pts: palB, layer: 'teeth' }] }];
    m._arms = arms;
    const G = m._G = gCached([amp, lift, hk].join(), () => gravRun({ z, sgn: 1, arms, pend: { S: Sp, hw, th }, layers: { teeth: { tooth, Rt: R + 0.01, rr } }, liftMax: lam + 1.2 * D, N: 360, ds: 0.09, eps: p / 240, dMax: 2 * lam / dLift * p / 240 }));
    m.baseSpeed = 1 / 2.4;
    const outline = []; for (let k = 0; k < z; k++) for (let i = 1; i <= 3; i++) { const q = tooth[i], c = Math.cos(k * p), s = Math.sin(k * p); outline.push([q[0] * c - q[1] * s, q[0] * s + q[1] * c]); }
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'escape-wheel';
    m.draw(wheel, R2 => { const g = R2.g; R2.poly(outline, 'brass', 1); g.beginPath(); g.arc(0, 0, rr - 1, 0, TAU); g.moveTo(1.2, 0); g.arc(0, 0, 1.2, 0, TAU, true); R2.fillStroke('paper', 0.8);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2 + PI / 4); R2.rect(0, -0.35, rr - 1.1, 0.7, 'brass', 0.7); g.restore(); } R2.circle(0, 0, 1.2, 'brass', 0.8); R2.circle(0, 0, 0.35, 'paper', 0.7); });
    m.script(wheel, t => ({ x: 0, y: 0, a: G.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const mkArm = (j, A, pal, label, ball) => { const part = m.kin(A.C[0], A.C[1], 0, 3); part.label = label;
      const loc = q => [q[0] - A.C[0], q[1] - A.C[1]], pl = pal.map(loc), pin = loc(A.pin), pm = loc(pal[10]), L = Math.hypot(pm[0], pm[1]); let nb = [pm[1] / L, -pm[0] / L]; if (nb[0] * A.sig < 0) nb = [-nb[0], -nb[1]];
      const st0 = [pm[0] * 0.5, pm[1] * 0.5], bl = [st0[0] + nb[0] * 3.2, st0[1] + nb[1] * 3.2]; void ball;
      m.draw(part, R2 => { R2.line(0, 0, pin[0], pin[1], 2.6); R2.line(0, 0, pin[0], pin[1], 1.5, 'steel'); R2.line(0, 0, pm[0], pm[1], 3.2); R2.line(0, 0, pm[0], pm[1], 2, 'steel');
        R2.poly(pl, 'steel', 1); R2.line(st0[0], st0[1], bl[0], bl[1], 1.6); R2.circle(bl[0], bl[1], 1.8, 'brass', 1); R2.circle(pin[0], pin[1], pr, 'iron', 0.9); R2.circle(0, 0, 0.7, 'steel', 1); R2.circle(0, 0, 0.3, 'paper', 0.8); });
      m.script(part, t => ({ x: A.C[0], y: A.C[1], a: A.sig * G.alAt(j, t) }));
      m.addPin(part, m.ground, A.C[0], A.C[1]); return part; };
    mkArm(0, arms[0], palA, 'pallet A (right)', P(640, 185)); mkArm(1, arms[1], palB, 'pallet B (left)', P(180, 185));
    const pend = m.kin(Sp[0], Sp[1], 0, 2); pend.label = 'pendulum';
    m.draw(pend, R2 => { R2.rect(-hw, -Lp - 6, 2 * hw, Lp + 6, 'iron', 0.9); });
    m.script(pend, t => ({ x: Sp[0], y: Sp[1], a: th(t) }));
    m.drawUnder(R2 => { R2.rect(Sp[0] - 3, Sp[1] + 0.5, 6, 1.4, 'iron', 1); R2.hatchRect(Sp[0] - 3, Sp[1] + 1.9, 6, 1.2, 1); for (const q of [P(180, 140), P(610, 140)]) R2.circle(q[0], q[1], 0.0, null, 0); });
    m.drawOver(R2 => { R2.text('A', palA[10][0] + 1.6, palA[10][1] + 1.6, { size: 10 }); R2.text('B', palB[10][0] - 1.8, palB[10][1] + 1.6, { size: 10 }); R2.text('C', Sp[0], Sp[1] + 3.6, { size: 10 });
      R2.text('P', pinP[0] + 1.4, pinP[1] - 0.6, { size: 10 }); R2.text('Q', pinQ[0] - 1.4, pinQ[1] - 0.6, { size: 10 }); });
    // ---- what must hold
    m.touch('contact run: the wheel goes on one tooth per full swing of the pendulum (anticlockwise), the same every swing', () => G.repErr / G.p + G.trouble + Math.abs(G.nT - 1), 5e-3);
    m.touch('no tooth ever inside a pallet (worst overlap over a swing)', () => G.worst, 0.03);
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wheel.body.getAngle() - G.aAt(mm.phase()))), 1e-6);
    m.touch('each arm rests on its banking, on the pendulum’s rod or on a tooth (never below the lowest of them)', mm => { const t = mm.phase(); let e = 0; for (let j = 0; j < 2; j++) e = Math.max(e, G.base(arms[j], t) - G.alAt(j, t)); return Math.max(0, e - 2e-4); }, 1e-3);
    m.measure('Wheel per full swing', () => G.nT + ' tooth (half at each pallet)');
    m.measure('Lift given by the wheel (the impulse)', () => lift.toFixed(1) + '° of the arm');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Pendulum', unit: '°', fn: mm => th(mm.phase()) / D },
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => G.aAt(mm.phase()) / D }, { label: 'Arm A raised', unit: '°', fn: mm => G.alAt(0, mm.phase()) / D }, { label: 'Arm B raised', unit: '°', fn: mm => G.alAt(1, mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['The pendulum is touched by the escapement only through the fork pins: it lifts each arm from where the wheel left it and lets it down to its banking, so the impulse is the arm’s weight times the wheel’s lift, whatever the force on the wheel.'] };
    m.setView(-14, -20, 14, 19);
  };
  S[309].params = [
    { key: 'amp', label: 'Swing of the pendulum (each way)', min: 5, max: 9, step: 0.25, value: 6.5, unit: '°' },
    { key: 'lift', label: 'Lift the wheel gives a pallet', min: 2, max: 4, step: 0.25, value: 3, unit: '°' }
  ];
  S[309].note = 'Brown does not show the shape of the pallets. Each is given a lifting face shaped so that the wheel lifts it evenly, ending in a hook whose face is an arc about its own arbor, so that the wheel is held there and holds the pallet up; the wheel’s teeth are drawn thinner and leaning forward, so the hook meets their points, and the fork pins are set close beside the pendulum rod, where Brown spreads them.';
})();
