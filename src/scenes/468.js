/* No. 468: flexible water main: pipe lengths on log frames joined by hinges with horizontal pivots, hauled across the river so that the string follows the bed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown shows one joint in elevation and in plan: the pipe lengths are carried on log frames hinged together on horizontal pivots, so
     the string can bend up and down but not sideways. Here the whole crossing is shown in section: the string, put together on the south
     bank (left) and plugged at its head, is hauled across from the north bank (right); every hinge rides on the bed, the lengths
     spanning straight between them, so each joint takes up the change of slope of the bed over one length. The deepest bends must stay
     within what the hinges allow. */
  S[468] = m => {
    const { Ls, maxDef, depth } = m.params, Rb = 62, X0 = -170, X1 = 170, wl = -2;
    const bed = x => Math.abs(x) >= Rb ? 0 : -depth * (1 + Math.cos(PI * x / Rb)) / 2;
    // the bed by arclength (a table), so the hinges can be put on it at a whole length apart
    const N = 3000, xs = new Float64Array(N + 1), ss = new Float64Array(N + 1); for (let i = 0; i <= N; i++) { xs[i] = X0 + (X1 - X0) * i / N; ss[i] = i ? ss[i - 1] + Math.hypot(xs[i] - xs[i - 1], bed(xs[i]) - bed(xs[i - 1])) : 0; }
    const at = s => { let lo = 0, hi = N; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (ss[md] < s) lo = md; else hi = md; } const u = (s - ss[lo]) / (ss[hi] - ss[lo]), x = xs[lo] + u * (xs[hi] - xs[lo]); return [x, bed(x)]; };
    const sRef0 = ss[N] - 30, T = 2.2;                                   // a hinge on the far flat; it is hauled one length per period
    const joints = t => { const out = [], f = K.mod(t / T, 1); let s = sRef0 + Ls * f, p = at(s); out.push(p);
      while (p[0] > -100) { let lo = s - 1.6 * Ls, hi = s - Ls; const pv = p; for (let i = 0; i < 30; i++) { const md = (lo + hi) / 2, q = at(md); if (Math.hypot(q[0] - pv[0], q[1] - pv[1]) > Ls) lo = md; else hi = md; } s = (lo + hi) / 2; p = at(s); out.push(p); }
      return out; };
    const bends = J => { const b = []; for (let i = 1; i < J.length - 1; i++) { const a1 = Math.atan2(J[i - 1][1] - J[i][1], J[i - 1][0] - J[i][0]), a2 = Math.atan2(J[i][1] - J[i + 1][1], J[i][0] - J[i + 1][0]); b.push(Math.abs(K.wrap(a1 - a2))); } return b; };
    m.baseSpeed = 1;
    const prof = []; for (let x = -98; x <= 98; x += 1) prof.push([x, bed(x)]);
    m.drawUnder(R => { const g = R.g;
      const river = [[-Rb, 0]].concat(prof.filter(p => Math.abs(p[0]) < Rb)).concat([[Rb, 0]]); R.path(river.map(p => [p[0], Math.min(wl, p[1] + 0)])); g.fillStyle = R.colors.water; g.fill();
      const ground = prof.concat([[98, -40], [-98, -40]]); R.poly(ground, 'paper', 1); R.hatchPoly(ground, 2.4);
      R.line(-Rb + 0.5, wl, Rb - 0.5, wl, 0.7); R.text('south bank', -80, 11, { size: 9 }); R.text('north bank', 80, 11, { size: 9 }); });
    m.drawOver(R => { const t = m.phase(), J = joints(t), g = R.g;
      for (let i = 0; i < J.length - 1; i++) { const a = J[i + 1], b = J[i], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        g.save(); g.translate(a[0], a[1]); g.rotate(ang);
        R.rect(0.8, 0, L - 1.6, 1.8, 'wood', 0.9);                                  // the log frame
        R.rect(1, 1.8, L - 2, 3.4, 'iron', 1); R.rect(L - 2.2, 1.4, 1.6, 4.2, 'iron', 0.9);  // the pipe, its socket
        g.restore(); }
      for (const p of J) { R.circle(p[0], p[1] + 0.9, 1.1, 'steel', 0.9); R.circle(p[0], p[1] + 0.9, 0.35, 'ink', 0.3); }
      // the deepest bend just now, and the hauling
      const b = bends(J), k = b.indexOf(Math.max(...b)), q = J[k + 1]; R.circle(q[0], q[1] + 0.9, 2.2, null, 1);
      arrow(R, 70, 16, 86, 16); R.text('hauled', 78, 19.5, { size: 8.5 });
      // one joint enlarged (Brown's elevation): two lengths on their log frames, hinged on a horizontal pivot, at the deepest bend now
      const bb = Math.max(...b), sgB = (() => { const a1 = Math.atan2(J[k][1] - J[k + 1][1], J[k][0] - J[k + 1][0]), a2 = Math.atan2(J[k + 1][1] - J[k + 2][1], J[k + 1][0] - J[k + 2][0]); return Math.sign(K.wrap(a1 - a2)) || 1; })(), C = [0, 40], sc = 3.2, seg = (a, sgn) => { g.save(); g.translate(C[0], C[1]); g.rotate(a); g.scale(sc, sc);
        R.rect(sgn > 0 ? 0.6 : -8, -2.6, 7.4, 1.4, 'wood', 0.3); R.rect(sgn > 0 ? 0.4 : -8, -1.2, 7.6, 3, 'iron', 0.35); if (sgn > 0) R.rect(0.2, -1.6, 1.6, 3.8, 'iron', 0.3); g.restore(); };
      seg(0, -1); seg(sgB * bb, 1); R.circle(C[0], C[1] - 1.9 * sc, 1.4, 'steel', 1); R.circle(C[0], C[1] - 1.9 * sc, 0.5, 'ink', 0.3);
      R.text('a joint, enlarged: bent ' + (bb * 180 / PI).toFixed(1) + '° (allowed ' + maxDef + '°)', 0, 57, { size: 8.5 }); });
    // ---- what must hold
    m.touch('every length keeps its length (the hinges at a whole length apart)', mm => { const J = joints(mm.phase()); let e = 0; for (let i = 1; i < J.length; i++) e = Math.max(e, Math.abs(Math.hypot(J[i][0] - J[i - 1][0], J[i][1] - J[i - 1][1]) - Ls)); return e; }, 1e-4);
    m.touch('every hinge rides on the bed', mm => { const J = joints(mm.phase()); let e = 0; for (const p of J) e = Math.max(e, Math.abs(p[1] - bed(p[0]))); return e; }, 1e-3);
    const worst = (() => { let w = 0; for (let i = 0; i < 24; i++) w = Math.max(w, ...bends(joints(i / 24 * T))); return w; })();
    m.touch('no hinge is bent beyond what it allows', () => Math.max(0, worst - maxDef * PI / 180), 1e-9).why = 'The bed curves too sharply for these lengths: a hinge would have to bend ' + (worst * 180 / PI).toFixed(0) + '°. Use shorter lengths, freer hinges, or a shallower river.';
    m.rel('the string is hauled steadily', mm => mm.phase(), mm => { const t = mm.phase(); return Math.floor(t / T) * Ls + Ls * K.mod(t / T, 1); }, Ls / T, 1e-6);
    m.measure('Deepest bend over the crossing', () => (worst * 180 / PI).toFixed(1) + '°');
    m.setView(-98, -40, 98, 62);
    m.analysis = {
      input: { label: 'Hauled', unit: 'lengths', fn: mm => mm.phase() / T }, cycle: T,
      outputs: [{ label: 'Deepest bend now', unit: '°', fn: mm => Math.max(...bends(joints(mm.phase()))) * 180 / PI }],
      keys: ['travel'],
      extra: [{ label: 'Deepest bend over the crossing', unit: '°', reduce: 'value', fn: () => worst * 180 / PI, warn: v => v > maxDef ? 'Beyond the hinges’ limit.' : null }],
      notes: ['Shorter lengths follow a sharply curved bed with smaller bends at each hinge; the bend at a hinge is about the length ÷ the bed’s radius of curvature.']
    };
  };
  S[468].params = [
    { key: 'Ls', label: 'Pipe length between hinges', min: 6, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'maxDef', label: 'Hinges allow, each way', min: 8, max: 30, step: 1, value: 20, unit: '°' },
    { key: 'depth', label: 'River depth', min: 12, max: 30, step: 1, value: 20, unit: 'mm' }
  ];
  S[468].note = 'Brown shows a single joint in plan and elevation; here the whole crossing is shown in section, with the hinged string being hauled over the bed.';
})();
