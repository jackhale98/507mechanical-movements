/* No. 428: india-rubber rotary engine: steam between the casing and a flexible lining presses the lining on the rollers carried round by the shaft's arms. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the round cylinder with a port on each side; the india-rubber lining E fastened to the casing at the two ports
     (its pointed corners), the three rollers A on arms from the shaft B (turning clockwise, his arrow), and his arrows: steam
     coming in above the left-hand corner and running over the top, and in below the right-hand corner and running under the
     bottom. So each port is split: on the left, steam above and exhaust below; on the right, exhaust above and steam below.
     Each roller presses the lining out against the casing, closing the space there. In each half, the space from the corner where
     the steam enters to the first roller takes steam: the lining is pressed in from the casing on to that roller's back and drives
     it on round. Between two rollers in one half the steam is shut in (carried round); past the last roller the lining lies on the
     casing and the space beyond opens to the exhaust at the far corner. The lining is drawn taut (straight) between its bearings. */
  S[428] = m => {
    const { Rc, rr, arm } = m.params, tl = 0.9, rho = rr + tl, Rr = Rc - rho, rs = 3.6;
    const al = (t, k) => PI * 0.62 - t + k * TAU / 3;                   // the rollers' places (clockwise)
    const Ck = (t, k) => [Rr * Math.cos(al(t, k)), Rr * Math.sin(al(t, k))];
    const Lc = [-Rc, 0], Rcn = [Rc, 0];
    // the tangent from a corner to a roller, on the casing side
    const tan = (P, C) => { const dx = C[0] - P[0], dy = C[1] - P[1], d = Math.hypot(dx, dy), b = Math.asin(Math.min(1, rho / d)), a0 = Math.atan2(dy, dx), L = Math.sqrt(Math.max(0, d * d - rho * rho));
      const c1 = [P[0] + L * Math.cos(a0 + b), P[1] + L * Math.sin(a0 + b)], c2 = [P[0] + L * Math.cos(a0 - b), P[1] + L * Math.sin(a0 - b)]; return Math.hypot(...c1) > Math.hypot(...c2) ? c1 : c2; };
    const arcC = (a0, a1, r, n = 16) => K.arcPts(0, 0, r, a0, a1, n);
    const arcN = (c, r, a0, a1, n) => K.arcPts(c[0], c[1], r, a0, a0 + K.wrap(a1 - a0), n);
    // the state of one half: h = 0 upper (steam enters at the left corner, the rollers run from PI down to 0), h = 1 lower (enters at the right, 0 down to -PI)
    const half = (t, h) => { const inH = []; for (let k = 0; k < 3; k++) { const a = K.mod(al(t, k) - (h ? -PI : 0), TAU); if (a > 1e-6 && a < PI - 1e-6) inH.push({ k, a: a + (h ? -PI : 0) }); }
      inH.sort((x, y) => y.a - x.a); const corner = h ? Rcn : Lc, start = h ? 0 : PI;
      const out = { corner, start, rollers: inH, steam: null, pocket: [], lining: [corner] };
      if (!inH.length) { out.lining = arcC(start, start - PI, Rc - tl / 2, 40); return out; }
      const r0 = inH[0], C0 = Ck(t, r0.k), T0 = tan(corner, C0);
      out.steam = [corner, T0].concat(arcN(C0, rho, Math.atan2(T0[1] - C0[1], T0[0] - C0[0]), r0.a, 8), arcC(r0.a, start, Rc, 24));
      out.lining.push(T0); for (const q of arcN(C0, rho - tl / 2, Math.atan2(T0[1] - C0[1], T0[0] - C0[0]), r0.a, 6)) out.lining.push(q);
      for (let i = 1; i < inH.length; i++) { const A = Ck(t, inH[i - 1].k), Bp = Ck(t, inH[i].k), dx = Bp[0] - A[0], dy = Bp[1] - A[1], d = Math.hypot(dx, dy), n = [dy / d, -dx / d];
        const s = (n[0] * (A[0] + Bp[0]) + n[1] * (A[1] + Bp[1])) > 0 ? 1 : -1, T1 = [A[0] + s * rho * n[0], A[1] + s * rho * n[1]], T2 = [Bp[0] + s * rho * n[0], Bp[1] + s * rho * n[1]];
        out.pocket.push([T1, T2].concat(arcN(Bp, rho, Math.atan2(T2[1] - Bp[1], T2[0] - Bp[0]), inH[i].a, 6), arcC(inH[i].a, inH[i - 1].a, Rc, 16), arcN(A, rho, inH[i - 1].a, Math.atan2(T1[1] - A[1], T1[0] - A[0]), 6)));
        out.lining.push(T1, T2); }
      const last = inH[inH.length - 1]; for (const q of arcC(last.a, start - PI, Rc - tl / 2, 20)) out.lining.push(q);
      return out; };
    const area = pts => { let A = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) A += (pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]); return Math.abs(A) / 2; };
    const steamA = t => [0, 1].reduce((s, h) => { const q = half(t, h); return s + (q.steam ? area(q.steam) : 0); }, 0);
    // the steam taken in since the start: what the two spaces hold now, and the space shut off each time a new roller passes a steam corner
    const third = TAU / 3, full = (() => { const q = half(third - 0.38 * PI - 1e-5, 0); return q.steam ? area(q.steam) : 0; })();
    const taken = t => (Math.floor((t + 0.38 * PI) / third) + Math.floor((t - 0.62 * PI) / third)) * full + steamA(t);
    m.baseSpeed = 0.55;
    const spider = m.kin(0, 0, 0, 2); spider.label = 'arms on the shaft B';
    m.draw(spider, R => { for (let k = 0; k < 3; k++) { R.g.save(); R.g.rotate(k * TAU / 3); R.poly([[0, -arm / 2 - 1], [Rr, -arm / 2 * 0.7], [Rr, arm / 2 * 0.7], [0, arm / 2 + 1]], 'iron', 1.1); R.g.restore(); }
      R.circle(0, 0, rs + 1.6, 'iron', 1.1); R.circle(0, 0, rs, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, rs, 0, TAU, 24), 1); });
    m.script(spider, t => ({ x: 0, y: 0, a: al(t, 0) }));
    m.addPin(spider, m.ground, 0, 0);
    const spin = t => -(al(t, 0) - al(0, 0)) * Rr / rr;                // rolling on the lining, which lies still on the casing
    const rollers = [0, 1, 2].map(k => { const r = m.kin(0, 0, 0, 3); r.label = 'roller A';
      m.draw(r, R => { R.circle(0, 0, rr, 'steel', 1.2); R.circle(0, 0, rr * 0.45, 'paper', 1); R.circle(0, 0, rr * 0.2, 'iron', 0.8); R.line(rr * 0.5, 0, rr * 0.9, 0, 1.2); });
      m.script(r, t => { const c = Ck(t, k); return { x: c[0], y: c[1], a: spin(t) }; }); return r; });
    m.drawUnder(R => { const t = m.phase();
      R.poly([[-Rc - 3, -Rc + 3], [-Rc - 7, -Rc - 6], [Rc + 7, -Rc - 6], [Rc + 3, -Rc + 3]], 'iron', 1.1); R.ground(-Rc - 11, -Rc - 6, Rc + 11, -Rc - 6);
      R.circle(0, 0, Rc + 3.6, 'iron', 1.2); R.hatchPoly(K.arcPts(0, 0, Rc + 3.6, 0, TAU, 64), 1.6);
      // the ports, each split by a web into two passages
      for (const s of [-1, 1]) { R.rect(s > 0 ? Rc - 1 : -Rc - 11, -6, 12, 12, 'iron', 1.1);
        for (const up of [true, false]) { const y0 = up ? 0.7 : -4.7, q = [[s * (Rc - 1.5), y0], [s * (Rc + 11), y0], [s * (Rc + 11), y0 + 4], [s * (Rc - 1.5), y0 + 4]], st = (s < 0) === up;
          R.poly(q, 'paper', 0.8); fillA(R, q, st ? 'accent' : 'faint', 0.45); } }
      R.circle(0, 0, Rc, 'paper', 1.2);
      for (const h of [0, 1]) { const q = half(t, h); if (q.steam) fillA(R, q.steam, 'accent', 0.45); for (const p of q.pocket) fillA(R, p, 'accent', 0.22); }
    });
    m.drawOver(R => { const t = m.phase();
      for (const h of [0, 1]) { const q = half(t, h); R.polyline(q.lining, 'ink', 2.4); R.polyline(q.lining, 'band', 1.4); }
      R.text('B', 0, -rs - 3.5, { size: 10 }); R.text('E', -Rc * 0.55, Rc * 0.72, { size: 11 }); R.text('E', Rc * 0.72, -Rc * 0.5, { size: 11 });
      for (let k = 0; k < 3; k++) { const c = Ck(t, k), a = al(t, k); R.text('A', c[0] - (rr + 3.2) * Math.cos(a), c[1] - (rr + 3.2) * Math.sin(a), { size: 10 }); }
      R.arrowArc(0, 0, Rr * 0.55, 0.4 * PI, 0.05 * PI);
      R.text('steam', -Rc - 12, 3.2, { size: 8, align: 'right' }); R.text('exhaust', -Rc - 12, -3, { size: 8, align: 'right' }); R.text('exhaust', Rc + 12, 3.2, { size: 8, align: 'left' }); R.text('steam', Rc + 12, -3, { size: 8, align: 'left' }); });
    // ---- what must hold
    m.touch('each roller presses the lining on the casing (roller + lining = the gap)', mm => Math.max(...rollers.map(r => Math.abs(Math.hypot(r.body.getPosition().x, r.body.getPosition().y) + rr + tl - Rc))), 1e-9);
    m.touch('in each half a roller always closes the way from the steam corner to the exhaust corner', mm => Math.max(...[0, 1].map(h => half(mm.phase(), h).rollers.length ? 0 : 1)), 0.5);
    m.rel('the arms turn steadily clockwise', mm => -mm.phase(), spider, 1, 1e-6);
    m.rel('each roller rolls on the lining without slipping: it turns −(arm radius ÷ roller radius) times the arms', spider, rollers[0], -Rr / rr, 1e-6);
    m.touch('the spaces taking steam grow as the rollers go on (the steam drives them)', mm => { const t = mm.phase(), d = 0.005, key = u => [0, 1].map(h => { const q = half(u, h); return q.rollers.length ? q.rollers[0].k : -1; }).join();
      if (key(t) !== key(t + d)) return 0; return steamA(t + d) < steamA(t) - 1e-6 ? 1 : 0; }, 0.5);
    m.setView(-Rc - 22, -Rc - 8, Rc + 22, Rc + 7);
    m.analysis = {
      input: { label: 'Shaft (clockwise)', unit: '°', fn: mm => -(al(mm.phase(), 0) - al(0, 0)) * 180 / PI },
      outputs: [{ label: 'Steam taken in (both halves)', unit: 'mm²', fn: mm => taken(mm.phase()) }],
      keys: ['travel', 'ratio'], cycle: TAU,
      notes: ['The slope of the steam taken in is the turning moment for each unit of steam pressure and of the cylinder’s length.', 'The steam acts on the rollers only through the lining, so nothing needs packing; but the lining must stretch and bend at every pass of a roller, and india-rubber soon perishes in steam.', 'Steam shut in between two rollers is carried round and let out at the far corner without doing work: the engine works without expansion.']
    };
  };
  S[428].params = [
    { key: 'Rc', label: 'Cylinder radius', min: 20, max: 34, step: 1, value: 26, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 2.5, max: 6, step: 0.25, value: 4, unit: 'mm' },
    { key: 'arm', label: 'Arm width at the shaft', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' }
  ];
  S[428].note = 'Brown’s casing is slightly oval; a round one is used so the rollers keep the lining pressed out all round. The lining is shown fastened at the ports and drawn straight between its bearings; in fact it stretches and bellies as the rollers pass.';
})();
