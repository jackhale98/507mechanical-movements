/* No. 246. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  /* ---------------- 246: pantograph ----------------
     Brown: C the fixed point (lower left), B the tracing point (left corner of the rhombus), A the pencil (upper left, on its slide).
     The arm from C and the arm through A meet at the far (right) joint; each is twice the side of the rhombus, so C, B and A always lie in one
     line with CA = 2·CB: the pencil draws the traced plan at twice the size. */
  S[246] = m => {
    const C = [-44, -30], s = 22, ext = 6;
    // the plan being traced: a small house outline, traced at a steady speed
    const plan = [[-45, -13], [-35, -13], [-35, -5], [-40, 0], [-45, -5]], per = []; let Lp = 0;
    for (let i = 0; i < plan.length; i++) { const p = plan[i], q = plan[(i + 1) % plan.length]; per.push(Lp); Lp += dist(p, q); }
    const tracer = t => { let d = mod(t * 6, Lp), i = 0; while (i + 1 < per.length && per[i + 1] <= d) i++; const p = plan[i], q = plan[(i + 1) % plan.length]; return lerp(p, q, (d - per[i]) / dist(p, q)); };
    const pose = t => { const B = tracer(t), A = [2 * B[0] - C[0], 2 * B[1] - C[1]], E = cc(C, 2 * s, A, 2 * s, -1);
      return { B, A, E, Ql: lerp(C, E, 0.5), Qu: lerp(A, E, 0.5) }; };
    m.baseSpeed = 1;
    const armC = kbar(m, 2 * s, 2.8, 'wood', [0, s, 2 * s], 2), armA = m.kin(0, 0, 0, 3), lu = kbar(m, s, 2.4, 'wood', [0, s], 4), ll = kbar(m, s, 2.4, 'wood', [0, s], 4);
    m.draw(armA, R => { R.g.save(); R.g.translate(-ext, 0); R.link(2 * s + ext, 2.8, 'wood', [ext + s, ext + 2 * s], null, []); R.g.restore(); R.rect(-2.6, -2.4, 5.2, 4.8, 'steel', 1); R.circle(0, 0, 1.2, 'accent', 1); });
    armC.label = 'arm from C'; armA.label = 'pencil arm';
    m.script(armC, t => { const k = pose(t); return between(C, k.E); });
    m.script(armA, t => { const k = pose(t); return between(k.A, k.E); });
    m.script(lu, t => { const k = pose(t); return between(k.B, k.Qu); });
    m.script(ll, t => { const k = pose(t); return between(k.B, k.Ql); });
    m.mount(C[0], C[1], 'down'); (m.groundPins = m.groundPins || []).push(C);
    m.trail(armA, 0, 0, { max: 900 });
    m.drawUnder(R => { R.g.save(); R.g.setLineDash([R.lw(3), R.lw(3)]); R.polyline(plan.concat([plan[0]]), 'faint', 1.1); R.polyline(plan.map(p => [2 * p[0] - C[0], 2 * p[1] - C[1]]).concat([[2 * plan[0][0] - C[0], 2 * plan[0][1] - C[1]]]), 'faint', 0.8); R.g.restore(); });
    m.drawOver(R => { const k = pose(m.phase());
      for (const q of [k.Ql, k.Qu, k.E]) R.circle(q[0], q[1], R.lw(3.2), 'paper', 1);
      R.circle(k.B[0], k.B[1], 1.5, 'ink', 1);
      R.text('C', C[0] - 5, C[1] + 1, { size: 11 }); R.text('B', k.B[0] - 5, k.B[1] + 1, { size: 11 }); R.text('A', k.A[0] - 3, k.A[1] + 6, { size: 11 }); });
    const pts = mm => ({ A: wp(armA), B: wp(lu), Ql: wp(armC, s), Qu: wp(armA, s), E: wp(armC, 2 * s), E2: wp(armA, 2 * s), lu2: wp(lu, s), ll2: wp(ll, s), ll0: wp(ll) });
    m.touch('C, B and A in one line', mm => { const p = pts(mm); return ((p.B[0] - C[0]) * (p.A[1] - C[1]) - (p.B[1] - C[1]) * (p.A[0] - C[0])) / dist(p.A, C); }, 0.01);
    m.touch('pencil twice as far from C as the tracer (scale 2)', mm => { const p = pts(mm); return dist(p.A, C) - 2 * dist(p.B, C); }, 0.01);
    m.touch('joints hold (bar ends meet)', mm => { const p = pts(mm); return Math.max(dist(p.E, p.E2), dist(p.lu2, p.Qu), dist(p.ll2, p.Ql), dist(p.ll0, p.B)); }, 0.01);
    m.touch('whole linkage stays in view', mm => { const p = pts(mm), v = mm.view; let w = 0; for (const q of [p.A, p.B, p.E, p.Ql, p.Qu]) w = Math.max(w, v.x0 + 3 - q[0], q[0] - v.x1 + 3, v.y0 + 3 - q[1], q[1] - v.y1 + 3); return Math.max(0, w); }, 0.01);
    m.measure('Scale', () => 'pencil draws twice the size');
    m.setView(-60, -40, 14, 36);
  };
})();
