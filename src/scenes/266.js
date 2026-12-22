/* No. 266: screw with two pitches. The shaft screws through a fixed bearing with one pitch and through a movable one with another; the movable bearing goes the difference of the pitches each turn. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  /* Brown's side view: the base with its fixed upright at the left; the shaft, turned by the handle, has a coarse screw (pitch p1)
     through the upright and a fine screw (pitch p2) through the pillar standing on a sliding foot at the right. A turn carries the
     shaft p1 to the right through the fixed nut, and the pillar's nut p2 back along the shaft, so the pillar goes p1 - p2. Seen from
     the side, a screw's threads stand still where it works in a fixed nut and go along with a moving one; both screws are right-handed.
     The screw sections are drawn longer than Brown's so that both stay in their nuts over the turns shown (three, then back). */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), p1 = P.p1, p2 = P.p2, turns = o.turns ?? 3, T = o.period ?? 14, rs = 2.2, rc = 1.6;
    const th = t => turns * PI * (1 - Math.cos(TAU * t / T));
    const sh = t => p1 * th(t) / TAU, nut = t => (p1 - p2) * th(t) / TAU;
    const xU0 = 15, xU1 = 19.5, cA = [0, 26], cB = [30, 60], xN0 = 43.5, xN1 = 47;
    m.baseSpeed = 1;
    m.drawUnder(R => { R.rect(xU0, -11, 70 - xU0, 2.6, 'wood', 1.1); R.ground(xU0 - 2, -11, 72, -11); R.poly([[xU0, -11], [xU1, -11], [xU1, -7], [xU1 + 1.5, -8.4], [xU1, -8.4]], 'wood', 1); R.rect(xU0, -11, xU1 - xU0, 16.5, 'wood', 1.1); });
    const thread = (R, x0, x1, pitch, shift) => { const g = R.g; R.rect(x0, -rs, x1 - x0, 2 * rs, 'steel', 1); g.save(); g.beginPath(); g.rect(x0, -rs - 0.5, x1 - x0, 2 * rs + 1); g.clip();
      for (let k = -2; k < 80; k++) { const x = x0 - pitch * 2 + mod(shift - x0, pitch) + k * pitch; if (x > x1 + pitch) break; R.poly([[x - pitch * 0.2, rs + 0.45], [x + pitch * 0.2, rs + 0.45], [x + pitch * 0.4 + 0.2, -rs - 0.45], [x + pitch * 0.4 - 0.2, -rs - 0.45]], 'steel', 0.7); } g.restore(); };
    m.drawOver(R => { const t = m.phase(), a = th(t), s = sh(t), d = nut(t), g = R.g;
      // the shaft: the handle, the coarse screw, plain shaft, the fine screw
      R.rect(cA[1] + s, -rc, cB[0] - cA[1], 2 * rc, 'steel', 1);
      thread(R, cA[0] + s, cA[1] + s, p1, s - p1 * a / TAU);                 // = 0: stands still (works in the fixed nut)
      thread(R, cB[0] + s, cB[1] + s, p2, s - p2 * a / TAU);                 // goes along with the pillar's nut
      const hx = -4 + s, hy = 5.5 * Math.cos(a); R.rect(hx - 0.7, -6, 1.4, 12, 'iron', 1); R.rect(hx, -1, 4, 2, 'steel', 0.9); R.rect(hx - 4.6, hy - 0.7, 3.9, 1.4, 'iron', 1); R.circle(hx - 4.8, hy, 0.9, 'iron', 1);
      // the fixed upright (in front of the coarse screw where it passes through it) and the moving pillar with its foot
      R.rect(xU0, -2.8, xU1 - xU0, 8.3, 'wood', 1.1);
      R.rect(xN0 - 4.5 + d, -10, xN1 - xN0 + 9, 1.6, 'wood', 1); R.poly([[xN0 + d, -8.4], [xN1 + d, -8.4], [xN1 + d, 5.5], [xN0 + d, 5.5]], 'wood', 1.1); R.poly([[xN0 - 1.5 + d, -8.4], [xN0 + d, -6.5], [xN0 + d, -8.4]], 'wood', 0.8); R.poly([[xN1 + 1.5 + d, -8.4], [xN1 + d, -6.5], [xN1 + d, -8.4]], 'wood', 0.8);
      R.text('fixed bearing', (xU0 + xU1) / 2, 8, { size: 9 }); R.text('movable bearing', (xN0 + xN1) / 2 + d, 8, { size: 9 });
      R.text('pitch ' + p1.toFixed(1), 10, -4.6, { size: 8 }); R.text('pitch ' + p2.toFixed(1), (cB[0] + cB[1]) / 2 + s + 7, -4.6, { size: 8 });
    });
    const fwd = mm => mod(mm.phase(), T) < T / 2; // the handle goes three turns and back: checked on the way out (over a whole cycle the turns sum to nothing)
    m.rel('the shaft goes along one coarse pitch per turn', mm => th(mm.phase()) / TAU, mm => sh(mm.phase()), p1, 1e-6, fwd);
    m.rel('the movable bearing goes along the difference of the pitches per turn', mm => th(mm.phase()) / TAU, mm => nut(mm.phase()), p1 - p2, 1e-6, fwd);
    m.touch('both screws stay in their nuts', mm => { const t = mm.phase(), s = sh(t), d = nut(t); return Math.max(0, cA[0] + s - xU0, xU1 - (cA[1] + s), cB[0] + s - (xN0 + d), xN1 + d - (cB[1] + s)); }, 1e-9);
    m.measure('Movable bearing', () => 'goes ' + window.SceneKit.num(p1 - p2, 2) + ' mm per turn (' + window.SceneKit.num(nut(m.phase()), 2) + ' mm so far)');
    // efficiency of the differential screw, both threads at radius rs as drawn, μ ≈ 0.1: for a thrust F on the movable bearing the torque is
    // F·rs·(tan(λ1 ± φ) − tan(λ2 ∓ φ)) (the coarse thread driving, the fine one driven back), against F·(p1 − p2)/2π without friction
    const fr = Math.atan(0.1), l1 = Math.atan(p1 / (TAU * rs)), l2 = Math.atan(p2 / (TAU * rs)), sg = Math.sign(p1 - p2) || 1;
    const tq = rs * (sg > 0 ? Math.tan(l1 + fr) - Math.tan(l2 - fr) : Math.tan(l2 + fr) - Math.tan(l1 - fr)), eta = Math.min(1, Math.abs(p1 - p2) / TAU / tq);
    const back = rs * (sg > 0 ? Math.tan(l1 - fr) - Math.tan(l2 + fr) : Math.tan(l2 - fr) - Math.tan(l1 + fr)); // ≤ 0: the thrust cannot turn it back
    m.analysis = { cycle: T, input: { label: 'Handle', unit: '°', fn: mm => th(mm.phase()) * 180 / PI, effort: { force: 200, radius: 5.5, label: 'Hand on the handle' } },
      outputs: [{ label: 'Movable bearing', unit: 'mm', fn: mm => nut(mm.phase()) }, { force: false /* no force block: the shaft only screws through the fixed bearing; the movable bearing is the output */, label: 'Shaft', unit: 'mm', fn: mm => sh(mm.phase()) }], keys: ['ratio', 'travel'], eff: eta,
      notes: ['Efficiency allowed for: both threads at the radius drawn (' + rs + '), μ ≈ 0.1 on each. The fine feed costs friction in two threads for the work of one small difference: ' + (100 * eta).toFixed(0) + '%.' + (back <= 0 ? ' It is self-locking: a thrust on the movable bearing cannot turn the shaft back.' : '')] };
    m.setView(...(o.view || [-12, -16, 72, 14]));
  };
  S[266] = fn();
  S[266].params = [
    { key: 'p1', label: 'Pitch in the fixed bearing', min: 1, max: 4, step: 0.1, value: 2.4, unit: 'mm' },
    { key: 'p2', label: 'Pitch in the movable bearing', min: 0.5, max: 4, step: 0.1, value: 1.6, unit: 'mm' }
  ];
  S[266].note = 'The two screws are drawn longer than Brown’s so that both stay in their bearings through the three turns shown.';
})();
