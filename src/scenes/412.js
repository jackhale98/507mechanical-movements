/* No. 412: wheel-work in the base of a capstan: the drumhead's spindle wheel drives the barrel's internal wheel through three pinions on fixed studs, so drumhead and barrel turn opposite ways, 3 to 1. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, GO = window.MechKit.gearOutline;
  /* Brown's figure (a plan of the base): the barrel's internal wheel round the outside, the spindle's wheel in the middle and
     three equal pinions between, on studs fixed in the base; outside the barrel two pawls (palls). With the drumhead unlocked
     from the barrel and the spindle's wheel in gear, the drumhead turning the spindle turns the barrel the other way at a
     third of its speed: triple purchase. Equal spindle wheel and pinions with an internal wheel three times the spindle wheel
     give exactly 3 : 1 (z_ring = z_sun + 2 z_pinion). The barrel turns the way its pawls allow (clockwise here). */
  const memo = new Map();
  const mphase = (thA, zA, zB, ang) => ang + PI - (PI - zA * (ang - thA)) / zB;              // external: B's angle for teeth to interleave (mech.js mesh())
  S[412] = m => {
    const { zs, mod } = m.params, zp = zs, zr = zs + 2 * zp, rs = mod * zs / 2, rp = mod * zp / 2, rr = mod * zr / 2, d = rs + rp, ro = rr + 3.2 * mod;
    const zt = 24, Rt = ro + 2.6, ht = 2;                                                     // the barrel's ratchet
    const key = [zs, mod].join(); if (!memo.has(key)) { memo.set(key, { s: GO(zs, rs, mod), p: GO(zp, rp, mod), r: GO(zr, rr, mod, true) }); if (memo.size > 12) memo.delete(memo.keys().next().value); }
    const O = memo.get(key);
    const angs = [PI * 5 / 6, PI / 6, -PI / 2];
    const ths = t => t, thp = (k, t) => mphase(0, zs, zp, angs[k]) - zs / zp * t;
    const r0 = (() => { const ang = angs[0], tb = thp(0, 0); return ang - ((ang - tb) * zp - PI) / zr; })();   // the ring's phase from the first pinion (mech.js, internal case, inverted)
    const thr = t => r0 - zs / zr * t;
    m.baseSpeed = 0.9;
    const sun = m.kin(0, 0, 0, 2); sun.label = 'spindle wheel (with the drumhead)';
    m.draw(sun, R => { R.gearBody(O.s, rs, mod, 'steel', 'solid', 1.6); R.rect(-1.6, -1.6, 3.2, 3.2, 'iron', 0.9); });
    m.script(sun, t => ({ x: 0, y: 0, a: ths(t) }));
    const pins = angs.map((a, k) => { const p = m.kin(d * Math.cos(a), d * Math.sin(a), 0, 2); p.label = 'pinion on a fixed stud';
      m.draw(p, R => R.gearBody(O.p, rp, mod, 'brass', 'solid', 1.2)); m.script(p, t => ({ x: d * Math.cos(a), y: d * Math.sin(a), a: thp(k, t) })); m.addPin(p, m.ground, d * Math.cos(a), d * Math.sin(a)); return p; });
    const sawR = a => { const f = K.mod(a, TAU / zt) / (TAU / zt); return Rt - ht + ht * f; };   // rises anticlockwise from each face
    const ratchet = []; for (let i = 0; i < zt; i++) for (let j = 0; j <= 8; j++) { const a = (i + j / 8 * 0.999) * TAU / zt; ratchet.push([sawR(a) * Math.cos(a), sawR(a) * Math.sin(a)]); }
    const ring = m.kin(0, 0, 0, 1); ring.label = 'barrel (its internal wheel)';
    m.draw(ring, R => { const g = R.g; R.path(ratchet); g.moveTo(O.r[0][0], O.r[0][1]); for (const q of O.r) g.lineTo(q[0], q[1]); g.closePath(); R.fillStroke('iron', 1.1); R.circle(0, 0, ro, null, 0.5); });
    m.script(ring, t => ({ x: 0, y: 0, a: thr(t) }));
    m.addPin(sun, m.ground, 0, 0);
    // the pawls, on fixed pivots, their points resting on the ratchet
    const pawls = [[[-7, Rt + 5], PI / 2 + 0.05], [[7, -Rt - 5], -PI / 2 + 0.05]].map(([P, aT]) => { const T = [(Rt - 1) * Math.cos(aT), (Rt - 1) * Math.sin(aT)], L = Math.hypot(T[0] - P[0], T[1] - P[1]);
      const side = Math.hypot(K.cc(P, L, [0, 0], Rt - 1, 1)[0] - T[0], K.cc(P, L, [0, 0], Rt - 1, 1)[1] - T[1]) < 1e-6 ? 1 : -1; return { P, L, side }; });
    const pawlAng = (pw, W) => { let r = Rt - 1, tip; for (let k = 0; k < 8; k++) { tip = K.cc(pw.P, pw.L, [0, 0], r, pw.side); r = sawR(Math.atan2(tip[1], tip[0]) - W); } return Math.atan2(tip[1] - pw.P[1], tip[0] - pw.P[0]); };
    pawls.forEach((pw, k) => { const p = m.kin(pw.P[0], pw.P[1], 0, 3); p.label = 'pawl';
      m.draw(p, R => { R.poly([[0, -1.3], [pw.L - 1, -0.7], [pw.L, 0], [pw.L - 1, 0.9], [0, 1.3]], 'steel', 1); R.circle(0, 0, 1.6, 'steel', 1); R.circle(0, 0, 0.6, 'paper', 0.6); });
      m.script(p, t => ({ x: pw.P[0], y: pw.P[1], a: pawlAng(pw, thr(t)) })); m.addPin(p, m.ground, pw.P[0], pw.P[1]); pw.part = p; });
    m.drawOver(R => { R.arrowArc(0, 0, rs * 0.55, -0.6, 0.6); R.arrowArc(0, 0, Rt + 3, PI * 0.15, -PI * 0.15);
      R.text('triple purchase: drumhead unlocked from the barrel', 0, -Rt - 13, { size: 9 }); });
    // ---- what must hold
    m.rel('the barrel turns the other way at a third of the drumhead’s speed', sun, ring, -zs / zr, 1e-6);
    pins.forEach((p, k) => m.rel('pinion ' + (k + 1) + ' turns the other way to the spindle wheel, zs/zp as fast', sun, p, -zs / zp, 1e-6));
    m.touch('pitch circles touch: spindle wheel to pinions (rs + rp), pinions to the internal wheel (rr - rp)', () => Math.abs(rs + rp - d) + Math.abs(rr - rp - d), 1e-9);
    const tooth = (thA, zA, thB, zB, ang, internal) => { const f = internal ? zA * (ang - thA) / TAU - 0.5 - (zB * (ang - thB) / TAU) : zA * (ang - thA) / TAU + zB * (ang + PI - thB) / TAU - 0.5; return Math.abs(K.mod(f + 0.5, 1) - 0.5); };
    m.touch('teeth interleave at all six meshes (tooth of one against a space of the other)', mm => { const t = mm.phase(); let e = 0;
      for (let k = 0; k < 3; k++) { e = Math.max(e, tooth(ths(t), zs, thp(k, t), zp, angs[k], false), tooth(thr(t), zr, thp(k, t), zp, angs[k], true)); } return e; }, 1e-6);
    m.touch('each pawl rests on the ratchet', mm => { let e = 0; for (const pw of pawls) { const a = pawlAng(pw, thr(mm.phase())), tip = [pw.P[0] + pw.L * Math.cos(a), pw.P[1] + pw.L * Math.sin(a)]; e = Math.max(e, Math.abs(Math.hypot(tip[0], tip[1]) - sawR(Math.atan2(tip[1], tip[0]) - thr(mm.phase())))); } return e; }, 0.02);
    m.measure('Purchase', () => 'drumhead ' + (zr / zs).toFixed(0) + ' turns : barrel 1 turn, opposite ways');
    m.setView(-Rt - 8, -Rt - 17, Rt + 8, Rt + 10);
    m.analysis = {
      input: { label: 'Drumhead (spindle)', unit: '°', fn: mm => ths(mm.phase()) * 180 / PI, effort: { value: 1200, label: 'Four men on the bars, 200 N each at 1.5 m' } },
      outputs: [{ label: 'Barrel', unit: '°', fn: mm => thr(mm.phase()) * 180 / PI }],
      keys: ['ratio', 'ma'], ma: { label: 'Purchase (barrel torque ÷ drumhead torque, no friction)', scale: 1 },
      notes: ['z_ring = z_spindle wheel + 2 z_pinion; with equal wheels and pinions the barrel goes 1/3 as fast as the drumhead, the other way, so the bars give three times the purchase of single purchase.']
    };
  };
  S[412].params = [
    { key: 'zs', label: 'Teeth on the spindle wheel and each pinion', min: 9, max: 18, step: 3, value: 12, unit: '' },
    { key: 'mod', label: 'Module', min: 1, max: 1.8, step: 0.1, value: 1.4, unit: 'mm' }
  ];
  S[412].note = 'For single purchase (drumhead locked to the barrel) the wheel-work must be thrown out of gear, since pinions on fixed studs cannot let the two turn together; only the triple purchase is shown working. Brown’s 3 : 1 needs equal spindle wheel and pinions, as he draws them.';
})();
