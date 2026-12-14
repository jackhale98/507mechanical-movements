/* No. 386: folding library ladder: the rounds are pivoted to the two side-pieces, which close together into one round pole with the rounds shut up inside. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  /* Brown's figure shows the ladder open, partly open and closed. The rounds are pivoted at their ends to the side-pieces (on the
     pieces' inner faces), all the same length and spacing, so the two pieces and any two rounds form a parallelogram: the free piece
     swings round on a circular path, keeping upright, and the rounds stay parallel. When the rounds lie along the pieces, the inner
     faces meet; each piece is grooved down its inner face, and the rounds (a little shorter than their spacing, so they lie end to
     end) shut into the grooves, the two half-round pieces making a round pole. Here the left piece stands; the right one is folded
     up against it and opened again. */
  S[386] = m => {
    const { d, w } = m.params, n = Math.round(m.params.n), L = d - 0.6, Tc = 9, y0 = -((n - 1) * d) / 2, Hp = (n - 1) * d + 2 * d * 0.75, yb = y0 - 0.75 * d;
    m.baseSpeed = 1;
    const al = t => { const u = mod(t, Tc); return PI / 2 * (smooth((u - 0.6) / 3) - smooth((u - 5.1) / 3)); };
    const off = t => [L * Math.cos(al(t)), L * Math.sin(al(t))];
    const left = m.kin(0, 0, 0, 2); left.label = 'standing side-piece';
    const right = m.kin(L, 0, 0, 2); right.label = 'folding side-piece';
    const piece = (R, s) => { R.rect(s < 0 ? -w : 0, yb, w, Hp, 'wood', 1.2); const g = R.g; g.save(); g.setLineDash([R.lw(3), R.lw(2.5)]); R.line(s < 0 ? -0.8 : 0.8, yb, s < 0 ? -0.8 : 0.8, yb + Hp, 0.6); g.restore();
      for (let k = 0; k < n; k++) R.circle(0, y0 + k * d, 0.7, 'steel', 0.8); };
    m.draw(left, R => piece(R, -1)); m.draw(right, R => piece(R, 1));
    m.script(right, t => { const o = off(t); return { x: o[0], y: o[1], a: 0 }; });
    m.drawUnder(R => { R.ground(-14, yb - 0.2, 4, yb - 0.2); });
    const rounds = R => { const t = m.phase(), a = al(t); for (let k = 0; k < n; k++) { const y = y0 + k * d, g = R.g; g.save(); g.translate(0, y); g.rotate(a); R.rect(0, -0.8, L, 1.6, 'wood', 1); g.restore(); } };
    m.drawUnder(rounds);
    m.drawOver(R => { const t = m.phase(), a = al(t), g = R.g; if (a > 1.2) { g.save(); g.globalAlpha = smooth((a - 1.2) / 0.3); g.setLineDash([R.lw(2), R.lw(2)]); for (let k = 0; k < n; k++) { const y = y0 + k * d; g.save(); g.translate(0, y); g.rotate(a); R.rect(0, -0.8, L, 1.6, null, 0.6); g.restore(); } g.restore(); }
      R.text(a < 0.05 ? 'open' : a > PI / 2 - 0.05 ? 'closed: one round pole, the rounds inside' : 'folding', 6, yb - 4.5, { size: 10 }); });
    // ---- what must hold
    m.touch('every round keeps its length between its two pivots (all stay parallel)', mm => { const o = off(mm.phase()); return Math.abs(Math.hypot(o[0], o[1]) - L) + Math.abs(right.body.getAngle()); }, 1e-9);
    m.touch('the side-pieces never overlap (their inner faces at most meet)', mm => Math.max(0, -off(mm.phase())[0] - 1e-12), 1e-9);
    m.touch('closed, the faces meet and the rounds lie end to end in the grooves (each shorter than the spacing)', mm => { const a = al(mm.phase()); return Math.max(0, L - d) + (a > PI / 2 - 1e-6 ? Math.abs(off(mm.phase())[0]) : 0); }, 1e-9);
    m.rel('folding, the free piece rises L cos(alpha) per radian', mm => al(mm.phase()), mm => off(mm.phase())[1], L, 0.02, mm => { const a = al(mm.phase()); return a < 0.15 && a > 1e-3 && mod(mm.phase(), Tc) < 4; });
    m.measure('Width between the side-pieces', () => off(m.phase())[0].toFixed(1) + ' mm');
    m.analysis = { cycle: Tc, input: { label: 'Rounds from level', unit: '°', fn: mm => al(mm.phase()) * 180 / PI },
      force: false, // no force block: the ladder is opened by hand and the opening carries no load
      outputs: [{ label: 'Free side-piece', kind: 'path', unit: 'mm', x: mm => off(mm.phase())[0], y: mm => off(mm.phase())[1], origin: [0, 0], originLabel: 'x, y in mm from the standing piece’s pivots' },
        { label: 'Width between the pieces', unit: 'mm', fn: mm => off(mm.phase())[0] }], keys: ['travel'] };
    m.setView(-16, yb - 8, 22, yb + Hp + d + 2);
  };
  S[386].params = [
    { key: 'd', label: 'Spacing of the rounds', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'w', label: 'Side-piece width', min: 2, max: 5, step: 0.25, value: 3.5, unit: 'mm' },
    { key: 'n', label: 'Number of rounds', min: 3, max: 6, step: 1, value: 5, unit: '' }
  ];
  S[386].note = 'The rounds are made a little shorter than their spacing so that, folded, they lie end to end in the grooves; the pivots are on the pieces’ inner faces so the faces meet when it is closed.';
})();
