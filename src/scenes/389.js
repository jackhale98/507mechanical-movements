/* No. 389: lifting-jack worked by an eccentric, a pawl and a ratchet bar; the upper pawl is a stop. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: the standard, the bar rising in it with ratchet teeth down its right side, the eccentric to the right, and two
     pawls: the lower one, worked by the eccentric, lifts the bar; the upper one, on a fixed pin, is a stop. Here the eccentric's rod
     works a cross-head in an upright guide and the lifting pawl is hinged to the cross-head. The teeth's square faces look down.
     The bar is worked out by contact: it rests on whichever pawl holds it highest (each pawl's point at the foot of the face above
     it); a pawl the bar rises past slides up the back of a tooth and drops in under the next face. So each turn the lifting pawl
     carries the bar up, the stop pawl drops in behind, and as the lifting pawl goes down the bar settles back onto the stop.
     After four turns both pawls are thrown out and the bar let down, ready to start again. */
  const memo = new Map();
  S[389] = m => {
    const { e, p } = m.params, hh = 1.6, O = [15, -12], ell = 17, xg = 2.6, lam = 7, lam2 = 7, w = 1.6, Nt = 4, Tl = Nt * TAU / w, Td = 4, Tc = Tl + Td;
    const E = f => [O[0] + e * Math.cos(f), O[1] + e * Math.sin(f)];
    const Cy = f => { const ee = E(f); return ee[1] + Math.sqrt(ell * ell - (xg - ee[0]) * (xg - ee[0])); };
    // a pawl's point at x on its circle (up: the lifting pawl, pointing up-left; down: the stop, pointing down-left)
    const tipY = (P, L, x, up) => P[1] + (up ? 1 : -1) * Math.sqrt(Math.max(0, L * L - (x - P[0]) * (x - P[0])));
    // the stop pawl's pin: near Brown's place, at the height which leaves as much to spare for the one pawl's dropping in at the bottom of
    // the stroke as for the other's at the top
    let c0 = 1e9, c1 = -1e9; for (let i = 0; i < 360; i++) { const y = Cy(i * PI / 180); c0 = Math.min(c0, y); c1 = Math.max(c1, y); }
    const Sp = [2.6, 12], mid = (tipY([xg, c0], lam, 0, true) + tipY([xg, c1], lam, -hh, true) - tipY(Sp, lam2, 0, true) - tipY(Sp, lam2, -hh, true) - p) / 2; Sp[1] += mid - p * Math.round(mid / p);
    const key = [e, p].join();
    const sim = memo.get(key) || (() => {
      const N = 360 * Nt, tab = new Float64Array(N + 1), kL = new Int32Array(N + 1), kS = new Int32Array(N + 1);
      const rootS = tipY(Sp, lam2, -hh, true), zeroS = tipY(Sp, lam2, 0, true);
      let Y = rootS - 0 * p, ks = 0;                                   // the stop's point under face 0
      const C0 = [xg, Cy(0)]; let kl = Math.ceil((tipY(C0, lam, 0, true) - Y) / p + 1e-9);   // face just above the lifting pawl's point
      let er = 0;
      for (let i = -360; i <= N; i++) { const f = i / N * Nt * TAU, C = [xg, Cy(f)], rL = tipY(C, lam, -hh, true), zL = tipY(C, lam, 0, true);
        Y = Math.max(rL - kl * p, rootS - ks * p);
        // pawls the bar has risen past drop in under the next face down
        while (Y + (kl - 1) * p >= zL) kl--; while (Y + (ks - 1) * p >= zeroS) ks--;
        Y = Math.max(rL - kl * p, rootS - ks * p);
        if (i >= 0) { tab[i] = Y; kL[i] = kl; kS[i] = ks; } }
      const nT = Math.round((tab[360] - tab[0]) / p), o = { tab, kL, kS, N, rootS, Y0: tab[0], adv: tab[N] - tab[0], nT }; memo.set(key, o); if (memo.size > 20) memo.delete(memo.keys().next().value); return o; })();
    const f0 = t => { const u = mod(t, Tc); return u < Tl ? w * u : Nt * TAU; };
    const Yat = t => { const u = mod(t, Tc); if (u >= Tl) return sim.tab[sim.N] + (sim.tab[0] - sim.tab[sim.N]) * smooth((u - Tl - 0.6) / (Td - 1.2));
      const x = u / Tl * sim.N, i = Math.min(sim.N - 1, Math.floor(x)), v = x - i; return sim.tab[i] * (1 - v) + sim.tab[i + 1] * v; };
    const out = t => { const u = mod(t, Tc); return u < Tl ? 0 : smooth((u - Tl) / 0.6) - smooth((u - Tc + 0.6) / 0.6); };   // pawls thrown out
    // a pawl's point on the teeth: profile x(y) for the bar at Y (face undersides at Y + j p; back from point (0) up to root (-hh))
    const prof = (y, Y) => { const v = y - Y, j = Math.floor(v / p); return -hh * (v - j * p) / p; };
    const onTeeth = (P, L, Y, up) => { let lo = -hh, hi = 0.4; for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2, y = tipY(P, L, x, up); if (x > prof(y, Y)) hi = x; else lo = x; } const x = (lo + hi) / 2; return [x, tipY(P, L, x, up)]; };
    m.baseSpeed = 1;
    const bar = m.kin(0, 0, 0, 2); bar.label = 'ratchet bar';
    m.draw(bar, R => { const j0 = Math.floor(-60 / p), j1 = Math.ceil(26 / p), pts = [[-9, j0 * p]]; for (let j = j0; j < j1; j++) pts.push([0, j * p], [-hh, (j + 1) * p - 1e-3]); pts.push([0, j1 * p], [-9, j1 * p]); R.poly(pts, 'iron', 1.1); R.rect(-11, j1 * p, 13, 2.2, 'iron', 1.1); });
    m.script(bar, t => ({ x: 0, y: Yat(t) - sim.Y0, a: 0 }));
    m.drawUnder(R => { R.ground(-34, -34, 34, -34); const sd = [[-26, -34], [6, -34], [6, -28], [-9, -26], [-9, 14], [-7, 18], [-7, 22], [-15, 22], [-15, 18], [-13, 14], [-13, -26], [-26, -28]]; R.poly(sd, 'iron', 1.2); R.hatchPoly(sd, 1.6);
      R.rect(xg - 2.2, -7, 0.8, 16, 'iron', 0.8); R.rect(xg + 1.4, -7, 0.8, 16, 'iron', 0.8); R.rect(O[0] - 3, -34, 6, O[1] + 34 - 3, 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), f = f0(t), Y = Yat(t), yb = Y - sim.Y0, ee = E(f), C = [xg, Cy(f)], o = out(t);
      R.circle(O[0], O[1], e + 4, 'steel', 1); R.circle(ee[0], ee[1], 4, 'steel', 1.1); R.circle(O[0], O[1], 1, 'ink', 0.5); R.line(O[0], O[1], O[0] + 12 * Math.cos(f + PI), O[1] + 12 * Math.sin(f + PI), 2.4); R.circle(O[0] + 12 * Math.cos(f + PI), O[1] + 12 * Math.sin(f + PI), 1.4, 'wood', 1);
      R.line(ee[0], ee[1], C[0], C[1], 2); R.rect(C[0] - 1.4, C[1] - 1.4, 2.8, 2.8, 'steel', 1);
      const tl = onTeeth(C, lam, yb, true), ts = onTeeth(Sp, lam2, yb, true);
      const swing = (P, tp, ang) => { const a = Math.atan2(tp[1] - P[1], tp[0] - P[0]) + ang; return [P[0] + lam * Math.cos(a), P[1] + lam * Math.sin(a)]; };
      const tl2 = swing(C, tl, -0.5 * o), ts2 = swing(Sp, ts, -0.5 * o);
      R.line(C[0], C[1], tl2[0], tl2[1], 2); R.line(Sp[0], Sp[1], ts2[0], ts2[1], 2); R.pinAt(Sp[0], Sp[1]); R.circle(C[0], C[1], R.lw(3), 'paper', 1);
            R.text(o > 0.01 ? 'pawls thrown out: the bar let down' : 'lifting', 20, 40, { size: 10 }); });
    // ---- what must hold
    m.touch('the bar goes up a whole number of teeth (' + sim.nT + ') per turn, the same every turn', () => { let er = sim.nT >= 1 ? 0 : 1; for (let k = 1; k <= Nt; k++) er = Math.max(er, Math.abs(sim.tab[k * 360] - sim.tab[(k - 1) * 360] - sim.nT * p)); return er; }, 1e-9);
    m.touch('the bar never goes down while lifting, except to settle onto the stop', mm => { const u = mod(mm.phase(), Tc); if (u >= Tl - 0.05) return 0; const a = Yat(mm.phase()), b = Yat(mm.phase() + 0.02); return Math.max(0, a - b - p); }, 1e-9);
    m.touch('whenever the bar stands, a pawl’s point is at the foot of a face under it', mm => { const t = mm.phase(), u = mod(t, Tc); if (u >= Tl) return 0; const x = u / Tl * sim.N, i = Math.round(x), Y = sim.tab[i], f = i / sim.N * Nt * TAU, C = [xg, Cy(f)];
      return Math.min(Math.abs(Y + sim.kS[i] * p - sim.rootS), Math.abs(Y + sim.kL[i] * p - tipY(C, lam, -hh, true))); }, 1e-6);
    m.touch('the eccentric rod keeps its length', mm => { const f = f0(mm.phase()), ee = E(f); return Math.hypot(xg - ee[0], Cy(f) - ee[1]) - ell; }, 1e-9);
    m.measure('Lift', () => (sim.nT * p).toFixed(1) + ' mm (' + sim.nT + ' tooth) per turn of the eccentric');
    m.analysis = { cycle: Tc, input: { label: 'Eccentric', unit: '°', fn: mm => f0(mm.phase()) * 180 / PI },
      // driven while the lifting pawl carries the bar up, held while it rests on the stop: it settles back onto the stop by its weight, and is let down at the end
      outputs: [{ label: 'Bar raised', unit: 'mm', fn: mm => Yat(mm.phase()) - sim.Y0, driven: mm => { const t = mm.phase(); return K.mod(t, Tc) < Tl && Yat(t + 1e-4) > Yat(t - 1e-4) - 1e-9; } }, { label: 'Cross-head', force: false /* the cross-head only carries the lifting pawl: the load is on the bar */, unit: 'mm', fn: mm => Cy(f0(mm.phase())) }], keys: ['travel', 'dwell'],
      extra: [{ label: 'Stroke of the cross-head', unit: 'mm', reduce: 'range', fn: mm => Cy(f0(mm.phase())) }],
      notes: ['The stroke must exceed one tooth for the pawl to take a fresh tooth each turn; what it exceeds by is lost motion. The mechanical advantage is roughly (handle radius) / (eccentric throw). The force figures are for the lifts alone (the bar settles back onto the stop, and is let down at the end, by its own weight); each lift ends with the eccentric at the top of its throw, where the ideal force is unbounded.'] };
    m.setView(-30, -36, 34, 45);
  };
  S[389].params = [
    { key: 'e', label: 'Throw of the eccentric', min: 2, max: 3.2, step: 0.05, value: 2.5, unit: 'mm' },
    { key: 'p', label: 'Pitch of the teeth', min: 2.4, max: 4, step: 0.1, value: 3, unit: 'mm' }
  ];
  S[389].note = 'Brown does not show how the eccentric works the lifting pawl; here its rod works a cross-head in an upright guide, with the pawl hinged to it. Both pawls are thrown out to let the bar down at the end of each lift.';
})();
