/* No. 436: Jonval turbine: the water passes downward through a ring of fixed guides ("shutes") and then through the wheel's buckets just below, in a casing. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the upright casing b, the water coming in at the side from the right (his arrow), down to the ring of fixed
     shutes a on a drum round the shaft, and the wheel c just under them, its buckets more in number; both seen on the near side
     of the drum as curved slats, the shutes leaning one way and the buckets the other; the water leaves downward. Here the near
     half of both rings is drawn as seen (spacing closing towards the sides), the wheel's near side moving to the left as the
     shutes turn the water. Worked from the velocity triangles at the mean radius: the axial speed ca is the same throughout;
     the shutes give the water a speed round ct = ca cot(alpha); the buckets take it without shock (inlet angle from ct - u) and
     turn it back at their outlet, so the water leaves with little speed round. */
  S[436] = m => {
    const { alphaD, beta2D, ku, ng } = m.params, nb = Math.round(ng * 1.4), Rm = 26, ca = 7, al = alphaD * PI / 180, b2 = beta2D * PI / 180;
    const ct = ca / Math.tan(al), u = ku * ct, b1 = Math.atan2(ca, ct - u), w = u / Rm, wt2 = ca / Math.tan(b2), ct2 = u + wt2;   // ct to the left counted +
    const yG0 = 6, yG1 = -2, yW0 = -3, yW1 = -11, hb = 2.2;
    // a vane's course in developed form: s (to the left +) as a function of y going down, its angle from the plane changing from ga to gb
    const course = (y0, y1, ga, gb) => { const n = 30, pts = [[0, y0]]; let s = 0; for (let i = 1; i <= n; i++) { const ya = y0 + (y1 - y0) * (i - 1) / n, yb = y0 + (y1 - y0) * i / n, g = ga + (gb - ga) * ((ya + yb) / 2 - y0) / (y1 - y0); s += (ya - yb) / Math.tan(g); pts.push([s, yb]); } return pts; };
    const sAt = (c, y) => { for (let i = 1; i < c.length; i++) if ((y - c[i - 1][1]) * (y - c[i][1]) <= 0) { const u2 = (y - c[i - 1][1]) / (c[i][1] - c[i - 1][1]); return c[i - 1][0] + (c[i][0] - c[i - 1][0]) * u2; } return c[c.length - 1][0]; };
    const gC = course(yG0, yG1, PI / 2, al), wC = course(yW0, yW1, b1, b2);
    const X = s => -Rm * Math.sin(s / Rm);                              // a point s round the drum (to the left), seen from the front
    const near = s => Math.cos(s / Rm) > 0.02;
    m.baseSpeed = 1;
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'wheel c';
    m.draw(wheel, R => {});
    m.script(wheel, t => ({ x: 0, y: 0, a: 0 }));
    const slats = (R, C, n, off, fill) => { const p = TAU * Rm / n; for (let k = 0; k < n; k++) { const s0 = K.mod(off + k * p + PI * Rm, TAU * Rm) - PI * Rm; const pts = C.map(([s, y]) => [s0 + s, y]); if (!pts.every(q => near(q[0]))) continue;
      const scr = pts.map(([s, y]) => [X(s), y]); R.polyline(scr, 'ink', 2.2); R.polyline(scr, fill, 1.1); } };
    const ycas = 32, Wc = Rm + 4;
    const yOut = yW1 - 16, draft = [[-Wc, yW1], [-Wc, yOut], [Wc, yOut], [Wc, yW1]];   // the draft-tube under the wheel, open below
    m.drawUnder(R => { const t = m.phase();
      // the casing: walls, cover, the inlet from the right, the water in it, the draft below
      fillA(R, [[-Wc, yG0], [Wc, yG0], [Wc, ycas - 6], [-Wc, ycas - 6]], 'water', 0.28);
      fillA(R, [[Wc, ycas - 16], [Wc + 14, ycas - 2], [Wc + 14, ycas + 6], [Wc, ycas - 6]], 'water', 0.28);
      fillA(R, draft, 'water', 0.2);
      for (const s of [-1, 1]) { const x0 = s > 0 ? Wc : -Wc - 2, h = (s > 0 ? ycas - 16 : ycas) - yOut; R.rect(x0, yOut, 2, h, 'iron', 1.1); R.hatchRect(x0, yOut, 2, h, 1.2); }
      R.poly([[Wc, ycas - 16], [Wc + 16, ycas], [Wc + 16, ycas + 2], [Wc, ycas - 13.5]], 'iron', 1); R.poly([[Wc, ycas - 6], [Wc + 8, ycas + 2], [Wc + 16, ycas + 10], [Wc + 16, ycas + 12], [Wc + 7, ycas + 3.5], [Wc, ycas - 3.6]], 'iron', 1);
      R.rect(-Wc - 2, ycas - 2, 2 * Wc + 4, 2.4, 'iron', 1.1); R.rect(-Wc - 2, ycas - 6, Wc + 2, 4, 'iron', 1.1); R.rect(Wc - 1, ycas - 6, 3, 4, 'iron', 1);
      // the drum: the shutes' ring (fixed) and the wheel's ring
      R.rect(-Rm - 2, yG1, 2 * Rm + 4, yG0 - yG1, 'paper', 1.1); R.rect(-Rm - 2, yW1, 2 * Rm + 4, yW0 - yW1, 'paper', 1.1);
      slats(R, gC, ng, 0, 'iron');
      slats(R, wC, nb, u * t, 'brass');
      R.rect(-Wc - 2, yG1 - 0.4, Wc + 2 - Rm - 2 + 0.01, 0.8, 'iron', 0.8); R.rect(Rm + 2, yG1 - 0.4, Wc - Rm - 2 + 2, 0.8, 'iron', 0.8);
      // under the wheel: the bridge that carries the step, a narrow bar the water passes on either side of
      R.poly([[-Wc, yW1 - 5], [-Rm + 4, yW1 - 7], [-4, yW1 - 13], [4, yW1 - 13], [Rm - 4, yW1 - 7], [Wc, yW1 - 5], [Wc, yW1 - 6.6], [Rm - 4, yW1 - 8.6], [4.4, yW1 - 14.8], [-4.4, yW1 - 14.8], [-Rm + 4, yW1 - 8.6], [-Wc, yW1 - 6.6]], 'iron', 1);
    });
    m.drawOver(R => { const t = m.phase(), g = R.g;
      // the shaft, with a collar on the wheel's hub, and a mark turning with it
      R.rect(-1.6, yW1 - 13, 3.2, ycas + 8 - yW1 + 13, 'steel', 1); R.rect(-4, yW1 - 1, 8, 2, 'iron', 0.9); const mk = -1.4 * Math.sin(w * t + 0.5); if (Math.cos(w * t + 0.5) > 0) R.line(mk, yW1 + 2, mk, ycas, 1.1);
      R.rect(-3, ycas + 0.4, 6, 2.2, 'iron', 1); R.rect(-4.5, ycas + 6, 9, 1.6, 'iron', 1); R.rect(-3, yW1 - 13.4, 6, 2, 'iron', 1);
      // the water through the rings, seen on the near side
      g.fillStyle = R.col('water'); const dy = yG0 - yW1 + 10, per = (yG0 + 8 - (yW1 - 10)) / ca, step = 0.25;
      for (let i = 0; i < 40; i++) { const s0 = (i + 0.5) / 40 * TAU * Rm; for (let j = 0; j * step < per; j++) { const t0 = (Math.floor(t / step) - j) * step + K.mod(i * 0.29, 1) * step, y = yG0 + 8 - ca * (t - t0); if (y < yW1 - 10 || y > yG0 + 8) continue;
        let s; if (y >= yG0) s = s0; else if (y >= yG1) s = s0 + sAt(gC, y); else { const sG = s0 + sAt(gC, yG1), tG = t0 + (yG0 + 8 - yG1) / ca; if (y >= yW0) s = sG + ct * (t - tG); else { const tW = t0 + (yG0 + 8 - yW0) / ca, sIn = sG + ct * (tW - tG), rel = sIn + u * tW;
          if (y >= yW1) s = rel + sAt(wC, y) + u * t; else { const tO = t0 + (yG0 + 8 - yW1) / ca; s = rel + sAt(wC, yW1) + u * tO + ct2 * (t - tO); } } }
        s = K.mod(s + PI * Rm, TAU * Rm) - PI * Rm; if (!near(s) ) continue; g.beginPath(); g.arc(X(s), y, 0.42, 0, TAU); g.fill(); } }
      R.text('b', -Wc + 4, ycas - 12, { size: 12 }); R.line(-Wc - 4.6, (yG0 + yG1) / 2, -Rm - 0.5, (yG0 + yG1) / 2, 0.7); R.text('a', -Wc - 6, (yG0 + yG1) / 2, { size: 12 }); R.line(-Wc - 4.6, (yW0 + yW1) / 2, -Rm - 0.5, (yW0 + yW1) / 2, 0.7); R.text('c', -Wc - 6, (yW0 + yW1) / 2, { size: 12 });
      R.line(Wc + 12, ycas + 3, Wc + 3, ycas - 6, 1.3, 'accent'); R.poly([[Wc + 1.8, ycas - 7.4], [Wc + 4.6, ycas - 6.4], [Wc + 3.4, ycas - 4.6]], 'accent', 0.1);
      R.line(Rm * 0.45, yW1 - 2.2, -Rm * 0.45, yW1 - 2.2, 1.2, 'accent'); R.poly([[-Rm * 0.45 - 2, yW1 - 2.2], [-Rm * 0.45 + 0.4, yW1 - 1.2], [-Rm * 0.45 + 0.4, yW1 - 3.2]], 'accent', 0.1);
      R.text('near side of the wheel moves this way', 0, yW1 - 19, { size: 8.5 }); });
    // ---- what must hold
    m.touch('the wheel’s near side runs the way the shutes turn the water (to the left)', () => (ct > 0 && u > 0) ? 0 : 1, 0.5);
    m.touch('the buckets take the water without shock (inlet angle = angle of its speed relative to the wheel)', () => { const a = Math.atan2(wC[0][1] - wC[1][1], wC[1][0] - wC[0][0]); return Math.abs(a - Math.atan2(ca, ct - u)); }, 0.06);
    m.touch('work is done on the wheel: the water’s speed round falls through it (u (c1 − c2) > 0)', () => Math.max(0, -(u * (ct - ct2))), 1e-9);
    m.touch('there are more buckets than shutes', () => nb > ng ? 0 : 1, 0.5);
    m.rel('the wheel turns steadily (its near side moving left)', mm => mm.phase(), mm => u * mm.phase(), u, 1e-9);
    // one drop's way down through the wheel (0 to 1, repeated) and its speed round there
    const way = mm => K.mod(mm.phase() * ca / (yW0 - yW1), 1), ctAt = f => u + ca / Math.tan(b1 + (b2 - b1) * f), drops = mm => Math.floor(mm.phase() * ca / (yW0 - yW1)), lost = f => 1 - ctAt(f) / ct;   // drops gone through already are added up
    const eff = u * (ct - ct2) / (u * (ct - ct2) + 0.5 * (ca * ca + ct2 * ct2));
    m.measure('Water’s speed round leaving ÷ entering', () => (ct2 / ct).toFixed(2).replace('-', '−'));
    m.setView(-Wc - 9, yW1 - 21, Wc + 18, ycas + 9);
    m.analysis = {
      force: false, // no force block: the water drives the wheel, and its push is worked out from the change of its speed round
      input: { label: 'Water’s way down through the wheel', unit: '%', fn: mm => 100 * way(mm) }, cycle: (yW0 - yW1) / ca,
      outputs: [{ label: 'Work given to the wheel so far, share of the water’s energy', unit: '%', fn: mm => 100 * u * ct * (drops(mm) * lost(1) + lost(way(mm))) / (u * (ct - ct2) + 0.5 * (ca * ca + ct2 * ct2)) }, { label: 'Speed round the water has lost so far, ÷ its speed round on entering', unit: '×', fn: mm => drops(mm) * lost(1) + lost(way(mm)) }],
      keys: [],
      extra: [{ label: 'Buckets’ inlet angle (from the plane of the wheel)', unit: '°', reduce: 'value', fn: () => b1 * 180 / PI }, { label: 'Share of the water’s energy given to the wheel (no losses but what leaves)', unit: '%', reduce: 'value', fn: () => 100 * eff }, { label: 'Leaves with this much of its speed round', unit: '×', reduce: 'value', fn: () => ct2 / ct }],
      notes: ['The curves follow one drop from the top of the wheel to the bottom; its push on the buckets is the rate at which it loses its speed round.', 'A parallel-flow (axial) turbine: the water keeps its distance from the shaft, so the work is u (c1 − c2) per unit mass with one speed u, and the wheel may stand above the tail-water with a draft-tube below it.']
    };
  };
  S[436].params = [
    { key: 'alphaD', label: 'Shutes’ outlet angle (from the plane of the wheel)', min: 12, max: 40, step: 1, value: 22, unit: '°' },
    { key: 'beta2D', label: 'Buckets’ outlet angle (from the direction they move)', min: 100, max: 165, step: 1, value: 150, unit: '°' },
    { key: 'ku', label: 'Buckets’ speed ÷ water’s speed round', min: 0.3, max: 1, step: 0.05, value: 0.6, unit: '' },
    { key: 'ng', label: 'Shutes', min: 12, max: 30, step: 1, value: 20, unit: '' }
  ];
})();
