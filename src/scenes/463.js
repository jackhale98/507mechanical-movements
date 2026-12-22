/* No. 463: self-acting weir and scouring sluice: two leaves on pivots below their centres; a flood turns the upper one over, pushing back the lower, and opens a passage at the bed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  const u0 = 14, u1 = 44, l1 = 16, tl = 3, xl = -tl, d = 4, h0 = 40, notchB = 38;
  // the water's turning moment on a leaf from y = a to b about a pivot at yp (per unit width; + turns its top downstream)
  const mom = (h, a, b, yp) => { let s = 0; const n = 200; for (let i = 0; i < n; i++) { const y = a + (b - a) * (i + 0.5) / n, p = Math.max(0, h - y) - Math.max(0, d - y); s += p * (y - yp) * (b - a) / n; } return s; };
  // the upper leaf's net moment: the water's, less that of the lower leaf's push on its bottom edge (+: it turns over)
  const net = (h, yu, yl) => mom(h, u0, u1, yu) - mom(h, 0, l1, yl) * (yu - u0) / (u0 - yl);
  const hStar = (yu, yl) => { let lo = h0, hi = 90; if (net(hi, yu, yl) <= 0) return null; for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (net(md, yu, yl) > 0) hi = md; else lo = md; } return hi; };
  /* Brown's two figures: closed (left) and open (right). Water on the left. The upper leaf, much the larger, is pivoted below its
     centre; the lower leaf, below it and upstream, is pivoted below its centre too, and its top edge overlaps the upper leaf's bottom
     edge on the upstream side. The water presses the lower leaf's top downstream against the upper leaf's bottom edge, which holds the
     upper leaf's bottom back, against the water's moment on it. At the ordinary level the push wins (the weir stays shut, the water
     going through the notch); as the flood rises the moment on the upper leaf grows faster, and at the level worked out below it wins:
     the upper leaf turns over with the stream, its bottom edge swinging upstream and pushing the lower leaf's top back, opening the bed.
     Both moments are integrated from the water's pressure; the lower leaf is kept exactly against the upper leaf's edge. */
  S[463] = m => {
    const { yu, yl } = m.params, hs = hStar(yu, yl) ?? 60, hLow = 26;
    const D = [2, 3, 1.2, 3, 1.3, 1.5], C = D.reduce((a, b) => a + b, 0), st = t => K.stages(t, D);
    const lev = t => { const [i, f] = st(t); return i === 0 ? h0 : i === 1 ? h0 + (hs - h0) * K.smooth(f) : i === 2 ? hs : i === 3 ? hs + (hLow - hs) * K.smooth(f) : i === 4 ? hLow : hLow + (h0 - hLow) * K.smooth(f); };
    const phU = t => { const [i, f] = st(t); return i === 2 ? fU * K.smooth(f) : i === 3 ? fU : i === 4 ? fU * (1 - K.smooth(f)) : 0; };
    const rot = (p, c, a) => [c[0] + (p[0] - c[0]) * Math.cos(a) - (p[1] - c[1]) * Math.sin(a), c[1] + (p[0] - c[0]) * Math.sin(a) + (p[1] - c[1]) * Math.cos(a)];
    const PU = [0, yu], PL = [xl, yl];
    const corner = t => rot([-tl / 2, u0], PU, -phU(t));                // the upper leaf's upstream bottom edge
    // the lower leaf turns (top upstream, +) just enough to keep its downstream face on that edge
    const phL = t => { const c = rot([-tl / 2, u0], PU, -Math.min(phU(t), fC)), A = c[0] - xl, B = c[1] - yl, r = Math.hypot(A, B); const a = Math.atan2(B, A) - Math.acos(K.clamp(tl / 2 / r, -1, 1)); return Math.max(0, a); };
    // how far the upper leaf turns over: until its edge is about to slide off the top of the lower leaf (at most 30°)
    const along = f => { const c = rot([-tl / 2, u0], PU, -f), A = c[0] - xl, B = c[1] - yl, r = Math.hypot(A, B), a = Math.max(0, Math.atan2(B, A) - Math.acos(K.clamp(tl / 2 / r, -1, 1))); return -A * Math.sin(a) + B * Math.cos(a); };
    let fC = 30 * PI / 180; if (along(fC) > l1 - yl - 0.4) { let lo = 0, hi = fC; for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (along(md) > l1 - yl - 0.4) hi = md; else lo = md; } fC = lo; }
    const fU = 50 * PI / 180;                                          // it goes on over, clear of the lower leaf, which rests on its stop
    m.baseSpeed = 1;
    const up = m.kin(PU[0], PU[1], 0, 3); up.label = 'upper leaf';
    m.draw(up, R => { const P = [[-tl / 2, u0 - yu], [tl / 2, u0 - yu], [tl / 2, u1 - yu], [3.2, u1 - yu], [3.2, notchB - yu + 2], [-3.2, notchB - yu + 2], [-3.2, u1 - yu], [-tl / 2, u1 - yu]];
      R.rect(-tl / 2, u0 - yu, tl, u1 - u0, 'wood', 1.2); R.hatchRect(-tl / 2, u0 - yu, tl, u1 - u0, 1.6); R.rect(-tl / 2 - 0.1, notchB - yu, tl + 0.2, u1 - notchB + 0.2, 'paper', 0.6); R.circle(0, 0, 1, 'iron', 0.8); });
    m.script(up, t => ({ x: PU[0], y: PU[1], a: -phU(t) }));
    const lo = m.kin(PL[0], PL[1], 0, 2); lo.label = 'lower leaf';
    m.draw(lo, R => { R.rect(-tl / 2, -yl, tl, l1, 'wood', 1.2); R.hatchRect(-tl / 2, -yl, tl, l1, 1.6); R.circle(0, 0, 1, 'iron', 0.8); });
    m.script(lo, t => ({ x: PL[0], y: PL[1], a: phL(t) }));
    const silt = []; for (let i = 0; i < 26; i++) silt.push([-6 - (i * 7.3) % 40, 0.6 + (i * 3.1) % 1.6]);
    m.drawUnder(R => { const t = m.phase(), h = lev(t), g = R.g, [i, f] = st(t), open = phU(t) > 0.02;
      // upstream water to the level; tailwater downstream
      // upstream water up to the leaves' upstream faces; tailwater; through the opening at the bed when open
      const aU = -phU(t), aL = phL(t), Lb = rot([xl - tl / 2, 0], PL, aL), Lt = rot([xl - tl / 2, l1], PL, aL), Ub = rot([-tl / 2, u0], PU, aU), Ut = rot([-tl / 2, u1], PU, aU);
      const onU = y => { const u = (y - Ub[1]) / (Ut[1] - Ub[1]); return Ub[0] + u * (Ut[0] - Ub[0]); };
      const wp = [[-60, 0], [Lb[0], 0], Lt, Ub]; if (h < Ut[1]) wp.push([onU(h), h]); else { // over the top: the water draws down to the edge, and falls clear of the leaf
        const E = rot([tl / 2, u1], PU, aU), ov = h - Math.max(E[1], Ut[1]), y1 = E[1] + (h - E[1]) * 0.66, jet = (y0, y) => E[0] + 1.5 * Math.sqrt(ov * Math.max(0, y0 - y)), up1 = [], dn1 = [], N = 24;
        for (let k = 0; k <= N; k++) { const y = y1 + (d - y1) * (k / N) ** 2; up1.push([jet(y1, y) + 0.3 * ov, y]); } for (let k = 0; k <= N; k++) { const y = E[1] + (d - E[1]) * (1 - k / N) ** 2; dn1.push([jet(E[1], y), y]); }
        wp.push(Ut, E); const top = []; for (let k = 0; k < N; k++) { const u = k / N; top.push([E[0] + 0.3 * ov - (1 - u) * (4 + 2.5 * ov), h - (h - y1) * u * u]); }
        wp.push(...dn1.reverse(), ...up1.reverse(), ...top.reverse()); }
      wp.push([-60, h]);
      R.path(wp); g.fillStyle = R.colors.water; g.fill();
      g.fillRect(xl + tl / 2, 0, 60 - xl - tl / 2, d + (open ? 4 * Math.min(1, phU(t) / fU) : 0));
      if (phU(t) > fC + 0.01) { const Lt2 = rot([xl + tl / 2, l1], PL, aL), Ub2 = rot([tl / 2, u0], PU, aU), k = Math.min(1, (phU(t) - fC) / 0.15); R.path([Lt, Ub, Ub2, [Ub2[0] + 8, d + 1], [Ub2[0] + 16, 0], [Lt2[0] + 2, 0], Lt2]); g.globalAlpha = k; g.fill(); g.globalAlpha = 1; }
      R.ground(-60, 0, 60, 0); R.line(-60, h, h > u1 ? -6 - 2.5 * (h - u1) : -3, h, 0.7);
      // the silt on the bed, scoured away through the opening
      const sweep = i === 3 ? K.smooth(f) : i > 3 ? 1 : 0; g.fillStyle = R.col('wood');
      for (const [x, y] of silt) { const xx = x + sweep * 90; if (xx > 58 || (i > 3)) continue; g.beginPath(); g.arc(xx, y, 0.9, 0, TAU); g.fill(); }
      // stops and pivots' bearings
      R.rect(-2.5, 0, 1.2, 2, 'iron', 0.8); });
    m.drawOver(R => { const t = m.phase(), h = lev(t), g = R.g, open = phU(t) > 0.02;
      if (!open && h > notchB && h < u1 + 0.4) { const q = Math.min(1, (h - notchB) / 2); g.save(); g.strokeStyle = R.colors.water; g.lineWidth = R.lw(1 + 2.4 * q); g.beginPath(); g.moveTo(2, Math.min(h, u1) - 0.5); g.quadraticCurveTo(10, Math.min(h, u1), 14, d); g.stroke(); g.restore(); }
      if (open) { arrow(R, -16, 3, -6, 3); arrow(R, 4, 3, 16, 3); }
      R.pinAt(PU[0], PU[1]); R.pinAt(PL[0], PL[1]);
      const [i] = st(t); R.text(i === 0 ? 'ordinary level: shut, the water passing the notch' : i === 1 ? 'the flood rises' : i === 2 ? 'level reached: the upper leaf turns over' : i === 3 ? 'open at the bed: the silt is scoured away' : i === 4 ? 'flood passed: the leaves are set up again' : '', 0, -10, { size: 9.5 }); });
    // ---- what must hold
    m.touch('shut while the water is below the turning level, the lower leaf pressing the upper one’s edge', mm => { const t = mm.phase(); return phU(t) > 1e-9 && lev(t) < hs - 1e-6 && st(t)[0] < 3 ? 1 : 0; }, 1e-9);
    m.touch('at the ordinary level the push of the lower leaf holds the upper one', () => Math.max(0, net(h0, yu, yl)), 1e-9);
    m.touch('it turns over at the level where the water’s moment on the upper leaf overcomes the push', () => Math.abs(net(hs, yu, yl)) / 100, 1e-3);
    m.touch('while the upper leaf pushes it, the lower leaf keeps against its edge, within its length', mm => { const t = mm.phase(), c = corner(t), a = phL(t), n = [Math.cos(a), Math.sin(a)], v = [c[0] - xl, c[1] - yl];
      if (phU(t) > fC + 1e-9) return 0; return Math.abs(v[0] * n[0] + v[1] * n[1] - tl / 2) + Math.max(0, (-v[0] * n[1] + v[1] * n[0]) - (l1 - yl)); }, 1e-6);
    m.touch('as the upper leaf turns over with the stream, the lower turns against it (top upstream)', mm => { const t = mm.phase(), [i] = st(t); if (i !== 2 || phU(t) > fC) return 0; return Math.max(0, phL(t - 1e-3) - phL(t + 1e-3)) + (phU(t + 1e-3) > phU(t - 1e-3) ? 0 : 1); }, 1e-9);
    m.setView(-60, -16, 60, Math.max(hs, u1) + 10);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => K.mod(mm.phase(), C) }, cycle: C, force: false,
      outputs: [{ label: 'Upstream level', unit: 'mm', fn: mm => lev(mm.phase()) }, { label: 'Upper leaf turned', unit: '°', fn: mm => phU(mm.phase()) * 180 / PI }, { label: 'Net moment on the upper leaf (+ turns it over), as a volume of water', unit: 'mm³', fn: mm => net(lev(mm.phase()), yu, yl) }],
      keys: ['travel'],
      extra: [{ label: 'Level at which it opens', unit: 'mm', reduce: 'value', fn: () => hs }, { label: 'Top of the upper leaf', unit: 'mm', reduce: 'value', fn: () => u1 }],
      notes: ['Lowering the upper leaf’s pivot, or raising the lower leaf’s, makes the weir open at a lower flood.']
    };
  };
  S[463].params = [
    { key: 'yu', label: 'Upper leaf’s pivot height (its centre is 29)', min: 22.5, max: 25.5, step: 0.25, value: 24.5, unit: 'mm' },
    { key: 'yl', label: 'Lower leaf’s pivot height (its centre is 8)', min: 6.5, max: 8, step: 0.25, value: 7.25, unit: 'mm' }
  ];
  S[463].feasible = p => { if (net(h0, p.yu, p.yl) > 0) return 'The weir would not stay shut even at the ordinary level.'; const h = hStar(p.yu, p.yl); return h == null || h > u1 + 12 ? 'The weir would not open until the flood is far over its top.' : null; };
  S[463].note = 'Brown does not say how the leaves are set up again after a flood; here they are shown put back once the water has fallen.';
})();
