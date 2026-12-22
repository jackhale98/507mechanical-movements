/* No. 370: motion for polishing mirrors: a crank works a long bar guided between pins, and a click worked by an eccentric turns the ratchet wheel (with the mirror) on the bar a little each turn. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure: the crank on the upper rail; the long bar hangs from its pin and passes between two pins on the lower rail
     (so it slides and swings about the gap); the ratchet wheel, with the mirror fast to it, turns on a stud on the bar; an eccentric
     on the crank shaft works, by a rod, a lever on the wheel's stud that carries the click. The bar's own motion swings the lever
     relative to the bar, back and forth once a turn; the click drives the wheel on its forward swing and slips back over the teeth.
     The click is worked out by contact: its point rests on the teeth (a sawtooth: each face square, each back sloping) and either
     slides on a back or, meeting a face, carries the wheel on; turn after turn is run until one repeats. So the mirror is carried
     round the crank's circle, swung with the bar, and turned a few teeth each stroke: the pattern on the glass repeats only when the wheel has come round to a whole turn. */
  const memo = new Map(), leverOf = (r, e) => Math.max(10, r + e + 0.3);   // the click's lever: Brown's, or long enough to follow the eccentric rod's whole travel
  S[370] = m => {
    const { r, e } = m.params, z = Math.round(m.params.z), O = [0, 0], G = [5, -62], dW = 44, Rr = 6, hh = 1.5, lam = leverOf(r, e), Lp = lam - 2.5, bet = PI / 2;
    const step = TAU / z;
    const C = f => [O[0] + r * Math.cos(f), O[1] + r * Math.sin(f)], E = f => [O[0] + e * Math.cos(f + bet), O[1] + e * Math.sin(f + bet)];
    const barA = f => { const c = C(f); return Math.atan2(G[1] - c[1], G[0] - c[0]); };
    const Wc = f => { const c = C(f), a = barA(f); return [c[0] + dW * Math.cos(a), c[1] + dW * Math.sin(a)]; };
    const u0 = [Math.cos(0.35), Math.sin(0.35)], K0 = [Wc(0)[0] + lam * u0[0], Wc(0)[1] + lam * u0[1]], E0 = E(0), ell = Math.hypot(K0[0] - E0[0], K0[1] - E0[1]);
    const side = (() => { const a = K.cc(E0, ell, Wc(0), lam, 1); return Math.hypot(a[0] - K0[0], a[1] - K0[1]) < 1e-6 ? 1 : -1; })();
    const Kp = f => K.cc(E(f), ell, Wc(f), lam, side);
    const psi = f => { const k = Kp(f), w = Wc(f); return K.wrap(Math.atan2(k[1] - w[1], k[0] - w[0]) - barA(f)); };   // lever, relative to the bar
    const sawR = al => Rr - hh + hh * (mod(al, step) / step);
    // the click's point, in the bar's frame: on the circle Lp about the click's pivot (the lever's end), at radius rho from the stud; the trailing one
    const tipAt = (ps, rho) => { const P = [lam * Math.cos(ps), lam * Math.sin(ps)], a = K.cc(P, Lp, [0, 0], rho, 1), b = K.cc(P, Lp, [0, 0], rho, -1), pa = Math.atan2(P[1], P[0]);
      return K.wrap(Math.atan2(a[1], a[0]) - pa) < K.wrap(Math.atan2(b[1], b[0]) - pa) ? a : b; };
    const key = [r, e, z].join();
    const run = memo.get(key) || (() => {
      const N = 720; let w = 0, kk = null; const tabs = [];
      for (let rep = 0; rep < 6; rep++) { const tab = new Float64Array(N + 1);
        for (let i = 0; i <= N; i++) { const f = (rep + i / N) * TAU, ps = psi(f); let al = 0, rho = Rr - hh / 2;
          for (let it = 0; it < 8; it++) { const tp = tipAt(ps, rho); al = Math.atan2(tp[1], tp[0]) - w; if (kk === null) kk = Math.floor(al / step); rho = Rr - hh + hh * Math.min(1, Math.max(0, (al - kk * step) / step)); }
          if (al < kk * step) { const tp = tipAt(ps, Rr - hh); w = Math.atan2(tp[1], tp[0]) - kk * step - 1e-9; }   // on a face: it carries the wheel round (clockwise)
          else if (al >= (kk + 1) * step) kk++;                                                                    // over a tooth's point: drops into the next space
          tab[i] = w; }
        tabs.push(tab); if (rep >= 2) { const a = tabs[rep], b = tabs[rep - 1], adv = a[N] - a[0]; let er = 0; for (let i = 0; i <= N; i++) er = Math.max(er, Math.abs(a[i] - b[i] - adv)); if (er < 1e-7) break; } }
      const tab = tabs[tabs.length - 1], prev = tabs[tabs.length - 2], adv = tab[N] - tab[0], nT = Math.round(-adv / step); let er = 0; for (let i = 0; i <= N; i++) er = Math.max(er, Math.abs(tab[i] - prev[i] - adv));
      const at = f => { const c = Math.floor(f / TAU), x = (f / TAU - c) * N, i = Math.min(N - 1, Math.floor(x)), v = x - i; return c * adv + (tab[i] * (1 - v) + tab[i + 1] * v) - tab[0]; };
      const o = { at, adv, nT, er, N }; memo.set(key, o); if (memo.size > 20) memo.delete(memo.keys().next().value); return o; })();
    const wRel = f => run.at(f);
    m.baseSpeed = 0.8;
    const ratchet = []; for (let i = 0; i < z; i++) { const a0 = i * step; ratchet.push([(Rr - hh) * Math.cos(a0 + 1e-3), (Rr - hh) * Math.sin(a0 + 1e-3)]); for (let j = 1; j <= 6; j++) { const a = a0 + step * j / 6 - 1e-3; ratchet.push([sawR(a) * Math.cos(a), sawR(a) * Math.sin(a)]); } }
    // ---- parts
    const crank = m.kin(O[0], O[1], 0, 4); crank.label = 'crank';
    m.draw(crank, R => { R.link(r, 3, 'iron', [0, r], null, []); R.circle(0, 0, e + 1.4, 'steel', 1); R.circle(0, 0, 1, 'paper', 1); });
    m.script(crank, f => ({ x: O[0], y: O[1], a: f }));
    m.addPin(crank, m.ground, O[0], O[1]);
    const bar = m.kin(0, 0, 0, 2); bar.label = 'long bar';
    m.draw(bar, R => { R.link(78, 4, 'wood', [0, dW], null, []); });
    m.script(bar, f => { const c = C(f); return { x: c[0], y: c[1], a: barA(f) }; });
    const wh = m.kin(0, 0, 0, 3); wh.label = 'ratchet wheel and mirror';
    m.draw(wh, R => { const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.circle(0, 0, 15, null, 0.9); R.line(0, 0, 15, 0, 0.9); g.restore(); R.poly(ratchet, 'brass', 1); R.circle(0, 0, 1.6, 'steel', 1); R.line(1.6, 0, Rr - hh - 0.5, 0, 1.2); });
    m.script(wh, f => { const w = Wc(f); return { x: w[0], y: w[1], a: barA(f) + wRel(f) }; });
    const lev = m.kin(0, 0, 0, 4); lev.label = 'click lever';
    m.draw(lev, R => { R.link(lam, 2.2, 'steel', [0, lam], null, []); });
    m.script(lev, f => { const w = Wc(f); return { x: w[0], y: w[1], a: barA(f) + psi(f) }; });
    const clk = m.kin(0, 0, 0, 5); clk.label = 'click';
    const tipBar = f => { const ps = psi(f), w = wRel(f), tr = tipAt(ps, Rr - hh), fr = mod(Math.atan2(tr[1], tr[0]) - w, step) / step;
      if (fr > 1 - 3e-3 || fr < 3e-3) return tr;                                       // at the foot of a face (driving)
      let rho = Rr - hh / 2, tp = null; for (let it = 0; it < 14; it++) { tp = tipAt(ps, rho); rho = sawR(Math.atan2(tp[1], tp[0]) - w); } return tp; };
    m.draw(clk, R => { R.poly([[0, -0.6], [Lp - 0.8, -0.3], [Lp, 0], [Lp - 0.8, 0.3], [0, 0.6]], 'steel', 0.9); R.circle(0, 0, 0.7, 'paper', 0.8); });
    m.script(clk, f => { const ps = psi(f), P = [lam * Math.cos(ps), lam * Math.sin(ps)], tp = tipBar(f), a = barA(f), w = Wc(f), ca = Math.cos(a), sa = Math.sin(a);
      return { x: w[0] + P[0] * ca - P[1] * sa, y: w[1] + P[0] * sa + P[1] * ca, a: a + Math.atan2(tp[1] - P[1], tp[0] - P[0]) }; });
    m.drawUnder(R => { R.rect(-30, 3, 60, 5, 'wood', 1.1); R.rect(-30, G[1] - 7, 60, 5, 'wood', 1.1); R.circle(G[0] - 3.3, G[1] - 1, 1.2, 'steel', 1); R.circle(G[0] + 3.3, G[1] - 1, 1.2, 'steel', 1); });
    m.drawOver(R => { const f = m.phase(), k = Kp(f), ee = E(f); R.line(ee[0], ee[1], k[0], k[1], 1.6); R.circle(ee[0], ee[1], e + 1.4, null, 0.9); R.circle(k[0], k[1], R.lw(3), 'paper', 1);
      const c = C(f); R.circle(c[0], c[1], R.lw(3.4), 'paper', 1); R.arrowArc(O[0], O[1], r + 4, PI * 0.1, PI * 0.5); });
    // ---- what must hold
    m.touch('contact run: the wheel goes on exactly ' + run.nT + ' teeth (clockwise on the bar) per turn, the same every turn', () => run.er + Math.abs(run.adv + run.nT * step) + (run.nT >= 1 ? 0 : 1), 1e-6);
    m.touch('the wheel never turns back on the bar (the click holds it)', mm => { const f = mm.phase(); return Math.max(0, wRel(f + 0.01) - wRel(f) - 1e-9); }, 1e-9);
    m.touch('the click’s point rests on the teeth', mm => { const f = mm.phase(), tp = tipBar(f), al = Math.atan2(tp[1], tp[0]) - wRel(f); const d = Math.abs(Math.hypot(tp[0], tp[1]) - sawR(al)), fr = mod(al, step) / step; return fr > 1 - 3e-3 || fr < 3e-3 ? 0 : d; }, 0.03);
    m.touch('the bar passes between the guide pins (its line through the gap)', mm => { const f = mm.phase(), c = C(f), a = barA(f); return (G[0] - c[0]) * Math.sin(a) - (G[1] - c[1]) * Math.cos(a); }, 1e-9);
    m.touch('the eccentric rod and the lever keep their lengths', mm => { const f = mm.phase(), k = Kp(f), ee = E(f), w = Wc(f); return Math.abs(Math.hypot(k[0] - ee[0], k[1] - ee[1]) - ell) + Math.abs(Math.hypot(k[0] - w[0], k[1] - w[1]) - lam); }, 1e-6);
    let reps = z; for (let k = 1; k <= z; k++) if (k * run.nT % z === 0) { reps = k; break; }   // turns of the crank until the wheel stands on the bar as at first
    m.measure('Mirror', () => 'turns ' + run.nT + ' of ' + z + ' teeth on the bar per turn of the crank');
    const mp = f => { const w = Wc(f), a = barA(f) + wRel(f); return [w[0] + 15 * Math.cos(a), w[1] + 15 * Math.sin(a)]; };
    m.analysis = { input: { label: 'Crank', unit: '°', fn: mm => mm.phase() * 180 / PI, effort: { value: 200 * r / 1000, label: 'Hand on the crank, 200 N at ' + r + ' mm' } },
      outputs: [{ label: 'A point on the mirror’s edge', kind: 'path', unit: 'mm', x: mm => mp(mm.phase())[0], y: mm => mp(mm.phase())[1], origin: Wc(PI / 2) },
        { label: 'Wheel on the bar (clockwise)', unit: '°', fn: mm => -wRel(mm.phase()) * 180 / PI }, { label: 'Bar, swing', unit: '°', fn: mm => barA(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell'], notes: ['Each turn of the crank moves the wheel on ' + run.nT + ' of its ' + z + ' teeth, so ' + (reps === z ? 'the strokes fall on the glass in ' + z + ' different directions before they repeat: as many as the wheel can give.' : 'the strokes fall on the glass in ' + reps + ' different directions and then repeat. A number of teeth that ' + run.nT + ' doesn’t go into evenly would vary them more.')] };
    m.setView(-32, G[1] - 22, 32, r + 7);
  };
  S[370].params = [
    { key: 'r', label: 'Crank radius', min: 4, max: 10, step: 0.5, value: 7, unit: 'mm' },
    { key: 'e', label: 'Eccentric throw', min: 0, max: 4, step: 0.25, value: 2.5, unit: 'mm' },
    { key: 'z', label: 'Teeth on the ratchet wheel', min: 12, max: 40, step: 1, value: 24, unit: '' }
  ];
  S[370].feasible = p => { const O = [0, 0], G = [5, -62], dW = 44, lam = leverOf(p.r, p.e), C = f => [p.r * Math.cos(f), p.r * Math.sin(f)], E = f => [p.e * Math.cos(f + Math.PI / 2), p.e * Math.sin(f + Math.PI / 2)];
    const W = f => { const c = C(f), a = Math.atan2(G[1] - c[1], G[0] - c[0]); return [c[0] + dW * Math.cos(a), c[1] + dW * Math.sin(a)]; };
    const K0 = [W(0)[0] + lam * Math.cos(0.35), W(0)[1] + lam * Math.sin(0.35)], ell = Math.hypot(K0[0] - E(0)[0], K0[1] - E(0)[1]);
    for (let i = 0; i < 360; i++) { const f = i / 360 * 2 * Math.PI, w = W(f), e = E(f), d = Math.hypot(w[0] - e[0], w[1] - e[1]); if (d > ell + lam - 0.2 || d < ell - lam + 0.2) return 'The eccentric rod cannot follow the bar all the way round: the click’s lever would be pulled straight.'; }
    return null; };
  S[370].note = 'Brown gives no proportions; the click’s lever, rod and eccentric are placed as his figure suggests. The bar is taken to swing about the gap between the two guide pins.';
})();
