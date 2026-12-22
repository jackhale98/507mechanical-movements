/* No. 393: polishing lenses and spherical bodies: a cup of polishing stuff, on a ball-and-socket joint at the end of a bent arm on a turning upright shaft, set off the axis, so it goes round the body and turns slowly on its own axis as well. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the upright shaft (above), the bent piece of metal on it, the ball-and-socket joint and the cup bearing on the
     domed body below, the body fixed on the bench with its axis on the shaft's. The cup is set off the axis, so as the shaft turns
     it travels round the dome; the friction of the dome makes it also turn on its own axis in the joint, so the same parts of the
     cup do not keep meeting the same parts of the glass. Elevation (as Brown) and a plan of the dome (right) with the path traced by
     one point of the cup's rim. The cup's own turning is set by friction, not by the mechanism: it is taken as a small, steady
     share of the shaft's (a setting). */
  S[393] = m => {
    const { Rs, al, spin } = m.params, a = al * PI / 180, Cs = [0, -Rs * 0.15], bt = 32 * PI / 180, hs = 2.2, hj = 6, yH = Rs * 0.85 + 14;
    const dir = th => [Math.sin(a) * Math.cos(th), Math.cos(a), Math.sin(a) * Math.sin(th)];       // the cup's axis (3D: x right, y up, z toward us)
    const Q = th => { const d = dir(th); return [Cs[0] + Rs * d[0], Cs[1] + Rs * d[1], Rs * d[2]]; };
    const J = th => { const d = dir(th); return [Cs[0] + (Rs + hj) * d[0], Cs[1] + (Rs + hj) * d[1], (Rs + hj) * d[2]]; };
    const th = t => t, psiC = t => spin * t;                                                        // shaft; cup's own turn (in space)
    // the cup is a shell fitting the dome, its rim bt from its axis; rim point at its own angle w, on the sphere of radius r (the glass, or the cup's outside)
    const rim = (t, w, r = Rs) => { const d = dir(th(t)), u1 = [Math.cos(a) * Math.cos(th(t)), -Math.sin(a), Math.cos(a) * Math.sin(th(t))], u2 = [-Math.sin(th(t)), 0, Math.cos(th(t))], c = Math.sin(bt) * Math.cos(w), s = Math.sin(bt) * Math.sin(w), k = Math.cos(bt);
      return [Cs[0] + r * (k * d[0] + c * u1[0] + s * u2[0]), Cs[1] + r * (k * d[1] + c * u1[1] + s * u2[1]), r * (k * d[2] + c * u1[2] + s * u2[2])]; };
    m.baseSpeed = 0.9;
    const Rp = Rs * 0.55, xP = Rs + 14 + Rp, yP = yH * 0.45;                                                // the plan's centre
    const capPts = (() => { const b = Math.asin(-Cs[1] / Rs) * 0, y0 = 0, x0 = Math.sqrt(Rs * Rs - Cs[1] * Cs[1]); const pts = []; for (let i = 0; i <= 60; i++) { const x = -x0 + 2 * x0 * i / 60; pts.push([x, Cs[1] + Math.sqrt(Rs * Rs - x * x)]); } return pts; })();
    const drawDome = R => { R.poly(capPts, 'water', 1.2); R.g.save(); R.g.globalAlpha = 0.25; R.polyline(K.arcPts(Cs[0], Cs[1], Rs * 0.8, PI * 0.62, PI * 0.8, 10), 'paper', 1.5); R.g.restore(); };
    // the cup as seen from the side: bounded above by its own round outline, below by the part of its rim that is toward us
    const drawCup = (R, t) => { const T = th(t), d = dir(T), Ro = Rs + hs, f0 = Math.atan2(d[1], d[0]), df = Math.acos(Math.cos(bt) / Math.hypot(d[0], d[1])), N = 72, z = i => rim(t, i / N * TAU, Ro)[2];
      let i0 = 0; for (let i = 0; i < N; i++) if (z(i) >= 0 && z(i + N - 1) < 0) i0 = i;
      const lip = []; for (let i = i0; i < i0 + N && z(i) >= 0; i++) { const p = rim(t, i / N * TAU, Ro); lip.push([p[0], p[1]]); }
      const arc = K.arcPts(Cs[0], Cs[1], Ro, f0 - df, f0 + df, 24), e = arc[arc.length - 1], l = lip.length - 1; if (Math.hypot(lip[0][0] - e[0], lip[0][1] - e[1]) > Math.hypot(lip[l][0] - e[0], lip[l][1] - e[1])) lip.reverse();
      R.poly(arc.concat(lip), 'brass', 1.2); const mk = rim(t, psiC(t) - T, Ro); if (mk[2] > 0) R.circle(mk[0], mk[1], 0.8, 'accent', 0.5); };
    const drawJoint = (R, T) => { const j = J(T), d = dir(T), q = [Cs[0] + Rs * d[0], Cs[1] + Rs * d[1]]; R.line(q[0], q[1], j[0], j[1], 7, 'ink'); R.line(q[0], q[1], j[0], j[1], 5, 'iron'); R.circle(j[0], j[1], 2, 'steel', 1); };
    m.drawUnder(R => { const xs = Math.sqrt(Rs * Rs - Cs[1] * Cs[1]); R.rect(-xs - 10, -4, 2 * xs + 20, 4, 'wood', 1.2); R.rect(-1.5, yH, 3, 14, 'steel', 1); R.rect(-5, yH + 10, 10, 6, 'iron', 1.1);
      // the plan of the dome, the cup's place and a rim point's path so far
      R.circle(xP, yP, Rp, 'water', 1); R.circle(xP, yP, 0.8, 'ink', 0.5); R.text('plan, from above', xP, yP - Rp - 3.5, { size: 8.5 }); });
    m.drawOver(R => { const t = m.phase(), T = th(t), j = J(T), front = Math.sin(T) >= 0;
      // shaft, hub, the bent arm: across at the hub's height to over the joint, then down to it
      R.rect(-1.5, yH - 3, 3, 3, 'steel', 1); const ax = (Rs + hj) * Math.sin(a) * Math.cos(T); R.line(0, yH - 1.5, ax, yH - 1.5, 2.2); R.line(ax, yH - 1.5, j[0], j[1], 2.2);
      if (!front) drawJoint(R, T); drawDome(R); drawCup(R, t); if (front) drawJoint(R, T);
      // plan: the cup's circle and the path of the marked rim point
      const sc = Rp / (Rs * Math.sin(Math.min(PI / 2, a + bt + 0.1))), pl = (p) => [xP + (p[0] - Cs[0]) * sc, yP - p[2] * sc];
      const pts = []; for (let i = 0; i <= 200; i++) { const u = t - 4 * TAU + 4 * TAU * i / 200; if (u < 0) continue; const p = rim(u, psiC(u) - th(u)); pts.push(pl(p)); } R.polyline(pts, 'accent', 0.7);
      const cq = pl(Q(T)), mk = pl(rim(t, psiC(t) - T)), ring = []; for (let i = 0; i < 24; i++) ring.push(pl(rim(t, i / 24 * TAU))); R.poly(ring, 'brass', 0.9); R.circle(mk[0], mk[1], 0.7, 'accent', 0.5); R.line(xP, yP, cq[0], cq[1], 0.5, 'faint'); });
    // ---- what must hold
    m.touch('the cup bears on the sphere (its centre on the surface)', mm => { const q = Q(th(mm.phase())); return Math.hypot(q[0] - Cs[0], q[1] - Cs[1], q[2]) - Rs; }, 1e-9);
    m.touch('the cup fits the dome: its rim lies on the sphere all round, and clear of the bench', mm => { let e = 0; for (let i = 0; i < 12; i++) { const p = rim(mm.phase(), i / 12 * TAU); e = Math.max(e, Math.abs(Math.hypot(p[0] - Cs[0], p[1] - Cs[1], p[2]) - Rs), 2 - p[1]); } return e; }, 1e-9);
    m.touch('the joint lies on the cup’s axis, square to the surface', mm => { const T = th(mm.phase()), q = Q(T), j = J(T), d = dir(T), v = [j[0] - q[0], j[1] - q[1], j[2] - q[2]]; return Math.hypot(v[1] * d[2] - v[2] * d[1], v[2] * d[0] - v[0] * d[2], v[0] * d[1] - v[1] * d[0]); }, 1e-9);
    m.rel('the cup goes round the axis once for each turn of the shaft', mm => th(mm.phase()), mm => th(mm.phase()), 1, 1e-9);
    m.measure('Cup turns on its own axis', () => spin.toFixed(2) + ' turn per turn of the shaft (by friction)');
    m.setView(-Rs - 12, -6, xP + Rp + 5, yH + 18);
    m.analysis = {
      input: { label: 'Shaft', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Marked point of the cup (plan)', kind: 'path', unit: 'mm', x: mm => rim(mm.phase(), psiC(mm.phase()) - th(mm.phase()))[0], y: mm => -rim(mm.phase(), psiC(mm.phase()) - th(mm.phase()))[2], origin: [0, 0], originLabel: 'x, y in mm in plan from the axis' }],
      keys: ['travel'],
      notes: ['If the cup’s own turning were a whole number of turns per turn of the shaft, each part of it would come back to the same place on the glass every turn; friction makes it creep instead, which spreads the wear.']
    };
  };
  S[393].params = [
    { key: 'Rs', label: 'Radius of the surface', min: 20, max: 36, step: 1, value: 28, unit: 'mm' },
    { key: 'al', label: 'Cup set off the axis', min: 8, max: 30, step: 1, value: 18, unit: '°' },
    { key: 'spin', label: 'Cup’s own turn per turn of the shaft', min: 0.05, max: 0.6, step: 0.01, value: 0.23, unit: '' }
  ];
  S[393].note = 'The cup’s turning on its own axis is caused by friction on the glass; its rate is not fixed by the mechanism and is shown as a steady share of the shaft’s turn.';
})();
