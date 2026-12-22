/* No. 292: stud (pin-pallet) escapement for large clocks: studs stand out from both faces of the wheel, and two pallets, one in front and one behind, take them by turns on arcs struck from the pallets' axis: a dead-beat. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, D = PI / 180;
  const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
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
  /* Brown's figure: part of a large wheel with studs on its rim, arranged alternately on the front and the back face; the pallet
     arms hang from the axis F, the arm G A carrying the front pallet, the arm H B the back pallet (working behind the wheel); the
     wheel turns clockwise, its studs coming down past the pallets on the right. Each pallet's working face is an arc struck from F,
     so while a stud rests on it the wheel stands dead still (dead-beat); the pallet's end is bevelled, and the stud sliding over
     the bevel gives the impulse; then the wheel drops until a stud of the other face lands on the other pallet. The two pallets
     lie at the same distance from F; front and back studs are half a pitch apart, so each beat moves the wheel half a pitch.
     Worked out by contact, each pallet against its own row of studs only (the hidden back studs and back pallet are dotted). */
  S[292] = m => {
    const { A, e, di } = m.params, z = 24, p = TAU / z, Rs = 22, rp = 0.8, d = 38, hI = 1.0;
    const phX = 32 * D, X = pol(Rs, phX), u = [-Math.sin(phX), Math.cos(phX)], F = [X[0] + d * u[0], X[1] + d * u[1]];
    const psX = Math.atan2(X[1] - F[1], X[0] - F[0]), rL = d;
    const stud = []; for (let i = 0; i < 12; i++) { const q = pol(rp, i * TAU / 12); stud.push([q[0] + Rs, q[1]]); }
    const arc = (r, a0, a1, n = 24) => { const o = []; for (let i = 0; i <= n; i++) o.push(pol(r, a0 + (a1 - a0) * i / n)); return o; };
    const Lf = (A + 2.5) * D;
    const front = arc(rL, psX - Lf, psX + e * D).concat(arc(rL + hI, psX + (e + di) * D, psX - Lf));
    const back = arc(rL, psX + Lf, psX - e * D).concat(arc(rL + hI, psX - (e + di) * D, psX + Lf));
    const th = t => A * D * Math.sin(TAU * t), pose = t => ({ x: F[0], y: F[1], a: th(t) });
    const E = m._E = escCached([A, e, di].join(), () => escRun({ z, sgn: -1, pose, a0: m.params.a0 || 0, N: 240, ds: 0.12, layers: [{ tooth: stud, Rt: Rs + rp + 0.01, pieces: [front], off: 0 }, { tooth: stud, Rt: Rs + rp + 0.01, pieces: [back], off: p / 2 }] }));
    m.baseSpeed = 1 / 2.4;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'stud wheel';
    const dashed = (R2, fn) => { R2.g.save(); R2.g.setLineDash([R2.lw(3), R2.lw(2)]); fn(); R2.g.restore(); };
    m.draw(wheel, R2 => { const g = R2.g;
      g.beginPath(); g.arc(0, 0, Rs + 2, 0, TAU); g.moveTo(Rs - 2, 0); g.arc(0, 0, Rs - 2, 0, TAU, true); R2.fillStroke('brass', 1.1);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2 + 0.3); R2.rect(0, -1.3, Rs - 1.6, 2.6, 'brass', 1); g.restore(); } R2.circle(0, 0, 3, 'brass', 1); R2.circle(0, 0, 1.1, 'paper', 1);
      for (let k = 0; k < z; k++) { const q = pol(Rs, k * p); R2.circle(q[0], q[1], rp, 'steel', 0.8); }
      });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const anchor = m.kin(F[0], F[1], 0, 3); anchor.label = 'pallets';
    const fa = psX - Lf, ba = psX + Lf, fr = pol(rL + hI / 2, fa), br = pol(rL + hI / 2, ba), Gp = pol(4.2, psX - 0.9), Hp = pol(4.2, psX + 0.9), Bk = pol(rL + 4, ba + 0.12);
    m.drawUnder(R2 => { const a = th(m.phase()); R2.g.save(); R2.g.translate(F[0], F[1]); R2.g.rotate(a);   // the arm H B to the back pallet, behind the wheel
      R2.poly([[Hp[0], Hp[1]], [Bk[0], Bk[1]], [br[0], br[1]], [Bk[0] - 1.5, Bk[1] + 0.6], [Hp[0] - 1.4, Hp[1] + 0.4]], 'steel', 1); R2.g.restore(); });
    m.draw(anchor, R2 => { // the arm G A carrying the front pallet
      R2.poly([[Gp[0], Gp[1]], [fr[0] - 0.9, fr[1]], [fr[0] + 0.9, fr[1]], [Gp[0] + 1.4, Gp[1]]], 'steel', 1);
      R2.poly(front, 'steel', 1.1);
      R2.circle(0, 0, 4.4, 'iron', 1.1); R2.circle(0, 0, 1.4, 'paper', 1); });
    m.drawOver(R2 => { const a = th(m.phase()), c = Math.cos(a), s = Math.sin(a), W = -E.aAt(m.phase()), g = R2.g;
      // hidden behind the wheel, shown faint and dotted: the back studs and the back pallet
      g.save(); g.globalAlpha = 0.45; for (let k = 0; k < z; k++) { const q = pol(Rs, W + (k + 0.5) * p); R2.circle(q[0], q[1], rp, 'iron', 0.6); } R2.poly(back.map(q => [F[0] + q[0] * c - q[1] * s, F[1] + q[0] * s + q[1] * c]), 'iron', 0.6); g.restore();
      dashed(R2, () => { for (let k = 0; k < z; k++) { const q = pol(Rs, W + (k + 0.5) * p); R2.circle(q[0], q[1], rp, null, 0.7); } R2.poly(back.map(q => [F[0] + q[0] * c - q[1] * s, F[1] + q[0] * s + q[1] * c]), null, 0.9); });
      R2.text('F', F[0] - 6, F[1] + 2, { size: 11 }); const q1 = [F[0] + fr[0] * c - fr[1] * s, F[1] + fr[0] * s + fr[1] * c], q2 = [F[0] + Bk[0] * c - Bk[1] * s, F[1] + Bk[0] * s + Bk[1] * c]; R2.text('A', q1[0] - 2, q1[1] - 2.4, { size: 11 }); R2.text('B', q2[0] + 2.4, q2[1], { size: 11 }); R2.arrowArc(0, 0, Rs + 4.5, 0.25, -0.25); });
    m.script(anchor, t => ({ x: F[0], y: F[1], a: th(t) }));
    m.addPin(anchor, m.ground, F[0], F[1]);
    escChecks(m, E, wheel, -1, 'pallets');
    m.measure('Wheel at rest', () => (E.still * 100).toFixed(0) + '% of the time (dead-beat)');
    m.analysis = { force: false /* an escapement: the wheel is driven by the weight, the pendulum only lets it go */, cycle: 1,
      input: { label: 'Pallets’ angle', unit: '°', fn: mm => th(mm.phase()) / D }, outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => E.aAt(mm.phase()) / D }], keys: ['travel', 'dwell'],
      notes: ['A repose escapement: while a stud lies on a pallet’s arc, struck from F, the wheel stands still however far the pallets swing. A stud gives its impulse as it slides over the bevelled end.'] };
    m.setView(X[0] - 32, X[1] - 22, X[0] + 22, F[1] + 7);
  };
  S[292].feasible = p => K.escWhy(K.probe(S[292], p)._E);
  S[292].note = 'Brown’s studs are drawn as small wedges; here they are round pins, 24 on each face, so that each pallet is thinner than the half-space between a front and a back stud, which the action needs. The pallets swing a little more than his drawing suggests so that each clears its stud. The hidden back studs and back pallet are shown faint.';
  S[292].params = [
    { key: 'A', label: 'Swing of the pallets (each way)', min: 3.5, max: 7, step: 0.1, value: 4.5, unit: '°' },
    { key: 'e', label: 'Lock (pallet past the stud’s path)', min: 0.3, max: 1.7, step: 0.1, value: 1, unit: '°' },
    { key: 'di', label: 'Impulse bevel', min: 0.5, max: 2.1, step: 0.1, value: 1.4, unit: '°' }
  ];
})();
