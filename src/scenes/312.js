/* No. 312: Bloxam's gravity escapement: a small wheel on the escape arbor lifts the two pallets in turn, and their stops A and B lock the larger wheel. */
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
  /* Brown's figure: both pallets hang from the one centre C, the pendulum's point of suspension; the left one comes down to the stop A
     at the large wheel's rim and curves round under the small wheel at the centre; the right one comes down to the stop B and has an arm
     F reaching in over the small wheel; E and F are the fork-pins that embrace the pendulum. The large wheel turns clockwise (his arrow).
     Read so: the small wheel's teeth lift the pallets, the left one by its curved end under the wheel, the right one by its arm over it;
     the large wheel's points lock on A and B, whose faces are arcs about C (dead). While a point rests on B, the left pallet has just been
     lifted and is held out by a tooth of the small wheel; the pendulum swinging right takes the right pallet out until B lets its point go;
     the wheels turn half a tooth, the small wheel lifting the left pallet... and so on, as in No. 310. Twelve teeth on each wheel (Brown's
     count cannot be read); the fork pins are put beside the pendulum's rod. Worked out by contact (see the engine above). */
  S[312] = m => {
    const { amp, lift } = m.params, z = 12, p = TAU / z, RL = 8, rpin = 1.8, pr0 = 0.2, lam = lift * D, dRun = 10 * D, unl = 0.7 * D, sgw = -1;
    const CL = [0.17, 20.33], CR = CL, Sp = CL, hw = 0.25, pr = 0.3;
    const rotAbout = (C, q, g) => { const dx = q[0] - C[0], dy = q[1] - C[1]; return [C[0] + dx * Math.cos(g) - dy * Math.sin(g), C[1] + dx * Math.sin(g) + dy * Math.cos(g)]; };
    // the legs (long, slender, rounded points) and the pins, each repeated three times; leg 0 points along +x at wheel angle 0
    const leg = [pol(RL - 0.9, -0.09), pol(RL - 0.25, -0.03), pol(RL, 0), pol(RL - 0.25, 0.03), pol(RL - 0.9, 0.09)];        // a point of the large wheel
    const pinOff = 18.9 * D, pinPts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pinPts.push([rpin * Math.cos(pinOff) + pr0 * Math.cos(a), rpin * Math.sin(pinOff) + pr0 * Math.sin(a)]); }
    // a stop: its face an arc about the arm's centre C (straight, it is short) under or over the leg's point where it is to lock (arm raised lam)
    const stop = (C, sig, phiL) => { const T = rotAbout(C, pol(RL, phiL), -sig * lam), r = [T[0] - C[0], T[1] - C[1]], rl = Math.hypot(r[0], r[1]), rh = [r[0] / rl, r[1] / rl], perp = [-rh[1] * sig, rh[0] * sig];
      const v0 = [-sgw * Math.sin(phiL), sgw * Math.cos(phiL)], v = [v0[0] * Math.cos(-sig * lam) - v0[1] * Math.sin(-sig * lam), v0[0] * Math.sin(-sig * lam) + v0[1] * Math.cos(-sig * lam)];
      const sg = Math.sign(v[0] * rh[0] + v[1] * rh[1]), mm = [sg * rh[0], sg * rh[1]], s = unl * rl + 0.25, h = 0.7, back = 0.35;
      const A0 = [T[0] + perp[0] * back, T[1] + perp[1] * back], A1 = [T[0] - perp[0] * s, T[1] - perp[1] * s];
      return [A0, A1, [A1[0] + mm[0] * h, A1[1] + mm[1] * h], [A0[0] + mm[0] * h, A0[1] + mm[1] * h]]; };
    /* an arm's lifted end: a plain bar pointing at the small wheel, its face (in line with the arm's centre C, so dead) against a pin when
       the arm is raised lam and the wheel locked. The pin stands there phi degrees round from the top (for the arm that comes down on the
       wheel) or from the bottom (for the one that comes up under it): well down the wheel's side, so that in the next beat it dips clear
       of the bar's end, and the arm can come back over it to its banking. The bar reaches half-way into the room this leaves. */
    const pallet = (C, sig, phi) => { const c = pol(rpin, (sig > 0 ? 90 : 270) * D - phi * D), r = [c[0] - C[0], c[1] - C[1]], rl = Math.hypot(r[0], r[1]), perp = [-r[1] / rl * sig, r[0] / rl * sig], dn = [r[0] / rl * sig, r[1] / rl * sig];
      const e = (rpin * (Math.cos(phi * D) - Math.cos(phi * D + p / 2)) - pr0) / 2, at = (u, v) => rotAbout(C, [c[0] + perp[0] * (pr0 + u) + dn[0] * v, c[1] + perp[1] * (pr0 + u) + dn[1] * v], -sig * lam);
      return [at(0, e), at(0.3, e), at(0.55, -0.3), at(0.55, -1.2), at(0, -1.2)]; };
    // the right arm's stop holds a point of the large wheel at 16 degrees, the left arm's, half a tooth on, one at 151
    const stopE = stop(CR, 1, 16 * D), stopD = stop(CL, -1, 151 * D);          // E here is the stop B (right), D the stop A (left)
    const palB = pallet(CL, -1, 67.5), palA = pallet(CR, 1, 52.5);       // the left pallet lifted under the small wheel, the right one over it
    const pinQ = [Sp[0] - hw - pr, -2.2], pinP = [Sp[0] + hw + pr, 2.6];
    const th = t => amp * D * Math.sin(TAU * t);
    const arms = [{ C: CR, sig: 1, side: 1, pin: pinP, pr, pieces: [{ pts: stopE, layer: 'legs' }, { pts: palA, layer: 'pins' }] },
      { C: CL, sig: -1, side: -1, pin: pinQ, pr, pieces: [{ pts: stopD, layer: 'legs' }, { pts: palB, layer: 'pins' }] }];
    m._arms = arms;
    const G = m._G = gCached([amp, lift].join(), () => gravRun({ z, sgn: sgw, arms, pend: { S: Sp, hw, th }, layers: { legs: { tooth: leg, Rt: RL + 0.01, rr: 0.45 }, pins: { tooth: pinPts, Rt: rpin + pr0 + 0.01 } },
      liftMax: lam + 1.2 * D, N: 200, ds: 0.06, eps: p / 180, dMax: 5 * lam / dRun * p / 180, a0: 12 * D, vmax: 600 * D }));
    m.baseSpeed = 1 / 2.6;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'large and small wheels';
    m.draw(wheel, R2 => { const g = R2.g; g.beginPath(); g.arc(0, 0, RL - 0.7, 0, TAU); g.moveTo(RL - 1.1, 0); g.arc(0, 0, RL - 1.1, 0, TAU, true); R2.fillStroke('brass', 0.9);
      for (let k = 0; k < z; k++) { g.save(); g.rotate(k * p); R2.poly(leg, 'brass', 0.9); g.restore(); }
      for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * TAU / 8 + 0.2); R2.rect(0.9, -0.15, RL - 2.0, 0.3, 'brass', 0.7); g.restore(); }
      R2.circle(0, 0, rpin - 0.25, 'steel', 0.9); for (let k = 0; k < z; k++) { const q = pol(rpin, pinOff + k * p); R2.circle(q[0], q[1], pr0, 'steel', 0.8); } R2.circle(0, 0, 0.3, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: sgw * G.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const mkArm = (j, A, st, pal, label, path) => { const part = m.kin(A.C[0], A.C[1], 0, 3); part.label = label;
      const loc = q => [q[0] - A.C[0], q[1] - A.C[1]], ps = st.map(loc), pp = pal.map(loc), pin = loc(A.pin), body = path.map(loc);
      m.draw(part, R2 => { R2.polyline(body, 'ink', 3.2); R2.polyline(body, 'steel', 2.2); R2.poly(ps, 'iron', 1); R2.poly(pp, 'steel', 0.9);
        R2.circle(pin[0], pin[1], pr, 'iron', 0.9); R2.circle(0, 0, 0.5, 'steel', 1); R2.circle(0, 0, 0.22, 'paper', 0.8); });
      m.script(part, t => ({ x: A.C[0], y: A.C[1], a: A.sig * G.alAt(j, t) }));
      m.addPin(part, m.ground, A.C[0], A.C[1]); return part; };
    const cen = q => q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]);
    const sB = cen(stopE), sA = cen(stopD), pB = cen(palA), pA = cen(palB);
    mkArm(0, arms[0], stopE, palA, 'right pallet (stop B, fork pin F)', [CL, [8.6, 3.6], [sB[0] + 0.6, sB[1]], [sB[0] + 0.6, sB[1] - 1.2], [5, 1.6], [pB[0] + 0.4, pB[1] + 0.4], pinP]);
    mkArm(1, arms[1], stopD, palB, 'left pallet (stop A, fork pin E)', [CL, [-7.6, 5.4], [sA[0] - 0.5, sA[1] + 0.4], [-7.4, -1.5], [-4.6, -3.8], [pA[0] - 0.4, pA[1] - 0.5], pinQ]);
    const pend = m.kin(Sp[0], Sp[1], 0, 2); pend.label = 'pendulum';
    m.draw(pend, R2 => { R2.rect(-hw, -31, 2 * hw, 31, 'iron', 0.9); });
    m.script(pend, t => ({ x: Sp[0], y: Sp[1], a: th(t) }));
    m.drawUnder(R2 => { R2.rect(Sp[0] - 3, Sp[1] + 0.4, 6, 1.2, 'iron', 1); R2.hatchRect(Sp[0] - 3, Sp[1] + 1.6, 6, 1, 1); });
    m.drawOver(R2 => { R2.text('A', stopD[1][0] - 1.8, stopD[1][1] + 0.4, { size: 10 }); R2.text('B', stopE[1][0] + 1.8, stopE[1][1] - 0.4, { size: 10 }); R2.text('E', pinQ[0] - 0.9, pinQ[1] - 0.6, { size: 9 }); R2.text('F', pinP[0] + 0.9, pinP[1] + 0.6, { size: 9 }); R2.text('C', CL[0] + 1.2, CL[1] - 0.6, { size: 10 }); });
    m.touch('contact run: the wheels go on one tooth per full swing of the pendulum (clockwise), the same every swing', () => G.repErr / G.p + G.trouble + Math.abs(G.nT - 1), 5e-3);
    m.touch('no point of the large wheel or tooth of the small one ever inside a stop or pallet (worst overlap over a swing)', () => G.worst, 0.03);
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wheel.body.getAngle() - sgw * G.aAt(mm.phase()))), 1e-6);
    m.touch('each pallet rests on its banking, on the pendulum’s rod or on a pin (never below the lowest of them)', mm => { const t = mm.phase(); let e = 0; for (let j = 0; j < 2; j++) e = Math.max(e, G.base(arms[j], t) - G.alAt(j, t)); return Math.max(0, e - 2e-4); }, 1e-3);
    m.measure('Wheels per full swing', () => G.nT + ' tooth (about half at each beat)');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Pendulum', unit: '°', fn: mm => th(mm.phase()) / D },
      outputs: [{ label: 'Wheels (clockwise)', unit: '°', fn: mm => G.aAt(mm.phase()) / D }, { label: 'Right pallet out', unit: '°', fn: mm => G.alAt(0, mm.phase()) / D }, { label: 'Left pallet out', unit: '°', fn: mm => G.alAt(1, mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['The large wheel only locks and the small one only lifts: the impulse is a pallet’s weight falling through the lift the small wheel gave it, whatever the force on the wheels.'] };
    m.setView(-11, -10, 11, 22);
  };
  S[312].params = [
    { key: 'amp', label: 'Swing of the pendulum (each way)', min: 3, max: 4, step: 0.1, value: 3.5, unit: '°' },
    { key: 'lift', label: 'Lift the small wheel gives a pallet', min: 0.35, max: 0.6, step: 0.05, value: 0.45, unit: '°' }
  ];
  S[312].note = 'Brown does not say which parts lift and which lock beyond naming them. The small wheel lifts the left pallet by its curved end under it and the right one by its arm over it, each at the side of the wheel, where a tooth that has done its work dips clear and lets the pallet come back; the stops A and B, with faces struck from C, lock the large wheel. Twelve teeth are given to each wheel, and the fork pins E and F are put close beside the pendulum rod. The wheel’s run at each beat is drawn at a limited speed, as if checked by a fly.';
})();
