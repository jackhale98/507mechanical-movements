/* No. 502: epicyclic train: wheel A fixed, the arm C carries F and E (one piece); E drives B on the arm's end (one end of the train concentric), and also D, concentric with A (both ends concentric). */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, GO = window.MechKit.gearOutline;
  /* Brown's figure: the arm C upright, A at its foot with D behind it on the same centre, F and E (E behind F) at its middle, B at
     its top meshing E. Both of his trains are drawn at once (they don't interfere): A held, the arm turned; F rolls round A, and E,
     fixed to F, turns B on the arm's end and D on the centre. Willis's rule gives each wheel's turning: relative to the arm,
     θF − φ = (zA/zF)(φ − θA) and so on. The wheels behind the arm's plane (E, D, B) are drawn first and their hidden outlines dotted,
     as Brown does. Tooth numbers: zD = zA + zF − zE, so that D on A's centre meshes E at the same distance as F meshes A. */
  const memo = new Map(), outline = (z, r, md, internal) => { const k = [z, r, md].join(); if (!memo.has(k)) { memo.set(k, GO(z, r, md, internal)); if (memo.size > 40) memo.delete(memo.keys().next().value); } return memo.get(k); };
  const mph = (thA, zA, zB, ang) => ang + PI - (PI - zA * (ang - thA)) / zB;           // external mesh: B's angle for teeth to interleave (mech.js)
  S[502] = m => {
    const { zA, zF, zE, zB } = m.params, zD = zA + zF - zE, md = 1.3, r = z => md * z / 2;
    const d1 = r(zA) + r(zF), d2 = r(zE) + r(zB), La = d1 + d2;
    const phi = t => t, ang0 = PI / 2;                                                           // the arm's angle (from upright)
    const kF = 1 + zA / zF, kD = 1 - zA * zE / (zF * zD), kB = 1 - zA * zE / (zF * zB);
    const F0 = mph(0, zA, zF, ang0), E0 = F0 + 0.37, D0 = mph(E0, zE, zD, -PI / 2), B0 = mph(E0, zE, zB, ang0);   // D seen from E: it lies below
    const th = { A: () => 0, F: t => F0 + (kF - 1) * phi(t) + phi(t), E: t => E0 + kF * phi(t), D: t => D0 + kD * phi(t), B: t => B0 + kB * phi(t) };
    th.F = t => F0 + kF * phi(t);
    const cF = t => [d1 * Math.cos(ang0 + phi(t)), d1 * Math.sin(ang0 + phi(t))], cB = t => [La * Math.cos(ang0 + phi(t)), La * Math.sin(ang0 + phi(t))];
    m.baseSpeed = 0.35;
    const gear = (name, z, fill, back) => { const p = m.kin(0, 0, 0, back ? 1 : 3); p.label = name; p.zt = z; p.back = back;
      m.draw(p, R => { if (back) { R.g.globalAlpha = 0.9; } R.gearBody(outline(z, r(z), md), r(z), md, fill, z > 18 ? 'holes' : 'solid', 1.2); }); return p; };
    const D = gear('D (on A’s centre, behind it)', zD, 'iron', true), E = gear('E (with F, behind it)', zE, 'brass', true), B = gear('B', zB, 'steel', true);
    const A = gear('A (fixed)', zA, 'iron', false), F = gear('F', zF, 'brass', false);
    m.script(A, t => ({ x: 0, y: 0, a: 0 })); m.script(D, t => ({ x: 0, y: 0, a: th.D(t) }));
    m.script(F, t => { const c = cF(t); return { x: c[0], y: c[1], a: th.F(t) }; }); m.script(E, t => { const c = cF(t); return { x: c[0], y: c[1], a: th.E(t) }; });
    m.script(B, t => { const c = cB(t); return { x: c[0], y: c[1], a: th.B(t) }; });
    const arm = m.kin(0, 0, 0, 5); arm.label = 'arm C';
    m.draw(arm, R => { R.link(La, 3.4, 'steel', [0, d1, La], null, []); });
    m.script(arm, t => ({ x: 0, y: 0, a: ang0 + phi(t) }));
    m.drawOver(R => { const t = m.phase(), g = R.g;
      // hidden outlines of the wheels behind (dotted, as Brown)
      g.save(); g.setLineDash([R.lw(2), R.lw(2.5)]);
      for (const [p, z, c] of [[D, zD, [0, 0]], [E, zE, cF(t)]]) { g.save(); g.translate(c[0], c[1]); g.rotate(p.body.getAngle()); R.path(outline(z, r(z), md)); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(0.7); g.stroke(); g.restore(); }
      g.restore(); R.pinAt(0, 0);
      // the letters, upright, set to the arm's two sides: those of the wheels behind on the left of it
      const a = ang0 + phi(t), c = Math.cos(a), s = Math.sin(a), at = (l, x, y) => R.text(l, x * c - y * s, x * s + y * c, { size: 10 });
      at('A', -r(zA) - 4.5, 0); at('D', -r(zD) * 0.3, r(zD) * 0.6); at('C', d1 * 0.5, -3.8); at('F', d1, -r(zF) * 0.55); at('E', d1, Math.max(r(zE), r(zF)) + 4.6); at('B', La, -r(zB) * 0.55);
      R.arrowArc(0, 0, La + r(zB) + 3, ang0 + phi(t) - 0.35, ang0 + phi(t) - 0.05);
      R.text('A held; the arm driven', 0, -La - r(zB) - 8, { size: 9.5 }); });
    // ---- what must hold
    m.rel('B turns 1 − (zA·zE)/(zF·zB) times the arm', arm, B, kB, 1e-6);
    m.rel('D (concentric) turns 1 − (zA·zE)/(zF·zD) times the arm', arm, D, kD, 1e-6);
    m.rel('F and E turn together, 1 + zA/zF times the arm', arm, F, kF, 1e-6);
    m.still('A stands still', A);
    const tooth = (thA, zA_, thB, zB_, ang) => { const f = zA_ * (ang - thA) / TAU + zB_ * (ang + PI - thB) / TAU - 0.5; return Math.abs(K.mod(f + 0.5, 1) - 0.5); };
    m.touch('teeth interleave at every mesh (A–F, E–D, E–B)', mm => { const t = mm.phase(), a = ang0 + phi(t);
      return Math.max(tooth(0, zA, th.F(t), zF, a), tooth(th.E(t), zE, th.D(t), zD, a + PI), tooth(th.E(t), zE, th.B(t), zB, a)); }, 1e-6);
    m.touch('pitch circles touch: A–F and D–E at the same distance (zA + zF = zD + zE), E–B beyond', () => Math.abs(r(zA) + r(zF) - r(zD) - r(zE)), 1e-9);
    m.measure('Per turn of the arm', () => 'B ' + kB.toFixed(3) + ', D ' + kD.toFixed(3) + ' turns');
    const V = La + r(zB) + md + 4; m.setView(-V, -V - 6, V, V);
    // efficiency of a train with one wheel fixed, driven by the arm: k = the train's value relative to the arm, e0 = its efficiency with the
    // arm held (0.98 a mesh); the relative power that circulates through the meshes is large when k is near 1, so little gets through
    const effEpi = (k, e0) => k < 1 ? (1 - k) / (1 - e0 * k) : (k - 1) / (k / e0 - 1);
    const kV = zA * zE / (zF * zD), effD = effEpi(kV, 0.96);
    m.analysis = {
      input: { label: 'Arm C', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'B (on the arm’s end)', unit: '°', force: false /* a planet: an intermediate wheel of the train */, fn: mm => th.B(mm.phase()) * 180 / PI }, { label: 'D (concentric)', unit: '°', eff: effD, fn: mm => th.D(mm.phase()) * 180 / PI }],
      keys: ['ratio'],
      notes: ['Friction allowed for at D: 98% a mesh, two meshes with the arm held; driven by the arm that gives ' + (100 * effD).toFixed(0) + '%, falling fast as the value (here ' + kV.toFixed(3) + ') nears 1, when most of the power circulates through the teeth.', 'Willis’s rule: relative to the arm, the train A–F–E–D has the value (zA·zE)/(zF·zD); with A held, D turns (1 − that value) times the arm, and backwards when the value is over 1.', 'Making the value close to 1 makes D creep: the basis of the slow-motion trains of Nos. 504 and 507.']
    };
  };
  S[502].params = [
    { key: 'zA', label: 'Teeth on A (fixed)', min: 14, max: 36, step: 1, value: 24, unit: '' },
    { key: 'zF', label: 'Teeth on F', min: 10, max: 30, step: 1, value: 16, unit: '' },
    { key: 'zE', label: 'Teeth on E', min: 10, max: 30, step: 1, value: 20, unit: '' },
    { key: 'zB', label: 'Teeth on B', min: 10, max: 30, step: 1, value: 16, unit: '' }
  ];
  S[502].feasible = p => p.zA + p.zF - p.zE < 10 ? 'D (zA + zF − zE teeth) would be too small to make: give E fewer teeth.' : null;
})();
