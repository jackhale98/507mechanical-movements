/* No. 435: Warren's central-discharge turbine, plan: fixed guides outside throw the water inward through the revolving wheel, which discharges it at the centre. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* a radial-flow turbine in plan, worked from its velocity triangles. Flow along each vane: dr/ds = sr sin(g), r dtheta/ds = -cos(g)
     (g measured from the clockwise tangent); the water's radial speed is Q/r (constant depth), so r^2 = r0^2 + 2 sr Q tau.
     The wheel turns clockwise at w; the guides set the water's direction at their outlet (alpha); the wheel's vanes take it without
     shock at their inlet (beta1 from the triangle c1 - u1) and turn it back to beta2 at their outlet. */
  function turbine(cfg) {
    const { sr, rg0, rg1, r1, r2, alpha, beta2, w, Q, ng, nr } = cfg;
    const cr = r => Q / r, ct1 = cr(rg1) / Math.tan(alpha), u1 = w * r1, ctIn = ct1 * rg1 / r1;   // free vortex across the gap: r ct constant
    const beta1 = Math.atan2(cr(r1), ctIn - u1), wt2 = cr(r2) / Math.tan(beta2), ct2 = w * r2 + wt2;
    const curve = (ra, rb, ga, gb, n = 40) => { const pts = [[ra, 0]]; let th = 0; for (let i = 1; i <= n; i++) { const rA = ra + (rb - ra) * (i - 1) / n, rB = ra + (rb - ra) * i / n, rm = (rA + rB) / 2, g = ga + (gb - ga) * (rm - ra) / (rb - ra);
      th += -(rB - rA) * sr / Math.tan(g) / rm; pts.push([rB, th]); } return pts; };   // [r, theta] with theta(ra) = 0
    const gv = curve(rg0, rg1, sr > 0 ? PI / 2 : PI / 2, alpha), rv = curve(r1, r2, beta1, beta2);
    const thAt = (c, r) => { for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i]; if ((r - a[0]) * (r - b[0]) <= 0) { const u = (r - a[0]) / (b[0] - a[0] || 1e-9); return a[1] + (b[1] - a[1]) * u; } } return c[c.length - 1][1]; };
    const tOf = (ra, rb) => Math.abs(rb * rb - ra * ra) / (2 * Q);
    const T1 = tOf(rg0, rg1), T2 = T1 + tOf(rg1, r1), T3 = T2 + tOf(r1, r2), T4 = T3 + tOf(r2, r2 + sr * 10);
    // a particle that set out at time t0 from angle a0 at the guides' entry: where it is at time t
    const where = (a0, t0, t) => { const tau = t - t0; if (tau < 0 || tau > T4) return null; const r = Math.sqrt(rg0 * rg0 + 2 * sr * Q * tau);
      if (tau <= T1) return [r, a0 + thAt(gv, r)];
      const aG = a0 + thAt(gv, rg1);
      if (tau <= T2) { const aGap = aG - ct1 * rg1 * (Math.log(r / rg1) / (Q / 1)) * sr; return [r, aGap]; }   // across the gap: r^2 dtheta/dt = -r ct (free vortex)
      const aIn = aG - ct1 * rg1 * Math.log(r1 / rg1) / Q * sr, tIn = t0 + T2, rel = aIn + w * tIn;          // in the wheel's frame
      if (tau <= T3) return [r, rel + thAt(rv, r) - w * t];
      const aOut = rel + thAt(rv, r2) - w * (t0 + T3), ra = Math.sqrt(r2 * r2 + 2 * sr * Q * (tau - T3));
      return [ra, aOut - ct2 * r2 * Math.log(ra / r2) / Q * sr]; };
    return { gv, rv, beta1, ct1, ctIn, u1, ct2, u2: w * r2, where, T4, ng, nr };
  }

  /* Brown's figure, a plan: the ring of fixed guides a outside, the wheel b inside them (on four arms to its hub), both turning the water clockwise as his arrows show; the water passes inward and is discharged at the centre. */
  S[435] = m => {
    const { alphaD, beta2D, ku } = m.params, Q = 140;
    const cfg = { sr: -1, rg0: 30, rg1: 23, r1: 21.5, r2: 12.5, alpha: alphaD * PI / 180, beta2: beta2D * PI / 180, Q, ng: 24, nr: 20, w: 0 };
    { const ctIn = (Q / cfg.rg1) / Math.tan(cfg.alpha) * cfg.rg1 / cfg.r1; cfg.w = ku * ctIn / cfg.r1; }
    const T = turbine(cfg), w = cfg.w, gPts = T.gv.map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]), rPts = T.rv.map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]);
    m.baseSpeed = 1;
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'wheel';
    m.draw(wheel, R => { const g = R.g;
      for (let k = 0; k < 4; k++) { g.save(); g.rotate(PI / 4 + k * PI / 2); R.rect(3.2, -1.1, cfg.r2 - 3.4, 2.2, 'iron', 0.9); g.restore(); }
      R.circle(0, 0, 3.4, 'iron', 1.1); R.circle(0, 0, 1.6, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 1.6, 0, TAU, 16), 0.8);
      for (let k = 0; k < cfg.nr; k++) { g.save(); g.rotate(k * TAU / cfg.nr); R.polyline(rPts, 'ink', 2.6); R.polyline(rPts, 'brass', 1.3); g.restore(); }
      R.circle(0, 0, cfg.r1, null, 1.4); R.circle(0, 0, cfg.r2, null, 1.4); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -w * t }));
    m.addPin(wheel, m.ground, 0, 0);
    const na = cfg.ng * 3, dt0 = 0.32;
    m.drawUnder(R => { const g = R.g;
      g.save(); g.globalAlpha = 0.18; g.fillStyle = R.col('water'); g.beginPath(); g.arc(0, 0, Math.max(cfg.rg0, cfg.rg1, cfg.r1, cfg.r2) + (cfg.sr > 0 ? 9 : 0), 0, TAU); g.arc(0, 0, Math.min(cfg.rg0, cfg.rg1, cfg.r1, cfg.r2) - (cfg.sr > 0 ? 0 : 0), 0, TAU, true); g.fill(); g.restore();
      for (let k = 0; k < cfg.ng; k++) { g.save(); g.rotate(k * TAU / cfg.ng); R.polyline(gPts, 'ink', 2.4); R.polyline(gPts, 'iron', 1.2); g.restore(); }
      R.circle(0, 0, cfg.rg0, null, 1.2); R.circle(0, 0, cfg.rg1, null, 1.2); });
    m.drawOver(R => { const t = m.phase(), g = R.g; g.fillStyle = R.col('water');
      for (let i = 0; i < na; i++) { const a0 = (i + 0.5) / na * TAU; for (let j = 0; j * dt0 < T.T4 + dt0; j++) { const t0 = (Math.floor(t / dt0) - j) * dt0 + K.mod(i * 0.37, 1) * dt0, p = T.where(a0, t0, t); if (!p) continue;
        const x = p[0] * Math.cos(p[1]), y = p[0] * Math.sin(p[1]); g.globalAlpha = Math.min(1, 3 * (1 - (t - t0) / T.T4)); g.beginPath(); g.arc(x, y, 0.42, 0, TAU); g.fill(); } }
      g.globalAlpha = 1;
      R.text('a', 26, -16, { size: 12 }); R.text('b', 3, -8.5, { size: 12 });
      R.arrowArc(0, 0, 36, 0.4 * PI, 0.1 * PI); R.arrowArc(0, 0, 17, -0.05 * PI, -0.3 * PI);
    });
    // ---- what must hold
    m.rel('the wheel turns steadily clockwise', mm => -w * mm.phase(), wheel, 1, 1e-6);
    m.touch('the guides throw the water round the way the wheel turns (clockwise)', () => T.ctIn > 0 ? 0 : 1, 0.5);
    m.touch('the water enters the wheel’s vanes without shock (vane angle = angle of its speed relative to the wheel)', () => { const wt = T.ctIn - T.u1, b = Math.atan2(Q / cfg.r1, wt); return Math.abs(b - T.beta1); }, 1e-9);
    m.touch('work is done on the wheel: the water’s moment of momentum falls through it (u1 c1 − u2 c2 > 0)', () => Math.max(0, -(T.u1 * T.ctIn - T.u2 * T.ct2)), 1e-9).why = 'So fast a wheel, with vanes turned back so little, would throw the water out running round faster than it came in: it would have to be driven, like a pump. Turn it slower, or turn the vanes’ outlets further back.';
    m.touch('the speeds along the vanes give the work the triangles do', () => ctAt(0) - T.ctIn + ctAt(1) - T.ct2, 1e-6);
    const tr = (a0, t0, t) => { const p = T.where(a0, t0, t); return p ? [p[0] * Math.cos(p[1]), p[0] * Math.sin(p[1])] : null; };
    // one drop's way through the wheel (0 to 1 of the radial distance, repeated): its speed round there, and the work it has given up so far
    const tw = Math.abs(cfg.r2 ** 2 - cfg.r1 ** 2) / (2 * Q), way = mm => { const f = K.mod(mm.phase() / tw, 1); return (Math.sqrt(cfg.r1 ** 2 + f * (cfg.r2 ** 2 - cfg.r1 ** 2)) - cfg.r1) / (cfg.r2 - cfg.r1); };
    const drops = mm => Math.floor(mm.phase() / tw), lost = u => 1 - ctAt(u) / T.ctIn;                          // drops gone through already: their work is added up, the curve starting again for each
    const ctAt = u => { const r = cfg.r1 + (cfg.r2 - cfg.r1) * u; return w * r + Q / r / Math.tan(T.beta1 + (cfg.beta2 - T.beta1) * u); };
    const shareAt = k => { const w1 = k * T.ctIn / cfg.r1, c2 = w1 * cfg.r2 + Q / cfg.r2 / Math.tan(cfg.beta2), W = w1 * (cfg.r1 * T.ctIn - cfg.r2 * c2); return W <= 0 ? 0 : W / (W + 0.5 * ((Q / cfg.r2) ** 2 + c2 * c2)); };
    let kBest = 0.05; for (let k = 0.05; k <= 1.5; k += 0.01) if (shareAt(k) > shareAt(kBest)) kBest = k;
    const given = u => { const r = cfg.r1 + (cfg.r2 - cfg.r1) * u, W = w * (cfg.r1 * T.ctIn - r * ctAt(u)), Wt = T.u1 * T.ctIn - T.u2 * T.ct2; return 100 * W / (Wt + 0.5 * ((Q / cfg.r2) ** 2 + T.ct2 ** 2)); };
    const eff = (T.u1 * T.ctIn - T.u2 * T.ct2) / (T.u1 * T.ctIn - T.u2 * T.ct2 + 0.5 * ((Q / cfg.r2) ** 2 + T.ct2 ** 2));
    m.measure('Wheel’s speed at its inlet ÷ water’s speed round', () => ku.toFixed(2));
    const Rv = Math.max(cfg.rg0, cfg.rg1, cfg.r1, cfg.r2) + 12;
    m.setView(-Rv, -Rv, Rv, Rv);
    m.analysis = {
      force: false, // no force block: the water drives the wheel, and its turning moment is worked out from its moment of momentum
      input: { label: 'Water’s way through the wheel', unit: '%', fn: mm => 100 * way(mm) }, cycle: tw,
      outputs: [{ label: 'Work given to the wheel so far, share of the water’s energy', unit: '%', fn: mm => drops(mm) * given(1) + given(way(mm)) }, { label: 'Speed round the water has lost so far, ÷ its speed round on entering', unit: '×', fn: mm => drops(mm) * lost(1) + lost(way(mm)) }],
      keys: [],
      extra: [{ label: 'Wheel vanes’ inlet angle (from the tangent)', unit: '°', reduce: 'value', fn: () => T.beta1 * 180 / PI }, { label: 'Share of the water’s energy given to the wheel (no losses but what leaves)', unit: '%', reduce: 'value', fn: () => 100 * eff }, { label: 'Most they could give, with these vanes', unit: '%', reduce: 'value', fn: () => 100 * shareAt(kBest) }, { label: 'The wheel’s speed ÷ water’s speed that gives it', unit: '', reduce: 'value', fn: () => kBest }],
      notes: ['The curves follow one drop from the wheel’s inlet to its outlet; the turning moment comes from its loss of moment of momentum on the way.', 'Warren’s wheel works the other way round from Fourneyron’s: the water enters at the outside through the fixed guides a and passes inward through the wheel b, leaving at the centre (and so downward). It gives up moment of momentum on the way in: u1·c1 − u2·c2 per unit mass.', 'The water’s path in the wheel is drawn as it really goes: along the vanes relative to the wheel, which carries the vanes round meanwhile.']
    };
  };
  S[435].params = [
    { key: 'alphaD', label: 'Guides’ outlet angle (from the tangent)', min: 12, max: 45, step: 1, value: 22, unit: '°' },
    { key: 'beta2D', label: 'Wheel vanes’ outlet angle (from the direction of turning)', min: 95, max: 170, step: 1, value: 150, unit: '°' },
    { key: 'ku', label: 'Wheel’s speed at its inlet ÷ the water’s speed round there', min: 0.3, max: 1.2, step: 0.05, value: 0.7, unit: '' }
  ];

})();
