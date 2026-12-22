/* No. 310: the three-legged gravity escapement: pins near the centre of the escape-wheel lift the two pallets in turn, and the wheel's three legs are locked by the stops D and E on them. */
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
  /* Brown's figure: the two gravity pallets hang from two centres close under the pendulum's point of suspension and come down on each
     side of the three-legged wheel to the pendulum's rod at the bottom; on the left one is the stop D, on the right one the stop E, each
     in the path of the legs' points; near the wheel's centre three pins (between the legs, in a plane behind them) work on the pallets'
     inner arms, B on the left and A on the right. Read so (the arrangement of Grimthorpe's clock at Westminster): the wheel turns
     anticlockwise; while a leg rests on E, a pin has just lifted the left pallet by its arm B and holds it out; the pendulum swinging left
     takes the left pallet off that pin... the pendulum swinging right takes the right pallet out a little further than the pin left it,
     E slides off the leg's point, the wheel turns 60 degrees, a pin lifts the left pallet by B, and the next leg comes down on D. And so on,
     a pallet lifted at each beat; each falls back with the pendulum to its banking, so the pendulum's impulse is a pallet's weight
     through the lift the pin gave it. The stops' faces are arcs about the pallets' own centres (dead), so the locked wheel does not
     push the pallets. Worked out by contact (see the engine above): legs against the stops, pins against the arms B and A. */
  S[310] = m => {
    const { amp, lift } = m.params, z = 3, p = TAU / z, RL = 5, rpin = 1.0, pr0 = 0.22, lam = lift * D, dRun = 40 * D, unl = 1.2 * D;
    const CL = [-0.6, 16], CR = [0.6, 16], Sp = [0, 16.6], Lp = 28, hw = 0.3, pr = 0.4;
    const rotAbout = (C, q, g) => { const dx = q[0] - C[0], dy = q[1] - C[1]; return [C[0] + dx * Math.cos(g) - dy * Math.sin(g), C[1] + dx * Math.sin(g) + dy * Math.cos(g)]; };
    // the legs (long, slender, rounded points) and the pins, each repeated three times; leg 0 points along +x at wheel angle 0
    const leg = [[0.4, -0.22], [RL - 0.22, -0.12], [RL, 0], [RL - 0.22, 0.12], [0.4, 0.22]];
    const pinOff = 80 * D, pinPts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pinPts.push([rpin * Math.cos(pinOff) + pr0 * Math.cos(a), rpin * Math.sin(pinOff) + pr0 * Math.sin(a)]); }
    // a stop: its face an arc about the arm's centre C (straight, it is short) under or over the leg's point where it is to lock (arm raised lam)
    const stop = (C, sig, phiL) => { const T = rotAbout(C, pol(RL, phiL), -sig * lam), r = [T[0] - C[0], T[1] - C[1]], rl = Math.hypot(r[0], r[1]), rh = [r[0] / rl, r[1] / rl], perp = [-rh[1] * sig, rh[0] * sig];
      const v0 = [-Math.sin(phiL), Math.cos(phiL)], v = [v0[0] * Math.cos(-sig * lam) - v0[1] * Math.sin(-sig * lam), v0[0] * Math.sin(-sig * lam) + v0[1] * Math.cos(-sig * lam)];
      const sg = Math.sign(v[0] * rh[0] + v[1] * rh[1]), mm = [sg * rh[0], sg * rh[1]], s = unl * rl + 0.25, h = 0.7, back = 0.35;
      const A0 = [T[0] + perp[0] * back, T[1] + perp[1] * back], A1 = [T[0] - perp[0] * s, T[1] - perp[1] * s];
      // the stop's end is cut back along the way the leg's point leaves it, so that a freed leg does not catch on it
      const cut = Math.max(0, 1.35 * h * (v[0] * perp[0] + v[1] * perp[1]) / Math.abs(v[0] * rh[0] + v[1] * rh[1]));
      return [A0, A1, [A1[0] + mm[0] * h + perp[0] * cut, A1[1] + mm[1] * h + perp[1] * cut], [A0[0] + mm[0] * h, A0[1] + mm[1] * h]]; };
    // an arm's inner pallet: its face is the path of the pin's edge relative to the arm as the pin lifts it evenly over dRun of the wheel
    const pallet = (C, sig, phiS) => {
      // the path of the pin's centre relative to the arm: lifted evenly over dRun of the wheel, then held at the lift (a rest) to the lock
      const cp = []; for (let i = 0; i <= 12; i++) { const f = i / 12; cp.push(rotAbout(C, pol(rpin, phiS + f * dRun), -sig * f * lam)); }
      for (let i = 1; i <= 6; i++) cp.push(rotAbout(C, pol(rpin, phiS + dRun + i * 3 * D), -sig * lam));
      // the face: that path moved out by the pin's radius, on the side the pin pushes the arm (its lift)
      const face = cp.map((q, i) => { const a = cp[Math.max(0, i - 1)], b = cp[Math.min(cp.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty); let n = [-ty / tl, tx / tl];
        const r = [q[0] - C[0], q[1] - C[1]], perp = [-r[1] * sig, r[0] * sig]; if (n[0] * perp[0] + n[1] * perp[1] < 0) n = [-n[0], -n[1]]; return [q[0] + n[0] * pr0, q[1] + n[1] * pr0]; });
      const P0 = face[0], PN = face[face.length - 1], r = [PN[0] - C[0], PN[1] - C[1]], rl = Math.hypot(r[0], r[1]), perp = [-r[1] / rl * sig, r[0] / rl * sig], h = 0.5;
      return face.concat([[PN[0] + perp[0] * h, PN[1] + perp[1] * h], [P0[0] + perp[0] * h, P0[1] + perp[1] * h]]); };
    // lock on E (right) with a leg at 15 degrees; then, 60 degrees on, on D (left) with a leg at 195
    const stopE = stop(CR, 1, 15 * D), stopD = stop(CL, -1, 195 * D);
    const palB = pallet(CL, -1, (95 + 10) * D - 0 * D), palA = pallet(CR, 1, (275 + 10) * D);
    const pinQ = [Sp[0] - hw - pr, CL[1] - Lp], pinP = [Sp[0] + hw + pr, CR[1] - Lp];
    const th = t => amp * D * Math.sin(TAU * t);
    const arms = [{ C: CR, sig: 1, side: 1, pin: pinP, pr, pieces: [{ pts: stopE, layer: 'legs' }, { pts: palA, layer: 'pins' }] },
      { C: CL, sig: -1, side: -1, pin: pinQ, pr, pieces: [{ pts: stopD, layer: 'legs' }, { pts: palB, layer: 'pins' }] }];
    m._arms = arms;
    const G = m._G = gCached([amp, lift].join(), () => gravRun({ z, sgn: 1, arms, pend: { S: Sp, hw, th }, layers: { legs: { tooth: leg, Rt: RL + 0.01, rr: 0.45 }, pins: { tooth: pinPts, Rt: rpin + pr0 + 0.01 } },
      liftMax: lam + 2 * D, N: 300, ds: 0.06, eps: p / 700, dMax: 10 * lam / dRun * p / 700, a0: 0, vmax: 2000 * D }));
    const beat = (G.aAt(0.8) - G.aAt(0.3)) / D, beats = beat.toFixed(0) + '° and ' + (G.nT * 120 - beat).toFixed(0) + '°';   // from lock to lock
    m.baseSpeed = 1 / 2.6;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'three-legged wheel';
    const drawWheel = R2 => { for (let k = 0; k < 3; k++) { const g = R2.g; g.save(); g.rotate(k * p); R2.poly(leg, 'brass', 1); R2.circle(pinPts[0][0] - pr0, pinPts[0][1], pr0, 'steel', 0.8); g.restore(); }
      R2.circle(0, 0, 0.6, 'brass', 1); R2.circle(0, 0, 0.25, 'paper', 0.8); };
    m.draw(wheel, drawWheel);
    m.script(wheel, t => ({ x: 0, y: 0, a: G.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const armDraws = [];
    const mkArm = (j, A, st, pal, label, sx) => { const part = m.kin(A.C[0], A.C[1], 0, 3); part.label = label;
      const loc = q => [q[0] - A.C[0], q[1] - A.C[1]], ps = st.map(loc), pp = pal.map(loc), pin = loc(A.pin);
      const body = [[0, 0], [sx * 6.0, 8 - A.C[1]], [sx * 6.4, -6 - A.C[1]], [sx * 2.2, -11 - A.C[1]], pin].map(q => q);
      const dr = R2 => { R2.polyline(body, 'ink', 3.0); R2.polyline(body, 'steel', 2.0);
        const sm = ps.reduce((a, b) => [a[0] + b[0] / ps.length, a[1] + b[1] / ps.length], [0, 0]), pm = pp[12];
        R2.line(sx * 6.1, sm[1], sm[0], sm[1], 1.6); R2.poly(ps, 'iron', 1);
        R2.line(sx * 6.1, pm[1] + 0.2, pm[0], pm[1] + 0.2, 1.4); R2.poly(pp, 'steel', 0.9);
        R2.circle(pin[0], pin[1], pr, 'iron', 0.9); R2.circle(0, 0, 0.45, 'steel', 1); R2.circle(0, 0, 0.2, 'paper', 0.8); };
      m.draw(part, dr); armDraws.push({ A, j, dr });
      m.script(part, t => ({ x: A.C[0], y: A.C[1], a: A.sig * G.alAt(j, t) }));
      m.addPin(part, m.ground, A.C[0], A.C[1]); return part; };
    mkArm(0, arms[0], stopE, palA, 'right pallet (E, A)', 1); mkArm(1, arms[1], stopD, palB, 'left pallet (D, B)', -1);
    const pend = m.kin(Sp[0], Sp[1], 0, 2); pend.label = 'pendulum';
    const drawPend = R2 => { R2.rect(-hw, -Lp - 4, 2 * hw, Lp + 4, 'iron', 0.9); };
    m.draw(pend, drawPend);
    m.script(pend, t => ({ x: Sp[0], y: Sp[1], a: th(t) }));
    /* an enlarged view of the wheel's centre (the legs' roots, the lifting pins and the pallets' faces A and B), drawn beside the
       pendulum: the same parts at the same instant, about three and a half times as large */
    const INS = { c: [22.6, 1.5], r: 10.6, k: 3.4 };
    m.drawOver(R2 => { const t = m.phase(), g = R2.g, k = INS.k, [cx, cy] = INS.c, rf = INS.r / k;
      const at = (x, y, a, fn) => { g.save(); g.translate(x, y); g.rotate(a); fn(R2); g.restore(); };
      R2.circle(0, 0, rf, null, 0.7);
      const d = Math.hypot(cx, cy), u = [cx / d, cy / d]; R2.dash(u[0] * rf, u[1] * rf, cx - u[0] * INS.r, cy - u[1] * INS.r, 0.8);
      g.save(); g.beginPath(); g.arc(cx, cy, INS.r, 0, TAU); g.fillStyle = R2.col('paper'); g.fill(); g.clip();
      g.translate(cx, cy); g.scale(k, k); const px = R2.px; R2.px = px / k;
      at(0, 0, G.aAt(t), drawWheel); g.globalAlpha = 0.3; at(Sp[0], Sp[1], th(t), drawPend); g.globalAlpha = 1;   // the rod drawn faint, to show the pins behind it
      for (const o of armDraws) at(o.A.C[0], o.A.C[1], o.A.sig * G.alAt(o.j, t), o.dr);
      R2.px = px; g.restore(); R2.circle(cx, cy, INS.r, null, 1.1);
      for (const [l, q, dx, dy] of [['A', palA[12], 1.0, -0.6], ['B', palB[12], -1.0, 0.6]]) R2.text(l, cx + k * q[0] + dx, cy + k * q[1] + dy, { size: 10 });
      R2.text('the wheel’s centre, enlarged', cx, cy - INS.r - 1.4, { size: 9 }); });
    m.drawUnder(R2 => { R2.rect(Sp[0] - 3, Sp[1] + 0.4, 6, 1.2, 'iron', 1); R2.hatchRect(Sp[0] - 3, Sp[1] + 1.6, 6, 1, 1); });
    m.drawOver(R2 => { R2.text('D', stopD[1][0] - 1.6, stopD[1][1] - 0.4, { size: 10 }); R2.text('E', stopE[1][0] + 1.6, stopE[1][1] + 0.6, { size: 10 }); R2.text('B', palB[12][0] - 1.2, palB[12][1] + 1.2, { size: 9 }); R2.text('A', palA[12][0] + 1.2, palA[12][1] - 1.2, { size: 9 }); });
    m.touch('contact run: the wheel goes on one leg (120°) per full swing of the pendulum (anticlockwise), the same every swing', () => G.repErr / G.p + G.trouble + Math.abs(G.nT - 1), 5e-3);
    m.touch('no leg or pin ever inside a pallet or stop (worst overlap over a swing)', () => G.worst, 0.03);
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wheel.body.getAngle() - G.aAt(mm.phase()))), 1e-6);
    m.touch('each pallet rests on its banking, on the pendulum’s rod or on a pin (never below the lowest of them)', mm => { const t = mm.phase(); let e = 0; for (let j = 0; j < 2; j++) e = Math.max(e, G.base(arms[j], t) - G.alAt(j, t)); return Math.max(0, e - 2e-4); }, 1e-3);
    m.measure('Wheel per full swing', () => G.nT + ' leg: ' + beats + ' at the two beats');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Pendulum', unit: '°', fn: mm => th(mm.phase()) / D },
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => G.aAt(mm.phase()) / D }, { label: 'Right pallet out', unit: '°', fn: mm => G.alAt(0, mm.phase()) / D }, { label: 'Left pallet out', unit: '°', fn: mm => G.alAt(1, mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['The legs only lock and the pins only lift: the impulse is a pallet’s weight falling through the lift its pin gave it, whatever the force on the wheel.'] };
    m.setView(-11, -15, 34.3, 19);
  };
  S[310].params = [
    { key: 'amp', label: 'Swing of the pendulum (each way)', min: 3.75, max: 6, step: 0.25, value: 4.5, unit: '°' },
    { key: 'lift', label: 'Lift a pin gives a pallet', min: 1, max: 2, step: 0.25, value: 1.5, unit: '°' }
  ];
  S[310].note = 'Brown names the parts only. They are read as in Grimthorpe’s escapement: the pins, in a plane behind the legs, lift the pallets by their inner arms A and B; the legs, in front, lock on the stops D and E, whose faces are arcs about the pallets’ own centres. Proportions are chosen to work, not measured from his figure. The wheel’s run at each beat is drawn at a limited speed, as if checked by a fly.';
})();
