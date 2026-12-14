/* No. 206: a rocking lever carries two pawls on one pin: one pulls the ratchet-wheel round as the lever rises, the other pushes it as it falls, so the wheel turns continuously. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: above the ratchet-wheel a lever turns on a fixed shaft (top right, its handle beyond); on a pin at its other end hang
     two curved pawls, a long one reaching round the left of the wheel and a shorter one round the right. As the lever's pin rises, the
     long pawl hooks under a tooth on the left and pulls it up; as the pin falls, the short pawl pushes a tooth on the right down: both
     turn the wheel clockwise, one "in rising and the other in falling". Each pawl slides back over the teeth on its idle stroke.
     The lever is rocked harmonically. The wheel's angle is found once by stepping a cycle: each pawl's point, held at the root of a tooth
     face at its own length from the pin, sets the farthest the wheel can lag; a pawl going the other way rides up the backs and drops in
     behind the next face. After a few cycles this repeats exactly (two teeth per double stroke, a little lost motion at the start of each
     stroke) and that cycle is the table the wheel is read from. The lever's swing is set so each pawl's point sweeps a little over one tooth
     (o.over), and the short pawl's length is trimmed within a tooth so the two share the work. The idle pawls lie on the teeth (K.pawl). */
  const twoPawls = (o = {}) => m => {
    const z = o.z ?? 40, Rw = o.R ?? 21.5, h = o.h ?? 2, step = TAU / z, re = Rw - h;
    const Sft = o.S ?? [11, 38], Ll = o.Ll ?? 11.9, lam0 = o.lam0 ?? Math.atan2(33.5 - 38, -11), over = o.over ?? 1.08;
    const LpL = o.LpL ?? 28.7, LpR0 = o.LpR ?? 25.9;
    m.baseSpeed = o.speed ?? 1.6;
    let amp = 0.19; const lam = ph => lam0 + amp * Math.sin(ph);
    const Qp = ph => [Sft[0] + Ll * Math.cos(lam(ph)), Sft[1] + Ll * Math.sin(lam(ph))];
    const W0 = [0, 0];
    // a pawl point held at radius re: left pawl on the left of the wheel (side chosen by the x of the result), right on the right
    const tipAt = (Q, L, left) => { const A = K.cc(Q, L, W0, re, 1), B = K.cc(Q, L, W0, re, -1); const T = left ? (A[0] < B[0] ? A : B) : (A[0] > B[0] ? A : B); return Math.atan2(T[1], T[0]); };
    // the lever's swing: just enough for each pawl's point to pass over one tooth and a little more (o.over) each stroke
    { let lo = 0.01, hi = 0.6; const sweep = A => { amp = A; let r = Infinity; for (const [L, lf] of [[LpL, true], [LpR0, false]]) { let mn = 1e9, mx = -1e9; for (let i = 0; i <= 64; i++) { const b = tipAt(Qp(i / 64 * TAU), L, lf); mn = Math.min(mn, b); mx = Math.max(mx, b); } r = Math.min(r, mx - mn); } return r; }; // the shorter sweep of the two pawls' points
      for (let i = 0; i < 30; i++) { const md = (lo + hi) / 2; if (sweep(md) < over * step) lo = md; else hi = md; } amp = (lo + hi) / 2; }
    // step the cycle (stateful, but run to its steady state and then tabled: the wheel is read from the table)
    const N = 1200;
    const simulate = (LpR, N) => { const tab = new Float64Array(N + 1), who = new Int8Array(N + 1); let th = 0, nL = Math.floor(tipAt(Qp(0), LpL, true) / step), nR = Math.floor(tipAt(Qp(0), LpR, false) / step), adv = 0;
      const runCycle = keep => { const th0 = th; for (let i = 0; i <= N; i++) { const ph = i / N * TAU, Q = Qp(ph), bL = tipAt(Q, LpL, true), bR = tipAt(Q, LpR, false); let w = 0;
          const cL = bL - nL * step, cR = bR - nR * step; if (cL < th) { th = cL; w = 1; } if (cR < th) { th = cR; w = 2; }
          nL = Math.floor((bL - th) / step + 1e-9); nR = Math.floor((bR - th) / step + 1e-9); if (keep) { tab[i] = th; who[i] = w; } } return th - th0; };
      for (let c = 0; c < 5; c++) adv = runCycle(false);
      adv = runCycle(true); const rise = tab[Math.round(0.75 * N)] - tab[Math.round(0.25 * N)]; return { tab, who, adv, rise, fall: adv - rise }; };
    // the short pawl's length is trimmed (within a tooth) so that the two pawls share the work evenly: each picks up its tooth as the other lets go
    let best = null; for (let k = -6; k <= 6; k++) { const L = LpR0 + k / 6 * 0.7 * step * re, r = simulate(L, 400); const score = Math.min(-r.rise, -r.fall); if (!best || score > best.score + 1e-9) best = { score, L, r }; }
    const LpR = best.L, fin = simulate(LpR, N), { tab, who } = fin, adv = fin.adv;
    const nTeeth = Math.round(-adv / step);
    const thW = ph => { const c = Math.floor(ph / TAU), u = (ph - c * TAU) / TAU * N, i = Math.min(N - 1, Math.floor(u)), f = u - i; return tab[i] + (tab[i + 1] - tab[i]) * f + c * adv; };
    const pushing = ph => who[Math.min(N, Math.ceil(mod(ph, TAU) / TAU * N))]; // a push recorded at i happened between samples i - 1 and i
    // wheel
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'ratchet-wheel';
    const outl = K.ratchetOutline(z, Rw, h, 1);
    m.draw(wheel, R => { R.poly(outl, 'iron', 1.1); R.circle(0, 0, Rw - h - 2.2, null, 0.8); R.circle(0, 0, 5, 'iron', 1.1); R.circle(0, 0, 3.2, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 3.2, 0, TAU, 20), 0.8); R.line(5, 0, 12, 0, 1.4); });
    m.script(wheel, ph => ({ x: 0, y: 0, a: thW(ph) }));
    m.addPin(wheel, m.ground, 0, 0);
    // pawls: the point on the teeth (K.pawl rides the profile; when driving it sits at the root of the face)
    const pawlAng = (ph, L, left) => { const Q = Qp(ph); return K.pawl(Q, L, W0, z, Rw, h, thW(ph), left ? 1 : -1); };
    const pawlShape = (L, bulge, hook) => { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, x = L * u, y = bulge * 4 * u * (1 - u); pts.push([x, y + 1.3 * (1 - u * 0.5)]); }
      for (let i = 24; i >= 0; i--) { const u = i / 24, x = L * u, y = bulge * 4 * u * (1 - u); pts.push([x - (i === 24 ? hook : 0), y - 1.3 * (1 - u * 0.5)]); } return pts; };
    const pL = m.kin(0, 0, 0, 3); pL.label = 'pulling pawl (left)';
    const shL = pawlShape(LpL, 6.5, 0.6); m.draw(pL, R => R.poly(shL, 'steel', 1.1));
    m.script(pL, ph => { const Q = Qp(ph); return { x: Q[0], y: Q[1], a: pawlAng(ph, LpL, true) }; });
    const pR = m.kin(0, 0, 0, 4); pR.label = 'pushing pawl (right)';
    const shR = pawlShape(LpR, -5.5, 0.6); m.draw(pR, R => R.poly(shR, 'steel', 1.1));
    m.script(pR, ph => { const Q = Qp(ph); return { x: Q[0], y: Q[1], a: pawlAng(ph, LpR, false) }; });
    // the lever on its shaft, the pawls' pin at its end, the handle beyond the shaft
    const lever = m.kin(Sft[0], Sft[1], 0, 5); lever.label = 'lever';
    m.draw(lever, R => { const g = R.g; g.beginPath(); g.moveTo(0, -2); g.lineTo(Ll, -1.6); g.arc(Ll, 0, 1.6, -PI / 2, PI / 2); g.lineTo(0, 2); g.lineTo(-11, 1.3); g.lineTo(-13, -1.3); g.lineTo(-11, -1.3); g.closePath(); R.fillStroke('steel', 1.1);
      R.circle(0, 0, 2.8, 'steel', 1.1); R.circle(0, 0, 1.8, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, 1.8, 0, TAU, 16), 0.7); });
    m.script(lever, ph => ({ x: Sft[0], y: Sft[1], a: lam(ph) }));
    lever.pinsLocal = [[Ll, 0]];
    m.drawOver(R => { const ph = m.phase(), w = pushing(ph); R.text(w === 1 ? 'lever rising: the long pawl pulls' : w === 2 ? 'lever falling: the short pawl pushes' : '', -24, -25, { size: 11, align: 'left' }); });

    // checks
    let last = null;
    m.touch('the wheel only ever turns clockwise', mm => { const t = thW(mm.phase()), d = last === null ? 0 : t - last; last = t; return Math.max(0, d); }, 1e-9);
    const advRise = fin.rise, advFall = fin.fall; // wheel turned on the rise and on the fall
    m.touch('the wheel moves on during each stroke (at least half a tooth), a whole number of teeth per double stroke', () => (Math.abs(adv / step - Math.round(adv / step)) < 1e-6 ? 0 : 1) + Math.max(0, 0.5 * step + advRise) + Math.max(0, 0.5 * step + advFall), 1e-9);
    m.touch('the pulling pawl drives only while the lever rises, the pushing pawl only while it falls', mm => { const ph = mm.phase(), w = pushing(ph), rising = Math.cos(ph) < 0; // the pin rises as the lever angle falls
      return w === 0 ? 0 : (w === 1) === rising ? 0 : 1; }, 1e-9);
    m.touch('the driving pawl\'s point bears on the root of a tooth face', mm => { const ph = mm.phase(), w = pushing(ph); if (!w) return 0; const Q = Qp(ph), L = w === 1 ? LpL : LpR, b = tipAt(Q, L, w === 1), u = (b - thW(ph)) / step;
      return Math.abs(u - Math.round(u)) * step * re; }, 0.02);
    m.measure('Wheel', () => nTeeth + ' teeth per double stroke of the lever (' + (-advRise / step).toFixed(2) + ' on the rise, ' + (-advFall / step).toFixed(2) + ' on the fall)');
    m.setView(-30, -27, 32, 47);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Lever', unit: '°', fn: mm => lam(mm.phase()) * deg }, // the lever's own angle (not the phase), so the force block reads lever torque in, wheel torque out
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => -thW(mm.phase()) * deg }, { force: false /* no force block: the lever is the input itself */, label: 'Lever', unit: '°', fn: mm => lam(mm.phase()) * deg }],
      keys: ['travel', 'ratio', 'dwell'],
      extra: [{ label: 'Teeth per double stroke', unit: '', reduce: 'value', fn: () => nTeeth, digits: 0 }]
    };
  };
  S[206] = m => twoPawls(m.params)(m);
  S[206].params = [
    { key: 'z', label: 'Teeth of the ratchet-wheel', min: 24, max: 60, step: 1, value: 40, unit: '' },
    { key: 'over', label: 'Lever stroke, in teeth (the excess is lost motion)', min: 1.02, max: 1.9, step: 0.01, value: 1.08, unit: '' }
  ];
})();
