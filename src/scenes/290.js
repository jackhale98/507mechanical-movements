/* No. 290: a pendulum escapement: the pendulum is a ring hung on a spring round the escape-wheel; two pallets inside the ring take the wheel's teeth by turns as it swings. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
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
  /* Brown's figure (his text says only "another kind of pendulum escapement"): the pendulum hangs from a spring C; its bob is a
     ring that surrounds the escape-wheel D, with a rod K below it; the wheel turns clockwise on a fixed arbor at the ring's
     centre; two pallets project inward from the ring, A on the right and B on the left. As the ring swings left, A moves in among
     the teeth and B out; a tooth coming down on the right lands on A's upper face; as the ring swings right A draws out from
     under it and B comes in on the left, where a tooth coming up meets B's lower face. So the wheel goes on half a tooth at each
     beat, the teeth sliding off the pallets' corners as they escape. Worked out by contact (see the engine above): the pallets'
     faces are flat, not arcs about the point of suspension, so the wheel recoils a little as a pallet goes deeper. */
  S[290] = m => {
    const { amp, depth, yP } = m.params, z = 6, p = TAU / z, R = 10, rr = 7, Ls = 40, ri = 13, h = 1.8, xi = R - depth + 0.4;
    const key = [amp, depth, yP].join();
    const tooth = [pol(rr - 0.8, 0), pol(rr, 0), pol(R, -0.08)];
    for (let i = 1; i <= 10; i++) { const u = i / 10; tooth.push(pol(R - (R - rr) * Math.pow(u, 1.5), -0.08 + u * (0.62 * p + 0.08))); }
    tooth.push(pol(rr - 0.8, 0.62 * p));
    const th = t => amp * PI / 180 * Math.sin(TAU * t);
    const pose = t => { const a = th(t); return { x: Ls * Math.sin(a), y: Ls - Ls * Math.cos(a), a }; };
    const A = [[xi, yP - h / 2], [ri + 1, yP - h / 2], [ri + 1, yP + h / 2], [xi, yP + h / 2]];
    const B = [[-ri - 1, yP - h / 2], [-xi, yP - h / 2], [-xi, yP + h / 2], [-ri - 1, yP + h / 2]];
    const E = m._E = escCached(key, () => escRun({ z, sgn: -1, tooth, rr, Rt: R + 0.01, pose, pieces: [A, B] }));
    m.baseSpeed = 1 / 2.6;                                                   // phase = full swings of the pendulum
    // the wheel's outline from the tooth
    const outline = []; for (let k = 0; k < z; k++) { for (let i = 1; i < tooth.length - 1; i++) { const q = tooth[i], c = Math.cos(k * p), s = Math.sin(k * p); outline.push([q[0] * c - q[1] * s, q[0] * s + q[1] * c]); }
      for (let i = 1; i < 6; i++) outline.push(pol(rr, (k + 0.62 + 0.38 * i / 6) * p)); }
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'escape-wheel';
    m.draw(wheel, R2 => { R2.poly(outline, 'brass', 1.1); R2.circle(0, 0, rr - 2.2, 'paper', 0.8); for (let i = 0; i < 3; i++) { R2.g.save(); R2.g.rotate(i * TAU / 3 + 0.4); R2.rect(0, -0.8, rr - 1.8, 1.6, 'brass', 0.8); R2.g.restore(); } R2.circle(0, 0, 2.2, 'brass', 1); R2.circle(0, 0, 0.9, 'paper', 1); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const ring = m.kin(0, 0, 0, 2); ring.label = 'pendulum (ring)';
    m.draw(ring, R2 => { const g = R2.g;
      R2.rect(-0.35, ri + 1.6, 0.7, Ls - ri - 4, 'steel', 0.8);                                  // the suspension spring C
      R2.rect(-1.6, ri + 1.2, 3.2, 2.6, 'iron', 1); R2.rect(-1.6, -ri - 4.2, 3.2, 3, 'iron', 1);
      g.beginPath(); g.arc(0, 0, ri + 2, 0, TAU); g.moveTo(ri, 0); g.arc(0, 0, ri, 0, TAU, true); R2.fillStroke('iron', 1.1);
      R2.rect(-1.4, -ri - 32, 2.8, 29, 'iron', 1);                                                // the rod K
      R2.poly(A, 'steel', 1); R2.poly(B, 'steel', 1); });
    m.script(ring, t => { const P = pose(t); return { x: P.x, y: P.y, a: P.a }; });
    m.drawUnder(R2 => { R2.rect(-4, Ls - 0.5, 8, 2.2, 'iron', 1); R2.hatchRect(-4, Ls + 1.7, 8, 1.6, 1.2); R2.rect(-1, Ls - 2.5, 2, 2.4, 'steel', 0.8); });
    m.drawOver(R2 => { const P = pose(m.phase()), c = Math.cos(P.a), s = Math.sin(P.a), at = (x, y) => [P.x + x * c - y * s, P.y + x * s + y * c];
      const lA = at(ri - 1.7, yP + 2.3), lB = at(-ri + 1.7, yP + 2.3), lK = at(2.8, -ri - 7), lC = at(2.2, ri + 9);
      R2.text('A', lA[0], lA[1], { size: 11 }); R2.text('B', lB[0], lB[1], { size: 11 }); R2.text('K', lK[0], lK[1], { size: 11 }); R2.text('C', lC[0], lC[1], { size: 11 }); R2.text('D', 3.2, -1.2, { size: 11 });
      const W = -E.aAt(m.phase()) + E.aAt(0), on = (a, s) => { const q = pol(rr + 0.4, a * PI / 180 + W); R2.text(s, q[0], q[1], { size: 10 }); }; on(20, 'E'); on(235, 'H');   // E and H are on the wheel and go round with it
      R2.arrowArc(0, 0, rr - 3.4, 2.4, 1.6); });
    escChecks(m, E, wheel, -1, 'pallets');
    m.measure('Recoil of the wheel', () => (E.rec / p).toFixed(2) + ' tooth');
    m.measure('Wheel per swing', () => E.nT + ' tooth (half a tooth a beat)');
    m.setView(-32, -48, 32, 46);
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Pendulum angle', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => E.aAt(mm.phase()) * 180 / PI }],
      keys: ['travel'], cycle: 1,
      extra: [{ label: 'Recoil', unit: '° of the wheel', reduce: 'value', fn: () => E.rec * 180 / PI }],
      notes: ['A recoil escapement: the flat pallets go deeper among the teeth after they have caught one and drive the wheel back a little. Too small a swing and a pallet never clears the tips; too large and it strikes the wheel’s body.']
    };
  };
  S[290].params = [
    { key: 'amp', label: 'Swing of the pendulum (each way)', min: 2, max: 3.2, step: 0.1, value: 3, unit: '°' },
    { key: 'depth', label: 'Reach of the pallets among the teeth', min: 0.6, max: 1, step: 0.05, value: 0.8, unit: 'mm' },
    { key: 'yP', label: 'Pallets above the wheel’s centre', min: 2.2, max: 3.5, step: 0.1, value: 2.5, unit: 'mm' }
  ];
  S[290].feasible = p => { const dx = 40 * Math.sin(p.amp * PI / 180), xi = 10 - p.depth + 0.4;
    if (xi + dx < 10.3) return 'The swing is too small: a pallet never comes clear of the teeth, so the wheel cannot escape.';
    if (xi - dx < 7.3) return 'The swing is too large for this reach: a pallet would strike the body of the wheel.'; return K.escWhy(K.probe(S[290], p)._E); };
  S[290].note = 'Brown gives no description beyond the figure. The pallets are drawn as plain flat-faced blocks, set a little above the wheel’s centre so that with his six teeth one pallet locks while the other stands half a tooth from the next.';
})();
