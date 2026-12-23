/* No. 241: single-tooth intermittent wheel. The small wheel's one tooth turns A one tooth per turn; a click holds A between pushes. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const xf = (pts, o, a) => pts.map(q => { const r = rotP(q, a); return [o[0] + r[0], o[1] + r[1]]; });
  function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  function polyDist(p, pts) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, segDist(p, pts[j], pts[i])); return d; }
  // smallest x in [lo, hi] with ok(x), given ok(hi) and ok monotone near the answer
  function bis(ok, lo, hi, n = 40) { if (ok(lo)) return lo; for (let i = 0; i < n; i++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; } return hi; }
  /* A: a saw-toothed wheel; its teeth's straight faces look anticlockwise, so a push on a face turns it clockwise (Brown's arrow).
     The small wheel at its lower left turns anticlockwise (Brown's arrow); its disc lies behind A (as Brown draws it, overlapping A's
     teeth) and only its single curled tooth works in A's plane. Each turn the tooth enters a space, drives a face on, and leaves:
     A's angle is found by contact at build time over one turn (A stands unless the tooth would enter it, and then goes on just as
     far as the tooth requires), so A goes on exactly one tooth per turn. The click above, falling by its weight, rides up each
     tooth's back and drops behind its face, so A cannot run back between pushes. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), z = Math.round(P.z), R = P.R, h = P.h, step = TAU / z, O = [6, 0], k = R / 22;
    const D = P.D, dA = (o.dirDeg ?? 204) * PI / 180, O1 = [O[0] + D * Math.cos(dA), O[1] + D * Math.sin(dA)], rd = D - R + 2.8 * k;
    const Rf = D - (R - h) - (o.clear ?? 1.3 * k), tipR = 0.7 * k, curl = (o.curl ?? 1.2) * k;
    // faces at multiples of step, looking anticlockwise; each back a straight line from the foot of one face to the point of the next
    const sawR = t => { const a0 = Math.floor(t / step) * step, x1 = (R - h) * Math.cos(a0), y1 = (R - h) * Math.sin(a0), dx = R * Math.cos(a0 + step) - x1, dy = R * Math.sin(a0 + step) - y1;
      return (x1 * dy - y1 * dx) / (Math.cos(t) * dy - Math.sin(t) * dx); };
    // the tooth of the small wheel, in its own frame along +x (leading side +y, the way it turns); its tip curls forward
    const cl = u => [2 + (Rf - 2 - tipR) * u, curl * u * u], hw = u => 2.4 * k * (1 - u) + tipR * u;
    const fingerPts = (() => { const a = [], b = [], n = 24;
      for (let i = 0; i <= n; i++) { const u = i / n, c = cl(u), c2 = cl(Math.min(1, u + 0.01)), c1 = cl(Math.max(0, u - 0.01)), tx = c2[0] - c1[0], ty = c2[1] - c1[1], l = Math.hypot(tx, ty), nx = -ty / l, ny = tx / l;
        a.push([c[0] + nx * hw(u), c[1] + ny * hw(u)]); b.push([c[0] - nx * hw(u), c[1] - ny * hw(u)]); }
      const e = cl(1), ang = Math.atan2(e[1] - cl(0.98)[1], e[0] - cl(0.98)[0]), tip = [];
      for (let i = 1; i < 12; i++) { const t = ang + PI / 2 - PI * i / 12; tip.push([e[0] + tipR * Math.cos(t), e[1] + tipR * Math.sin(t)]); }
      return a.concat(tip, b.reverse()); })();
    const fingerSamp = []; for (let i = 0; i < fingerPts.length; i++) { const p = fingerPts[i], q = fingerPts[(i + 1) % fingerPts.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2));
      for (let k = 0; k < n; k++) fingerSamp.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }
    const inA = (p, s) => { const q = rotP([p[0] - O[0], p[1] - O[1]], -s), r = Math.hypot(q[0], q[1]); return r > R ? 0 : Math.max(0, sawR(Math.atan2(q[1], q[0])) - r); };
    const corners = s => { const c = []; for (let k = 0; k < z; k++) { const a = s + k * step - 1e-6; c.push([O[0] + R * Math.cos(a), O[1] + R * Math.sin(a)]); } return c; };
    const sampOut = fingerSamp.filter(q => Math.hypot(q[0], q[1]) > D - R - 0.5);   // only these can reach A
    const toA = dA + PI, reach = Math.acos(Math.max(-1, Math.min(1, (D * D + Rf * Rf - (R + 1) * (R + 1)) / (2 * D * Rf)))) + 0.6;
    const rOut = Math.max(...sampOut.map(q => Math.hypot(q[0] - cl(1)[0], q[1] - cl(1)[1])));   // all of sampOut lies within rOut of the tooth's tip
    const clear = (phi) => { if (Math.abs(K.wrap(phi - toA)) > reach) return true; const e = rotP(cl(1), phi); return Math.hypot(O1[0] + e[0] - O[0], O1[1] + e[1] - O[1]) > R + rOut + 0.2; };
    const overlap = (phi, s) => { if (clear(phi)) return 0; let d = 0; const c = Math.cos(phi), sn = Math.sin(phi), cs = Math.cos(-s), ss = Math.sin(-s);
      for (const q of sampOut) { const x = O1[0] + q[0] * c - q[1] * sn - O[0], y = O1[1] + q[0] * sn + q[1] * c, X = x * cs - (y - O[1]) * ss, Y = x * ss + (y - O[1]) * cs, r = Math.hypot(X, Y);
        if (r < R) d = Math.max(d, sawR(Math.atan2(Y, X)) - r); }
      const fp = xf(fingerPts, O1, phi); for (const c of corners(s)) if (Math.hypot(c[0] - O1[0], c[1] - O1[1]) < Rf + 0.1 && K.pointIn(fp, c[0], c[1])) d = Math.max(d, polyDist(c, fp) + 1e-3);
      return d; };
    // how far A must go on (clockwise) for every point of the tooth inside it to pass out across the face ahead of it (faces are radial)
    const need = (phi, s) => { let x = 0; if (clear(phi)) return 0; for (const p of xf(sampOut, O1, phi)) { const q = rotP([p[0] - O[0], p[1] - O[1]], -s), r = Math.hypot(q[0], q[1]); if (r >= R) continue;
      const th = Math.atan2(q[1], q[0]); if (r >= sawR(th)) continue; x = Math.max(x, Math.ceil(th / step) * step - th); }
      // a point of A inside the tooth leaves it where its circle (radius R about O) next crosses the tooth's outline, going clockwise
      const fp = xf(fingerPts, O1, phi); let hits = null;
      for (const c of corners(s)) { if (Math.hypot(c[0] - O1[0], c[1] - O1[1]) > Rf + 0.1 || !K.pointIn(fp, c[0], c[1])) continue;
        if (!hits) { hits = []; for (let i = 0, j = fp.length - 1; i < fp.length; j = i++) { const a = fp[j], b = fp[i], dx = b[0] - a[0], dy = b[1] - a[1], fx = a[0] - O[0], fy = a[1] - O[1];
          const A2 = dx * dx + dy * dy, B2 = 2 * (fx * dx + fy * dy), C2 = fx * fx + fy * fy - R * R, disc = B2 * B2 - 4 * A2 * C2; if (disc < 0) continue;
          for (const sg of [-1, 1]) { const u = (-B2 + sg * Math.sqrt(disc)) / (2 * A2); if (u >= 0 && u <= 1) hits.push(Math.atan2(fy + u * dy, fx + u * dx)); } } }
        const g = Math.atan2(c[1] - O[1], c[0] - O[0]); let best = TAU; for (const b of hits) best = Math.min(best, mod(g - b, TAU)); x = Math.max(x, best); }
      return x > 0 ? x + 1e-9 : 0; };
    // the contact run over one turn of the small wheel, from where its tooth points away from A (one warm-up turn, then the recorded one)
    const P0 = dA, N = 720; let s = 0, worstPush = 0, slow = 0; const tab = [];
    for (let k = 0; k < 40 && overlap(P0, s) > 0; k++) s -= step / 40;
    for (let rep = 0; rep < 2; rep++) for (let i = 0; i <= N; i++) { if (rep > 0 && i === 0) { tab.push(s); continue; } const phi = P0 + i / N * TAU;
      if (overlap(phi, s) > 0) { const x0 = need(phi, s); if (x0 > 0 && overlap(phi, s - x0) <= 0) { s -= x0; if (rep === 1) tab.push(s); continue; } if (++slow > 30 || worstPush) { worstPush = 1; if (rep === 1) tab.push(s); continue; } const dx = step / 400; let x = 0; while (x < step * 0.6 && overlap(phi, s - x - dx) > 0) x += dx; if (x >= step * 0.6) worstPush = 1; s = s - bis(y => overlap(phi, s - y) <= 0, x, x + dx, 24); }
      if (rep === 1) tab.push(s); }
    const drift = tab[N] - tab[0];                       // one tooth clockwise: -step (checked below)
    const Aat = t => { const c = Math.floor((t - P0) / TAU), f = (t - P0 - c * TAU) / TAU * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return c * drift + tab[i] * (1 - u) + tab[i + 1] * u; };
    let i0 = -1, i1 = -1; for (let i = 1; i <= N; i++) if (tab[i] !== tab[i - 1]) { if (i0 < 0) i0 = i - 1; i1 = i; }
    const pushing = t => { const f = mod(t - P0, TAU) / TAU * N; return f > i0 - 2 && f < i1 + 2; };
    // the click: put so that at rest its point lies a little past a face (in the space), near the top of A as Brown draws it
    const sRest = tab[0], want = (o.clickDeg ?? 101) * PI / 180, kf = Math.round((want - sRest) / step), aTip = sRest + kf * step + 0.14 * step;
    const Lp = (o.clickLen ?? 23.3) * k, rTip = R - h + 0.14 * h + 0.02, Tip0 = [O[0] + rTip * Math.cos(aTip), O[1] + rTip * Math.sin(aTip)];
    const Pp = (() => { const aP = aTip + (o.clickPivotDeg ?? 95) * PI / 180; return [Tip0[0] + Lp * Math.cos(aP), Tip0[1] + Lp * Math.sin(aP)]; })();
    const b0 = Math.atan2(Tip0[1] - Pp[1], Tip0[0] - Pp[0]);
    const tipOf = b => [Pp[0] + Lp * Math.cos(b), Pp[1] + Lp * Math.sin(b)];
    const clickAng = s2 => bis(b => inA(tipOf(b), s2) <= 0, b0 - 0.35, b0 + 0.3, 36);   // it falls by its weight until its point meets A
    // the click's arm arches up from its pivot and comes down steeply onto its point (Brown's curved click)
    const arm = (() => { const bow = (o.clickBow ?? 8) * k, kk = 3, n = 30, up = [], dn = [], c = u => [Lp * u, bow * Math.sin(PI * Math.pow(u, kk))];
      for (let i = 0; i < n; i++) { const u = i / n, p = c(u), q = c(Math.min(1, u + 0.005)), r0 = c(Math.max(0, u - 0.005)), tx = q[0] - r0[0], ty = q[1] - r0[1], l = Math.hypot(tx, ty), w = (1.9 * (1 - u) + 0.45 * u) * k;
        up.push([p[0] - ty / l * w, p[1] + tx / l * w]); dn.push([p[0] + ty / l * w, p[1] - tx / l * w]); }
      return up.concat([[Lp, 0]], dn.reverse()); })();
    m.baseSpeed = o.speed ?? 1.1;
    const drv = m.kin(O1[0], O1[1], 0, 0); drv.label = 'one-toothed wheel';
    m.draw(drv, R2 => { R2.circle(0, 0, rd, 'iron', 1.2); R2.circle(0, 0, rd - 1.2, null, 0.5); });
    m.script(drv, t => ({ x: O1[0], y: O1[1], a: t }));
    const wA = m.kin(O[0], O[1], 0, 1); wA.label = 'A';
    const outline = []; for (let k = 0; k < z; k++) for (let j = 0; j <= 1; j++) { const t = k * step + (j === 0 ? 1e-6 : step - 1e-6); outline.push([sawR(t) * Math.cos(t), sawR(t) * Math.sin(t)]); }
    m.draw(wA, R2 => { R2.poly(outline, 'brass', 1.1); R2.circle(0, 0, 5.2, 'brass', 1); R2.circle(0, 0, 2, 'paper', 1); });
    m.script(wA, t => ({ x: O[0], y: O[1], a: Aat(t) }));
    const fing = m.kin(O1[0], O1[1], 0, 2); fing.label = 'tooth';
    m.draw(fing, R2 => { R2.poly(fingerPts, 'steel', 1.1); R2.circle(0, 0, 3.4, 'steel', 1.1); R2.circle(0, 0, 1.2, 'paper', 1); });
    m.script(fing, t => ({ x: O1[0], y: O1[1], a: t }));
    const click = m.kin(Pp[0], Pp[1], 0, 3); click.label = 'click';
    m.draw(click, R2 => { R2.poly(arm, 'steel', 1.1); R2.circle(0, 0, 2.6, 'steel', 1.1); R2.circle(0, 0, 1, 'paper', 1); });
    m.script(click, t => ({ x: Pp[0], y: Pp[1], a: clickAng(Aat(t)) }));
    m.drawOver(R2 => { R2.text('A', O[0] + 9, O[1], { size: 12 });
      R2.arrowArc(O[0], O[1], 12, PI * 0.95, PI * 0.62); R2.arrowArc(O1[0], O1[1], rd + 2.5, PI * 0.6, PI * 1.15); });
    // what must hold
    m.touch('contact run: A goes on exactly one tooth, clockwise, per turn of the small wheel', () => Math.abs(drift + step) + worstPush, 1e-6).why = 'The small wheel’s tooth doesn’t carry A on by just one tooth: it lets go too soon, or reaches into the next space. Change the distance between the centres a little.';
    m.rel('A stands while the tooth is clear of it', mm => mm.phase(), mm => Aat(mm.phase()), 0, 0.01, mm => !pushing(mm.phase()));
    // true depth (distance back to A's outline) of any point of the tooth inside A, and of any point of A inside the tooth
    const depth = (t, s2) => { const op = xf(outline, O, s2); let d = 0; for (const p of xf(fingerSamp, O1, t)) if (inA(p, s2) > 0) d = Math.max(d, polyDist(p, op));
      const fp = xf(fingerPts, O1, t); for (const c of corners(s2)) if (K.pointIn(fp, c[0], c[1])) d = Math.max(d, polyDist(c, fp)); return d; };
    m.touch('the tooth never cuts into A', mm => depth(mm.phase(), Aat(mm.phase())), 0.035); // (A's angle is interpolated between contacts)
    m.touch('while A moves, the tooth bears on it', mm => { const t = mm.phase(); if (Aat(t + 0.005) > Aat(t) - 1e-7 || Aat(t) > Aat(t - 0.005) - 1e-7) return 0; const s2 = Aat(t);
      let g = 1e9; const op = []; for (let k = 0; k < outline.length; k++) op.push(rotP(outline[k], s2).map((v, j) => v + O[j]));
      for (const p of xf(fingerSamp, O1, t)) if (Math.hypot(p[0] - O[0], p[1] - O[1]) < R + 0.5) g = Math.min(g, polyDist(p, op)); return g; }, 0.1);   // A is interpolated between 720 samples a turn
    m.touch('the click rests on A (its point on a tooth)', mm => { const s2 = Aat(mm.phase()), p = tipOf(clickAng(s2)); return polyDist(p, xf(outline, O, s2)); }, 0.03);
    m.touch('the click never cuts into A', mm => { const s2 = Aat(mm.phase()), op = xf(outline, O, s2); let d = 0; for (const p of xf(arm, Pp, clickAng(s2))) if (inA(p, s2) > 0) d = Math.max(d, polyDist(p, op)); return d; }, 0.02);
    m.measure('A', () => 'one tooth per turn of the small wheel');
    m.setView(...(o.view || [Math.min(-34, O1[0] - rd - 4, Pp[0] - 4), Math.min(-26, O[1] - R - 4, O1[1] - rd - 4), Math.max(32, O[0] + R + 4), Math.max(27, O[1] + R + 5, Pp[1] + 8 * k + 4)]));
    m.analysis = { input: { label: 'Small wheel', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'A (clockwise)', unit: '°', fn: mm => -Aat(mm.phase()) * 180 / PI }],
      keys: ['dwell', 'ratio'], notes: ['A goes on one tooth (' + (360 / z).toFixed(1) + '°) per turn of the small wheel.'] };
  };
  S[241] = fn();
  S[241].note = "The click at the top is in Brown's figure but not his text; it is shown holding A between pushes. The small wheel's disc overlaps A's teeth in Brown's figure, so it is drawn behind A, only its one tooth working in A's plane; A is given 20 teeth.";
  S[241].params = [
    { key: 'z', label: 'Teeth on A', min: 12, max: 23, step: 1, value: 20, unit: '' },
    { key: 'R', label: 'Radius of A (to the points)', min: 21, max: 25, step: 0.5, value: 22, unit: 'mm' },
    { key: 'h', label: 'Depth of A\u2019s teeth', min: 2.5, max: 4.1, step: 0.1, value: 3.8, unit: 'mm' },
    { key: 'D', label: 'Distance between the centres', min: 24, max: 35.5, step: 0.2, value: 28.6, unit: 'mm' }
  ];
  S[241].feasible = p => p.D - p.R + p.h < 4 ? 'The small wheel is too close: its tooth would have no room.' : p.D - p.R > 14 ? 'The small wheel is too far off: its tooth cannot reach into A.' : null;
})();
