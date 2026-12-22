/* No. 467: Robertson's hydrostatic jack: the ram stands on a hollow base; the pump forces water from the base up a pipe in the ram into the cylinder, which rises with its claw. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const W = (R, x, y, w, h) => { if (w > 0 && h > 0) { R.g.fillStyle = R.colors.water; R.g.fillRect(x, y, w, h); } };
  const wall = (R, x, y, w, h) => { R.rect(x, y, w, h, 'iron', 1); R.hatchRect(x, y, w, h, 1.2); };
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the stationary ram on its hollow base; the cylinder, with the claw on its foot, slides over the ram; a pipe up the
     middle of the ram leads into the cylinder over the ram's top; the pump takes water from the base and forces it up that pipe;
     at the pipe's foot a valve, opened by a thumb-screw, lets the water back into the base to lower the load as slowly as wished.
     Brown's pump and its lever are drawn small and partly hidden; here the pump stands on the base beside the ram, with its lever on a
     post. Each down-stroke of the plunger (bore d) raises the cylinder (bore D) by the stroke × (d/D)²; on the up-stroke the delivery
     valve shuts and the load holds. The base's water falls by what has gone into the cylinder. */
  S[467] = m => {
    const { d, D, s } = m.params, k2 = (d / D) ** 2, N = 5, xp = -20, yRt = 6, Fl = [-30, 14], yb = -24, yBt = -14, Wres = 46, Ur = TAU * 1.6, Cyc = N * TAU + Ur;
    const st = ph => { const c = Math.floor(ph / Cyc), v = ph - c * Cyc;
      if (v < N * TAU) { const k = Math.floor(v / TAU), u = v - k * TAU, down = k * s + (u < PI ? s / 2 * (1 - Math.cos(u)) : s);
        return { pump: true, y: s / 2 * Math.cos(v), v: -s / 2 * Math.sin(v), rise: k2 * down, rel: 0 }; }
      const tau = (v - N * TAU) / Ur; return { pump: false, y: s / 2, v: 0, rise: k2 * N * s * (1 - K.smooth(tau)), rel: Math.sin(PI * tau) }; };
    const yPl0 = -2, v0 = s * 0.08, delOpen = q => q.pump ? K.smooth(K.clamp(-q.v / v0, 0, 1)) : 0, sucOpen = q => q.pump ? K.smooth(K.clamp(q.v / v0, 0, 1)) : 0;
    const gap0 = 1.5, yRes0 = yBt - 3, resDrop = q => q.rise * PI / 4 * D * D / (PI / 4 * Wres * Wres);     // the base's water falls as the cylinder fills (a round base)
    m.baseSpeed = 2.4;
    const lever = m.kin(Fl[0], Fl[1], 0, 5); lever.label = 'pump lever';
    m.draw(lever, R => { R.link(16, 2.8, 'iron', [0], [8, 12], []); R.poly([[0, -1.4], [-26, -4.5], [-26, -2], [0, 1.4]], 'iron', 1.1); R.circle(-27, -3.2, 1.8, 'iron', 1); });
    m.script(lever, ph => { const q = st(ph), yt = yPl0 + q.y + 16; return { x: Fl[0], y: Fl[1], a: Math.atan2(yt - Fl[1], xp - Fl[0]) }; });
    const plunger = m.kin(xp, 0, 0, 3); plunger.label = 'pump plunger';
    m.draw(plunger, R => { R.rect(-d / 2, 0, d, 16, 'steel', 1.1); R.rect(-1.6, 15, 3.2, 2, 'steel', 1); });
    m.script(plunger, ph => ({ x: xp, y: yPl0 + st(ph).y, a: 0 }));
    const cyl = m.kin(0, 0, 0, 2); cyl.label = 'cylinder with its claw';
    const cw = 2.5, H = 18;
    m.draw(cyl, R => { // its walls round the ram, the head, the claw at its foot (lifting the load), a saddle on top
      R.rect(-D / 2 - cw, yRt + gap0 - H + 4, cw, H, 'iron', 1.1); R.rect(D / 2, yRt + gap0 - H + 4, cw, H, 'iron', 1.1);
      R.rect(-D / 2 - cw, yRt + gap0 + 4, D + 2 * cw, 5, 'iron', 1.2); R.hatchRect(-D / 2 - cw, yRt + gap0 + 4, D + 2 * cw, 5, 1.4);
      R.poly([[-D / 2 - cw, yRt + gap0 + 9], [-D / 2 - cw - 2, yRt + gap0 + 13], [-3, yRt + gap0 + 10], [3, yRt + gap0 + 10], [D / 2 + cw + 2, yRt + gap0 + 13], [D / 2 + cw, yRt + gap0 + 9]], 'iron', 1.1);
      R.poly([[D / 2 + cw, yRt + gap0 - H + 4], [D / 2 + cw + 12, yRt + gap0 - H + 4], [D / 2 + cw + 13, yRt + gap0 - H + 8], [D / 2 + cw + 10, yRt + gap0 - H + 7], [D / 2 + cw, yRt + gap0 - H + 10]], 'iron', 1.1); });
    m.script(cyl, ph => ({ x: 0, y: st(ph).rise - 4, a: 0 }));
    m.drawUnder(R => { const q = st(m.phase()), g = R.g, rise = q.rise, yr = yRes0 - resDrop(q), yp = yPl0 + q.y;
      // the hollow base, its water (air above, vented), the ram, its pipe and the water over its top
      wall(R, -Wres / 2 - 2, yb - 2, Wres + 4, 2); wall(R, -Wres / 2 - 2, yb, 2, yBt - yb + 2); wall(R, Wres / 2, yb, 2, yBt - yb + 2); wall(R, -Wres / 2, yBt, Wres, 2);
      W(R, -Wres / 2, yb, Wres, yr - yb); R.rect(Wres / 2 - 6, yBt + 2, 1.2, 1.2, 'paper', 0.5);
      R.rect(-D / 2, yBt + 2, D, yRt - yBt - 2, 'steel', 1.1); W(R, -1, yb + 2, 2, yRt - yb - 2); R.line(-1.1, yb + 2, -1.1, yRt, 0.8); R.line(1.1, yb + 2, 1.1, yRt, 0.8);
      W(R, -D / 2, yRt, D, rise + gap0);
      // the pump barrel on the base: water below the plunger; its suction from the base; the passage to the ram's pipe
      W(R, xp - d / 2, yBt + 2, d, yp - yBt - 2); wall(R, xp - d / 2 - 1.6, yBt + 2, 1.6, 16); wall(R, xp + d / 2, yBt + 2, 1.6, 16);
      W(R, xp - d / 2, yb + 3, 1.6 + d, yBt + 2 - yb - 3 + 0.01); W(R, xp + d / 2, yb + 3, -xp - d / 2 - 1, 2.4);
      R.line(xp + d / 2, yb + 3, -1, yb + 3, 0.8); R.line(xp + d / 2, yb + 5.4, -1, yb + 5.4, 0.8);
      R.line(xp - d / 2, yb + 3, xp - d / 2, yBt, 0.8);
      // the lever's post
      R.rect(Fl[0] - 1.4, yBt + 2, 2.8, Fl[1] - yBt - 2, 'iron', 1);
      // the release valve at the pipe's foot and its thumb-screw
      R.rect(1, yb + 2, 12, 1.6, 'iron', 0.8); R.rect(13, yb + 1.2, 4, 3.2, 'iron', 0.9); R.line(17, yb + 2.8, Wres / 2 + 4, yb + 2.8, 1.2);
      R.poly([[Wres / 2 + 4, yb + 0.6], [Wres / 2 + 6, yb + 2.8], [Wres / 2 + 4, yb + 5], [Wres / 2 + 8, yb + 5], [Wres / 2 + 6, yb + 2.8], [Wres / 2 + 8, yb + 0.6]], 'iron', 0.9); });
    m.drawOver(R => { const q = st(m.phase()), g = R.g, so = sucOpen(q), dO = delOpen(q);
      g.save(); g.translate(xp, yBt + 1 + 2 * so); R.rect(-d / 2 + 0.3, 0, d - 0.6, 0.9, 'iron', 0.9); g.restore();
      g.save(); g.translate(-3.5, yb + 3); g.rotate(-PI / 2 + 0.9 * dO); R.rect(0, -0.4, 2.4, 0.8, 'iron', 0.8); g.restore();
      g.save(); g.translate(7 - 4 * q.rel, yb + 2.8); R.rect(-3, -0.8, 6, 1.6, 'brass', 0.8); g.restore();
      if (dO > 0.3) arrow(R, xp + d / 2 + 2, yb + 4.2, -2, yb + 4.2);
      if (!q.pump && q.rel > 0.1) arrow(R, 2, yb + 1, 8, yb + 1);
      R.pinAt(Fl[0], Fl[1]); R.circle(xp, yPl0 + q.y + 16, 0.9, 'paper', 0.9);
      R.text(!q.pump ? 'screw open: the water runs back, the load comes down' : q.v < -0.2 ? 'down-stroke: the cylinder and claw rise' : q.v > 0.2 ? 'up-stroke: delivery valve shut, the load holds' : '', 0, yb - 8, { size: 9.5 }); });
    // ---- what must hold
    const down = mm => -st(mm.phase()).y, cylY = mm => st(mm.phase()).rise;
    m.rel('down-stroke: the cylinder rises the plunger’s travel × (d/D)²', down, cylY, k2, 0.01, mm => { const q = st(mm.phase()); return q.pump && q.v < -0.05; });
    m.rel('up-stroke: delivery valve shut, the load holds', down, cylY, 0, 0.01, mm => { const q = st(mm.phase()); return q.pump && q.v > 0.05; });
    m.touch('valves: suction shut on the down-stroke, delivery shut on the up-stroke and while lowering', mm => { const q = st(mm.phase()); return q.v < 0 ? sucOpen(q) : delOpen(q); }, 1e-4);
    m.touch('the cylinder comes down only with the release screw open', mm => { const q = st(mm.phase()), q2 = st(mm.phase() + 1e-3); return q2.rise < q.rise - 1e-12 && q.pump ? 1 : 0; }, 1e-9);
    m.touch('the base never runs dry over the suction valve', mm => Math.max(0, yb + 6 - (yRes0 - resDrop(st(mm.phase())))), 1e-9).why = 'The base hasn’t water enough for so many strokes of so big a pump.';
    m.measure('Force gain', () => '(D/d)² = ' + (1 / k2).toFixed(1));
    m.setView(Fl[0] - 32, yb - 14, Wres / 2 + 10, yRt + 32 + k2 * N * s);
    m.analysis = {
      // the input is the pump lever's angle (was the cycle's phase, which is no effort): a hand on its end, 27 mm from the pivot
      input: { label: 'Pump lever', unit: '°', fn: mm => { const q = st(mm.phase()), yt = yPl0 + q.y + 16; return Math.atan2(yt - Fl[1], xp - Fl[0]) * 180 / PI; }, effort: { force: 200, radius: 27, label: 'Hand on the lever’s end' } }, cycle: Cyc,
      outputs: [{ label: 'Cylinder (claw) rise', unit: 'mm', fn: mm => st(mm.phase()).rise }, { label: 'Plunger', force: false /* an intermediate part: the load is on the claw */, unit: 'mm', fn: mm => st(mm.phase()).y }],
      keys: ['travel'],
      extra: [{ label: 'Force gain (D/d)²', unit: '', reduce: 'value', fn: () => 1 / k2 }, { label: 'Rise per stroke', unit: 'mm', reduce: 'value', fn: () => k2 * s }],
      notes: ['The force on the claw is the force on the plunger × (D/d)²; the rise per stroke is the stroke ÷ (D/d)². The release screw lets the load down as slowly as wished.', 'The force figures are for the pumping strokes; while the plunger draws, the valves hold the cylinder, and on lowering the load lets itself down.']
    };
  };
  S[467].params = [
    { key: 'd', label: 'Pump plunger bore', min: 2.5, max: 6, step: 0.5, value: 4, unit: 'mm' },
    { key: 'D', label: 'Ram / cylinder bore', min: 10, max: 18, step: 1, value: 14, unit: 'mm' },
    { key: 's', label: 'Pump stroke', min: 4, max: 10, step: 0.5, value: 8, unit: 'mm' }
  ];
  S[467].note = 'Brown’s pump and its lever are drawn small and partly hidden; here the pump is set on the base beside the ram, with its lever on a post, to show the water’s path.';
})();
