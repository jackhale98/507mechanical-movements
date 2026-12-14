/* No. 451: force pump with an air-chamber on the delivery: the air, squeezed on the down-stroke and expanding on the up-stroke, keeps the outflow steady. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const W = (R, x, y, w, h) => { if (w > 0 && h > 0) { R.g.fillStyle = R.colors.water; R.g.fillRect(x, y, w, h); } };
  const wall = (R, x, y, w, h) => { R.rect(x, y, w, h, 'iron', 1); R.hatchRect(x, y, w, h, 1.2); };
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the barrel on the right with a solid piston, worked by a hand lever whose fulcrum is a short swinging link on the
     barrel's top (so the rod keeps upright); the suction valve at the barrel's foot; from the foot a passage to the delivery valve under
     the bulb-shaped air-chamber on the left; two outlets from the chamber: a pipe down through its top dipping below the water, and a
     bent pipe from its side. The down-stroke forces water through the delivery valve into the chamber faster than it leaves, so the
     level rises and the air is squeezed; on the up-stroke the delivery valve is shut and the air, expanding, keeps the water flowing
     out. Here the outflow is drawn steady at the mean rate of the pump, and the chamber's level is exactly what is pumped in less what
     has gone out. */
  S[451] = m => {
    const { d, s, Dc } = m.params, k2 = (d / Dc) ** 2, rb = d / 2, xp = 22, y0 = -10, Lr = 30, yb = -30;
    const xc = -14, cw = Dc, cBot = -22, cTop = 22, mouth = -16;
    const yP = t => y0 + s / 2 * Math.cos(t), vP = t => -s / 2 * Math.sin(t);
    const tt = t => K.mod(t, TAU);
    // water in the chamber above its mean (as a height in the chamber): pumped in on the down-stroke, out at the mean rate always
    const dV = t => { const u = tt(t), D = u < PI ? s / 2 * (1 - Math.cos(u)) : s; return D - s * u / TAU; };
    const dVmean = (() => { let a = 0; for (let i = 0; i < 360; i++) a += dV(i / 360 * TAU); return a / 360; })();
    const yw0 = -4, yw = t => yw0 + k2 * (dV(t) - dVmean);
    const v0 = s * 0.05, delOpen = t => K.smooth(K.clamp(-vP(t) / v0, 0, 1)), sucOpen = t => K.smooth(K.clamp(vP(t) / v0, 0, 1));
    // the lever: fulcrum link from F0 (length lk) to F; F to the rod's pin P is a; the handle runs on to b
    const a = 16, lk = 8, b = 50, F0 = [xp - a, y0 + Lr - lk];
    const pinP = t => [xp, yP(t) + Lr];
    const sideF = (() => { const P = pinP(0), c1 = K.cc(F0, lk, P, a, 1), c2 = K.cc(F0, lk, P, a, -1); return c1[1] > c2[1] ? 1 : -1; })();
    const Fof = t => K.cc(F0, lk, pinP(t), a, sideF);
    m.baseSpeed = 1.5;
    const lever = m.kin(0, 0, 0, 5); lever.label = 'hand lever';
    m.draw(lever, R => { R.link(a, 3, 'iron', [0, a], null, []); R.poly([[a, -1.5], [b * 0.6, -2.5], [b, -9], [b, -6], [b * 0.6, 0.5], [a, 1.5]], 'iron', 1.1); R.circle(b, -7.5, 2.4, 'iron', 1.1); });
    m.script(lever, t => { const F = Fof(t), P = pinP(t); return { x: F[0], y: F[1], a: Math.atan2(P[1] - F[1], P[0] - F[0]) }; });
    const link = m.kin(F0[0], F0[1], 0, 4); link.label = 'fulcrum link';
    m.draw(link, R => R.link(lk, 2.4, 'iron', [0, lk], null, []));
    m.script(link, t => { const F = Fof(t); return { x: F0[0], y: F0[1], a: Math.atan2(F[1] - F0[1], F[0] - F0[0]) }; });
    const piston = m.kin(xp, 0, 0, 3); piston.label = 'piston';
    m.draw(piston, R => { R.rect(-rb, -3, 2 * rb, 5, 'brass', 1.1); R.rect(-1, 2, 2, Lr - 2, 'steel', 1); });
    m.script(piston, t => ({ x: xp, y: yP(t), a: 0 }));
    m.drawUnder(R => { const t = m.phase(), y = yP(t), lv = yw(t), gg = R.g;
      // well and suction pipe
      W(R, xp - 16, -62, 32, 6); R.line(xp - 16, -56, xp + 16, -56, 0.6); W(R, xp - 2.5, -60, 5, 60 + yb - 2);
      R.line(xp - 2.6, -60, xp - 2.6, yb - 2, 1.3); R.line(xp + 2.6, -60, xp + 2.6, yb - 2, 1.3);
      // barrel full of water below the piston; foot with the valve seat
      W(R, xp - rb, yb, 2 * rb, y - 3 - yb);
      wall(R, xp - rb - 2.2, yb + 4, 2.2, 22 - yb - 4 - 8); wall(R, xp + rb, yb - 2, 2.2, 22 - yb - 6); wall(R, xp - rb - 2.2, 12, 2 * rb + 4.4, 2);
      wall(R, xp - rb - 2.2, yb - 4, 2 * rb + 4.4, 2); W(R, xp - rb, yb - 2, 2 * rb, 2);
      // the passage from the barrel's foot to the delivery valve under the chamber
      W(R, xc, yb, xp - rb - xc, 4); wall(R, xc - 2, yb - 2.2, xp - rb - xc + 2, 2.2); wall(R, xc + 4, yb + 4, xp - rb - 2.2 - xc - 4, 2.2);
      W(R, xc - 2, yb, 6, cBot - yb + 1); wall(R, xc - 4.2, yb - 2.2, 2.2, cBot - yb + 2.2);
      // the air chamber: water below the level, air above
      const cx0 = xc - cw / 2;
      W(R, cx0, cBot + 1, cw, lv - cBot - 1);
      gg.save(); gg.globalAlpha = 0.18; R.rect(cx0, lv, cw, cTop - lv, 'steel', 0.1); gg.restore();
      R.poly([[cx0 - 2, cBot - 1], [cx0, cBot - 1], [cx0, cTop - 6], [cx0 + 4, cTop], [cx0 + cw - 4, cTop], [cx0 + cw, cTop - 6], [cx0 + cw, cBot - 1], [cx0 + cw + 2, cBot - 1], [cx0 + cw + 2, cTop - 5], [cx0 + cw - 3, cTop + 2], [cx0 + 3, cTop + 2], [cx0 - 2, cTop - 5]], 'iron', 1);
      R.rect(cx0 - 2, cBot - 1, xc - 2 - cx0 + 2, 2, 'iron', 1); R.rect(xc + 4, cBot - 1, cx0 + cw + 2 - xc - 4, 2, 'iron', 1);
      // outlet 1: a pipe down through the top, its mouth under the water; outlet 2: a bent pipe from the side
      const xo = xc + 6.5; W(R, xo - 1.5, mouth, 3, 40 - mouth); R.line(xo - 1.6, mouth, xo - 1.6, 40, 1.2); R.line(xo + 1.6, mouth, xo + 1.6, 40, 1.2);
      W(R, cx0 - 16, -16, 16, 3); W(R, cx0 - 16, -16, 3, 24); R.line(cx0 - 2, -13, cx0 - 13, -13, 1.2); R.line(cx0 - 13, -13, cx0 - 13, 8, 1.2); R.line(cx0 - 2, -16, cx0 - 16, -16, 1.2); R.line(cx0 - 16, -16, cx0 - 16, 8, 1.2);
      // the lever's link bracket
      R.poly([[F0[0] - 1.5, F0[1]], [F0[0] + 1.5, F0[1]], [xp - rb - 2.2, 12], [xp - rb - 2.2, 9], [F0[0] - 1.5, F0[1] - 3]], 'iron', 1);
    });
    m.drawOver(R => { const t = m.phase(), so = sucOpen(t), dO = delOpen(t), gg = R.g, v = vP(t);
      gg.save(); gg.translate(xp, yb - 2 + 2.4 * so); R.rect(-3.4, 0, 6.8, 1.2, 'iron', 1); gg.restore();
      gg.save(); gg.translate(xc + 0.5, cBot + 1 + 2.4 * dO); R.rect(-3.4, 0, 6.8, 1.2, 'iron', 1); gg.restore();
      // the steady outflow at both outlets
      arrow(R, xc + 6.5, 30, xc + 6.5, 38); arrow(R, cx0f - 14.5, -2, cx0f - 14.5, 6);
      if (dO > 0.3) arrow(R, xc + 1, cBot - 6, xc + 1, cBot - 1);
      if (so > 0.3) arrow(R, xp, yb - 10, xp, yb - 5);
      R.pinAt(F0[0], F0[1]);
      R.text(v < -0.2 ? 'down-stroke: delivery valve open, the air is squeezed' : v > 0.2 ? 'up-stroke: delivery valve shut, the air keeps the flow' : '', 0, 46, { size: 9.5 });
      R.text('air', xc, (yw(t) + cTop) / 2, { size: 9 });
    });
    const cx0f = xc - cw / 2;
    // ---- what must hold
    m.touch('suction valve shut on the down-stroke, delivery valve shut on the up-stroke', mm => { const t = mm.phase(); return vP(t) < 0 ? sucOpen(t) : delOpen(t); }, 1e-4);
    m.rel('up-stroke: the chamber’s level falls steadily (only the outflow)', mm => mm.phase(), mm => yw(mm.phase()), -k2 * s / TAU, 0.01, mm => vP(mm.phase()) > 0.05);
    m.touch('chamber level = what came in through the delivery valve less the steady outflow', mm => { const t = mm.phase(), h = 1e-3; return (yw(t + h) - yw(t - h)) / (2 * h) - k2 * (Math.max(0, -vP(t)) - s / TAU); }, 0.01);
    m.touch('the outlet pipe’s mouth stays under water and air stays in the chamber', mm => { const l = yw(mm.phase()); return Math.max(0, mouth + 1 - l) + Math.max(0, l - (cTop - 4)); }, 1e-9);
    m.touch('the rod keeps upright: the lever’s pin is on the rod', mm => { const F = Fof(mm.phase()), P = pinP(mm.phase()); return Math.hypot(P[0] - F[0], P[1] - F[1]) - a; }, 1e-6);
    m.setView(-50, -64, 70, 50);
    const air = t => cTop - 2 - yw(t);
    m.measure('Air pressure swing', () => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 72; i++) { const v = air(i / 72 * TAU); lo = Math.min(lo, v); hi = Math.max(hi, v); } return '±' + (50 * (hi - lo) / ((hi + lo) / 2)).toFixed(1) + '%'; });
    const knob = t => { const F = Fof(t), P = pinP(t), g = Math.atan2(P[1] - F[1], P[0] - F[0]); return [F[0] + b * Math.cos(g) + 7.5 * Math.sin(g), F[1] + b * Math.sin(g) - 7.5 * Math.cos(g)]; };
    m.analysis = {
      // the input is the knob's fall (the lever's fulcrum is on a swinging link, so its angle is not a turning effort)
      input: { label: 'Knob, down', unit: 'mm', fn: mm => knob(0)[1] - knob(mm.phase())[1], effort: { value: 200, label: 'Hand on the knob' } }, cycle: TAU,
      outputs: [{ label: 'Chamber level', unit: 'mm', force: false /* a water level: it carries no load */, fn: mm => yw(mm.phase()) }, { label: 'Piston', unit: 'mm', fn: mm => yP(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Air pressure swing (from the air’s volume), each way', unit: '%', reduce: 'value', fn: mm => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 72; i++) { const v = air(i / 72 * TAU); lo = Math.min(lo, v); hi = Math.max(hi, v); } return 50 * (hi - lo) / ((hi + lo) / 2); } }],
      notes: ['The force on the piston ÷ its area is the pressure it works against: on a 75 mm (3 in) barrel each kN is 2.3 bar, a head of about 23 m of water.', 'The pump delivers only on the down-stroke; the chamber stores the surplus and gives it out on the up-stroke. The larger the chamber against the barrel, the smaller the swing of its level and of the air’s pressure, and the steadier the flow.']
    };
  };
  S[451].params = [
    { key: 'd', label: 'Barrel bore', min: 8, max: 14, step: 0.5, value: 12, unit: 'mm' },
    { key: 's', label: 'Piston stroke', min: 8, max: 16, step: 0.5, value: 14, unit: 'mm' },
    { key: 'Dc', label: 'Air-chamber width', min: 14, max: 24, step: 0.5, value: 20, unit: 'mm' }
  ];
  S[451].note = 'The outflow is drawn steady, as Brown says; in fact it varies a little with the air’s pressure, by the amount shown in the readout.';
})();
