/* No. 295: the cylinder escapement, in plan: the wedge-shaped teeth of the escape-wheel rest by turns on the outside and the inside of the balance's half-cut cylinder, and give it impulse as they slide past its edges. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, D = PI / 180;
  const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)], rot = (pts, a) => pts.map(q => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)]);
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
  /* Brown's 295 (294 shows the cylinder in perspective): part of the escape-wheel, turning to the right at the top, its teeth
     a, b, c wedges raised on stalks; the cylinder A B, a tube cut away to rather more than half its round, on the balance's
     arbor (the balance is drawn here as a light ring over it). A tooth's point rests on the outside of the cylinder while the
     balance swings (the outside is a circle about the arbor: the wheel stands still); when the cylinder's edge comes round, the
     wedge's slope slides along the edge, pushing the cylinder round (impulse), and the tooth goes inside, where its point rests
     on the inner face; on the return swing the other edge passes, the wedge pushes it, and the tooth leaves as the next one comes
     against the outside. At the level of the stalks the cylinder is cut away further (the passage), so they can go through.
     Worked out by contact: the wedges against the cylinder, the stalks against what is left of it at their level. */
  const shell = (ri, ro, a0, a1, n = 40) => { const o = []; for (let i = 0; i <= n; i++) o.push(pol(ro, a0 + (a1 - a0) * i / n)); for (let i = n; i >= 0; i--) o.push(pol(ri, a0 + (a1 - a0) * i / n)); return o; };
  S[295] = m => {
    const { Ab, span } = m.params, z = 15, p = TAU / z, R = 12, yc = 0.3, L = 2.0, hw = 0.55, ri = 1.15, wt = 0.22, low = 90, phi0 = 90, C = [0, R + yc];
    const head = [[-L / 2, R - 0.02], [L / 2, R], [-L / 2, R + hw]], stalk = [[-L / 2, R - 3], [-L / 2 + 0.35, R - 3], [-L / 2 + 0.35, R], [-L / 2, R]];
    const tooth = rot(head, -PI / 2), st = rot(stalk, -PI / 2);
    const th = t => Ab * D * Math.sin(TAU * t), pose = t => ({ x: C[0], y: C[1], a: th(t) });
    const shHead = shell(ri, ri + wt, (phi0 - span / 2) * D, (phi0 + span / 2) * D), shLow = shell(ri, ri + wt, (phi0 + span / 2 - low) * D, (phi0 + span / 2) * D);
    const E = m._E = escCached([Ab, span].join(), () => escRun({ z, sgn: -1, pose, N: 480, ds: 0.1,
      layers: [{ tooth, Rt: R + hw + 0.05, pieces: [shHead], off: PI / 2 }, { tooth: st, Rt: R + 0.05, pieces: [shLow], off: PI / 2 }] }));
    m.baseSpeed = 1 / 2.6;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'escape-wheel';
    m.draw(wheel, R2 => { const g = R2.g; g.beginPath(); g.arc(0, 0, R - 3, 0, TAU); g.moveTo(R - 4.2, 0); g.arc(0, 0, R - 4.2, 0, TAU, true); R2.fillStroke('brass', 1);
      for (let k = 0; k < z; k++) { const a = k * p; R2.poly(rot(stalk, a), 'brass', 0.9); R2.poly(rot(head, a), 'brass', 1); } });
    m.script(wheel, t => ({ x: 0, y: 0, a: -E.aAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const cyl = m.kin(C[0], C[1], 0, 3); cyl.label = 'cylinder (on the balance)';
    m.draw(cyl, R2 => { const g = R2.g;
      g.save(); g.setLineDash([R2.lw(3), R2.lw(2)]); R2.poly(shLow.map(q => [q[0] * 0.999, q[1] * 0.999]), null, 0.7); g.restore();
      R2.poly(shHead, 'steel', 1.1);
      // the balance above, light: rim and three arms
      g.save(); g.globalAlpha = 0.35; g.beginPath(); g.arc(0, 0, 5.6, 0, TAU); g.moveTo(5.2, 0); g.arc(0, 0, 5.2, 0, TAU, true); R2.fillStroke('brass', 0.8);
      for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * TAU / 3 + PI / 2); R2.rect(1.6, -0.25, 3.7, 0.5, 'brass', 0.6); g.restore(); } g.restore(); });
    m.script(cyl, t => ({ x: C[0], y: C[1], a: th(t) }));
    m.addPin(cyl, m.ground, C[0], C[1]);
    m.drawOver(R2 => { const t = m.phase(), a = th(t), q1 = pol(ri + 1.0, a + (phi0 - span / 2) * D), q2 = pol(ri + 1.0, a + (phi0 + span / 2) * D);
      R2.text('A', C[0] + q1[0], C[1] + q1[1], { size: 10 }); R2.text('B', C[0] + q2[0], C[1] + q2[1], { size: 10 });
      R2.line(-6, R - 5, -3.3, R - 5, 1.2, 'accent'); R2.path([[-3, R - 5], [-3.4, R - 4.85], [-3.4, R - 5.15]]); R2.g.fillStyle = R2.col('accent'); R2.g.fill(); });
    escChecks(m, E, wheel, -1, 'cylinder');
    m.measure('Wheel per vibration', () => 'half a tooth: a tooth in, then out');
    m.setView(-7.5, R - 6.5, 7.5, R + 5.5);
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Balance angle', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => E.aAt(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['A frictional rest escapement: the wheel stands still with a tooth’s point pressing on the cylinder, outside or inside, and the cylinder is never free of the wheel. Each tooth gives two impulses, one entering and one leaving.']
    };
  };
  S[295].params = [
    { key: 'Ab', label: 'Swing of the balance (each way)', min: 90, max: 170, step: 5, value: 120, unit: '°' },
    { key: 'span', label: 'Cylinder left standing (of its round)', min: 185, max: 215, step: 1, value: 200, unit: '°' }
  ];
  S[295].feasible = p => K.escWhy(K.probe(S[295], p)._E);
  S[295].note = 'Brown draws several positions of the cylinder over one stretch of the wheel; here one cylinder works with the wheel in motion. The light ring over it is the balance (not in his figure), shown so the swing can be followed; the cylinder’s cut at the level of the stalks is dotted.';
})();
