/* No. 437: volute wheel: water led round a scroll casing acts on the radial vanes of the wheel all round, and escapes downward through inclined buckets at the middle. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure, a plan: the scroll (volute) casing b, the water coming in at the top, to the right, and round (clockwise, his
     arrow), the wheel inside with its radial vanes a and, in the middle, the inclined buckets c through which the water escapes
     downward. The scroll narrows as it goes round, so that water is given up to the wheel all round its rim. Shown so: each drop
     runs in along the scroll at the speed it came in with, faster round than the vanes, until it is given up to the wheel; then,
     held between radial vanes, it goes round with the wheel while working inward, and leaves down through the buckets c. */
  S[437] = m => {
    const { r2, Wv, kv } = m.params, rc = r2 * 0.45, ri = r2 * 0.58, gp = 1.2, v = 14, w = kv * v / (r2 + gp + Wv / 2), Ld = 22;
    const Ro = s => r2 + gp + Wv * (1 - s / TAU);                      // the scroll's outer wall, s measured clockwise from the tongue at the top
    const xy = (r, s) => [r * Math.cos(PI / 2 - s), r * Math.sin(PI / 2 - s)];
    const wv = v / (r2 + gp + Wv / 2);                                 // the water's angular speed in the scroll
    const Tw = 2.2;                                                    // time to work in from the rim to the buckets
    // a drop that entered the duct at t0, at depth f across it, given up to the wheel after going round se
    const drop = (f, se, t0, t) => { const tau = t - t0; if (tau < 0) return null; const tD = Ld / v;
      if (tau < tD) return [-Ld + v * tau, r2 + gp + Wv * f, 1];
      const s = wv * (tau - tD); if (s < se) { const r = r2 + 0.4 + (Ro(s) - r2 - 0.4 - 0.4) * f * (1 - s / se); return xy(r, s).concat(1); }
      const te = tD + se / wv, u = (tau - te) / Tw; if (u > 1.25) return null; const r = r2 - (r2 - rc) * Math.min(1, u); return xy(r, se + w * (tau - te)).concat(u > 1 ? 1 - (u - 1) * 4 : 1); };
    m.baseSpeed = 1;
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'wheel';
    m.draw(wheel, R => { const g = R.g; R.circle(0, 0, r2, 'paper', 1.2); R.circle(0, 0, ri, null, 0.8);
      for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * PI / 4); R.rect(ri, -0.7, r2 - ri, 1.4, 'iron', 1); g.restore(); }
      for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * PI / 2); R.poly([[0, 0]].concat(K.arcPts(0, 0, rc, 0.05, PI / 4, 10)), 'iron', 0.9); R.poly([[0, 0]].concat(K.arcPts(0, 0, rc, PI / 4, PI / 2 - 0.05, 10)), 'paper', 0.9); R.hatchPoly([[0, 0]].concat(K.arcPts(0, 0, rc, 0.05, PI / 4, 10)), 0.9); g.restore(); }
      R.circle(0, 0, rc, null, 1); R.circle(0, 0, 3, 'steel', 1); R.circle(0, 0, 1.2, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -w * t }));
    m.addPin(wheel, m.ground, 0, 0);
    const nd = 44, per = Ld / v + TAU / wv + Tw * 1.3;
    m.drawUnder(R => { const g = R.g;
      // the scroll: outer wall spiralling in from the inlet to the tongue
      const outer = [], inner = []; for (let i = 0; i <= 120; i++) { const s = i / 120 * TAU; outer.push(xy(Ro(s) + 2.2, s)); inner.push(xy(Ro(s), s)); }
      R.poly([[-Ld, r2 + gp + Wv + 2.2]].concat(outer, [xy(r2 + gp, TAU - 0.02)], inner.slice().reverse(), [[-Ld, r2 + gp + Wv]]), 'iron', 1.2);
      g.save(); g.globalAlpha = 0.25; g.fillStyle = R.col('water'); R.path([[-Ld, r2 + gp]].concat(inner, [[-Ld, r2 + gp + Wv]].reverse())); g.beginPath(); g.moveTo(-Ld, r2 + gp); g.lineTo(0, r2 + gp);
      for (const p of K.arcPts(0, 0, r2 + gp, PI / 2, PI / 2 - TAU, 90)) g.lineTo(p[0], p[1]); for (let i = 120; i >= 0; i--) g.lineTo(inner[i][0], inner[i][1]); g.lineTo(-Ld, r2 + gp + Wv); g.closePath(); g.fill(); g.restore();
      R.rect(-Ld, r2 + gp - 2.2, Ld - 2, 2.2, 'iron', 1.1);                // the duct's inner wall, up to the tongue
    });
    m.drawOver(R => { const t = m.phase(), g = R.g; g.fillStyle = R.col('water');
      for (let i = 0; i < nd; i++) { const f = K.mod(i * 0.618, 1) * 0.9 + 0.05, se = (0.15 + 0.85 * K.mod(i * 0.381, 1)) * TAU * 0.98; const dt0 = 0.9;
        for (let j = 0; j * dt0 < per + dt0; j++) { const t0 = (Math.floor(t / dt0) - j) * dt0 + K.mod(i * 0.123, 1) * dt0, p = drop(f, se, t0, t); if (!p) continue; g.globalAlpha = Math.max(0, p[2]); g.beginPath(); g.arc(p[0], p[1], 0.45, 0, TAU); g.fill(); } }
      g.globalAlpha = 1;
      R.text('a', -r2 * 0.8, -r2 * 0.25, { size: 12 }); R.text('b', r2 + gp + Wv * 0.37, -2, { size: 12 }); R.text('c', rc * 0.45, rc * 0.25, { size: 11 }); R.text('c', -rc * 0.45, -rc * 0.25, { size: 11 });
      R.arrowArc(0, 0, r2 + Wv + 6, 0.42 * PI, 0.05 * PI); R.text('escapes downward through c', 0, -r2 - Wv - 8, { size: 8.5 }); });
    // ---- what must hold
    m.rel('the wheel turns clockwise, the way the water goes round the scroll', mm => -mm.phase(), wheel, w, 1e-6);
    m.touch('the water comes to the vanes going round faster than they do (so it drives them)', () => Math.max(0, w * r2 - wv * r2), 1e-9);
    m.touch('the scroll narrows to the wheel’s rim as it comes round (the water is given up all round)', () => Math.abs(Ro(TAU) - (r2 + gp)), 1e-9);
    m.touch('a drop held between the radial vanes goes round at the wheel’s speed', mm => { const t = mm.phase(), t0 = t - (Ld / v + PI / wv + Tw * 0.5), p = drop(0.5, PI, t0, t), q = drop(0.5, PI, t0, t + 0.01); if (!p || !q) return 0;
      const a1 = Math.atan2(p[1], p[0]), a2 = Math.atan2(q[1], q[0]); return Math.abs(K.wrap(a2 - a1) / 0.01 + w); }, 1e-6);
    m.measure('Vanes’ speed ÷ water’s speed round', () => kv.toFixed(2));
    // one drop from the scroll to the buckets c (repeated): first the vanes catch it up to their speed (a shock), then, held between them, it
    // works inward at the wheel's speed and gives up the moment of momentum it had further out. Its energy: that of its speed in the scroll,
    // and the pressure that drives it inward against its whirling
    const cin = wv * r2, u2 = w * r2, H = cin * cin / 2 + (u2 * u2 - (w * rc) ** 2) / 2, sh = 0.1;
    const drops = mm => Math.floor(mm.phase() / Tw);                                                            // drops gone through already are added up
    const way = mm => K.mod(mm.phase() / Tw, 1), rAt = f => f < sh ? r2 : r2 - (r2 - rc) * (f - sh) / (1 - sh);
    const given = f => 100 * (f < sh ? u2 * (cin - u2) * f / sh : u2 * (cin - u2) + u2 * u2 - (w * rAt(f)) ** 2) / H;
    m.touch('the work, the shock and what is left in the water make up its energy', () => given(0.999999) / 100 + ((cin - u2) ** 2 / 2 + (w * rc) ** 2 / 2) / H - 1, 1e-4);
    m.setView(-Ld - 2, -r2 - Wv - 11, r2 + Wv + 9, r2 + Wv + 7);
    m.analysis = {
      force: false, // no force block: the water drives the wheel, and its turning moment is worked out from its moment of momentum
      input: { label: 'Water’s way, from the scroll in to the buckets', unit: '%', fn: mm => 100 * way(mm) }, cycle: Tw,
      outputs: [{ label: 'Work given to the vanes so far, share of the water’s energy', unit: '%', fn: mm => drops(mm) * given(1) + given(way(mm)) }, { label: 'Water’s way in towards the shaft so far', unit: 'mm', fn: mm => drops(mm) * (r2 - rc) + r2 - rAt(way(mm)) }],
      keys: [],
      extra: [{ label: 'Water’s energy given to the vanes (ideal, before the buckets c)', unit: '%', reduce: 'max', fn: mm => given(way(mm)) }, { label: 'Lost in the shock as the vanes catch it', unit: '%', reduce: 'value', fn: () => 50 * (cin - u2) ** 2 / H }, { label: 'Mean arm of the water’s push', unit: 'mm', reduce: 'value', fn: () => (r2 * cin - rc * rc * w) / cin }, { label: 'Water taken per turn, for each mm of depth', unit: 'mm²', reduce: 'value', fn: () => v * Wv * TAU / w }],
      notes: ['The curves follow one drop from the edge of the wheel in to the buckets c.', 'The scroll keeps the water acting on every vane at once, not just at one place as in an undershot wheel. The water still leaves at the speed of the inner part of the wheel; the inclined buckets c give it a last push as it escapes.', 'With flat radial vanes the water strikes them with shock; curved vanes, as in the turbines that followed, take it more smoothly.']
    };
  };
  S[437].params = [
    { key: 'r2', label: 'Wheel radius', min: 18, max: 30, step: 1, value: 24, unit: 'mm' },
    { key: 'Wv', label: 'Scroll’s width at the inlet', min: 5, max: 12, step: 0.5, value: 8, unit: 'mm' },
    { key: 'kv', label: 'Vanes’ speed ÷ water’s speed round', min: 0.2, max: 0.9, step: 0.05, value: 0.55, unit: '' }
  ];
})();
