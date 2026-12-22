/* No. 378: a saw for cutting down trees worked by a pendulum, shown cutting a felled tree. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: at the left a pendulum hung from a tripod; at the right a gantry over the lying tree (seen end on), from which
     the saw's frame hangs by two links; a rod joins the pendulum to the frame. Swung, the pendulum drives the frame to and fro, the
     saw cutting across the tree. Equal parallel links make the frame swing without turning (the saw stays level, its teeth sweeping a
     shallow arc), and the links are let down little by little as the cut deepens (the rod is pinned to a link above the part let down, so lowering the saw does not change its stroke). The frame's swing is found from the pendulum's
     at every instant by keeping the rod's length (a closed chain: tripod - pendulum - rod - frame - links - gantry). The tree is drawn in section at the saw, so the cut shows as the part already sawn through. One cut: eight
     strokes down through most of the tree, then the saw is drawn up; the tree is moved on for the next cut. */
  S[378] = m => {
    const { Lp, dp, amp } = m.params, P = [-36, 30], A1 = [0, 24], A2 = [24, 24], l0 = 16, hf = 10, Lg = [12, -17], rl = 11, D = 21, T = 2.4, Ns = 8, Tc = (Ns + 2) * T;
    const th = t => amp * PI / 180 * Math.sin(TAU * t / T);
    const ell = t => { const u = mod(t, Tc); return l0 + D * (u < Ns * T ? smooth(u / (Ns * T)) ** 0.8 : 1 - smooth((u - Ns * T) / (1.6 * T))); };
    const Q = t => [P[0] + dp * Math.sin(th(t)), P[1] - dp * Math.cos(th(t))];
    const Bp = (A, l, ph) => [A[0] + l * Math.sin(ph), A[1] - l * Math.cos(ph)];
    const s1 = 16, J = (l, ph) => Bp(A1, s1, ph);                     // the rod is pinned to the left link, above the part let down
    const Q0 = Q(0), J0 = J(l0, 0), Lr = Math.hypot(J0[0] - Q0[0], J0[1] - Q0[1]);
    const phi = t => { const q = Q(t), l = ell(t), f = ph => Math.hypot(J(l, ph)[0] - q[0], J(l, ph)[1] - q[1]) - Lr; let lo = -1.5, hi = 1.5;
      for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };   // the rod pushes the frame away from the pendulum
    m.baseSpeed = 1;
    const pend = m.kin(P[0], P[1], 0, 2); pend.label = 'pendulum';
    m.draw(pend, R => { R.rect(-0.9, -Lp, 1.8, Lp, 'wood', 1); R.poly([[-3.5, -Lp + 2], [3.5, -Lp + 2], [2.6, -Lp - 6], [0, -Lp - 8.5], [-2.6, -Lp - 6]], 'iron', 1.1); R.circle(0, -dp, 0.8, 'paper', 0.8); R.circle(0, 0, 1, 'paper', 0.9); });
    m.script(pend, t => ({ x: P[0], y: P[1], a: th(t) }));
    m.addPin(pend, m.ground, P[0], P[1]);
    const frame = m.kin(0, 0, 0, 3); frame.label = 'saw frame';
    const fx0 = -8, fx1 = 30;
    m.draw(frame, R => { R.poly([[fx0, -1.6], [fx0 + 2, 0], [fx1 - 2, 0], [fx1, -1.6], [fx1 - 1, -hf + 1.5], [fx1 - 2.6, -hf + 1.5], [fx1 - 1.6, -2.2], [fx0 + 1.6, -2.2], [fx0 + 2.6, -hf + 1.5], [fx0 + 1, -hf + 1.5]], 'wood', 1.1);
      R.rect(fx0 + 1, -hf, fx1 - fx0 - 2, 1.5, 'steel', 1); for (let x = fx0 + 1.5; x < fx1 - 1; x += 1.2) R.poly([[x, -hf], [x + 0.6, -hf - 0.8], [x + 1.2, -hf]], 'steel', 0.5);
      R.circle(0, 0, 0.8, 'paper', 0.8); R.circle(A2[0] - A1[0], 0, 0.8, 'paper', 0.8); });
    m.script(frame, t => { const b = Bp(A1, ell(t), phi(t)); return { x: b[0], y: b[1], a: 0 }; });
    const blade = (l, ph) => { const b = Bp(A1, l, ph); return { y: b[1] - hf - 0.8, x0: b[0] + fx0 + 1, x1: b[0] + fx1 - 1 }; };
    const php = []; { for (let i = 0; i <= 40; i++) php.push(phi(T / 4 + i / 40 * T / 2)); }
    m.drawUnder(R => {
      R.ground(-50, -30, 54, -30);
      R.line(P[0], P[1], P[0] - 12, -30, 2.4); R.line(P[0], P[1], P[0] + 10, -30, 2.4); R.circle(P[0], P[1], 1.6, 'iron', 1);
      for (const x of [-25, 49]) R.rect(x - 1.5, -30, 3, 56, 'wood', 1.1); R.rect(-27, 24, 78, 3.5, 'wood', 1.1);
      // the tree, end on, and the cut so far (the swept blade's lowest reach)
      const t = m.phase(), u = mod(t, Tc), lmax = u < Ns * T ? ell(t) : l0 + D, g = R.g;
      R.circle(Lg[0], Lg[1], rl, 'wood', 1.2); for (const r of [rl * 0.75, rl * 0.5, rl * 0.25]) R.circle(Lg[0], Lg[1], r, null, 0.5);
      const kerf = []; for (let i = 0; i <= 60; i++) { const x = Lg[0] - rl - 1 + i / 60 * (2 * rl + 2); let y = 1e9; for (const ph of php) { const b = blade(lmax, ph); if (x >= b.x0 && x <= b.x1) y = Math.min(y, b.y); } kerf.push([x, Math.min(y, Lg[1] + rl + 2)]); }
      g.save(); g.globalAlpha = 1 - smooth((u - Tc + 0.7) / 0.6); g.beginPath(); g.arc(Lg[0], Lg[1], rl, 0, TAU); g.clip(); R.poly(kerf.concat([[Lg[0] + rl + 1, Lg[1] + rl + 3], [Lg[0] - rl - 1, Lg[1] + rl + 3]]), 'paper', 0.8); g.restore();
      g.save(); g.setLineDash([R.lw(3), R.lw(2.5)]); R.circle(Lg[0], Lg[1], rl, null, 0.7); g.restore(); R.text('section of the tree at the saw', Lg[0], -33.5, { size: 9 });
    });
    m.drawOver(R => { const t = m.phase(), q = Q(t), j = J(ell(t), phi(t)), b1 = Bp(A1, ell(t), phi(t)), b2 = Bp(A2, ell(t), phi(t));
      R.line(A1[0], A1[1], b1[0], b1[1], 1.8); R.line(A2[0], A2[1], b2[0], b2[1], 1.8); R.pinAt(A1[0], A1[1]); R.pinAt(A2[0], A2[1]);
      R.line(q[0], q[1], j[0], j[1], 1.8); R.circle(q[0], q[1], R.lw(3), 'paper', 1); R.circle(j[0], j[1], R.lw(3), 'paper', 1); });
    // ---- what must hold
    m.touch('the rod keeps its length (pendulum to frame)', mm => { const t = mm.phase(), q = Q(t), j = J(ell(t), phi(t)); return Math.hypot(j[0] - q[0], j[1] - q[1]) - Lr; }, 1e-6);
    m.touch('the two hanging links stay equal and parallel: the frame swings without turning', mm => { const t = mm.phase(), b1 = Bp(A1, ell(t), phi(t)), b2 = Bp(A2, ell(t), phi(t)); return Math.abs(Math.hypot(b2[0] - b1[0], b2[1] - b1[1]) - (A2[0] - A1[0])) + Math.abs(b2[1] - b1[1]) + Math.abs(frame.body.getAngle()); }, 1e-9);
    m.touch('the pendulum swinging right drives the saw right (and back)', mm => { const t = mm.phase(), a = Bp(A1, ell(t), phi(t))[0], b = Bp(A1, ell(t + 0.01), phi(t + 0.01))[0]; const d = th(t + 0.01) - th(t); return Math.abs(d) < 2e-3 ? 0 : Math.max(0, -d * (b - a)); }, 1e-9);
    m.touch('the cut never goes deeper than the tree is thick (the saw does not reach the ground)', mm => Math.max(0, Lg[1] - rl - 1.5 - blade(ell(mm.phase()), 0).y), 1e-9);
    m.measure('Saw', () => { const x = frame.body.getPosition().x - A1[0]; return Math.abs(x).toFixed(1) + ' mm ' + (x < 0 ? 'left' : 'right') + ' of the middle of its stroke'; });
    const lH = l0 + D / 2, sawAt = t => Bp(A1, lH, phi(t));   // one swing with the links at one length, so that only the pendulum moves the saw
    m.analysis = { cycle: T, input: { label: 'Pendulum', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Saw teeth (middle of the blade)', kind: 'path', unit: 'mm', x: mm => sawAt(mm.phase())[0] + (fx0 + fx1) / 2, y: mm => sawAt(mm.phase())[1] - hf, origin: [A1[0] + (fx0 + fx1) / 2, A1[1] - lH - hf] },
        { label: 'Saw, to and fro', unit: 'mm', fn: mm => sawAt(mm.phase())[0] - A1[0] }], keys: ['travel', 'ratio'],
      notes: ['The figures are for the links let down half-way through the cut; the stroke grows a little as they are let down further.', 'The pendulum stores the work of each stroke and gives it back, so a man keeps it swinging with small pushes; the hanging frame lets the saw ride up out of the cut a little at the ends of its stroke.'] };
    m.setView(-50, -36, 54, 34);
  };
  S[378].params = [
    { key: 'Lp', label: 'Pendulum length', min: 32, max: 50, step: 1, value: 42, unit: 'mm' },
    { key: 'dp', label: 'Rod’s pin below the pendulum’s pivot', min: 14, max: 32, step: 1, value: 26, unit: 'mm' },
    { key: 'amp', label: 'Swing of the pendulum each way', min: 6, max: 18, step: 0.5, value: 12, unit: '°' }
  ];
  S[378].feasible = p => p.dp > p.Lp - 6 ? 'The rod’s pin must be on the pendulum rod, above the bob.' : p.dp * Math.sin(p.amp * Math.PI / 180) > 7.5 ? 'The saw’s stroke would be longer than the gantry allows.' : null;
  S[378].note = 'Brown shows the parts but not how the saw is let down; here its two hanging links are lengthened as the cut deepens. The frame swings on equal parallel links, so the saw stays level.';
})();
