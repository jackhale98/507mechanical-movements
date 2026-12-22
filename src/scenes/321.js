/* No. 321: Harrison's maintaining power: a spring between the ratchet and the great wheel keeps the clock driven while it is wound. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown 321: "Larger ratchet-wheel, to which the click, R, is attached, is connected with the great wheel, G, by a spring, S, S'. While
     the clock is going, the weight acts upon the great wheel, G, through the spring but as soon as the weight is taken off by winding,
     the click, T, whose pivot is set in the frame, prevents the larger ratchet from falling back, and so the spring, S, S', still drives
     the great wheel during the time the clock takes to wind..." His figure: G with its teeth outside; within it the larger ratchet; within
     that the barrel B with its own ratchet, worked by the click R pivoted on the larger ratchet; the long click T from a pivot on the
     frame (top right) drops into the larger ratchet's teeth; the spring S S' joins the larger ratchet to G; the weight hangs from B.
     Shown here, in cycles: the clock goes (the weight turns B anticlockwise, B drives the larger ratchet through R, the ratchet drives G
     through the bent spring; T clicks over the ratchet's teeth); then B is wound back (clockwise) under R: the weight no longer drives,
     T holds the ratchet, and the spring, unbending, carries G on at the same steady rate; when winding stops the weight takes up the
     drive again and the ratchet comes forward until the spring is bent as before. Each cycle G turns 1/6 of a turn: a whole number of
     both ratchets' teeth, so each click is back in a corner when it has to hold. */
  S[321] = m => {
    const { RG, zG, d0 } = m.params, mG = 2 * RG / zG, R1 = RG * 0.82, h1 = RG * 0.075, z1 = 36, R2 = RG * 0.45, h2 = RG * 0.07, z2 = 24, rb = RG * 0.2;
    const om = TAU / 6, dl = d0 * PI / 180, p1 = TAU / z1;
    const fW0 = 0.6, fW1 = 0.85;                                       // winding during this part of each cycle
    const G = t => om * t;                                             // G: steady, anticlockwise
    // the larger ratchet: going, G + δ0; held by T while winding; then comes up to G + δ0 again (smoothly)
    const rat = t => { const k = Math.floor(t), f = t - k, base = om * k + dl;
      if (f < fW0) return base + om * f;
      const hold = base + om * fW0; if (f < fW1) return hold;
      const target = base + om * f, u = K.smooth((f - fW1) / (1 - fW1)); return hold + (target - hold) * u; };
    // the barrel: locked to the ratchet by R except while winding, when it is turned back one cycle's run (om)
    const bar = t => { const k = Math.floor(t), f = t - k; return rat(t) - om * (k + (f >= fW0 ? K.smooth((f - fW0) / (fW1 - fW0)) : 0)); };
    // over a whole cycle the barrel goes on om with the ratchet and back om while winding: it is back where it was (so is the weight)
    m.baseSpeed = 1 / 4;
    // sawtooth radii. Larger ratchet: radius rising clockwise from each face (free anticlockwise under T, held clockwise).
    const saw1 = a => R1 - h1 + h1 * (K.mod(-a, p1) / p1);
    const p2 = TAU / z2, saw2 = a => R2 - h2 + h2 * (K.mod(a, p2) / p2);    // barrel's ratchet: rising anticlockwise (it drives R anticlockwise)
    const outline = (saw, z, R, dir) => { const o = [], p = TAU / z; for (let i = 0; i < z; i++) { const a0 = dir * i * p; o.push([R * Math.cos(a0), R * Math.sin(a0)]);
      for (let j = 0; j < 8; j++) { const a = a0 + dir * (1e-4 + (p - 2e-4) * j / 8); o.push([saw(a) * Math.cos(a), saw(a) * Math.sin(a)]); } } return o; };
    const rat1 = outline(saw1, z1, R1, -1), rat2 = outline(saw2, z2, R2, 1);
    const gear = window.MechKit.gearOutline(zG, RG, mG);
    // T: pivot on the frame, tip on the larger ratchet near the top left; R: pivot on the larger ratchet, tip on the barrel's ratchet
    const PT = [RG * 1.22, RG * 0.86], aT = deg(112), LT = Math.hypot(PT[0] - R1 * Math.cos(aT), PT[1] - R1 * Math.sin(aT));
    const PR = [R1 * 0.78 * Math.cos(deg(-28)), R1 * 0.78 * Math.sin(deg(-28))], aR = deg(-95), LR = Math.hypot(PR[0] - R2 * Math.cos(aR), PR[1] - R2 * Math.sin(aR));
    function deg(d) { return d * PI / 180; }
    // a click's angle: its tip on the teeth (iterated); if the tip is on a face (no consistent radius), it is put on that face exactly
    const pawl = (P, L, saw, W, side, r0, off, p) => { let r = r0, tip; for (let k = 0; k < 16; k++) { tip = K.cc(P, L, [0, 0], r, side); r = saw(Math.atan2(tip[1], tip[0]) - W); }
      tip = K.cc(P, L, [0, 0], r, side);
      if (Math.abs(Math.hypot(tip[0], tip[1]) - saw(Math.atan2(tip[1], tip[0]) - W)) > 1e-7) {
        const a = Math.atan2(tip[1], tip[0]), f = off + W + p * Math.round((a - off - W) / p), u = [Math.cos(f), Math.sin(f)], b = u[0] * P[0] + u[1] * P[1], c = P[0] * P[0] + P[1] * P[1] - L * L, d = Math.sqrt(Math.max(0, b * b - c));
        const s1 = b - d, s2 = b + d, sF = Math.abs(s1 - r0 - 0) < Math.abs(s2 - r0) ? s1 : s2; tip = [sF * u[0], sF * u[1]]; }
      return Math.atan2(tip[1] - P[1], tip[0] - P[0]); };
    // line the ratchet up so T is in a corner when it must hold: at the start of winding the tooth face is just under T's tip
    const off1 = (() => { const W = rat(fW0), tip = K.cc(PT, LT, [0, 0], R1 - h1, -1); return K.mod(Math.atan2(tip[1], tip[0]) - W, p1) + 1e-4; })();   // T's tip in a corner when it must hold
    const off2 = (() => { const tip = K.cc(PR, LR, [0, 0], R2 - h2, 1); return K.mod(Math.atan2(tip[1], tip[0]), p2) - 1e-4; })();   // R in a corner of B's teeth while going
    const Gp = m.kin(0, 0, 0, 1); Gp.label = 'great wheel G';
    m.draw(Gp, R => { R.poly(gear, 'brass', 1.1); R.circle(0, 0, RG - 1.5 * mG - 0.6, 'paper', 0.8); R.circle(RG * 0.93 * Math.cos(deg(165)), RG * 0.93 * Math.sin(deg(165)), 0.7, 'ink', 0.5); });
    m.script(Gp, t => ({ x: 0, y: 0, a: G(t) }));
    const R1p = m.kin(0, 0, 0, 2); R1p.label = 'larger ratchet';
    m.draw(R1p, R => { R.g.save(); R.g.rotate(off1); R.poly(rat1, 'steel', 1.05); R.g.restore(); R.circle(0, 0, R2 + 1.6, 'paper', 0.8); });
    m.script(R1p, t => ({ x: 0, y: 0, a: rat(t) }));
    const Bp = m.kin(0, 0, 0, 3); Bp.label = 'barrel B';
    m.draw(Bp, R => { R.g.save(); R.g.rotate(off2); R.poly(rat2, 'steel', 1.05); R.g.restore(); R.circle(0, 0, rb, 'brass', 1.1); R.rect(-rb * 0.4, -rb * 0.4, rb * 0.8, rb * 0.8, 'steel', 1); R.circle(0, 0, rb * 0.15, 'paper', 0.6); });
    m.script(Bp, t => ({ x: 0, y: 0, a: bar(t) }));
    const sawT = a => saw1(a - off1), sawRr = a => saw2(a - off2);
    const T = m.kin(PT[0], PT[1], 0, 5); T.label = 'click T (on the frame)';
    m.draw(T, R => { R.poly([[0, -0.8], [LT - 1.6, -0.7], [LT, 0], [LT - 1.6, 0.7], [0, 0.8]], 'steel', 1); R.circle(0, 0, 1.2, 'paper', 1); });
    m.script(T, t => ({ x: PT[0], y: PT[1], a: pawl(PT, LT, sawT, rat(t), -1, R1 - h1, off1, p1) }));
    m.addPin(T, m.ground, PT[0], PT[1]);
    const Rc = m.kin(PR[0], PR[1], 0, 5); Rc.label = 'click R (on the larger ratchet)';
    m.draw(Rc, R => { R.poly([[0, -0.6], [LR - 1.3, -0.5], [LR, 0], [LR - 1.3, 0.5], [0, 0.6]], 'steel', 1); R.circle(0, 0, 0.9, 'paper', 1); });
    const Rpose = t => { const a = rat(t), c = Math.cos(a), s = Math.sin(a), P = [PR[0] * c - PR[1] * s, PR[0] * s + PR[1] * c];
      const rel = pawl(PR, LR, sawRr, bar(t) - a, 1, R2 - h2, off2, p2); return { x: P[0], y: P[1], a: rel + a }; };
    m.script(Rc, Rpose);
    // the spring S S': from S on the larger ratchet to S' on G
    const aS = deg(118), aS2 = deg(170);
    m.drawOver(R => { const t = m.phase(), a = rat(t), g = G(t), S1 = [R2 * 1.25 * Math.cos(a + aS), R2 * 1.25 * Math.sin(a + aS)], S2 = [RG * 0.93 * Math.cos(g + aS2), RG * 0.93 * Math.sin(g + aS2)];
      const mid = [(S1[0] + S2[0]) / 2, (S1[1] + S2[1]) / 2], n = Math.hypot(mid[0], mid[1]), bow = (R2 * 1.25 + RG * 0.93) / 2;
      const c = [mid[0] / n * bow * 1.08, mid[1] / n * bow * 1.08], pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([(1 - u) ** 2 * S1[0] + 2 * u * (1 - u) * c[0] + u * u * S2[0], (1 - u) ** 2 * S1[1] + 2 * u * (1 - u) * c[1] + u * u * S2[1]]); }
      R.polyline(pts, 'ink', 2.2); R.circle(S1[0], S1[1], 0.6, 'paper', 0.9); R.circle(S2[0], S2[1], 0.6, 'paper', 0.9);
      R.text('S', S1[0] + 1.6, S1[1] + 1.6, { size: 11 }); R.text('S′', S2[0] - 2.4, S2[1] + 1.4, { size: 11 });
      R.text('G', RG * 0.9, -RG * 0.55, { size: 12 }); R.text('B', 0, rb + 2.2, { size: 11 }); R.text('T', PT[0] - 6, PT[1] + 2.2, { size: 11 });
      const rp = Rpose(t); R.text('R', rp.x + 1.5, rp.y - 2.4, { size: 11 });
      const f = t - Math.floor(t); if (f >= fW0 && f < fW1) R.text('winding: T holds the ratchet, the spring drives G', 0, RG + 3.5, { size: 10 }); });
    // the weight on its line from the barrel's left side
    m.drawUnder(R => { const y = -RG - 4 - rb * bar(m.phase()); R.line(-rb, 0, -rb, y, 1, 'ink'); R.rect(-rb - 6, y - 7, 12, 7, 'iron', 1.2); });
    // ---- what must hold
    m.rel('G goes on at the same steady rate all the time, winding or not', mm => mm.phase(), Gp, om, 1e-6);
    m.touch('while winding the larger ratchet stands (held by T)', mm => { const t = mm.phase(), f = t - Math.floor(t); return f > fW0 + 0.01 && f < fW1 - 0.01 ? Math.abs(rat(t) - rat(Math.floor(t) + fW0)) : 0; }, 1e-12);
    m.touch('the spring is never unbent past its rest (it still drives G at the end of winding)', mm => { const t = mm.phase(); return Math.max(0, -(rat(t) - G(t))); }, 1e-12);
    m.touch('the larger ratchet never turns back', () => { let b = 0; for (let i = 1; i <= 800; i++) b = Math.max(b, rat((i - 1) / 400) - rat(i / 400)); return b; }, 1e-12);
    m.touch('the weight is wound up exactly as far as it ran down each cycle', () => Math.abs(bar(1.3) - bar(0.3)), 1e-9);
    const onSaw = (P, L, a, saw, W) => { const tip = [P[0] + L * Math.cos(a), P[1] + L * Math.sin(a)]; return Math.hypot(tip[0], tip[1]) - saw(Math.atan2(tip[1], tip[0]) - W); };
    const edge = (pts, x, y) => { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0] - ax, by = pts[i][1] - ay;
      const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by))); d = Math.min(d, Math.hypot(x - ax - u * bx, y - ay - u * by)); } return d; };
    const onOutline = (pts, off, W, x, y) => { const c = Math.cos(-(W + off)), s = Math.sin(-(W + off)); return edge(pts, x * c - y * s, x * s + y * c); };
    m.touch('T’s tip rests on the larger ratchet’s teeth', mm => { const a = T.body.getAngle(); return onOutline(rat1, off1, rat(mm.phase()), PT[0] + LT * Math.cos(a), PT[1] + LT * Math.sin(a)); }, 0.03);
    m.touch('R’s tip rests on the barrel’s ratchet teeth', mm => { const t = mm.phase(), q = Rpose(t); return onOutline(rat2, off2, bar(t), q.x + LR * Math.cos(q.a), q.y + LR * Math.sin(q.a)); }, 0.03);
    m.touch('while going, R sits in a corner of B’s teeth and T is clear or in a corner (each click in place to hold)', mm => { const t = mm.phase(), f = t - Math.floor(t); if (f > 0.05 && f < fW0 - 0.02) { const la = Rpose(t).a - rat(t), tip = [PR[0] + LR * Math.cos(la), PR[1] + LR * Math.sin(la)]; return Math.abs(Math.hypot(tip[0], tip[1]) - (R2 - h2)) > 0.02 ? 1 : 0; } return 0; }, 0.5);
    m.measure('Spring bent by', mm => ((rat(mm.phase()) - G(mm.phase())) * 180 / PI).toFixed(1) + '°');
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => mm.phase() },
      outputs: [{ label: 'Spring bent by', unit: '°', fn: mm => (rat(mm.phase()) - G(mm.phase())) * 180 / PI }, { label: 'Great wheel G', unit: '°', fn: mm => G(mm.phase()) * 180 / PI }],
      keys: ['travel'], cycle: 1
    };
    m.setView(-RG - 6, -RG - 18, PT[0] + 4, RG + 7);
  };
  S[321].params = [
    { key: 'RG', label: 'Great wheel radius', min: 20, max: 45, step: 0.5, value: 30, unit: 'mm' },
    { key: 'zG', label: 'Teeth on the great wheel', min: 40, max: 120, step: 1, value: 72, unit: '' },
    { key: 'd0', label: 'Spring’s bend while going (ratchet ahead of G)', min: 15.5, max: 30, step: 0.5, value: 20, unit: '°' }
  ];
  S[321].feasible = p => p.d0 * PI / 180 < (TAU / 6) * 0.25 + 1e-9 ? 'The spring is bent too little: while winding it must carry G a quarter of a cycle’s run and still be bent.' : null;
})();
