/* No. 454: diaphragm forcing pump: a flexible diaphragm, worked by a hand lever, takes the place of the piston; valves as in a force pump. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const W = (R, x, y, w, h) => { if (w > 0 && h > 0) { R.g.fillStyle = R.colors.water; R.g.fillRect(x, y, w, h); } };
  const wall = (R, x, y, w, h) => { R.rect(x, y, w, h, 'iron', 1); R.hatchRect(x, y, w, h, 1.2); };
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: a shallow chamber closed on top by a flexible diaphragm clamped round its rim; a rod from the hand lever (pivoted on
     a bracket, the handle to the left) is fixed to the diaphragm's middle. The suction pipe enters the chamber's floor under a valve;
     from the chamber's side a passage bends down and round into the rising main, which has a flap valve in an enlarged box. Lifting
     the diaphragm draws water in through the suction valve; pressing it down shuts that valve and forces the water up past the
     delivery valve. The diaphragm is drawn as a parabola from rim to centre; the water it moves is 2/3 × its width × the centre's travel. */
  S[454] = m => {
    const { Rd, amp, a } = m.params, Lam = amp * PI / 180, P0 = [-a, 26], Lr = 26, yR = 0, fl = -9, xr = 26;
    const lam = t => Lam * Math.sin(t);
    const pin = t => [P0[0] + a * Math.cos(lam(t)), P0[1] + a * Math.sin(lam(t))];
    const yc = t => { const p = pin(t); return p[1] - Math.sqrt(Lr * Lr - p[0] * p[0]); };     // the diaphragm's centre (on x = 0)
    const vc = t => (yc(t + 1e-3) - yc(t - 1e-3)) / 2e-3;
    const v0 = 0.05 * a * Lam, suc = t => K.smooth(K.clamp(vc(t) / v0, 0, 1)), del = t => K.smooth(K.clamp(-vc(t) / v0, 0, 1));
    const dia = t => { const c = yc(t) - yR, pts = []; for (let i = 0; i <= 24; i++) { const x = -Rd + 2 * Rd * i / 24; pts.push([x, yR + c * (1 - (x / Rd) ** 2)]); } return pts; };
    const vol = t => 4 / 3 * Rd * (yc(t) - yR);                                         // water under the diaphragm above its flat position
    // delivered since phase 0: the falls of the diaphragm (turning points at a quarter and three quarters of the cycle)
    const delivered = t => { const c = Math.floor(t / TAU), u = t - c * TAU, sg = [0, PI / 2, 3 * PI / 2, TAU]; let r = 0;
      for (let i = 0; i < 3; i++) { if (u <= sg[i]) break; r += Math.max(0, vol(sg[i]) - vol(Math.min(u, sg[i + 1]))); } return c * Math.abs(vol(PI / 2) - vol(3 * PI / 2)) + r; };
    m.baseSpeed = 1.4;
    const lever = m.kin(P0[0], P0[1], 0, 5); lever.label = 'hand lever';
    m.draw(lever, R => { R.link(a, 3, 'iron', [0, a], null, []); R.poly([[0, -1.5], [-14, -4], [-30, -12], [-31, -9.5], [-14, -1.5], [0, 1.5]], 'iron', 1.1); });
    m.script(lever, t => ({ x: P0[0], y: P0[1], a: lam(t) }));
    const rod = m.kin(0, 0, 0, 4); rod.label = 'rod';
    m.draw(rod, R => { R.rect(0, -0.8, Lr, 1.6, 'steel', 0.9); R.rect(-1.6, -2.5, 3.2, 5, 'steel', 0.9); });
    m.script(rod, t => { const p = pin(t), c = [0, yc(t)]; return { x: c[0], y: c[1], a: Math.atan2(p[1] - c[1], p[0] - c[0]) }; });
    m.drawUnder(R => { const t = m.phase(), D = dia(t);
      // suction pipe, chamber (water below the diaphragm), the passage round to the rising main
      W(R, -2.6, fl - 22, 5.2, 22); R.line(-2.8, fl - 22, -2.8, fl - 2, 1.2); R.line(2.8, fl - 22, 2.8, fl - 2, 1.2);
      R.path([[-Rd, yR]].concat(D).concat([[Rd, yR], [Rd, fl], [-Rd, fl]])); R.g.fillStyle = R.colors.water; R.g.fill();
      W(R, Rd, fl, xr - Rd + 5, 4.5); W(R, xr, fl, 5, 44);
      wall(R, -Rd - 3, fl - 2.5, Rd - 0.2, 2.5); wall(R, 3.2, fl - 2.5, xr + 7.5 - 3.2, 2.5);
      wall(R, -Rd - 3, fl, 3, yR - fl); wall(R, Rd, fl + 4.5, 3, yR - fl - 4.5); wall(R, Rd + 3, fl + 4.5, xr - Rd - 3, 2.5);
      wall(R, xr - 2.5, fl + 4.5, 2.5, 12); wall(R, xr + 5, fl, 2.5, 12);
      // the valve box, enlarged, on the rising main
      R.poly([[xr - 2.5, fl + 16.5], [xr - 5, fl + 18.5], [xr - 5, fl + 26], [xr - 2.5, fl + 28], [xr, fl + 28], [xr, fl + 16.5]], 'iron', 1); R.poly([[xr + 5, fl + 12], [xr + 7.5, fl + 12], [xr + 10, fl + 15], [xr + 10, fl + 24], [xr + 7.5, fl + 28], [xr + 5, fl + 28]], 'iron', 1);
      wall(R, xr - 2.5, fl + 28, 2.5, 16); wall(R, xr + 5, fl + 28, 2.5, 16);
      // rim flanges clamping the diaphragm, the lever's bracket
      R.rect(-Rd - 4, yR, 7, 2, 'iron', 1); R.rect(Rd - 3, yR, 7, 2, 'iron', 1);
      R.poly([[-Rd - 4, yR + 2], [-Rd - 1, yR + 2], [P0[0] + 1.6, P0[1] - 1], [P0[0] - 1.6, P0[1] - 1]], 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), D = dia(t), so = suc(t), dO = del(t), gg = R.g, v = vc(t);
      R.polyline(D, 'ink', 2.2); R.polyline(D, 'band', 1.2);
      // suction valve: a poppet lifting off its seat in the floor; delivery valve: a flap hinged on the main's wall
      gg.save(); gg.translate(0, fl - 1 + 2.2 * so); R.poly([[-3.6, 0], [3.6, 0], [2.6, 1.2], [-2.6, 1.2]], 'brass', 1); R.rect(-0.5, -3, 1, 3, 'brass', 0.7); gg.restore();
      gg.save(); gg.translate(xr, fl + 20); gg.rotate(0.9 * dO); R.rect(0, -0.6, 5.6, 1.2, 'iron', 0.9); gg.restore(); R.circle(xr, fl + 20, 0.6, 'iron', 0.6);
      if (so > 0.3) arrow(R, 0, fl - 18, 0, fl - 10);
      if (dO > 0.3) { arrow(R, Rd - 4, fl + 2.2, xr - 1, fl + 2.2); arrow(R, xr + 2.5, fl + 26, xr + 2.5, fl + 38); }
      R.pinAt(P0[0], P0[1]);
      R.text(v > 0.1 ? 'diaphragm lifted: suction valve open' : v < -0.1 ? 'diaphragm pressed down: delivery valve open' : '', 0, -38, { size: 10 }); });
    // ---- what must hold
    m.touch('suction valve shut while the diaphragm goes down, delivery valve shut while it rises', mm => { const t = mm.phase(); return vc(t) < 0 ? suc(t) : del(t); }, 1e-4);
    m.rel('pressing down: the main receives 2/3 × width × the centre’s travel', mm => yc(mm.phase()), mm => delivered(mm.phase()), -4 / 3 * Rd, 0.01, mm => vc(mm.phase()) < -0.1);
    m.touch('the rod keeps its length and holds the diaphragm’s centre', mm => { const t = mm.phase(), p = pin(t); return Math.hypot(p[0], p[1] - yc(t)) - Lr; }, 1e-9);
    m.touch('the diaphragm stays clear of the floor and of the suction valve', mm => Math.max(0, fl + 4 - yc(mm.phase())), 1e-9);
    m.setView(P0[0] - 34, fl - 34, xr + 14, P0[1] + 10);
    m.analysis = {
      input: { label: 'Lever', unit: '°', fn: mm => lam(mm.phase()) * 180 / PI, effort: { value: 6.5, label: 'Hand on the lever, 200 N at 32 mm' } }, cycle: TAU, // the lever's own angle (was the cycle's phase, which is no effort)
      outputs: [{ label: 'Diaphragm centre', unit: 'mm', fn: mm => yc(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Water per stroke (2D section)', unit: 'mm²', reduce: 'value', fn: () => Math.abs(vol(PI / 2) - vol(3 * PI / 2)) }],
      notes: ['The force on the diaphragm’s centre ÷ its effective area (about a third of the whole) is the pressure it works against.', 'A diaphragm has no sliding packing to leak or wear, so it suits gritty water; its stroke is short, limited by how far the leather or rubber can stretch.']
    };
  };
  S[454].params = [
    { key: 'Rd', label: 'Diaphragm, half-width', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'amp', label: 'Lever swing each way', min: 6, max: 20, step: 1, value: 14, unit: '°' },
    { key: 'a', label: 'Lever, pivot to rod', min: 10, max: 20, step: 1, value: 14, unit: 'mm' }
  ];
  S[454].feasible = p => p.a * Math.sin(p.amp * Math.PI / 180) > 0.45 * p.Rd ? 'The diaphragm would be stretched too far: shorten the lever’s stroke or widen the diaphragm.' : null;
})();
