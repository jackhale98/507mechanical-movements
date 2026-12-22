/* No. 296: the lever escapement: the balance's pin enters the notch of the lever at the middle of each vibration and swings it; the pallets on the lever's anchor let the wheel go a tooth's half and take its impulse, which the lever hands on to the balance. */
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
  /* Brown's figure: the escape-wheel A (pointed teeth, turning clockwise); above it the anchor B with its two pallets, fixed to the
     lever E C (pivoted at B), with the notch E at its left end; at the left the roller D on the balance's arbor, carrying the pin.
     The balance swings through a large arc. Only near the middle of each vibration is its pin in the notch: then it swings the
     lever from one banking to the other (the lever's angle is exactly where the notch's centre line passes through the pin);
     the rest of the time the lever lies against its banking and the balance swings free. The wheel is worked by contact with the
     pallets, which are made dead-beat in the usual way: a locking face struck from the anchor's centre, then an impulse face
     generated from the motion it is to give (the tooth's tip turning the wheel half a tooth, less the drop, while the anchor
     goes through the impulse angle). So at each passage of the pin: unlocking (wheel still), impulse (the tooth drives the
     pallet, and the lever drives the balance through the pin), drop, lock on the other pallet, and the lever runs to its banking.
     Built in a frame where the wheel turns anticlockwise and drawn mirrored, as Brown has it. */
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
  S[296] = m => {
    const { Ab, lam, imp } = m.params, z = 15, R = 10, rr = 6.6, d = 11.6, Al = (lam + imp + 1.2) * D, Lc = 15, rq = 2.1, rD = 2.7, per = 3.4;
    const c = { z, R, d, n: 2.5, lam: lam * D, imp: imp * D, Al, drop: 0.1, thick: 0.6 }, p = TAU / z;
    // the lever, worked by the balance's pin (canonical: lever along +x, balance centre Q = P + (Lc, 0))
    const fPin = tb => Math.atan2(-rq * Math.sin(tb), Lc - rq * Math.cos(tb));
    const thB = t => Ab * D * Math.sin(TAU * t);
    const lever = t => { let tb = thB(t); tb = Math.max(-PI / 2, Math.min(PI / 2, tb)); return Math.max(-Al, Math.min(Al, fPin(tb))); };
    // the world is the mirror image (x -> -x): wheel clockwise, lever to the left; the anchor's world angle is -lever
    const mir = pts => pts.map(q => [-q[0], q[1]]);
    const key = [Ab, lam, imp].join();
    const pal = escCached('p' + key, () => pallets(c).map(mir));
    const tooth = mir([pol(rr - 0.8, -0.35 * p), pol(rr, -0.35 * p), pol(R, 0), pol(rr, 0.03 * p), pol(rr - 0.8, 0.03 * p)]);
    const pose = t => ({ x: 0, y: d, a: -lever(t) });
    const E = m._E = escCached(key, () => escRun({ z, sgn: -1, tooth, rr, Rt: R + 0.01, pose, pieces: pal, N: 360 }));
    m.baseSpeed = 1 / per;
    const outline = []; for (let k = 0; k < z; k++) { for (let i = 3; i >= 1; i--) outline.push(rot(tooth[i], k * p)); for (let i = 1; i < 6; i++) outline.push(pol(rr, PI + (k + 0.35 + 0.62 * i / 6) * p)); }   // the rim runs round between the teeth
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'escape-wheel A';
    m.draw(wheel, R2 => { const g = R2.g; R2.poly(outline, 'brass', 1.05); R2.circle(0, 0, rr - 1.6, 'paper', 0.9);
      for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3 + 0.5); R2.poly([[0, -0.9], [rr - 1.4, -1.6], [rr - 1.4, 1.6], [0, 0.9]], 'brass', 0.9); g.restore(); }
      R2.circle(0, 0, 1.6, 'brass', 1); R2.circle(0, 0, 0.6, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const anc = m.kin(0, d, 0, 3); anc.label = 'lever E C with the anchor B';
    const Ln = Lc - rq - 0.2;
    // the anchor's arms reach from its centre to the pallets, outside the circle of the tips
    const arms = pal.map(q => { const c0 = q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]); return c0; });
    m.draw(anc, R2 => {
      const body = [[-Ln - 1.4, 1.6], [-Ln - 1.4, 0.75], [-Ln + 1.2, 0.75], [-Ln + 1.2, -0.75], [-Ln - 1.4, -0.75], [-Ln - 1.4, -1.6], [-6, -1], [6, -1.4], [9, -1.2], [10.5, 0], [9, 1.2], [6, 1.4], [-6, 1]];   // with the notch E at its left end
      const legs = [];
      for (const c0 of arms) { const L = Math.hypot(c0[0], c0[1]), u = [c0[0] / L, c0[1] / L], n = [-u[1] * 0.7, u[0] * 0.7];
        legs.push([[n[0], n[1]], [c0[0] + n[0] * 0.6, c0[1] + n[1] * 0.6], [c0[0] - n[0] * 0.6, c0[1] - n[1] * 0.6], [-n[0], -n[1]]]); }
      K.onePiece(R2, [body, ...legs, ...pal]);
      R2.circle(0, 0, 1.3, 'paper', 1); R2.circle(0, 0, 0.5, 'ink', 0.5); });
    m.script(anc, t => ({ x: 0, y: d, a: -lever(t) }));
    m.addPin(anc, m.ground, 0, d);
    const Qw = [-Lc, d];
    const bal = m.kin(Qw[0], Qw[1], 0, 2); bal.label = 'roller D (on the balance)';
    m.draw(bal, R2 => { R2.circle(0, 0, rD, 'brass', 1.1); R2.circle(0, 0, 0.7, 'paper', 0.9); });
    m.script(bal, t => ({ x: Qw[0], y: Qw[1], a: -thB(t) }));   // mirrored: the pin, at angle 0 toward the lever
    m.addPin(bal, m.ground, Qw[0], Qw[1]);
    m.drawUnder(R2 => { for (const s of [-1, 1]) { const q = rot([-9.2, s * 2.4], 0); R2.circle(q[0], q[1] + d + s * 0.0, 0.55, 'iron', 0.8); } });   // banking pins
    m.drawOver(R2 => { const tb = thB(m.phase()); R2.circle(Qw[0] + rq * Math.cos(-tb), Qw[1] + rq * Math.sin(-tb), 0.55, 'steel', 0.9); R2.text('A', 1.8, -2.4, { size: 11 }); R2.text('B', 1.6, d + 2.6, { size: 11 }); R2.text('C', 11.6, d + 1, { size: 11 }); R2.text('D', Qw[0], Qw[1] - rD - 2, { size: 11 });
      const a = -lever(m.phase()), e = [-Ln * Math.cos(a), d - Ln * Math.sin(a)]; R2.text('E', e[0] + 1.4, e[1] + 2.4, { size: 11 }); R2.arrowArc(0, 0, R + 2.2, 0.35, -0.35); });
    // ---- what must hold
    escChecks(m, E, wheel, -1, 'pallets');
    m.touch('while the lever moves, the balance’s pin is in its notch (on the notch’s centre line)', mm => { const t = mm.phase(), l = lever(t), l2 = lever(t + 1e-4); if (Math.abs(l2 - l) < 1e-12 || Math.abs(l) > Al - 1e-9) return 0;
      const tb = thB(t), pin = [Qw[0] + rq * Math.cos(-tb), Qw[1] + rq * Math.sin(-tb)], a = -l, u = [-Math.cos(a), -Math.sin(a)], v = [pin[0], pin[1] - d]; return Math.abs(u[0] * v[1] - u[1] * v[0]); }, 1e-9);
    m.touch('the lever never passes its bankings', mm => Math.max(0, Math.abs(lever(mm.phase())) - Al), 1e-12);
    m.measure('Wheel at rest', () => (E.still * 100).toFixed(0) + '% of the time');
    m.setView(-22, -13, 14, 21);
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Balance angle', unit: '°', fn: mm => thB(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => E.aAt(mm.phase()) * 180 / PI }, { label: 'Lever', unit: '°', fn: mm => lever(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['The balance is free of the escapement except while its pin is in the notch (about ±' + (Math.asin(Math.tan(Al) * Lc / rq) * 180 / PI || 0).toFixed(0) + '° of its swing): that is what makes the lever escapement a detached escapement.']
    };
  };
  S[296].params = [
    { key: 'Ab', label: 'Swing of the balance (each way)', min: 120, max: 300, step: 5, value: 220, unit: '°' },
    { key: 'lam', label: 'Lock', min: 0.8, max: 1.8, step: 0.1, value: 1.5, unit: '°' },
    { key: 'imp', label: 'Impulse angle of the anchor', min: 2.5, max: 3.7, step: 0.1, value: 3.6, unit: '°' }
  ];
  S[296].note = 'Brown gives no proportions. The pallets are cut as dead-beat pallets (locking faces struck from the anchor’s centre, impulse faces generated from the motion they give), as in his Nos. 289 and 303; the balance’s roller is drawn beneath the lever, the pin rising into the notch.';
  S[296].feasible = p => (p.lam + p.imp + 1.2) * PI / 180 >= Math.asin(2.1 / 15) * 0.97 ? 'The lever’s swing would be more than the pin can give it: less lock or impulse.' : K.escWhy(K.probe(S[296], p)._E);
})();
