/* No. 415: Dickson's reversible friction ratchet: a lever oscillating on the wheel's shaft carries two gripping pawls B and C against the inside of the rim of D; the small crank E, by cords, lets one or the other into contact and so sets the direction. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the wheel D (a plain rim, worked from inside), the T-shaped lever A on the same shaft, rocked by a rod at its
     foot; the pawls B and C hinged on its upper side, reaching up and out to the rim; the small crank E above, tied by cords to
     both. With C down on the rim, a turn of the lever anticlockwise wedges C between its hinge and the rim (its line lies within
     the angle of friction of the rim's normal) and carries D round; turning back, C trails over the rim and D stands. Lifting C by
     E and letting B down reverses it. The pawls stand in the same place relative to the lever all the time they ride on the rim,
     since lever and rim turn about the same centre. Shown: three strokes driving D anticlockwise with C, E turned over (D still),
     three strokes clockwise with B, and E turned back. */
  S[415] = m => {
    const { Lam, wedge } = m.params, Ri = 24, Lm = Lam * PI / 180, wg = wedge * PI / 180, hx = 10, hy = 3, rE = 2.6, E0 = [0, 7.5];
    // pawl C (right): its tip on the rim at lever angle aT, its line making the wedge angle with the rim's normal there
    const tipC = (() => { let lo = 0.05, hi = 1.2; const f = aT => { const T = [Ri * Math.cos(aT), Ri * Math.sin(aT)], d = [T[0] - hx, T[1] - hy]; return Math.atan2(d[1], d[0]) - aT; };   // pawl's line minus the normal's direction
      for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (f(mid) > wg) hi = mid; else lo = mid; } return (lo + hi) / 2; })();   // f falls as aT rises
    const Tc = [Ri * Math.cos(tipC), Ri * Math.sin(tipC)], Lp = Math.hypot(Tc[0] - hx, Tc[1] - hy), aDown = Math.atan2(Tc[1] - hy, Tc[0] - hx);   // pawl length; its angle (on the lever) when down
    const da = 4, Lc = Math.hypot(hx + da * Math.cos(aDown + 0.9) - (E0[0] - rE), hy + da * Math.sin(aDown + 0.9) - E0[1]);   // cord: with E's pin over toward B, C is held up 0.9 rad
    const f = t => K.mod(t / TAU, 1);
    const eAng = t => { const u = f(t); return u < 0.42 ? 0 : u < 0.5 ? PI * K.smooth((u - 0.42) / 0.08) : u < 0.92 ? PI : PI - PI * K.smooth((u - 0.92) / 0.08); };   // E's pin toward C (0): C down, B held up; toward B (pi): the reverse
    const stroke = t => { const u = f(t); if (u < 0.42) { const w = u / 0.42 * 3, j = Math.floor(w), v = w - j; return { s: 1, j, v }; } if (u >= 0.5 && u < 0.92) { const w = (u - 0.5) / 0.42 * 3, j = Math.floor(w), v = w - j; return { s: -1, j, v }; } return null; };
    const lam = t => { const q = stroke(t); return q ? q.s * Lm * (1 - Math.cos(TAU * q.v)) / 2 : 0; };
    const gripping = t => { const q = stroke(t); return !!q && q.v > 0.002 && q.v < 0.498; };
    const wheel = t => { const u = f(t), q = stroke(t); if (u < 0.42) return Lm * (q.j + (q.v < 0.5 ? (1 - Math.cos(TAU * q.v)) / 2 : 1)); if (u < 0.5) return 3 * Lm;
      if (u < 0.92) return 3 * Lm - Lm * (q.j + (q.v < 0.5 ? (1 - Math.cos(TAU * q.v)) / 2 : 1)); return 0; };
    // a pawl's angle on the lever: down on the rim unless its cord, pulled by E, holds it up
    const pawlAng = (side, t) => { const e = eAng(t), pin = [E0[0] + rE * Math.cos(e), E0[1] + rE * Math.sin(e)], H = [side * hx, hy];
      const att = a => [H[0] + da * Math.cos(a), H[1] + da * Math.sin(a)], a0 = side > 0 ? aDown : PI - aDown, lift = side > 0 ? 1 : -1;
      if (Math.hypot(att(a0)[0] - pin[0], att(a0)[1] - pin[1]) <= Lc) return { a: a0, taut: false, pin };
      let lo = 0, hi = 1.4; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2, p = att(a0 + lift * mid); if (Math.hypot(p[0] - pin[0], p[1] - pin[1]) > Lc) lo = mid; else hi = mid; } return { a: a0 + lift * hi, taut: true, pin }; };
    m.baseSpeed = 1.6;
    const D = m.kin(0, 0, 0, 0); D.label = 'wheel D';
    m.draw(D, R => { const g = R.g; g.beginPath(); g.arc(0, 0, Ri + 3.2, 0, TAU); g.arc(0, 0, Ri, 0, TAU, true); R.fillStroke('iron', 1.2); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; R.line((Ri + 0.6) * Math.cos(a), (Ri + 0.6) * Math.sin(a), (Ri + 2.6) * Math.cos(a), (Ri + 2.6) * Math.sin(a), 0.5); } R.circle(0, 0, 3.2, 'iron', 1); });
    m.script(D, t => ({ x: 0, y: 0, a: wheel(t) }));
    m.addPin(D, m.ground, 0, 0);
    const A = m.kin(0, 0, 0, 2); A.label = 'lever A';
    m.draw(A, R => { R.poly([[-12.5, 0], [12.5, 0], [12.5, 4], [3, 4], [3, 7.5], [-3, 7.5], [-3, 4], [-12.5, 4]].map(q => [q[0], q[1] - 1.5]), 'iron', 1.1); R.poly([[-3, -1.5], [3, -1.5], [2, -15], [-2, -15]], 'iron', 1.1);
      R.circle(0, 0, 2.6, 'steel', 1); R.circle(0, 0, 1, 'paper', 0.8); R.circle(0, -15, 1.2, 'paper', 0.8); });
    m.script(A, t => ({ x: 0, y: 0, a: lam(t) }));
    const pawls = [1, -1].map(side => { const p = m.kin(0, 0, 0, 3); p.label = side > 0 ? 'pawl C' : 'pawl B';
      m.draw(p, R => { R.poly([[0, -1.1], [Lp - 1, -0.7], [Lp, 0], [Lp - 1, 0.8], [0, 1.1]], 'steel', 1.05); R.circle(0, 0, 1.3, 'steel', 1); R.circle(0, 0, 0.5, 'paper', 0.5); });
      m.script(p, t => { const l = lam(t), q = pawlAng(side, t), H = [side * hx, hy]; return { x: H[0] * Math.cos(l) - H[1] * Math.sin(l), y: H[0] * Math.sin(l) + H[1] * Math.cos(l), a: l + q.a }; }); return p; });
    m.drawOver(R => { const t = m.phase(), l = lam(t), rot = p => [p[0] * Math.cos(l) - p[1] * Math.sin(l), p[0] * Math.sin(l) + p[1] * Math.cos(l)];
      const e = eAng(t), Ep = rot([E0[0] + rE * Math.cos(e), E0[1] + rE * Math.sin(e)]), Ec = rot(E0); R.line(Ec[0], Ec[1], Ep[0], Ep[1], 1.6); R.circle(Ec[0], Ec[1], 0.9, 'steel', 0.8); R.circle(Ep[0], Ep[1], 0.7, 'brass', 0.7);
      for (const side of [1, -1]) { const q = pawlAng(side, t), H = [side * hx, hy], at = rot([H[0] + da * Math.cos(q.a), H[1] + da * Math.sin(q.a)]), pin = rot(q.pin);
        if (q.taut) R.line(pin[0], pin[1], at[0], at[1], 0.7); else { const mid = [(pin[0] + at[0]) / 2, (pin[1] + at[1]) / 2 - 1.2]; R.polyline([pin, mid, at], 'ink', 0.7); } }
      const rodEnd = rot([0, -15]); R.line(rodEnd[0], rodEnd[1], 46, -15, 1.8); R.text('to the oscillating crank', 46, -18.5, { size: 8.5, align: 'right' });
      R.text('E', Ec[0] + 3, Ec[1] + 3.5, { size: 10 }); const pb = rot([-hx - 2, hy + 4.5]), pc = rot([hx + 2, hy + 4.5]); R.text('B', pb[0] - 2, pb[1], { size: 10 }); R.text('C', pc[0] + 2, pc[1], { size: 10 }); R.text('D', Ri * 0.75, -Ri * 0.75, { size: 11 });
      const u = f(t); R.text(u < 0.42 ? 'C down: D driven anticlockwise' : u < 0.5 || u > 0.92 ? 'E turned over: changing pawls' : 'B down: D driven clockwise', 0, Ri + 6, { size: 9.5 }); });
    // ---- what must hold
    const tipOf = (side, t) => { const l = lam(t), q = pawlAng(side, t), H = [side * hx, hy], tp = [H[0] + Lp * Math.cos(q.a), H[1] + Lp * Math.sin(q.a)]; return [tp[0] * Math.cos(l) - tp[1] * Math.sin(l), tp[0] * Math.sin(l) + tp[1] * Math.cos(l)]; };
    const engaged = t => { const u = f(t); return u < 0.42 ? 1 : u >= 0.5 && u < 0.92 ? -1 : 0; };
    m.touch('the working pawl’s point is on the rim', mm => { const s = engaged(mm.phase()); if (!s) return 0; const p = tipOf(s, mm.phase()); return Math.hypot(p[0], p[1]) - Ri; }, 1e-9);
    m.touch('the idle pawl is held clear of the rim by its cord', mm => { const s = engaged(mm.phase()); if (!s) return 0; const p = tipOf(-s, mm.phase()); return Math.max(0, Math.hypot(p[0], p[1]) - (Ri - 2)); }, 1e-9);
    m.touch('no pawl ever passes into the rim', mm => Math.max(0, Math.hypot(...tipOf(1, mm.phase())) - Ri - 1e-9, Math.hypot(...tipOf(-1, mm.phase())) - Ri - 1e-9), 1e-9);
    m.rel('with C gripping, D turns anticlockwise with the lever', A, D, 1, 1e-6, mm => gripping(mm.phase()) && f(mm.phase()) < 0.42);
    m.rel('with B gripping, D turns clockwise with the lever', A, D, 1, 1e-6, mm => gripping(mm.phase()) && f(mm.phase()) > 0.5);
    m.rel('while the lever goes back, D stands', A, D, 0, 1e-6, mm => { const q = stroke(mm.phase()); return !!q && q.v > 0.502 && q.v < 0.998; });
    m.measure('Wedge angle (pawl to the rim’s normal)', () => wedge.toFixed(0) + '°: grips if the friction coefficient exceeds ' + Math.tan(wg).toFixed(2));
    m.setView(-Ri - 6, -Ri - 6, 48, Ri + 9);
    m.analysis = {
      input: { label: 'Lever A', unit: '°', fn: mm => lam(mm.phase()) * 180 / PI }, cycle: TAU,
      // driven while a pawl grips, held while it stands; the instants at the ends of a stroke belong to neither
      outputs: [{ label: 'Wheel D', unit: '°', fn: mm => wheel(mm.phase()) * 180 / PI, driven: mm => { const t = mm.phase(), h = 0.02; return gripping(t - h) === gripping(t + h); } }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Friction needed for the pawl to hold, μ', unit: '', reduce: 'value', fn: () => Math.tan(wg) }, { label: 'Pressure on the rim ÷ the force turning it', unit: '', reduce: 'value', fn: () => 1 / Math.tan(wg) }],
      notes: ['A gripping (friction) pawl holds only if its line makes with the rim’s normal an angle smaller than the angle of friction: here ' + wedge.toFixed(0) + '°, needing μ > ' + Math.tan(wg).toFixed(2) + '. It has no teeth to choose from, so the wheel can be moved by any fraction of a stroke and runs silently.']
    };
  };
  S[415].params = [
    { key: 'Lam', label: 'Lever’s swing', min: 8, max: 30, step: 1, value: 18, unit: '°' },
    { key: 'wedge', label: 'Pawl’s angle to the rim’s normal', min: 4, max: 16, step: 1, value: 9, unit: '°' }
  ];
})();
