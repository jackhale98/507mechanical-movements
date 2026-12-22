/* No. 402: Guernsey's watch escapement with two balance-wheels: the lever carries a toothed arc with teeth inside and out, gearing with the two balances' pinions so they always swing opposite ways. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, D = PI / 180;
  const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)], rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
  /* ---- contact-built escapement engine (copied from No. 296) ---- */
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
    m.touch('no tooth inside the ' + label + ' in this frame', mm => E.contact(sgn * wheel.body.getAngle(), mm.phase(), true), 0.02);
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wheel.body.getAngle() - sgn * E.aAt(mm.phase()))) , 1e-6);
  }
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

  /* Brown's figure: the escape-wheel (right) and the anchor A on the lever B, whose pivot lies up and to the left of the wheel;
     B's far end is a toothed arc with teeth on both its edges: its inner (concave) teeth turn the pinion of one balance-wheel, its
     outer teeth the pinion of the other, so the two balances always swing opposite ways (an external pair reverses the motion, an
     internal pair does not). A jar that would hurry one balance would hold back the other through the lever. The balances, the
     lever and the anchor so swing together, permanently geared; the escape-wheel is worked by contact with the anchor's pallets
     (cut dead-beat, as in No. 296), lock, impulse and drop found from the pallets' and teeth's outlines swing by swing. Brown
     gives no proportions; the pallets and the size of the arc are taken from his drawing. */
  const memo = new Map();
  const mph = (th1, z1, z2, ang) => ang + PI - (PI - z1 * (ang - th1)) / z2, mphI = (th1, z1, z2, ang) => ang - (PI + z1 * (ang - th1)) / z2;   // mech.js mesh(): external, and pinion inside a ring
  S[402] = m => {
    const { over, lam, imp } = m.params, Lam = lam + imp + over, z = 15, R = 10, rr = 6.6, d = 11.6, per = 2.6, p = TAU / z;
    const c = { z, R, d, n: 2.5, lam: lam * D, imp: imp * D, Al: Lam * D, drop: 0.13, thick: 0.6 };   // the drop leaves the deeper pallet clear of the back of the next tooth
    const rho = 56 * D, Wc = [26, -14], Bw = [Wc[0] + d * Math.cos(rho + PI / 2), Wc[1] + d * Math.sin(rho + PI / 2)];   // the wheel's centre; the lever's pivot (world)
    const W = q => { const r = rot(q, rho); return [Wc[0] + r[0], Wc[1] + r[1]]; };
    const lever = t => Lam * D * Math.sin(TAU * t);   // the balances swing on their springs, and the lever with them: a sine
    const key = [over, lam, imp].join();
    const pal = escCached('p' + key, () => pallets(c));
    const tooth = [pol(rr - 0.8, -0.35 * p), pol(rr, -0.35 * p), pol(R, 0), pol(rr, 0.03 * p), pol(rr - 0.8, 0.03 * p)];
    const pose = t => ({ x: 0, y: d, a: lever(t) });
    const E = escCached(key, () => escRun({ z, sgn: 1, tooth, rr, Rt: R + 0.01, pose, pieces: pal, N: 360 }));
    m.baseSpeed = 1 / per;
    const outline = []; for (let k = 0; k < z; k++) for (let i = 1; i <= 3; i++) outline.push(rot(tooth[i], k * p));
    const wheel = m.kin(Wc[0], Wc[1], 0, 1); wheel.label = 'escape-wheel';
    m.draw(wheel, R2 => { R2.poly(outline, 'brass', 1.05); R2.circle(0, 0, rr - 1.6, 'paper', 0.9); R2.circle(0, 0, 2.6, 'brass', 1); R2.circle(0, 0, 0.8, 'paper', 0.8); });
    m.script(wheel, t => ({ x: Wc[0], y: Wc[1], a: rho + E.aAt(t) }));
    m.addPin(wheel, m.ground, Wc[0], Wc[1]);
    // the lever: anchor (in the canonical frame of the pallets) and the arm to the toothed arc
    const mod = 0.6, zO = 99, Ro = mod * zO / 2, zI = 90, Ri = mod * zI / 2, zp = 11, rp = mod * zp / 2, zq = 10, rq = mod * zq / 2, dirArm = 140 * D - rho;   // the arc's teeth; the arm's direction in the anchor's frame
    const span = 44 * D, segKey = 'seg';
    if (!memo.has(segKey)) { const go = window.MechKit.gearOutline; memo.set(segKey, { o: go(zO, Ro, mod), i: go(zI, Ri, mod, true), p: go(zp, rp, mod), q: go(zq, rq, mod) }); }
    const G = memo.get(segKey);
    const inArc = q => { const a = K.wrap(Math.atan2(q[1], q[0]) - dirArm); return Math.abs(a) <= span; };
    const segO = G.o.filter(inArc), segI = G.i.filter(inArc).reverse();
    const anc = m.kin(Bw[0], Bw[1], 0, 3); anc.label = 'lever B with the anchor A';
    m.draw(anc, R2 => {
      const u = [Math.cos(dirArm), Math.sin(dirArm)], n = [-u[1], u[0]], L = Ri + 1;
      R2.poly([[n[0] * 1.3, n[1] * 1.3], [u[0] * L + n[0] * 1, u[1] * L + n[1] * 1], [u[0] * L - n[0] * 1, u[1] * L - n[1] * 1], [-n[0] * 1.3, -n[1] * 1.3]], 'steel', 1);
      R2.poly(segO.concat(segI), 'steel', 1);
      const arms = pal.map(q => q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]));
      for (const c0 of arms) R2.line(0, 0, c0[0], c0[1], 3.2, 'ink'), R2.line(0, 0, c0[0], c0[1], 2, 'steel');
      for (const q of pal) R2.poly(q, 'steel', 1.05);
      R2.circle(0, 0, 1.5, 'paper', 1); R2.circle(0, 0, 0.5, 'ink', 0.5); });
    m.script(anc, t => ({ x: Bw[0], y: Bw[1], a: rho + lever(t) }));
    m.addPin(anc, m.ground, Bw[0], Bw[1]);
    // the balances: their pinions geared to the arc, one outside it (external teeth), one inside (internal)
    const aO = 172 * D, aI = 112 * D, PO = [Bw[0] + (Ro + rp) * Math.cos(aO), Bw[1] + (Ro + rp) * Math.sin(aO)], PI_ = [Bw[0] + (Ri - rq) * Math.cos(aI), Bw[1] + (Ri - rq) * Math.sin(aI)], Rb = 10.5;
    const segAng = t => rho + lever(t);                                                              // the arc's (virtual wheels') angle in the world
    const balO = t => mph(segAng(t), zO, zp, aO), balI = t => mphI(segAng(t), zI, zq, aI);
    const mkBal = (P, f, label, r0, g0) => { const b = m.kin(P[0], P[1], 0, 0); b.label = label;
      m.draw(b, R2 => { R2.circle(0, 0, Rb, null, 2.2); R2.circle(0, 0, Rb, 'brass', 0.9); R2.circle(0, 0, Rb - 1.6, 'paper', 0.8); for (let k = 0; k < 2; k++) { R2.g.save(); R2.g.rotate(k * PI); R2.rect(r0 + 0.4, -0.6, Rb - r0 - 1.6, 1.2, 'brass', 0.8); R2.g.restore(); } R2.gearBody(g0, r0, mod, 'steel', 'solid', 0.6); });
      m.script(b, t => ({ x: P[0], y: P[1], a: f(t) })); m.addPin(b, m.ground, P[0], P[1]); return b; };
    const bO = mkBal(PO, balO, 'balance (outer teeth)', rp, G.p), bI = mkBal(PI_, balI, 'balance (inner teeth)', rq, G.q);
    m.drawOver(R2 => { R2.text('A', Bw[0] + 6, Bw[1] + 6, { size: 11 }); const q = [Bw[0] + 16 * Math.cos(rho + dirArm + lever(m.phase())), Bw[1] + 16 * Math.sin(rho + dirArm + lever(m.phase()))]; R2.text('B', q[0] + 2, q[1] - 3, { size: 11 });
      R2.arrowArc(Wc[0], Wc[1], R + 2.5, -0.9, -0.3); });
    // ---- what must hold
    const wa = () => K.wrap(wheel.body.getAngle() - rho);
    m.touch('contact run: the wheel goes on exactly ' + (E.nT === 1 ? 'one tooth' : E.nT + ' teeth') + ' per full swing, the same every swing', () => E.repErr / E.p + E.trouble + (E.nT >= 1 ? 0 : 1), 1e-6);
    m.touch('no tooth ever inside the pallets over a full swing (worst overlap, drawing units)', () => E.worst, 0.02);
    m.touch('no tooth inside the pallets in this frame', mm => E.contact(wa(), mm.phase(), true), 0.02);
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wa() - E.aAt(mm.phase()))), 1e-6);
    m.touch('the anchor’s two pallets stand as far from its pivot as a tangent to the wheel, one each side', () => Math.max(...pal.map(q => { const c0 = q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]); return Math.abs(Math.hypot(c0[0], c0[1]) - Math.sqrt(d * d - R * R)); })), 1.5);
    m.rel('the outer-geared balance turns the other way to the lever, zO/zp as fast', anc, bO, -zO / zp, 1e-6, mm => Math.cos(TAU * mm.phase()) > 0.05);
    m.rel('the inner-geared balance turns the same way as the lever, zI/zq as fast', anc, bI, zI / zq, 1e-6, mm => Math.cos(TAU * mm.phase()) > 0.05);
    m.touch('both pinions stay on the toothed arc through the swing', mm => { const l = lever(mm.phase()); return Math.max(0, Math.abs(K.wrap(aO - rho - dirArm - l)) - span + 3 * D, Math.abs(K.wrap(aI - rho - dirArm - l)) - span + 3 * D); }, 1e-9);
    m.measure('Balances', () => 'swing ' + (Lam * zO / zp).toFixed(0) + '° each way, opposite to one another');
    m.setView(PO[0] - Rb - 4, Wc[1] - R - 6, Wc[0] + R + 5, PI_[1] + Rb + 4);
    m.analysis = {
      force: false, // no force block: an escapement: the mainspring drives the wheel, and the balances only time and release it
      input: { label: 'Lever', unit: '°', fn: mm => lever(mm.phase()) * 180 / PI }, cycle: 1,
      outputs: [{ label: 'Escape-wheel', unit: '°', fn: mm => E.aAt(mm.phase()) * 180 / PI }, { label: 'Balance on the outer teeth', unit: '°', fn: mm => (balO(mm.phase()) - balO(0)) * 180 / PI }, { label: 'Balance on the inner teeth', unit: '°', fn: mm => (balI(mm.phase()) - balI(0)) * 180 / PI }],
      keys: ['travel', 'dwell'],
      notes: ['The two balances turn opposite ways at the same speed (' + zO + '/' + zp + ' and ' + zI + '/' + zq + ', ' + zO / zp + ' times the lever’s): a shock that turns the watch adds to one’s motion and takes from the other’s, and through the lever the two cancel. The balances are never free of the escapement, as in a lever watch; they are geared to it all the time.']
    };
  };
  S[402].params = [
    { key: 'over', label: 'Lever’s swing beyond the impulse (supplementary arc)', min: 0.5, max: 2.5, step: 0.1, value: 1.2, unit: '°' },
    { key: 'lam', label: 'Lock', min: 0.8, max: 2, step: 0.1, value: 1.5, unit: '°' },
    { key: 'imp', label: 'Impulse angle of the anchor', min: 2.5, max: 4, step: 0.1, value: 3.6, unit: '°' }
  ];
  S[402].note = 'Brown gives no proportions or tooth numbers. The arc has a 99-tooth outer and a 90-tooth inner pitch circle, with pinions of 11 and 10, so the two balances turn exactly alike; the pallets are cut dead-beat.';
})();
