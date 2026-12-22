/* No. 367: parallel ruler whose opening is read on a scale: the outer edge of a brass arc, fixed to the lower blade, crosses a scale on the upper blade's lower edge. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, smooth } = K;
  /* Brown's figure: two blades joined by two equal links (a parallelogram, so the upper blade stays parallel to the lower as it
     opens, moving along as it rises); a brass arc riveted to the lower blade curves up under the upper blade, whose lower edge
     carries an ivory scale. Where the arc's outer edge crosses that edge depends on the opening alone, so the scale is graduated by
     working that crossing out for each opening (here every millimetre), and the ruler reads its own width. Blades 8 wide; the
     pivots lie on the blades' middle lines, so the width between them is l sin(theta) - 8. */
  S[367] = m => {
    const { l, rho } = m.params, hb = 8, L1 = [-24, -8], L2 = [16, -8], wa = 1.2, ro = rho + wa / 2, xa = 11.8 - Math.sqrt(l * l - hb * hb), C = [xa - rho, -8];   // the arc's rivet, so placed that the scale lies between the links
    const Wmax = Math.min(l - hb - 0.6, 0.97 * rho - 6.5), Wmin = 0.4, Tc = 9;   // open as far as the arc reaches
    m.baseSpeed = 1;
    const W = t => Wmin + (Wmax - Wmin) * (0.5 - 0.5 * Math.cos(TAU * t / Tc));
    const th = w => PI - Math.asin((w + hb) / l);                                 // the links lean back (Brown: upper blade to the left)
    const xCross = w => { const yE = -4 + w; return C[0] + Math.sqrt(ro * ro - (yE - C[1]) * (yE - C[1])); };
    const Xread = w => xCross(w) - l * Math.cos(th(w));                            // in the upper blade's own frame
    const phMax = Math.asin(Math.min(1, (-4 + Wmax + 2.5 - C[1]) / rho));
    const ticks = []; for (let k = 0; k <= Math.floor(Wmax); k++) ticks.push([k, Xread(k)]);
    const readBack = X => { let lo = 0, hi = Wmax + 0.6; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (Xread(mid) > X) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const lower = m.kin(0, 0, 0, 1); lower.label = 'lower blade';
    m.draw(lower, R => { R.rect(-40, -12, 80, hb, 'wood', 1.2); });
    const upper = m.kin(0, 0, 0, 2); upper.label = 'upper blade';
    const lk = [L1, L2].map((P, i) => { const b = m.kin(P[0], P[1], 0, 3); b.label = 'link ' + (i + 1);
      m.draw(b, R => { const pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16, wv = 1.1 + 0.45 * Math.sin(u * PI * 4); pts.push([u * l, wv]); } for (let k = 16; k >= 0; k--) { const u = k / 16, wv = 1.1 + 0.45 * Math.sin(u * PI * 4); pts.push([u * l, -wv]); }
        R.poly(pts, 'brass', 1); R.circle(0, 0, 1.8, 'brass', 1); R.circle(l, 0, 1.8, 'brass', 1); R.circle(0, 0, 0.6, 'paper', 0.8); R.circle(l, 0, 0.6, 'paper', 0.8); });
      m.script(b, t => ({ x: P[0], y: P[1], a: th(W(t)) })); return b; });
    m.script(upper, t => { const a = th(W(t)); return { x: l * Math.cos(a), y: l * Math.sin(a), a: 0 }; });
    m.draw(upper, R => { R.rect(-40, -12, 80, hb, 'wood', 1.2);
      R.rect(Math.min(...ticks.map(q => q[1])) - 2, -12, Math.max(...ticks.map(q => q[1])) - Math.min(...ticks.map(q => q[1])) + 4, 2.4, 'paper', 0.9);
      for (const [k, X] of ticks) { R.line(X, -12, X, -12 + (k % 5 ? 1.4 : 2.2), 0.7); if (k % 2 === 0) R.text(String(k), X, -8.4, { size: 8, italic: false }); } });
    // the brass arc, riveted to the lower blade
    const arc = K.arcPts(C[0], C[1], rho, 0, phMax, 40);
    m.drawOver(R => { const g = R.g; g.save(); R.polyline(arc, 'ink', wa * 2.2 + 1); R.polyline(arc, 'brass', wa * 2.2); g.restore();
      R.circle(xa, -8, 1.2, 'brass', 1); R.circle(xa, -8, 0.4, 'ink', 0.4);
      const w = W(m.phase()), yE = -4 + w, xc = xCross(w); R.line(xc, yE - 1.5, xc, yE + 0.2, 1.2, 'accent');
      R.text('width ' + w.toFixed(1) + ' mm', 30, l - 3, { size: 10 }); });
    // ---- what must hold
    const width = () =>  // the upper blade's lower edge less the lower blade's top
      (upper.body.getPosition().y - 12) - (-4);
    m.touch('the scale reads the true width between the blades', mm => { const w = width(), X = xCross(w) - upper.body.getPosition().x; return readBack(X) - w; }, 1e-6);
    m.touch('the upper blade stays parallel to the lower one', () => Math.abs(upper.body.getAngle()), 1e-12);
    m.touch('both links keep their length between the blades’ pivots', () => { let e = 0; for (const [P, b] of [[L1, lk[0]], [L2, lk[1]]]) { const a = b.body.getAngle(), U = [P[0] + l * Math.cos(a), P[1] + l * Math.sin(a)], u = upper.body.getPosition();
      e = Math.max(e, Math.hypot(U[0] - (P[0] + u.x), U[1] - (P[1] + u.y))); } return e; }, 1e-9);
    m.touch('the scale lies clear of the links, so its figures can be read', () => { const u = upper.body.getPosition(); let g = 1e9;
      for (const b of lk) { const p = b.body.getPosition(), a = b.body.getAngle(), s = (u.y - 9.5 - p.y) / Math.sin(a); if (s > 0 && s < l) { const x = p.x + s * Math.cos(a) - u.x; for (const [, X] of ticks) g = Math.min(g, Math.abs(X - x)); } } return Math.max(0, 1.8 - g); }, 1e-6);
    m.touch('the blades never overlap', () => Math.max(0, -width()), 1e-9);
    m.rel('the width is l sin(theta) - 8: it grows l per unit of sin(theta) (opening)', () => Math.sin(lk[0].body.getAngle()), () => width(), l, 1e-6, mm => Math.sin(TAU * mm.phase() / Tc) > 0.05);
    m.measure('Width between the blades', () => width().toFixed(2) + ' mm');
    m.analysis = { cycle: Tc, input: { label: 'Links (from the lower blade)', unit: '°', fn: () => lk[0].body.getAngle() * 180 / PI },
      force: false, // no force block: a drawing instrument: the blades are set by hand and carry no load
      outputs: [{ label: 'Width between the blades', unit: 'mm', fn: () => width() },
        { label: 'Upper blade (a pivot)', kind: 'path', unit: 'mm', x: () => upper.body.getPosition().x, y: () => upper.body.getPosition().y, origin: [0, 0], originLabel: 'x, y in mm from the closed position’s middle' }],
      keys: ['travel'], notes: ['The scale is not evenly divided: the divisions follow from the links’ length, the arc’s radius and where it is riveted.'].concat(Wmax < l - hb - 0.7 ? ['The links would open wider, but this arc reaches the upper blade only to a width of ' + Wmax.toFixed(1) + ' mm.'] : []) };
    m.setView(-43 - Math.sqrt(l * l - hb * hb), -16, 43, l + 1);
  };
  S[367].params = [
    { key: 'l', label: 'Links, pivot to pivot', min: 14, max: 24, step: 0.5, value: 18, unit: 'mm' },
    { key: 'rho', label: 'Radius of the brass arc', min: 20, max: 40, step: 1, value: 26, unit: 'mm' }
  ];
  S[367].note = 'Brown does not say where the arc is fixed; it is taken as riveted to the lower blade between the links, where the right-hand link doesn’t cover the scale, and the scale is divided to suit (the divisions are not equal).';
})();
