/* No. 373: Robert's apparatus showing that the friction of a wheel carriage grows with its load and not with its speed: a loaded wagon stands on a turning wheel, held by a spring indicator. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: a large wheel, turned by a band on a pulley on its axle; a loaded wagon stands on its top, its wheels rolling on
     the rim; a rod from the wagon to a spring indicator holds the wagon where it is. The rim drags the wagon back with the wagon's
     rolling resistance, which the spring measures. Shown: slow, then fast with the same load (the reading does not change), then a
     second load put on (the reading doubles), slow and fast again. The drag is taken as mu W (mu = rolling resistance ratio), the
     spring as linear: the wagon gives back by F/k and the indicator's arm turns with it. The wagon's wheels roll on the rim without
     slipping: carried round the rim's centre by beta and the rim turning by Phi, each turns ((Rb + rw) beta - Rb Phi)/rw. */
  S[373] = m => {
    const { Rb, rw } = m.params, O = [-12, -10], rp = 6, W1 = 1, kS = 0.55, Ts = 4;   // the spring: 1.5 mm of give for the first load (×1) at mu = ...
    const spd = [0.25, 0.9, 0.25, 0.9], load = [1, 1, 2, 2], Tc = 4 * Ts;
    m.baseSpeed = 1;
    const Phi = t => K.piecewise(t, [Ts, Ts, Ts, Ts], spd);
    const stage = t => Math.floor(mod(t, Tc) / Ts);
    const Wt = t => { const u = mod(t, Tc); return 1 + smooth((u - 2 * Ts + 0.9) / 0.8) - smooth((u - Tc + 0.9) / 0.8); };   // the load (in units of the first)
    const give = t => kS * Wt(t);                                                     // the wagon gives back (left) by F/k
    const xw0 = [O[0] - 6, O[0] + 6];
    const wheelC = (t, i) => { const x = xw0[i] - give(t), d = Rb + rw; return [x, O[1] + Math.sqrt(d * d - (x - O[0]) * (x - O[0]))]; };
    const beta = (t, i) => { const c = wheelC(t, i); return Math.atan2(c[1] - O[1], c[0] - O[0]); };
    const wAng = (t, i) => ((Rb + rw) * (beta(t, i) - beta(0, i)) - Rb * Phi(t)) / rw;
    const xd = 30, yd = O[1] + Rb + rw + 4, ra = 3, yq = O[1] + Rb + 2 * rw + 1.5, xq0 = O[0] + 10, Lrod = Math.hypot(xd - xq0, yd - ra - yq);
    const armAng = t => { const Q = [xq0 - give(t), yq]; let lo = -1.4, hi = 1.4; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2, P = [xd - ra * Math.sin(mid), yd - ra * Math.cos(mid)];
      if (Math.hypot(P[0] - Q[0], P[1] - Q[1]) > Lrod) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const big = m.kin(O[0], O[1], 0, 1); big.label = 'large wheel';
    m.draw(big, R => { R.circle(0, 0, Rb, 'iron', 1.3); R.circle(0, 0, Rb - 2, 'paper', 1); for (let i = 0; i < 6; i++) { const a = i * PI / 3; R.g.save(); R.g.rotate(a); R.rect(0, -0.8, Rb - 2, 1.6, 'iron', 0.9); R.g.restore(); }
      R.circle(0, 0, rp, 'iron', 1.1); R.circle(0, 0, rp - 1.2, null, 0.6); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; R.line(0, 0, (rp - 1.2) * Math.cos(a), (rp - 1.2) * Math.sin(a), 0.8); } R.circle(0, 0, 1.4, 'steel', 1); });
    m.script(big, t => ({ x: O[0], y: O[1], a: Phi(t) }));
    m.addPin(big, m.ground, O[0], O[1]);
    const wheels = [0, 1].map(i => { const b = m.kin(0, 0, 0, 3); b.label = 'wagon wheel ' + (i + 1);
      m.draw(b, R => { R.circle(0, 0, rw, 'iron', 1.1); R.circle(0, 0, rw * 0.3, 'steel', 0.8); for (let k = 0; k < 6; k++) { const a = k * PI / 3; R.line(0, 0, rw * 0.9 * Math.cos(a), rw * 0.9 * Math.sin(a), 0.6); } });
      m.script(b, t => { const c = wheelC(t, i); return { x: c[0], y: c[1], a: wAng(t, i) }; }); return b; });
    m.drawUnder(R => { R.ground(-46, -36, 46, -36); R.poly([[O[0] - 18, -36], [O[0] - 1, O[1]], [O[0] + 1, O[1]], [O[0] + 18, -36]], null, 1.1);
      R.line(O[0] - 18, -36, O[0] - 1, O[1], 2.4); R.line(O[0] + 18, -36, O[0] + 1, O[1], 2.4); R.rect(xd - 1, -36, 2, yd - 3 + 36, 'wood', 1); });
    m.drawOver(R => {
      const t = m.phase(), c0 = wheelC(t, 0), c1 = wheelC(t, 1), yB = Math.max(c0[1], c1[1]) + 0.5, xa = (c0[0] + c1[0]) / 2, Wn = Wt(t);
      // the wagon and its load
      R.poly([[xa - 10, yB], [xa + 10, yB], [xa + 11.5, yB + 4.5], [xa - 11.5, yB + 4.5]], 'wood', 1.1);
      for (let k = 0; k < 4; k++) R.rect(xa - 9 + k * 4.6, yB + 4.5, 4, 3, 'iron', 0.9);
      if (Wn > 1.02) { const h = (Wn - 1) * 3.2; for (let k = 0; k < 4; k++) R.rect(xa - 9 + k * 4.6, yB + 7.5 + 6 * (1 - (Wn - 1)), 4, Math.min(3, h), 'iron', 0.9); }
      // the rod and the indicator: dial, spring and needle
      const al = armAng(t), P = [xd - ra * Math.sin(al), yd - ra * Math.cos(al)], Q = [xq0 - give(t), yq];
      R.line(Q[0], Q[1], P[0], P[1], 1.4); R.circle(Q[0], Q[1], R.lw(3), 'paper', 1);
      R.circle(xd, yd, 7, 'paper', 1.2); for (let k = 0; k <= 8; k++) { const a = PI / 2 + 0.5 - k * 0.25; R.line(xd + 5.6 * Math.cos(a), yd + 5.6 * Math.sin(a), xd + 6.6 * Math.cos(a), yd + 6.6 * Math.sin(a), 0.6); }
      const sp = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * 3 * TAU + al * u, r = 1 + 3.6 * u; sp.push([xd + r * Math.cos(a), yd + r * Math.sin(a)]); } R.polyline(sp, 'ink', 0.5);
      R.line(xd, yd, P[0], P[1], 1.4); const na = PI / 2 + 0.5 - al * 1.6; R.line(xd, yd, xd + 5.8 * Math.cos(na), yd + 5.8 * Math.sin(na), 1.3, 'accent'); R.circle(xd, yd, 0.7, 'ink', 0.5);
      // the driving band from the left
      const tp = K.tangentLine([-60, 30], 0, O, rp), tq = K.tangentLine(O, rp, [-60, 22], 0); R.line(tp[0][0], tp[0][1], tp[1][0], tp[1][1], 1.4); R.line(tq[0][0], tq[0][1], tq[1][0], tq[1][1], 1.4);
      R.arrowArc(O[0], O[1], Rb + 2.5, PI * 0.65, PI * 0.85);
      const s = stage(t); R.text((s % 2 ? 'fast' : 'slow') + (Wn < 1.02 ? ', one load' : Wn > 1.98 ? ', two loads' : s === 1 ? ', second load going on' : ', second load coming off') + ': reading ' + (Wn).toFixed(2), 0, -40.5, { size: 10 });
    });
    // ---- what must hold
    for (const i of [0, 1]) m.touch('wagon wheel ' + (i + 1) + ' stands on the rim', mm => { const p = wheels[i].body.getPosition(); return Math.hypot(p.x - O[0], p.y - O[1]) - Rb - rw; }, 1e-9);
    m.rel('the wagon wheels roll on the rim: Rb/rw times as fast, the other way (load steady)', big, wheels[0], -Rb / rw, 1e-6, mm => { const u = mod(mm.phase(), Tc); return u < 2 * Ts - 1 || (u > 2 * Ts + 0.1 && u < Tc - 1); });
    m.touch('the reading is the same slow or fast (same load)', () => Math.abs(armAng(0.5 * Ts) - armAng(1.5 * Ts)) + Math.abs(armAng(2.5 * Ts) - armAng(3.5 * Ts)), 1e-9);
    m.touch('twice the load gives twice the pull (the wagon gives back twice as far)', () => Math.abs(give(2.5 * Ts) - 2 * give(0.5 * Ts)), 1e-9);
    m.touch('the rod keeps its length', mm => { const t = mm.phase(), al = armAng(t), P = [xd - ra * Math.sin(al), yd - ra * Math.cos(al)]; return Math.hypot(P[0] - xq0 + give(t), P[1] - yq) - Lrod; }, 1e-6);
    m.measure('Indicator', () => 'follows the load, not the speed');
    m.analysis = { cycle: Tc, input: { label: 'Large wheel', unit: '°', fn: mm => Phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Pull on the indicator (× the first load’s)', unit: '', fn: mm => Wt(mm.phase()) }, { label: 'Wagon wheel', unit: '°', force: false /* turned by friction on the large wheel; the load is the rolling resistance read on the indicator, not a torque on its axle */, fn: () => wheels[0].body.getAngle() * 180 / PI }],
      keys: ['travel'], notes: ['Roberts found the pull the same at every speed and in proportion to the load: rolling resistance behaves like Coulomb friction, F = mu W.'] };
    m.setView(-46, -43, 46, 30);
  };
  S[373].params = [
    { key: 'Rb', label: 'Large wheel radius', min: 14, max: 22, step: 0.5, value: 20, unit: 'mm' },
    { key: 'rw', label: 'Wagon wheel radius', min: 2, max: 4.5, step: 0.25, value: 3, unit: 'mm' }
  ];
})();
