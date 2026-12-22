/* No. 504: Ferguson's mechanical paradox: three wheels E, F, G of 21, 20 and 19 teeth, driven together through one idler from a fixed wheel A of 20, turn one forward, one not at all and one backward as the arm goes round. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, GO = window.MechKit.gearOutline;
  /* Brown draws the apparatus in elevation: A fast on its stud, the arm C D turning about it, the thick wheel B on the arm's pin M, and
     E, F, G loose on the pin N, all meshing B. The paradox is in which way the three wheels point as the arm goes round, which only a
     plan shows, so this is the plan: A at the centre, the arm, B, and the stack E (on top, drawn see-through), F, G on N, each with
     its index. Relative to the arm each of E, F, G turns zA/z of the arm's turn backwards, so in space it turns (1 − zA/z) of it:
     F (20) not at all, E (21) 1/21 forward, G (19) 1/19 backward. B, an idler, doesn't change the ratio. */
  const memo = new Map(), outline = (z, r, md) => { const k = [z, r, md].join(); if (!memo.has(k)) { memo.set(k, GO(z, r, md)); if (memo.size > 30) memo.delete(memo.keys().next().value); } return memo.get(k); };
  const mph = (thA, zA, zB, ang) => ang + PI - (PI - zA * (ang - thA)) / zB;
  S[504] = m => {
    const { zA, zB } = m.params, zE = zA + 1, zF = zA, zG = zA - 1, md = 1.6, r = z => md * z / 2, dAB = r(zA) + r(zB), dBN = r(zB) + r(zF), La = dAB + dBN;
    const phi = t => t, a0 = 0;
    const kB = 1 + zA / zB, kX = z => 1 - zA / z;
    const B0 = mph(0, zA, zB, a0), F0 = mph(B0, zB, zF, a0), E0 = 0, G0 = 0;
    const thB = t => B0 + kB * phi(t), thF = t => F0 + kX(zF) * phi(t), thE = t => E0 + kX(zE) * phi(t), thG = t => G0 + kX(zG) * phi(t);
    const V = La + r(zF) + 5;
    const cB = t => [dAB * Math.cos(phi(t)), dAB * Math.sin(phi(t))], cN = t => [La * Math.cos(phi(t)), La * Math.sin(phi(t))];
    m.baseSpeed = 0.5;
    const A = m.kin(0, 0, 0, 1); A.label = 'A (fixed on its stud)';
    m.draw(A, R => { R.gearBody(outline(zA, r(zA), md), r(zA), md, 'iron', 'holes', 1.4); });
    m.script(A, () => ({ x: 0, y: 0, a: 0 }));
    const Bp = m.kin(0, 0, 0, 2); Bp.label = 'B (thick idler, on pin M)';
    m.draw(Bp, R => { R.gearBody(outline(zB, r(zB), md), r(zB), md, 'steel', 'holes', 1.4); });
    m.script(Bp, t => { const c = cB(t); return { x: c[0], y: c[1], a: thB(t) }; });
    const arm = m.kin(0, 0, 0, 3); arm.label = 'arm C D';
    m.draw(arm, R => R.link(La, 3, 'wood', [0, dAB, La], null, []));
    m.script(arm, t => ({ x: 0, y: 0, a: phi(t) }));
    // the stack on N: G at the bottom, F, then E on top, see-through; all three of F's diameter (E's and G's teeth cut to suit)
    const rN = r(zF), idx = (R, len, w, col) => { R.line(0, 0, 0, len, w, col); R.poly([[0, len + 2.4], [-1.3, len], [1.3, len]], col, 0.2); };
    const mk = (name, z, fill, len, w, col, alpha, th, zl, off = 0) => { const p = m.kin(0, 0, 0, zl); p.label = name;
      m.draw(p, R => { R.g.globalAlpha = alpha; R.gearBody(outline(z, rN, 2 * rN / z), rN, 2 * rN / z, fill, 'solid', 1.2); R.g.globalAlpha = 1; R.g.rotate(off); idx(R, len, w, col); });
      m.script(p, t => { const c = cN(t); return { x: c[0], y: c[1], a: th(t) }; }); return p; };
    const G = mk('G (' + zG + ')', zG, 'iron', rN * 0.55, 1.6, 'ink', 1, thG, 4), F = mk('F (' + zF + ')', zF, 'steel', rN * 0.78, 1.8, 'accent', 0.85, thF, 5, -F0), E = mk('E (' + zE + ')', zE, 'brass', rN + 2.5, 1.2, 'ink', 0.35, thE, 6);
    m.drawOver(R => { const t = m.phase(), c = cN(t), g = R.g;
      R.pinAt(0, 0); R.text('M', cB(t)[0], cB(t)[1] - 3.5, { size: 8 }); R.text('N', c[0] + 3, c[1] - 3, { size: 8 });
      g.save(); g.setLineDash([R.lw(3), R.lw(3)]); R.line(c[0], c[1] + rN + 4, c[0], c[1] + rN + 10, 0.8, 'faint'); g.restore();
      // each index's letter, upright, by its end
      const tag = (l, a, len, o) => R.text(l, c[0] - Math.sin(a) * len + o, c[1] + Math.cos(a) * len, { size: 9 });
      tag('E', thE(t), rN + 6, 3); tag('F', thF(t) - F0, rN * 0.62, -3); tag('G', thG(t), rN * 0.48, 3); R.text('A', -(r(zA) + 5) * Math.cos(phi(t)), -(r(zA) + 5) * Math.sin(phi(t)), { size: 11 }); { const b = cB(t); R.text('B', b[0] - 6.4 * Math.sin(phi(t)), b[1] + 6.4 * Math.cos(phi(t)), { size: 10 }); }
      R.text('E (' + zE + ') turns forward, F (' + zF + ') keeps its direction, G (' + zG + ') turns back', 0, -V + 1, { size: 9 }); });
    // ---- what must hold
    m.rel('F (as many teeth as A) does not turn at all', arm, F, 0, 1e-6);
    m.rel('E (one tooth more) turns slowly with the arm: 1/zE of its turn', arm, E, kX(zE), 1e-6);
    m.rel('G (one tooth less) turns slowly against the arm: 1/zG of its turn', arm, G, kX(zG), 1e-6);
    m.rel('B, the idler, turns 1 + zA/zB times the arm', arm, Bp, kB, 1e-6);
    const tooth = (thA, zA_, thB_, zB_, ang) => { const f = zA_ * (ang - thA) / TAU + zB_ * (ang + PI - thB_) / TAU - 0.5; return Math.abs(K.mod(f + 0.5, 1) - 0.5); };
    m.touch('teeth interleave: A–B and B–F', mm => { const t = mm.phase(); return Math.max(tooth(0, zA, thB(t), zB, phi(t)), tooth(thB(t), zB, thF(t), zF, phi(t))); }, 1e-6);
    m.measure('Per turn of the arm', () => 'E ' + kX(zE).toFixed(4) + ', F 0, G ' + kX(zG).toFixed(4) + ' turn');
    m.setView(-V, -V - 3, V, V);
    // efficiency of a train with one wheel fixed, driven by the arm: k = the train's value relative to the arm, e0 = its efficiency with the
    // arm held (0.98 a mesh); the relative power that circulates through the meshes is large when k is near 1, so little gets through
    const effEpi = (k, e0) => k < 1 ? (1 - k) / (1 - e0 * k) : (k - 1) / (k / e0 - 1);
    const effE = effEpi(zA / zE, 0.96), effG = effEpi(zA / zG, 0.96);
    m.analysis = {
      input: { label: 'Arm', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'E (one more tooth than A)', unit: '°', eff: effE, fn: mm => (thE(mm.phase()) - E0) * 180 / PI }, { label: 'G (one fewer)', unit: '°', eff: effG, fn: mm => (thG(mm.phase()) - G0) * 180 / PI }],
      keys: ['ratio'],
      notes: ['Friction allowed for: 98% a mesh, two meshes (A to the idler, the idler to the wheel) with the arm held; driven by the arm that gives E ' + (100 * effE).toFixed(0) + '% and G ' + (100 * effG).toFixed(0) + '%, as most of the power circulates through the teeth. The paradox is a demonstration: its wheels carry no load.', 'Each of E, F, G turns (1 − zA/z) of the arm’s turn in space, whatever B is: a wheel with the same number as A keeps its direction (it is carried round in parallel), one more tooth makes it creep forward, one fewer back.', 'E, F and G are made the same size so all three mesh the one idler; the odd ones have their teeth cut a little finer or coarser, which Ferguson found works well enough for a demonstration.']
    };
  };
  S[504].params = [
    { key: 'zA', label: 'Teeth on A (F has as many; E one more, G one fewer)', min: 12, max: 40, step: 1, value: 20, unit: '' },
    { key: 'zB', label: 'Teeth on B (idler)', min: 10, max: 40, step: 1, value: 20, unit: '' }
  ];
})();
