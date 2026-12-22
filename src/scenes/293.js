/* No. 293: the duplex escapement: long locking teeth rest on a small notched roller on the balance's axis; when the notch lets one go, a crown tooth gives impulse to the long pallet B. */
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
    for (let k = 0; k < 180 && contact(a, 0, false); k++) a += p / 90;   // start clear of every piece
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
  /* Brown 293: "Duplex escapement, for watches, so called from partaking of the characters of the spur and crown wheels. The axis of
     balance carries pallet, B, which at every oscillation receives an impulse from the crown teeth. In the axis, A, of balance-wheel is
     cut a notch into which the teeth round the edge of the wheel successively fall after each one of the crown teeth passes the
     impulse pallet, B."
     His figure is a perspective sketch of part of the wheel's rim: crown teeth standing up from it (D, c), the locking teeth (a) seen
     end on, the balance's axis A above with its notched roller, and the long pallet B reaching down to the crown teeth.
     Shown here in plan, as the duplex is usually drawn: the wheel (turning clockwise) has long locking teeth round its edge, in one
     plane, and short crown teeth standing up from its face nearer the centre, in another. The balance's axis A stands over the edge
     of the wheel: a locking tooth rests on its small roller (the dead rest) until, with the balance turning anticlockwise, the notch
     comes round to the tooth, the tooth falls into it, gives the roller a small push and escapes; the wheel then runs, and a crown
     tooth catches the pallet B, which has just come round into the crown teeth, and drives it on (the impulse), until B's end leaves
     the circle of the crown teeths' points; the wheel then runs on a little and the next locking tooth falls on the roller. Turning
     back (the dead swing) the notch passes the tooth's point (which dips into it and is pushed back out) and B passes between two crown
     teeth without touching them. One tooth per full swing. Worked out by contact (see the engine above), the two planes separately. */
  const memo = new Map();
  function build(P) {
    const { Ab, phB, phC, dB } = P, z = 15, p = TAU / z, Rl = 10, rrL = 7.9, Rc = 7.4, rs = 0.55, lock = 0.22, dq = Rl + rs - lock;
    const Q = [0, dq], beta = t => Ab * D * Math.sin(TAU * t);
    // the roller with its notch (staff frame; the notch points at the wheel, -y, with the balance at rest)
    const roller = []; const nh = 34 * D, nd = 0.34;
    for (let i = 0; i <= 40; i++) { const a = -PI / 2 + nh + (TAU - 2 * nh) * i / 40; roller.push(pol(rs, a)); }
    roller.push(pol(rs - nd, -PI / 2 - 0.02), pol(rs - nd, -PI / 2 + 0.02));
    // the pallet B: a slender arm from the axis, its end reaching dB inside the crown teeth's circle when it points at the wheel's centre
    const Lb = dq - Rc + dB, a0 = -PI / 2 + phB * D;
    const palB = [[0.45, -0.13], [Lb, -0.13], [Lb, 0.13], [0.45, 0.13]].map(q => [q[0] * Math.cos(a0) - q[1] * Math.sin(a0), q[0] * Math.sin(a0) + q[1] * Math.cos(a0)]);
    // the teeth (canonical: tip at angle 0; the wheel turns clockwise, so a tooth's leading side is at negative angles)
    const lockT = [pol(rrL - 0.4, -0.1 * p), [Rl, 0], pol(rrL - 0.4, 0.12 * p)];
    const crownT = [pol(Rc - 1.0, -0.01 * p), pol(Rc, -0.01 * p), pol(Rc, 0.05 * p), pol(Rc - 1.0, 0.16 * p)].map(q => rot(q, phC * D));
    const pose = t => ({ x: Q[0], y: Q[1], a: beta(t) });
    const E = escRun({ z, sgn: -1, pose, N: 480, ds: 0.05, eps: p / 60, layers: [{ tooth: lockT, rr: rrL - 0.4, Rt: Rl + 0.01, pieces: [roller] }, { tooth: crownT, rr: 0, Rt: Rc + 0.01, pieces: [palB] }] });
    // the impulse on B: the wheel going on slowly (not dropping) with a crown tooth against B
    const E0 = escRun({ z, sgn: -1, pose, N: 480, ds: 0.05, eps: p / 60, layers: [{ tooth: lockT, rr: rrL - 0.4, Rt: Rl + 0.01, pieces: [roller] }] });
    let imp = 0, impDir = 0, deadHit = 0; const N = E.N;
    for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a = E.aAt(t), da = E.aAt(t + 1 / N) - a, b0 = E0.aAt(t) - E0.aAt(0) + E.aAt(0), vb = Math.sign(Math.cos(TAU * t));
      if (b0 - a > 1e-4 && da > 1e-7) { imp += da; impDir += vb; if (vb < 0) deadHit += da; } }
    return { z, p, Rl, rrL, Rc, rs, dq, Q, beta, roller, palB, Lb, lockT, crownT, E, E0, imp, impDir, deadHit, Ab };
  }
  const get = P => { const k = [P.Ab, P.phB, P.phC, P.dB].join(); if (!memo.has(k)) { memo.set(k, build(P)); if (memo.size > 12) memo.delete(memo.keys().next().value); } return memo.get(k); };
  S[293] = m => {
    const { phC } = m.params, B = get(m.params), { z, p, Rl, rrL, Rc, rs, Q, roller, palB, lockT, crownT, E } = B;
    m.baseSpeed = 1 / 3;
    const outL = []; for (let k = 0; k < z; k++) { for (const q of lockT) outL.push(rot(q, k * p)); for (let i = 1; i < 6; i++) outL.push(pol(rrL - 0.4, (k + 0.12 + 0.78 * i / 6) * p)); }   // the rim runs round between the teeth
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'duplex wheel';
    m.draw(wheel, R2 => { const g = R2.g; R2.poly(outL, 'brass', 1.05); R2.circle(0, 0, rrL - 1.5, 'paper', 0.9);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2 + 0.2); R2.rect(0, -0.5, rrL - 1.3, 1.0, 'brass', 0.8); g.restore(); }
      R2.circle(0, 0, rrL - 1.5, null, 0.5); for (let k = 0; k < z; k++) { g.save(); g.rotate(-k * p); R2.poly(crownT, 'steel', 0.9); g.restore(); }
      R2.circle(0, 0, 1.2, 'brass', 1); R2.circle(0, 0, 0.45, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const bal = m.kin(Q[0], Q[1], 0, 3); bal.label = 'balance axis A with its roller and pallet B';
    m.draw(bal, R2 => { const g = R2.g; g.save(); g.globalAlpha = 0.5; R2.circle(0, 0, 4.6, null, 1.4); R2.rect(-4.6, -0.2, 9.2, 0.4, 'brass', 0.6); g.restore();
      R2.poly(palB, 'steel', 1); R2.poly(roller, 'steel', 1); R2.circle(0, 0, 0.18, 'ink', 0.4); });
    m.script(bal, t => ({ x: Q[0], y: Q[1], a: B.beta(t) }));
    m.addPin(bal, m.ground, Q[0], Q[1]);
    m.drawOver(R2 => { const t = m.phase(), b = B.beta(t), e = rot([B.Lb * 0.6, 0.7], b + (-PI / 2 + m.params.phB * D));
      R2.text('A', Q[0] - 1.3, Q[1] + 0.9, { size: 10 }); R2.text('B', Q[0] + e[0], Q[1] + e[1], { size: 10 });
      const W = -E.aAt(t), on = (r, u, s) => { const q = pol(r, u + W); R2.text(s, q[0], q[1], { size: 10 }); };   // Brown's letters on the wheel: the locking teeth D and C, the crown teeth a
      on(Rl + 0.8, 5 * p, 'D'); on(Rl + 0.8, 3 * p, 'C'); on(Rc - 1.7, 3 * p + phC * D, 'a'); on(Rc - 1.7, 4 * p + phC * D, 'a'); R2.arrowArc(0, 0, Rl + 1.2, 0.75, 0.3); });
    escChecks(m, E, wheel, -1, 'roller or pallet B');
    m.touch('the impulse: a crown tooth drives B only with the balance turning anticlockwise (at least 8° of the wheel per swing)', () => (B.imp > 8 * D ? 0 : 1) + (B.deadHit > 1e-6 ? 1 : 0), 0.5);
    m.touch('on the dead swing B passes between the crown teeth untouched (no crown tooth checks the wheel then)', () => B.deadHit, 1e-6);
    m.measure('Wheel turned while driving B (impulse)', () => (B.imp / D).toFixed(1) + '° of the ' + (360 / z).toFixed(0) + '° per swing');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Balance', unit: '°', fn: mm => B.beta(mm.phase()) / D },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => E.aAt(mm.phase()) / D }], keys: ['travel', 'dwell'], cycle: 1,
      notes: ['One impulse in each full swing, given by a crown tooth to B with the balance turning anticlockwise; on the return the balance is touched only by the locking tooth on its roller (the friction of the duplex).'] };
    m.setView(-12.5, -11.5, 12.5, 16.2);
  };
  S[293].params = [
    { key: 'Ab', label: 'Swing of the balance (each way)', min: 120, max: 240, step: 5, value: 180, unit: '°' },
    { key: 'phB', label: 'Pallet B ahead of the notch', min: -32, max: -5, step: 1, value: -20, unit: '°' },
    { key: 'phC', label: 'Crown teeth ahead of the locking teeth', min: 8.5, max: 11, step: 0.5, value: 9, unit: '°' },
    { key: 'dB', label: 'B’s reach inside the crown teeth', min: 0.1, max: 0.3, step: 0.05, value: 0.3, unit: 'mm' }
  ];
  S[293].feasible = p => { const B = get(p), E = B.E;
    if (E.trouble || E.nT !== 1 || E.repErr > 1e-6) return 'The wheel does not go on exactly one tooth per swing with these proportions.';
    if (E.worst > 0.03) return 'A tooth runs into the roller or the pallet.';
    if (B.deadHit > 1e-6) return 'On the dead swing B strikes a crown tooth: move B or the crown teeth round.';
    if (B.imp < 8 * D) return 'B gets too little impulse (or none).';
    return null; };
  S[293].note = 'Brown draws a perspective sketch of part of the rim; here the escapement is shown in plan, as the duplex is usually drawn. Brown gives no proportions and his figure does not show whether the pallet B can pass the crown teeth on the return swing; the proportions here are chosen so that it does: B reaches only a third of a millimetre inside the circle of the crown teeth\u2019s points and is set 20\u00b0 behind the notch, and the crown teeth are set 9\u00b0 ahead of the locking teeth, so that on the dead swing B passes through the gap between two crown teeth while the wheel stands locked.';
})();
