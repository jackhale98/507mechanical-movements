/* No. 385: a Russian door-closer: a weighted toggle between a pin on the door and a pin on the frame; opening the door brings the pins together and lifts the weight, which shuts it again. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: two links jointed at the top, a weight hung from the joint; the lower end of each link has an eye on an upright
     pin, one pin in a socket on the door, the other on the frame. In plan the door turns on its hinge; its pin is a from the hinge,
     the frame's pin f from it on the other side, so their distance is s = sqrt(a^2 + f^2 + 2af cos(theta)): greatest when the door is
     shut. The toggle stands in the upright plane through the two pins, its joint h = sqrt(l^2 - s^2/4) above them. Opening the door
     brings the pins together and lifts the weight; let go, the weight sinks, spreading the pins and shutting the door. A plan of the
     door and pins is added under Brown's view. */
  S[385] = m => {
    const { l, a, f } = m.params, Tc = 9, thM = 80 * PI / 180;
    m.baseSpeed = 1;
    const th = t => { const u = mod(t, Tc); return thM * (smooth(u / 2.6) - smooth((u - 4) / 3.4)); };
    const span = q => Math.sqrt(a * a + f * f + 2 * a * f * Math.cos(q)), ht = q => Math.sqrt(l * l - span(q) * span(q) / 4);
    const sc = 0.7, H = [2, -36];
    m.drawOver(R => {
      const t = m.phase(), q = th(t), s = span(q), h = ht(q), A = [0, h], D = [s / 2, 0], F = [-s / 2, 0];
      // the toggle in its own upright plane
      for (const P of [D, F]) { R.rect(P[0] - 0.7, P[1] - 9, 1.4, 9, 'steel', 1); }
      R.line(D[0], D[1], A[0], A[1], 2.6); R.line(F[0], F[1], A[0], A[1], 2.6);
      for (const P of [D, F]) R.circle(P[0], P[1], 1.8, 'iron', 1.1); R.circle(A[0], A[1], 2.2, 'iron', 1.1);
      R.line(A[0], A[1] - 2.2, A[0], A[1] - 5, 1); R.poly([[0, h - 5], [2.2, h - 7.5], [3.4, h - 12], [0, h - 14.5], [-3.4, h - 12], [-2.2, h - 7.5]], 'iron', 1.1);
      R.text('door’s pin', D[0], -11.5, { size: 9 }); R.text('frame’s pin', F[0], -11.5, { size: 9 });
      // plan: the wall, the door on its hinge, the two pins and the line of the toggle between them
      const Dp = [H[0] + sc * a * Math.cos(q), H[1] + sc * a * Math.sin(q)], Fp = [H[0] - sc * f, H[1]];
      R.rect(H[0] - sc * (f + 10), H[1] - 4, sc * (f + 10) - 1, 2.5, 'wood', 1); R.hatchRect(H[0] - sc * (f + 10), H[1] - 4, sc * (f + 10) - 1, 2.5, 1.3);
      const g = R.g; g.save(); g.translate(H[0], H[1]); g.rotate(q); R.rect(0, -2.5, sc * (a + 12), 2, 'wood', 1.1); g.restore(); R.circle(H[0], H[1], 1.2, 'steel', 1);
      R.line(Dp[0], Dp[1], Fp[0], Fp[1], 1.2, 'accent'); R.circle(Dp[0], Dp[1], 0.9, 'steel', 0.8); R.circle(Fp[0], Fp[1], 0.9, 'steel', 0.8);
      g.save(); g.setLineDash([R.lw(3), R.lw(2.5)]); R.polyline(K.arcPts(H[0], H[1], sc * (a + 12), 0, thM, 20), 'faint', 0.6); g.restore();
      R.text('plan', H[0] + 22, H[1] - 3, { size: 9 });
      R.text(mod(t, Tc) < 4 ? 'opening: the pins close up, the weight rises' : 'let go: the weight sinks and shuts the door', 0, 22, { size: 10 });
    });
    // ---- what must hold
    m.touch('the links keep their length (joint l from each pin)', mm => { const q = th(mm.phase()); return Math.hypot(span(q) / 2, ht(q)) - l; }, 1e-9);
    m.touch('the pins’ distance in the toggle’s plane is their distance in plan', mm => { const q = th(mm.phase()), Dp = [a * Math.cos(q), a * Math.sin(q)], Fp = [-f, 0]; return Math.hypot(Dp[0] - Fp[0], Dp[1] - Fp[1]) - span(q); }, 1e-9);
    m.touch('the weight rises as the door opens and sinks as it shuts', mm => { const t = mm.phase(), q0 = th(t), q1 = th(t + 0.01); return Math.abs(q1 - q0) < 1e-6 ? 0 : Math.max(0, -(q1 - q0) * (ht(q1) - ht(q0))); }, 1e-12);
    const mom = q => a * f * Math.sin(q) / (4 * ht(q));            // d h / d theta: the closing moment per unit weight
    m.measure('Closing moment ÷ weight', () => mom(th(m.phase())).toFixed(2) + ' mm');
    m.analysis = { cycle: Tc, input: { label: 'Door open', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Weight raised', unit: 'mm', fn: mm => ht(th(mm.phase())) - ht(0) }], keys: ['travel', 'ratio'],
      extra: [{ label: 'Closing moment ÷ weight, at the widest opening', unit: 'mm', reduce: 'value', fn: () => mom(thM) }],
      notes: ['The closing moment, W·dh/dθ = W·a·f·sinθ/(4h), is greatest with the door well open and dies away as it shuts, so the door closes without slamming but may not latch.'] };
    m.setView(-26, -46, 30, 25);
  };
  S[385].params = [
    { key: 'l', label: 'Each link', min: 12, max: 22, step: 0.5, value: 14, unit: 'mm' },
    { key: 'a', label: 'Door’s pin from the hinge', min: 6, max: 16, step: 0.5, value: 14, unit: 'mm' },
    { key: 'f', label: 'Frame’s pin from the hinge', min: 6, max: 16, step: 0.5, value: 12, unit: 'mm' }
  ];
  S[385].feasible = p => p.a + p.f >= 2 * p.l - 0.5 ? 'The links are too short to reach between the pins with the door shut.' : null;
})();
