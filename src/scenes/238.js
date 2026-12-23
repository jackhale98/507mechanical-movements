/* No. 238: an escapement: a six-pointed star wheel D, held alternately by the ledge B and the hook C of a rocking piece on the axis A. */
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
    const bis = (lo, hi, t) => { for (let i = 0; i < 19; i++) { const mid = (lo + hi) / 2; if (hit(mid, t)) hi = mid; else lo = mid; } return lo - tiny; };
    function settle(a, t) {
      const h0 = hit(a, t); if (!h0 && hit(a + 2e-7, t)) return a;     // still held where it was
      if (h0) { let n = 1; while (n < 600 && hit(a - n * eps, t)) n++; if (n >= 600) { trouble++; return a; } return bis(a - n * eps, a - (n - 1) * eps, t); }   // driven back: it stays against the piece
      let lo = a, n = 0; while (n < 1200 && !hit(lo + eps, t)) { lo += eps; n++; } if (n >= 1200) trouble++;
      return bis(lo, lo + eps, t); }
    let a = cfg.a0 || 0; const periods = [];
    for (let rep = 0; rep < (cfg.reps || 10); rep++) { const tab = new Float64Array(N + 1); for (let i = 0; i <= N; i++) { a = settle(a, rep + i / N); tab[i] = a; } periods.push(tab);
      if (rep >= 1) { const pr = periods[rep - 1], adv = tab[N] - tab[0]; let e = 0; for (let i = 0; i <= N; i++) e = Math.max(e, Math.abs(tab[i] - pr[i] - adv)); if (e < 1e-7) break; } }
    const tab = periods[periods.length - 1], prev = periods[periods.length - 2], adv = tab[N] - tab[0], nT = Math.round(adv / p);
    let repErr = 0; for (let i = 0; i <= N; i++) repErr = Math.max(repErr, Math.abs(tab[i] - prev[i] - adv));
    const ex = adv - nT * p, tabP = Float64Array.from(tab); { let i0 = 1; while (i0 < N && Math.abs(tab[i0] - tab[i0 - 1]) < 1e-6) i0++; for (let i = i0; i <= N; i++) tabP[i] -= ex * (i - i0 + 1) / (N - i0 + 1); }
    // let go, the wheel takes a little time to run on to its next contact (cfg.run of a swing, gathering speed), where the contact alone would
    // have it there at once
    // (cfg.run: the parts of a swing to try, the slowest first, till the wheel keeps out of the pallets' way)
    const T0 = Float64Array.from(tabP); let drop = 0, worst = 0; for (const run of cfg.run || [0]) { tabP.set(T0); if (run) { const M = Math.round(run * N), at = i => T0[i % N] + Math.floor(i / N) * nT * p;
      for (let i = 0; i < N; i++) { const J = at(i + 1) - at(i); if (J < p / 30) continue; drop = Math.max(drop, J);
        for (let j = 1; j < M; j++) { const k = i + j, a = Math.min(at(k), at(i) + J * (j / M) ** 2), w = Math.floor(k / N); tabP[k % N] = a - w * nT * p; if (k % N === 0) tabP[N] = tabP[0] + nT * p; } } }
      worst = 0; for (let i = 0; i < N; i += 2) { const u = (i + 0.5) / N; worst = Math.max(worst, contact(aAt(u), u, true)); } if (worst < 0.018) break; }
    function aAt(t) { const k = Math.floor(t), f = (t - k) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i; return k * nT * p + tabP[i] * (1 - v) + tabP[i + 1] * v; }
    let rec = 0, hi = -1e9; for (let i = 0; i <= N; i++) { hi = Math.max(hi, tab[i]); rec = Math.max(rec, hi - tab[i]); }
    let still = 0; for (let i = 0; i < N; i++) if (Math.abs(tabP[i + 1] - tabP[i]) < 1e-5) still++;
    return { drop, nHit, p, N, aAt, tab: tabP, adv, nT, repErr, trouble, rec, worst, still: still / N, contact, ms: Date.now() - t0, periods: periods.length };
  }
  const escMemo = new Map();
  const escCached = (key, mk) => { if (!escMemo.has(key)) { escMemo.set(key, mk()); if (escMemo.size > 24) escMemo.delete(escMemo.keys().next().value); } return escMemo.get(key); };
  // the declared checks every contact-built escapement makes
  function escChecks(m, E, wheel, sgn, label) {
    m.touch('contact run: the wheel goes on exactly ' + (E.nT === 1 ? 'one tooth' : E.nT + ' teeth') + ' per full swing, the same every swing (' + (sgn > 0 ? 'anticlockwise' : 'clockwise') + ')',
      () => E.repErr / E.p + E.trouble + (E.nT >= 1 ? 0 : 1), 1e-6).why = 'One pallet lets a point go before the other is in place to stop the next, so the wheel doesn’t keep to one point at each swing.';
    m.touch('no tooth ever inside the ' + label + ' over a full swing (worst overlap, drawing units)', () => E.worst, 0.03);
    m.touch('no tooth inside the ' + label + ' in this frame', mm => E.contact(sgn * wheel.body.getAngle(), mm.phase(), true), 0.03); // (the wheel’s angle is interpolated between contacts)
    m.touch('wheel angle = the contact table at the swing’s phase', mm => Math.abs(K.wrap(wheel.body.getAngle() - sgn * E.aAt(mm.phase()))) , 1e-6);
  }
  /* Brown's figure (his only text: "D is the escape-wheel, and C and B the pallets. A is the axis of the pallets"): the star wheel D
     turns anticlockwise (his arrow); below and to the right of it a hooked piece rocks on the axis A. Its upper left corner, the ledge
     B, stands under the star's lower left point, which rests on it; its right arm comes up round the star and ends in the hook C,
     which (as his dotted line shows) reaches in over the star's right-hand points. Read so: the piece is rocked to and fro (by a
     pendulum or balance on A, not drawn). Rocked anticlockwise, B drops away and the point on it runs off the ledge, while C swings in
     and catches a point coming up on the right; rocked back, C lets that point go and B rises under the next point coming down on the
     left. The outline is Brown's; the wheel is worked by contact with it (see the engine above), and goes on one point per full swing. */
  const P = (x, y) => [(x - 380) / 30, -(y - 405) / 30];                       // Brown's figure (pixels) to drawing units; D at the origin
  const FRAME = [[275, 500], [385, 485], [398, 522], [430, 545], [560, 537], [636, 520], [662, 472], [648, 420], [604, 382], [556, 368], [552, 352], [596, 318], [612, 316],
    [660, 342], [722, 400], [750, 470], [730, 560], [650, 680], [560, 780], [440, 830], [360, 820], [310, 770], [290, 700], [280, 560]].map(([x, y]) => P(x, y));
  const A = P(475, 690);
  // the parts of the outline that can meet the star (closed across the body), for the contact work
  const PB = [[275, 500], [385, 485], [398, 522], [430, 545], [430, 600], [282, 600]].map(([x, y]) => P(x, y));
  const PC = [[662, 472], [648, 420], [604, 382], [556, 368], [552, 352], [596, 318], [612, 316], [660, 342], [722, 400], [740, 470]].map(([x, y]) => P(x, y));
  S[238] = m => {
    const { amp, Rt, off, cRot } = m.params, z = 6, p = TAU / z, rr = 2.0, a0 = 107 * D;
    // the hook's point brought in (towards D) by cIn: the last few points of the hook moved along the line to D's centre
    const cr = cRot * D, hook = (q, i, lo, hi) => { if (i < lo || i > hi) return q; return [q[0] * Math.cos(cr) - q[1] * Math.sin(cr), q[0] * Math.sin(cr) + q[1] * Math.cos(cr)]; };
    const toA = q => [q[0] - A[0], q[1] - A[1]];
    const loc = FRAME.map((q, i) => hook(q, i, 9, 12)).map(toA), pB = PB.map(toA), pC = PC.map((q, i) => hook(q, i, 3, 6)).map(toA);
    const tooth = [pol(rr - 0.4, a0 - p / 2), pol(rr, a0 - p / 2), pol(Rt, a0), pol(rr, a0 + p / 2), pol(rr - 0.4, a0 + p / 2)];
    const th = t => (off + amp * (1 - Math.cos(TAU * t)) / 2) * D;                         // from Brown's pose, anticlockwise and back
    const pose = t => ({ x: A[0], y: A[1], a: th(t) });
    const E = escCached([amp, Rt, off, cRot].join(), () => escRun({ z, sgn: 1, tooth, rr, Rt: Rt + 0.01, pose, pieces: [pB, pC], N: 360, a0: -0.02, run: [0.04, 0.02, 0.01, 0] }));
    m.baseSpeed = 1 / 2.4;
    const star = []; for (let k = 0; k < z; k++) { star.push(pol(Rt, a0 + k * p), pol(rr, a0 + (k + 0.5) * p)); }
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'star wheel D';
    m.draw(wheel, R => { R.poly(star, 'brass', 1.1); R.circle(0, 0, 0.75, 'paper', 1); R.circle(-0.7, 1.6, 0.25, 'ink', 0.4); });
    m.script(wheel, t => ({ x: 0, y: 0, a: E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const piece = m.kin(A[0], A[1], 0, 2); piece.label = 'pallets B, C';
    m.draw(piece, R => { R.poly(loc, 'steel', 1.2); R.circle(0, 0, 1.4, 'steel', 1); R.circle(0, 0, 0.8, 'paper', 1); });
    m.script(piece, pose);
    m.addPin(piece, m.ground, A[0], A[1]);
    m.drawOver(R => { const q = pose(m.phase()), at = v => { const c = Math.cos(q.a), s = Math.sin(q.a); return [A[0] + v[0] * c - v[1] * s, A[1] + v[0] * s + v[1] * c]; };
      const b = at([P(330, 545)[0] - A[0], P(330, 545)[1] - A[1]]), c = at([P(570, 320)[0] - A[0], P(570, 320)[1] - A[1]]);
      R.text('B', b[0], b[1], { size: 11 }); R.text('C', c[0], c[1], { size: 11 }); R.text('A', A[0] + 2.8, A[1] + 0.4, { size: 11 }); R.text('D', -1.0, 1.0, { size: 10 });
      R.arrowArc(0, 0, Rt + 1.1, 1.75, 2.75); });
    escChecks(m, E, wheel, 1, 'pallets');
    m.measure('Wheel per swing', () => E.nT + ' point (60°)'); m.measure('Largest free run (drop)', () => (E.drop / D).toFixed(1) + '°');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Swing', unit: '°', fn: mm => mm.phase() * 360 },
      outputs: [{ label: 'Star wheel', unit: '°', fn: mm => E.aAt(mm.phase()) / D }, { label: 'Pallets', unit: '°', fn: mm => th(mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      extra: [{ label: 'Recoil', unit: '° of the wheel', reduce: 'value', fn: () => E.rec / D }],
      notes: ['B and C only lock the wheel and let it go: as Brown draws them they have no impulse faces, so the piece must be kept swinging by something else (a pendulum or balance on A), and the wheel serves only to count its swings.', 'Each free run of the wheel is given a small part of the swing, gathering speed; how fast it really is depends on the weight or spring that drives the wheel.']
    };
    m.setView(-7, -16, 14, 7);
  };
  S[238].params = [
    { key: 'amp', label: 'Swing of the pallets', min: 15, max: 18, step: 0.5, value: 16, unit: '°' },
    { key: 'Rt', label: 'Radius of the star’s points', min: 3.8, max: 4.0, step: 0.05, value: 4.0, unit: 'mm' },
    { key: 'off', label: 'Start of the swing (from Brown’s position)', min: 0, max: 3, step: 0.5, value: 0, unit: '°' },
    { key: 'cRot', label: 'Hook C’s point moved round D', min: 4, max: 16, step: 1, value: 10, unit: '°' }
  ];
  S[238].note = 'Brown names the parts and nothing more. The piece is taken to be rocked on A by a pendulum or balance (not drawn): B holds a point of the star on its ledge, C catches one coming up on the right, and the wheel goes on one point at each full swing. The point of the hook C is set 10° further round the wheel than he draws it, so that the wheel’s two free runs are about equal (27° each); as drawn one of them is 41°.';
})();
