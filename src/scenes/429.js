/* No. 429: Holly's double-elliptical rotary engine: two two-lobed pistons, toothed so they gear together, turned opposite ways by steam entering between them. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  const memo = new Map();
  /* Brown's figure: a casing of two overlapping circles, steam in at the top between the pistons, out at the bottom; each piston
     a wheel toothed round its middle so the two gear together, with two long lobes (packed at their tips, which sweep the casing)
     opposite each other; his arrows: the left one anticlockwise, the right one clockwise, so each carries steam round the outside
     from the top to the bottom. Worked here: both pistons are one profile (pitch radius rp, z teeth, two lobes), the right one
     mirrored and turned a quarter-turn and half a tooth so that teeth mesh with spaces and each lobe passes through the other's
     deep space. That deep space (and every flank) is cut to the envelope of the other piston's motion, so they can never foul;
     the turning is 1 : 1, opposite ways. */
  function build(rp) {
    // the two-lobed cycloidal outline: over each lobe an epicycloid, over each hollow a hypocycloid, both traced by a circle of
    // radius rp/4 rolling on the pitch circle; two such pistons, a quarter-turn apart, keep in contact all the way round
    const rc = rp / 4, pts = [], e = a => [Math.cos(a), Math.sin(a)];
    for (let q = 0; q < 4; q++) { const th0 = -PI / 4 + q * PI / 2;
      for (let i = 0; i < 1440; i++) { const u = i / 1440 * PI / 2; let p;
        if (q % 2 === 0) { const a = e(th0 + u), b = e(th0 + u * (rp + rc) / rc); p = [(rp + rc) * a[0] - rc * b[0], (rp + rc) * a[1] - rc * b[1]]; }
        else { const a = e(th0 + u), b = e(th0 - u * (rp - rc) / rc); p = [(rp - rc) * a[0] + rc * b[0], (rp - rc) * a[1] + rc * b[1]]; }
        pts.push(p); } }
    const pol = pts.map(p => [K.mod(Math.atan2(p[1], p[0]), TAU), Math.hypot(p[0], p[1])]).sort((a, b) => a[0] - b[0]);
    const N = 16384, F = new Float64Array(N); let j = 0;
    for (let i = 0; i < N; i++) { const a = i / N * TAU; while (j < pol.length - 1 && pol[j + 1][0] < a) j++; const A = pol[j], B = pol[(j + 1) % pol.length], span = K.mod(B[0] - A[0], TAU) || 1e-9, u = K.mod(a - A[0], TAU) / span; F[i] = A[1] * (1 - u) + B[1] * u; }
    const f = ph => { const x = K.mod(ph, TAU) / TAU * N, i = Math.floor(x) % N, u = x - Math.floor(x); return F[i] * (1 - u) + F[(i + 1) % N] * u; };
    return { f, o: pts.filter((_, i) => i % 12 === 0), Rt: rp + 2 * rc };
  }
  S[429] = m => {
    const { rp, clr } = m.params, key = String(rp);
    if (!memo.has(key)) { memo.set(key, build(rp)); if (memo.size > 6) memo.delete(memo.keys().next().value); }
    const G0 = memo.get(key), Rt = G0.Rt, G = { fL: G0.f, fR: G0.f, oL: G0.o, oR: G0.o, del: PI / 2 }, w = 0.5, Rk = Rt + clr, CL = [-rp, 0], CR = [rp, 0], thc = Math.acos(rp / Rk), yc = Math.sqrt(Rk * Rk - rp * rp);
    const aL = t => t + 0.4, aR = t => G.del - aL(t);
    m.baseSpeed = 0.6;
    const draw = (o, R) => { R.poly(o, 'iron', 1.1); for (const a of [0, PI]) { R.g.save(); R.g.rotate(a); R.rect(Rt - 1.6, -0.6, 1.6, 1.2, 'brass', 0.7); R.g.restore(); }
      R.circle(0, 0, rp * 0.22, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, rp * 0.22, 0, TAU, 24), 1.1); };
    const L = m.kin(CL[0], CL[1], 0, 2); L.label = 'left piston'; m.draw(L, R => draw(G.oL, R)); m.script(L, t => ({ x: CL[0], y: CL[1], a: aL(t) }));
    const Rr = m.kin(CR[0], CR[1], 0, 2); Rr.label = 'right piston'; m.draw(Rr, R => draw(G.oR, R)); m.script(Rr, t => ({ x: CR[0], y: CR[1], a: aR(t) }));
    m.addPin(L, m.ground, CL[0], CL[1]); m.addPin(Rr, m.ground, CR[0], CR[1]);
    const pt = (c, f, a, ph) => [c[0] + f(ph - a) * Math.cos(ph), c[1] + f(ph - a) * Math.sin(ph)];
    const annulus = (c, f, a, a0, a1) => { const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * 24)), out = [], inn = []; for (let i = 0; i <= n; i++) { const ph = a0 + (a1 - a0) * i / n; out.push([c[0] + Rk * Math.cos(ph), c[1] + Rk * Math.sin(ph)]); inn.push(pt(c, f, a, ph)); } return out.concat(inn.reverse()); };
    // the space round each piston between its two lobes and the casing: steam from the top as far as the first lobe, the exhaust after the last
    const parts = (t, s) => { const c = s > 0 ? CL : CR, f = s > 0 ? G.fL : G.fR, a = s > 0 ? aL(t) : aR(t);
      // angles measured along the casing from the top cusp to the bottom one: left piston anticlockwise, right clockwise
      const start = s > 0 ? thc : PI - thc, span = TAU - 2 * thc, along = ph => s > 0 ? K.mod(ph - start, TAU) : K.mod(start - ph, TAU);
      const lobes = [a, a + PI].map(along).filter(u => u > 0 && u < span).sort((x, y) => x - y), at = u => s > 0 ? start + u : start - u;
      const cuts = [0].concat(lobes, [span]), segs = []; for (let i = 0; i + 1 < cuts.length; i++) segs.push({ pts: annulus(c, f, a, at(cuts[i] + (i ? w * 0.5 : 0)), at(cuts[i + 1] - (i + 1 < cuts.length - 1 ? w * 0.5 : 0))), kind: i === 0 ? 'steam' : i === cuts.length - 2 ? 'exhaust' : 'carried' });
      return segs; };
    const central = (t, up) => { const sg = up ? 1 : -1, pts = [[0, sg * yc]], n = 24; for (let i = 0; i <= n; i++) pts.push(pt(CL, G.fL, aL(t), sg * thc * (1 - i / n))); for (let i = 0; i <= n; i++) pts.push(pt(CR, G.fR, aR(t), PI - sg * thc * (i / n))); return pts; };
    m.drawUnder(R => { const t = m.phase();
      const casing = K.arcPts(CL[0], CL[1], Rk, thc, TAU - thc, 60).concat(K.arcPts(CR[0], CR[1], Rk, PI + thc, PI + TAU - thc, 60).map(p => p));
      const outer = K.arcPts(CL[0], CL[1], Rk + 3.5, thc - 0.08, TAU - thc + 0.08, 60).concat(K.arcPts(CR[0], CR[1], Rk + 3.5, PI + thc - 0.08, PI + TAU - thc + 0.08, 60));
      R.poly([[-rp - Rk, -Rk - 1], [rp + Rk, -Rk - 1], [rp + Rk, -Rk - 4], [-rp - Rk, -Rk - 4]], 'iron', 1);
      R.poly(outer, 'iron', 1.2); R.hatchPoly(outer, 1.6);
      for (const s of [1, -1]) { R.rect(-3.2, s > 0 ? yc - 1 : -yc - 9, 6.4, 10, 'iron', 1.1); R.rect(-1.8, s > 0 ? yc - 1.5 : -yc - 9.5, 3.6, 11, 'paper', 0.8); fillA(R, [[-1.8, s * (yc - 1.5)], [1.8, s * (yc - 1.5)], [1.8, s * (yc + 9.5)], [-1.8, s * (yc + 9.5)]], s > 0 ? 'accent' : 'faint', 0.5); }
      R.poly(casing, 'paper', 1.2);
      // the pair of equal wheels on the shafts behind the casing that gear the pistons together (dotted: their pitch circles meet at the middle)
      const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(2.5)]); for (const c of [CL, CR]) { R.circle(c[0], c[1], rp, null, 0.7); } g.restore();
      fillA(R, central(t, true), 'accent', 0.45); fillA(R, central(t, false), 'faint', 0.4);
      for (const s of [1, -1]) for (const g of parts(t, s)) fillA(R, g.pts, g.kind === 'exhaust' ? 'faint' : 'accent', g.kind === 'steam' ? 0.45 : g.kind === 'carried' ? 0.25 : 0.4);
    });
    m.drawOver(R => { R.arrowArc(CL[0], CL[1], rp * 0.55, 0.35 * PI, 0.75 * PI); R.arrowArc(CR[0], CR[1], rp * 0.55, 0.65 * PI, 0.25 * PI);
      R.text('steam', 3, yc + 7, { size: 8, align: 'left' }); R.text('exhaust', 3, -yc - 7, { size: 8, align: 'left' }); });
    // ---- what must hold
    const foul = t => { let d = 0; for (let i = 0; i < G.oR.length; i += 2) { const q = G.oR[i], a = aR(t), x = CR[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), y = CR[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a);
      const X = x - CL[0], Y = y - CL[1], r = Math.hypot(X, Y); if (r < Rt) d = Math.max(d, G.fL(Math.atan2(Y, X) - aL(t)) - r); } return d; };
    const gap = t => { let d = 1e9; for (let i = 0; i < G.oR.length; i++) { const q = G.oR[i], a = aR(t), x = CR[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), y = CR[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a);
      const X = x - CL[0], Y = y - CL[1], r = Math.hypot(X, Y); if (r < Rt) d = Math.min(d, r - G.fL(Math.atan2(Y, X) - aL(t))); } return d; };
    m.touch('the pistons never cut into each other', mm => foul(mm.phase()), 0.02);
    m.touch('they keep in touch at the middle all the way round (the steam can’t blow through)', mm => Math.max(0, gap(mm.phase())), 0.03);
    m.rel('they turn opposite ways at the same speed (1 : 1)', L, Rr, -1, 1e-6);
    m.rel('the left piston turns anticlockwise, carrying steam round its outside from top to bottom', mm => mm.phase(), L, 1, 1e-6);
    m.touch('the lobes’ tips sweep the casing (within the clearance)', mm => Math.max(...[[CL, G.fL, aL(mm.phase())], [CR, G.fR, aR(mm.phase())]].map(([c, f, a]) => Math.max(0, f(0) - Rk, Rk - f(0) - clr))), 1e-6);
    m.measure('Lobes stand out', () => (Rt - rp).toFixed(1) + ' mm beyond the pitch circle');
    m.setView(-rp - Rk - 5, -yc - 12, rp + Rk + 5, yc + 12);
    m.analysis = {
      input: { label: 'Left piston', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Right piston (clockwise)', unit: '°', fn: mm => -(aR(mm.phase()) - aR(0)) * 180 / PI, reverse: true, effort: { value: 10, label: 'Steam’s turning moment on the right piston' } }],
      keys: ['ratio'],
      notes: ['The steam turns both pistons; taking the power off the left one’s shaft, the right one’s share comes across through the teeth at 1 : 1. The force block takes the steam’s moment on the right piston and gives what it adds at the left shaft (how that moment varies as the lobes go round is not worked out here).', 'Like a gear pump run backwards: each piston carries the steam round between its lobes and the casing from the inlet to the outlet. The steam’s push on the teeth where they mesh is what the gearing carries across; the lobes give the large working area.', '“These rotary engines can all be converted into pumps” (Brown): driven the other way it is the rotary pump of later practice.']
    };
  };
  S[429].params = [
    { key: 'rp', label: 'Pitch radius', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'clr', label: 'Clearance at the casing', min: 0.1, max: 1, step: 0.1, value: 0.3, unit: 'mm' }
  ];
  S[429].note = 'Brown draws teeth all over the pistons’ faces. Here each piston has the exact two-lobed (cycloidal) outline that keeps the pair in contact all the way round, and they are geared together by two equal wheels on their shafts behind the casing (dotted). Arrangement and directions are his.';
})();
