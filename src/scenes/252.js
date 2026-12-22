/* No. 252: two rollers moved equally to and fro in one slot by a piece with oblique slotted arms moving up and down. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's arrangement: the fixed fork with the straight slot C; the rollers A and B, whose pins pass through C and through the
     slots of the two arms of the piece D; the arms lean inward toward the top, so as D rises the slots carry the pins apart and as it
     falls they bring them together, both alike. Brown draws D at the bottom of its stroke, the pins at the tops of the slots. Each pin lies where its arm's slot crosses C: x = x0 ± (D's rise) × tan(lean). */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), lean = P.lean * PI / 180, k = Math.tan(lean), x0 = 6.75, Rr = P.Rr, rp = 1.5, sh = 1.6;
    const yb = -32, armW = 3.4, zLo = 0, zHi = P.stroke + zLo, w = o.w ?? 0.8;
    const z = t => (zLo + zHi) / 2 - (zHi - zLo) / 2 * Math.cos(w * t);                // D's rise
    const xA = t => -x0 - k * z(t), xB = t => x0 + k * z(t);
    // a slot centre line on the frame (frame at rest): through the pin's rest place (±x0, 0), leaning in toward the top
    const slotLine = s => [[s * (x0 + k * (-yb - 4)), yb + 4], [s * x0, 0]];
    m.baseSpeed = 1;
    const frame = m.kin(0, 0, 0, 1); frame.label = 'D';
    m.draw(frame, R => { const g = R.g;
      R.rect(-x0 - k * (-yb) - 6.5, yb - 4.5, 2 * (x0 + k * (-yb)) + 13, 4.5, 'iron', 1.1);
      for (const s of [-1, 1]) { const [a, b] = slotLine(s), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        g.save(); g.translate(a[0], a[1]); g.rotate(ang);
        // the arm stands on the bar with its whole foot and is rounded about the pin's highest place; the slot has round ends
        const foot = v => [(-4 - v * Math.cos(ang)) / Math.sin(ang), v];
        R.poly([foot(armW), foot(-armW)].concat(K.arcPts(L, 0, armW, -PI / 2, PI / 2, 16)), 'iron', 1.1);
        R.poly(K.arcPts(L, 0, rp + 0.15, -PI / 2, PI / 2, 12).concat(K.arcPts(0, 0, rp + 0.15, PI / 2, 3 * PI / 2, 12)), 'paper', 1); g.restore(); }
      R.rect(-3, yb - 6.5, 6, 6.5, 'iron', 1.2); R.text('D', 0, yb - 3.4, { size: 11 }); R.rect(-1, yb - 30, 2, 23.5, 'steel', 1); });
    m.script(frame, t => ({ x: 0, y: z(t), a: 0 }));
    m.drawUnder(R => { // the fork with the slot C, fast to the frame of the machine at the left
      const L = -27, Rt = 30; R.poly([[L - 6, -10], [L - 2, -6], [L + 2, -sh - 2.6], [Rt, -sh - 2.6], [Rt, -sh], [L + sh, -sh]].concat(K.arcPts(L + sh, 0, sh, -PI / 2, -3 * PI / 2, 10), [[Rt, sh], [Rt, sh + 2.6], [L + 2, sh + 2.6], [L - 2, 6], [L - 6, 10]]), 'iron', 1.1);
      R.hatchRect(L - 9, -10, 3, 20, 1.2); R.text('C', L + 6, 0, { size: 11 });
      R.rect(-2.2, yb - 15, 1.2, 5, 'iron', 1); R.rect(1, yb - 15, 1.2, 5, 'iron', 1);
    });
    const roller = (fx, label) => { const p = m.kin(0, 0, 0, 3); p.label = label; m.draw(p, R => { R.circle(0, 0, Rr, 'brass', 1.1); R.circle(0, 0, Rr * 0.72, null, 0.6); R.circle(0, 0, rp, 'steel', 1); R.hatchPoly(window.MechKit.circlePts(rp, 18), 0.6); R.circle(0, 0, rp, null, 1); });
      m.script(p, t => ({ x: fx(t), y: 0, a: 0 })); return p; };
    const rA = roller(xA, 'A'), rB = roller(xB, 'B');
    m.drawOver(R => { const t = m.phase(), y = (Rr + rp) / 2 + 0.1, size = Rr < 4.5 ? 8 : 10; R.text('A', xA(t), y, { size }); R.text('B', xB(t), y, { size }); }); // on the rollers, as Brown letters them
    // checks
    const lineDist = (p, a, b) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    const inArm = (t, s, x) => { const [a, b] = slotLine(s), zz = z(t), A = [a[0], a[1] + zz], B = [b[0], b[1] + zz], u = ((x - A[0]) * (B[0] - A[0]) + (0 - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2);
      return lineDist([x, 0], A, B) + Math.max(0, -u, u - 1); };
    m.touch('each pin lies in its arm’s slot (and within it)', mm => { const t = mm.phase(); return inArm(t, -1, xA(t)) + inArm(t, 1, xB(t)); }, 1e-9);
    m.touch('both pins lie in the slot C', () => Math.abs(rA.body.getPosition().y) + Math.abs(rB.body.getPosition().y), 1e-9);
    m.rel('A and B move equally, opposite ways', mm => xA(mm.phase()), mm => xB(mm.phase()), -1, 0.001);
    m.rel('B moves tan(lean) as far as D rises (apart as D rises)', mm => z(mm.phase()), mm => xB(mm.phase()), k, 0.001);
    m.touch('the rollers never run into each other', mm => { const t = mm.phase(); return Math.max(0, 2 * Rr + 0.2 - (xB(t) - xA(t))); }, 1e-9);
    m.measure('Rollers', () => 'apart ' + (xB(m.phase()) - xA(m.phase())).toFixed(1) + ' mm (centres)');
    m.analysis = { notes: ['Efficiency allowed for: each pin slides in its oblique slot, μ ≈ 0.1: η = tan β / tan(β + φ) with β the arms’ lean. Both rollers are moved at once: each figure is for that roller taking the whole of D’s push; with both loaded it is shared between them.'], input: { label: 'D, rise', unit: 'mm', fn: mm => z(mm.phase()) }, eff: k / Math.tan(lean + Math.atan(0.1)), outputs: [{ label: 'B, to the right', unit: 'mm', fn: mm => xB(mm.phase()) }, { label: 'A, to the right', unit: 'mm', fn: mm => xA(mm.phase()) }], keys: ['travel', 'ratio'] };
    m.setView(...(o.view || [-36, yb - 17, 30, Math.max(12, zHi + 5)]));
  };
  S[252] = fn();
  S[252].params = [
    { key: 'lean', label: 'Lean of the arms (from upright)', min: 8, max: 40, step: 0.5, value: 19.8, unit: '°' },
    { key: 'Rr', label: 'Roller radius', min: 4, max: 6.5, step: 0.1, value: 6.2, unit: 'mm' },
    { key: 'stroke', label: 'Stroke of D', min: 2, max: 12, step: 0.25, value: 9, unit: 'mm' }
  ];
  S[252].feasible = p => 2 * p.Rr + 0.2 > 2 * 6.75 ? 'The rollers would run into each other at the bottom of D’s stroke.' : null;
})();
