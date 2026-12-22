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
     The arm from C and the arm through A meet at the far (right) joint E; in his figure each is twice the side s of the rhombus, so C, B and A
     always lie in one line with CA = 2·CB: the pencil draws the traced plan at twice the size. Shifting both slides, to EA = k s and
     EC = k s / (k - 1), keeps the three in line and makes the scale k (s / EA + s / EC = 1). */
  S[246] = m => {
    const C = [-44, -30], s = 22, ext = 6, k = m.params.k ?? 2, a = k * s, c = k * s / (k - 1); // the slides, from the far joint
    // the plan being traced: a small house outline, traced side by side
    // (set where the arms reach it well, and smaller where the copy would be large)
    const lo = Math.abs(s - s / (k - 1)), hi = s + s / (k - 1), far = Math.min(Math.max(23.4, lo + 10), hi - 10) / 23.4, f = Math.min(1, 2 / k), mid = [C[0] + 4 * far, C[1] + 23 * far];
    const plan = [[-45, -13], [-35, -13], [-35, -5], [-40, 0], [-45, -5]].map(p => [mid[0] + (p[0] + 40) * f, mid[1] + (p[1] + 7) * f]), per = []; let Lp = 0;
    for (let i = 0; i < plan.length; i++) { const p = plan[i], q = plan[(i + 1) % plan.length]; per.push(Lp); Lp += dist(p, q); }
    const tracer = t => { let d = mod(t * 6, Lp), i = 0; while (i + 1 < per.length && per[i + 1] <= d) i++; const p = plan[i], q = plan[(i + 1) % plan.length]; return lerp(p, q, smooth((d - per[i]) / dist(p, q))); }; // the hand slows at each corner
    const pose = t => { const B = tracer(t), A = [C[0] + k * (B[0] - C[0]), C[1] + k * (B[1] - C[1])], E = cc(C, c, A, a, -1);
      return { B, A, E, Ql: lerp(E, C, s / c), Qu: lerp(E, A, s / a) }; };
    m.baseSpeed = 1;
    const armC = m.kin(0, 0, 0, 2), armA = m.kin(0, 0, 0, 3), lu = kbar(m, s, 2.4, 'wood', [0, s], 4), ll = kbar(m, s, 2.4, 'wood', [0, s], 4);
    m.draw(armA, R => { R.g.save(); R.g.translate(-ext, 0); R.link(a + ext, 2.8, 'wood', [ext + a - s, ext + a], null, []); R.g.restore(); R.rect(-2.6, -2.4, 5.2, 4.8, 'steel', 1); R.circle(0, 0, 1.2, 'accent', 1); });
    m.draw(armC, R => { R.g.save(); R.g.translate(-ext, 0); R.link(c + ext, 2.8, 'wood', [ext + c - s, ext + c], null, []); R.g.restore(); R.circle(0, 0, 2.8, 'steel', 1); });
    armC.label = 'arm from C'; armA.label = 'pencil arm';
    m.script(armC, t => { const k = pose(t); return between(C, k.E); });
    m.script(armA, t => { const k = pose(t); return between(k.A, k.E); });
    m.script(lu, t => { const k = pose(t); return between(k.B, k.Qu); });
    m.script(ll, t => { const k = pose(t); return between(k.B, k.Ql); });
    m.mount(C[0], C[1], 'down'); (m.groundPins = m.groundPins || []).push(C);
    m.trail(armA, 0, 0, { max: 900 });
    m.drawUnder(R => { R.g.save(); R.g.setLineDash([R.lw(3), R.lw(3)]); R.polyline(plan.concat([plan[0]]), 'faint', 1.1); R.polyline(plan.concat([plan[0]]).map(p => [C[0] + k * (p[0] - C[0]), C[1] + k * (p[1] - C[1])]), 'faint', 0.8); R.g.restore(); });
    m.drawOver(R => { const k = pose(m.phase());
      for (const q of [k.Ql, k.Qu, k.E]) R.circle(q[0], q[1], R.lw(3.2), 'paper', 1);
      R.circle(k.B[0], k.B[1], 1.5, 'ink', 1);
      const off = (p, q, r) => { const l = dist(p, q); return [p[0] - (q[1] - p[1]) / l * r, p[1] + (q[0] - p[0]) / l * r]; }, tC = off(C, k.E, 6), tA = off(k.A, k.E, 6);
      R.text('C', tC[0], tC[1], { size: 11 }); R.text('B', k.B[0] - 5, k.B[1] + 1, { size: 11 }); R.text('A', tA[0], tA[1], { size: 11 }); });
    const pts = mm => ({ A: wp(armA), B: wp(lu), Ql: wp(armC, c - s), Qu: wp(armA, a - s), E: wp(armC, c), E2: wp(armA, a), lu2: wp(lu, s), ll2: wp(ll, s), ll0: wp(ll) });
    m.touch('C, B and A in one line', mm => { const p = pts(mm); return ((p.B[0] - C[0]) * (p.A[1] - C[1]) - (p.B[1] - C[1]) * (p.A[0] - C[0])) / dist(p.A, C); }, 0.01);
    m.touch('pencil ' + k + ' times as far from C as the tracer', mm => { const p = pts(mm); return dist(p.A, C) - k * dist(p.B, C); }, 0.01);
    m.touch('joints hold (bar ends meet)', mm => { const p = pts(mm); return Math.max(dist(p.E, p.E2), dist(p.lu2, p.Qu), dist(p.ll2, p.Ql), dist(p.ll0, p.B)); }, 0.01);
    m.touch('whole linkage stays in view', mm => { const p = pts(mm), v = mm.view; let w = 0; for (const q of [p.A, p.B, p.E, p.Ql, p.Qu]) w = Math.max(w, v.x0 + 3 - q[0], q[0] - v.x1 + 3, v.y0 + 3 - q[1], q[1] - v.y1 + 3); return Math.max(0, w); }, 0.01);
    m.measure('Scale', () => k === 2 ? 'pencil draws twice the size' : 'pencil draws ' + k + ' times the size');
    const T = Lp / 6, box = [-60, -40, 14, 36]; if (k !== 2) { const q = []; for (let i = 0; i < 40; i++) { const z = pose(i / 40 * T); q.push(z.A, z.B, z.E, z.Ql, z.Qu); } box[0] = Math.min(-60, ...q.map(p => p[0] - 9)); box[2] = Math.max(...q.map(p => p[0] + 5)); box[1] = Math.min(-40, ...q.map(p => p[1] - 5)); box[3] = Math.max(...q.map(p => p[1] + 9)); }
    m.setView(...box);
    const path = (label, i) => ({ label, kind: 'path', unit: 'mm', x: mm => pose(mm.phase())[i][0], y: mm => pose(mm.phase())[i][1], origin: C, originLabel: 'x, y in mm from the fixed point C', force: false });
    m.analysis = { cycle: T, input: { label: 'Time in the cycle', unit: 's', fn: mm => mod(mm.phase(), T) }, outputs: [path('Pencil A', 'A'), path('Tracing point B', 'B')], keys: [],
      extra: [{ label: 'Scale, drawing ÷ plan', unit: '×', reduce: 'value', fn: () => k, digits: 2 }, { label: 'Slide A, from the far joint', unit: 'mm', reduce: 'value', fn: () => a, digits: 1 }, { label: 'Slide C, from the far joint', unit: 'mm', reduce: 'value', fn: () => c, digits: 1 }],
      notes: ['Both slides must be shifted together: s ÷ EA + s ÷ EC = 1, where E is the far joint and s = ' + s + ' mm is the side of the jointed rhombus; then C, B and A stay in one line and the copy is true.'] };
  };
  S[246].params = [{ key: 'k', label: 'Scale the slides are set for', min: 1.5, max: 3, step: 0.1, value: 2, unit: '×' }];
})();
