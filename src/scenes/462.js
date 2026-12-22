/* No. 462: chain pump: discs on an endless chain draw water up a close-fitting pipe, each disc carrying the water above it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the upper wheel, to which the power is applied, and a lower wheel down in the water; the endless chain with its
     discs passes over both, its rising side up through the pipe (the "water-tight cylinder"), whose head opens into the trough on the
     left. The discs fit the pipe, so each carries up the water standing on it; at the head the water runs off into the trough. The
     upper wheel turns clockwise (the rising side is on the left); its arms take the discs, so the chain cannot slip. */
  S[462] = m => {
    const { n, pitch, bore } = m.params, Rw = n * pitch / TAU, xc = 0, yU = 40, yL = 40 - pitch * Math.round(80 / pitch), xP = xc - Rw, yHead = 18, yMouth = -30, wl = -20;
    const Ls = yU - yL, Lc = 2 * Ls + TAU * Rw;
    // a point on the chain at distance u along it, from the left-hand tangent point at the bottom, going up the left side
    const at = u => { u = K.mod(u, Lc); if (u < Ls) return { p: [xc - Rw, yL + u], a: PI / 2 };
      u -= Ls; if (u < PI * Rw) { const q = PI - u / Rw; return { p: [xc + Rw * Math.cos(q), yU + Rw * Math.sin(q)], a: q - PI / 2 }; }
      u -= PI * Rw; if (u < Ls) return { p: [xc + Rw, yU - u], a: -PI / 2 };
      u -= Ls; const q = -u / Rw; return { p: [xc + Rw * Math.cos(q), yL + Rw * Math.sin(q)], a: q - PI / 2 }; };
    const travel = t => t * pitch * 1.2;                                // the chain's travel
    m.baseSpeed = 1;
    const wheel = (y, label, fill) => { const b = m.kin(xc, y, 0, 3); b.label = label;
      m.draw(b, R => { R.circle(0, 0, Rw * 0.42, fill, 1.1); R.circle(0, 0, 1.6, 'paper', 1);
        for (let k = 0; k < n; k++) { const a = PI + Ls / Rw + PI / n + k * TAU / n; R.line(Rw * 0.42 * Math.cos(a), Rw * 0.42 * Math.sin(a), (Rw + 4) * Math.cos(a), (Rw + 4) * Math.sin(a), 2.2); R.line(Rw * 0.42 * Math.cos(a), Rw * 0.42 * Math.sin(a), (Rw + 4) * Math.cos(a), (Rw + 4) * Math.sin(a), 1, fill); } }); return b; };
    const up = wheel(yU, 'upper wheel (driven)', 'wood'), lo = wheel(yL, 'lower wheel', 'wood');
    // the wheel's arms lie midway between the discs (the straight runs are a whole number of pitches long)
    m.script(up, t => ({ x: xc, y: yU, a: -travel(t) / Rw })); m.script(lo, t => ({ x: xc, y: yL, a: -travel(t) / Rw }));
    m.drawUnder(R => { const g = R.g;
      // the water below, the pipe (full of water up to its head), the head and the trough
      g.fillStyle = R.colors.water; g.fillRect(-60, -56, 120, wl + 56); R.line(-60, wl, 60, wl, 0.7); R.ground(-60, -56, 60, -56);
      g.fillStyle = R.colors.water; g.fillRect(xP - bore / 2, yMouth, bore, yHead - yMouth);
      for (const s of [-1, 1]) { R.rect(xP + s * bore / 2 + (s < 0 ? -2 : 0), yMouth, 2, yHead - yMouth, 'wood', 1); }
      R.poly([[xP - bore / 2 - 2, yHead], [xP - bore / 2 - 14, yHead], [xP - bore / 2 - 14, yHead + 3], [xP - bore / 2 - 2, yHead + 3]], 'wood', 1);
      R.poly([[xP + bore / 2, yHead], [xP + bore / 2 + 2, yHead], [xP + bore / 2 + 2, yHead + 8], [xP + bore / 2, yHead + 8]], 'wood', 1); R.rect(xP - bore / 2 - 14, yHead + 6, 13.6, 2, 'wood', 1);   // the cover stops short, to let the discs up
      g.fillStyle = R.colors.water; g.fillRect(xP - bore / 2 - 30, yHead + 0.2, 28, 1.8);
      R.poly([[-60, yHead - 2], [xP - bore / 2 - 14, yHead - 2], [xP - bore / 2 - 14, yHead + 3], [-60, yHead + 3]], null, 0.6);
      R.rect(-60, yHead - 4, xP - bore / 2 - 14 + 60, 2, 'wood', 1); R.text('trough', -48, yHead + 6, { size: 9 });
      // the post carrying both wheels' shafts
      R.rect(xc - 1.5, -56, 3, yU + 58, 'wood', 1);
      const bk = [[-60, yHead - 4], [xP - bore / 2 - 14, yHead - 4], [xP - bore / 2 - 14, yHead - 8], [xP - bore / 2 - 26, -56], [-60, -56]]; R.poly(bk, 'paper', 1); R.hatchPoly(bk, 2.2); });
    m.drawOver(R => { const t = m.phase(), g = R.g, tr = travel(t);
      // the chain and its discs
      const pts = []; for (let i = 0; i <= 240; i++) pts.push(at(i / 240 * Lc).p); R.polyline(pts, 'ink', 1.4); g.save(); g.setLineDash([R.lw(2.5), R.lw(1.5)]); R.polyline(pts, 'steel', 0.8); g.restore();
      const N = Math.round(Lc / pitch);
      for (let k = 0; k < N; k++) { const c = at(tr + k * Lc / N); g.save(); g.translate(c.p[0], c.p[1]); g.rotate(c.a - PI / 2); R.rect(-bore / 2 + 0.1, -0.9, bore - 0.2, 1.8, 'iron', 1); g.restore(); }
      // the water running off at the head
      g.save(); g.strokeStyle = R.colors.water; g.lineWidth = R.lw(2.6); g.beginPath(); g.moveTo(xP - bore / 2, yHead + 2); g.lineTo(xP - bore / 2 - 13, yHead + 1.5); g.stroke(); g.restore();
      arrow(R, xP - bore / 2 - 18, yHead + 1, xP - bore / 2 - 28, yHead + 1); arrow(R, xP + bore / 2 + 4, -8, xP + bore / 2 + 4, 2);
      R.arrowArc(xc, yU, Rw + 7, PI * 0.8, PI * 0.45); });
    // ---- what must hold
    m.rel('the upper wheel turns clockwise, chain travel ÷ radius (its arms take the discs, no slip)', mm => travel(mm.phase()), up, -1 / Rw, 1e-6);
    m.rel('the lower wheel turns with it', up, lo, 1, 1e-6);
    m.touch('the discs come round at the wheel’s pitch: a whole number on the chain', () => { const N = Lc / pitch; return Math.abs(N - Math.round(N)); }, 1e-6);
    m.touch('the pipe’s mouth is under water and the rising side runs up its middle', () => Math.max(0, yMouth - wl + 2) + Math.abs(at(Ls / 2).p[0] - xP), 1e-9);
    const perTurn = n * pitch * bore;                                 // (section) water lifted per turn of the upper wheel
    m.measure('Lifted per turn (section)', () => perTurn.toFixed(0) + ' mm²');
    m.setView(-60, -58, 40, yU + Rw + 10);
    m.analysis = {
      input: { label: 'Upper wheel (clockwise)', unit: '°', fn: mm => travel(mm.phase()) / Rw * 180 / PI }, cycle: TAU * Rw / (pitch * 1.2),
      outputs: [{ label: 'Chain travel', unit: 'mm', fn: mm => travel(mm.phase()) }],
      keys: ['ratio'],
      extra: [{ label: 'Water lifted per turn (section)', unit: 'mm²', reduce: 'value', fn: () => perTurn }, { label: 'Lift, water to the head', unit: 'mm', reduce: 'value', fn: () => yHead - wl }],
      notes: ['Each turn of the upper wheel draws n discs up through the pipe, so it lifts n × pitch of the pipe’s full bore; the leakage past the discs grows with the lift.']
    };
  };
  S[462].params = [
    { key: 'n', label: 'Arms on each wheel', min: 6, max: 12, step: 1, value: 8, unit: '' },
    { key: 'pitch', label: 'Disc spacing', min: 6, max: 10, step: 0.5, value: 8, unit: 'mm' },
    { key: 'bore', label: 'Pipe bore (disc diameter)', min: 5, max: 9, step: 0.5, value: 7, unit: 'mm' }
  ];
  S[462].feasible = p => p.bore >= p.pitch * 1.2 ? 'The discs would be wider than their spacing allows round the wheels.' : null;
})();
