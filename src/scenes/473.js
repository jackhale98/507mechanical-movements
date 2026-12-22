/* No. 473: a simple air pump: an inverted tub, raised and lowered in a larger tub of water by levers, draws gas up a pipe from a shaft through a valve and drives it out through a valve in its top. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the large tub below, the smaller tub inverted in it (staved, with a short pipe and valve on its top), hung by two
     crossed ropes from the inner ends of two levers on the frame's head; the levers' outer ends have ropes with cross-handles. The pipe
     from the shaft comes up through the bottom of the large tub to a little above the water, with a valve opening upward. The tub let
     down: the air in it is pressed a little above the atmosphere, the inner water stands a little below the outer, and the air goes
     out through the top valve. Drawn up: the air in it is thinned, the inner water stands a little above the outer, the top valve
     shuts and the gas comes up the pipe through its valve. The water itself is kept exactly: what stands higher inside is taken from
     outside. */
  S[473] = m => {
    const { Hb, A, dp } = m.params, wT = 48, wB = 30, tW = 1.2, F = -32, yP = -3, yb0 = F + 3, Pv = [26, 52], a = 34, b = 14, Lr = 32;
    const yTop = t => yb0 + Hb + A * (1 - Math.cos(t)) / 2;                // the bell's top
    const vB = t => A / 2 * Math.sin(t);
    const d = t => -dp * Math.max(-1, Math.min(1, -vB(t) / (A * 0.1)));      // inside level − outside: below while it goes down, above while it rises
    const V0 = (wT - wB) * (yP + 0 - F) + (wB - 2 * tW) * (yP - F) + 2 * tW * (yTop(0) - Hb - F);
    const yOut = t => (V0 + wT * F - (wB - 2 * tW) * d(t) - 2 * tW * (yTop(t) - Hb)) / ((wT - wB) + (wB - 2 * tW));
    const yIn = t => yOut(t) + d(t);
    const v0 = A * 0.08, topOpen = t => K.smooth(K.clamp(-vB(t) / v0, 0, 1)), lowOpen = t => K.smooth(K.clamp(vB(t) / v0, 0, 1));
    const att = (t, sg) => [sg * 8, yTop(t) + 1];                            // the ropes' ends on the bell's top
    const piv = sg => [sg * Pv[0], Pv[1]];                                   // sg = -1: the left lever (pivot at left), its rope to the bell's right
    const inner = (t, sg) => { const P = piv(sg), B = att(t, sg); const c1 = K.cc(P, a, B, Lr, 1), c2 = K.cc(P, a, B, Lr, -1); return c1[1] > c2[1] ? c1 : c2; };
    m.baseSpeed = 0.9;
    for (const sg of [-1, 1]) { const L = m.kin(0, 0, 0, 4); L.label = sg < 0 ? 'left lever' : 'right lever';
      m.draw(L, R => { R.poly([[-b, -1.2], [a, -0.9], [a, 0.9], [-b, 1.2]], 'wood', 1); R.circle(a, 0, 0.8, 'paper', 0.6); R.circle(-b, 0, 0.8, 'paper', 0.6); });
      m.script(L, t => { const P = piv(sg), E = inner(t, sg); return { x: P[0], y: P[1], a: Math.atan2(E[1] - P[1], E[0] - P[0]) }; }); }
    const bell = m.kin(0, 0, 0, 3); bell.label = 'inverted tub';
    m.draw(bell, R => { R.rect(-wB / 2, -Hb, tW, Hb, 'wood', 1); R.rect(wB / 2 - tW, -Hb, tW, Hb, 'wood', 1); R.rect(-wB / 2, -1, wB, 1.6, 'wood', 1);
      for (let k = 1; k < 4; k++) R.line(-wB / 2, -Hb * k / 4, -wB / 2 + tW, -Hb * k / 4, 0.6);
      R.rect(-1.6, 0.6, 3.2, 3.5, 'iron', 1); R.circle(-8, 1, 0.8, 'iron', 0.6); R.circle(8, 1, 0.8, 'iron', 0.6); });
    m.script(bell, t => ({ x: 0, y: yTop(t), a: 0 }));
    m.drawUnder(R => { const t = m.phase(), g = R.g, yo = yOut(t), yi = yIn(t), yt = yTop(t);
      // the large tub and its water: outside the bell to its level, inside to the inner level
      g.fillStyle = R.colors.water; g.fillRect(-wT / 2, F, wT, yo - F); g.fillStyle = R.colors.paper; g.fillRect(-wB / 2 + tW, yo, wB - 2 * tW, Math.max(0, yt - 1 - yo));
      if (yi > yo) { g.fillStyle = R.colors.water; g.fillRect(-wB / 2 + tW, yo, wB - 2 * tW, yi - yo); } else { g.fillStyle = R.colors.paper; g.fillRect(-wB / 2 + tW, yi, wB - 2 * tW, yo - yi); }
      g.save(); g.globalAlpha = 0.18; R.rect(-wB / 2 + tW, yi, wB - 2 * tW, yt - 1 - yi, 'steel', 0.1); g.restore();
      R.rect(-wT / 2 - 2, F - 2, wT + 4, 2, 'wood', 1); R.rect(-wT / 2 - 2, F, 2, 31, 'wood', 1); R.rect(wT / 2, F, 2, 31, 'wood', 1);
      R.line(-wT / 2, yo, -wB / 2, yo, 0.7); R.line(wB / 2, yo, wT / 2, yo, 0.7);
      // the frame: posts and head
      for (const s of [-1, 1]) R.rect(s * 30 - 2, F - 2, 4, Pv[1] - F + 4, 'wood', 1); R.rect(-32, Pv[1] + 2, 64, 3, 'wood', 1);
      // the gas pipe from the shaft, up through the tub's bottom to a little above the water
      R.rect(-1.6, F - 12, 3.2, yP + 4 - F + 12, 'paper', 1); R.text('from the shaft', 4, F - 8, { size: 8.5, align: 'left' }); });
    m.drawOver(R => { const t = m.phase(), g = R.g, yt = yTop(t), to = topOpen(t), lo = lowOpen(t);
      // valves: on the gas pipe's top and on the bell's top pipe, both opening upward
      g.save(); g.translate(-1.8, yP + 4); g.rotate(0.9 * lo); R.rect(0, -0.4, 3.6, 0.8, 'iron', 0.8); g.restore();
      g.save(); g.translate(-1.8, yt + 4.1); g.rotate(0.9 * to); R.rect(0, -0.4, 3.6, 0.8, 'iron', 0.8); g.restore();
      if (lo > 0.3) arrow(R, 0, F - 4, 0, yP + 2); if (to > 0.3) arrow(R, 0, yt + 5, 0, yt + 10);
      // the crossed ropes, the handles
      for (const sg of [-1, 1]) { const E = inner(t, sg), B = att(t, sg), P = piv(sg), ang = Math.atan2(E[1] - P[1], E[0] - P[0]), O = [P[0] - b * Math.cos(ang), P[1] - b * Math.sin(ang)];
        R.rope([E, B], 0.8); R.rope([O, [O[0], O[1] - 20]], 0.8); R.rect(O[0] - 4, O[1] - 21.5, 8, 1.6, 'wood', 0.9); R.pinAt(P[0], P[1]); }
      const v = vB(t); R.text(v > 0.05 ? 'drawn up: inner water above the outer, gas drawn up the pipe' : v < -0.05 ? 'let down: inner water below the outer, air out at the top' : '', 0, F - 18, { size: 9.5 }); });
    // ---- what must hold
    m.touch('top valve open only going down (air inside above the atmosphere: inner level below the outer)', mm => { const t = mm.phase(); return topOpen(t) > 0 && !(d(t) < 0) ? 1 : 0; }, 1e-9);
    m.touch('pipe valve open only going up (air inside thinned: inner level above the outer)', mm => { const t = mm.phase(); return lowOpen(t) > 0 && !(d(t) > 0) ? 1 : 0; }, 1e-9);
    m.touch('the water is kept: outside, inside and under the staves', mm => { const t = mm.phase(); return (wT - wB) * (yOut(t) - F) + (wB - 2 * tW) * (yIn(t) - F) + 2 * tW * (yTop(t) - Hb - F) - V0; }, 1e-6);
    m.touch('the bell’s rim stays under water; the gas pipe’s top stays above the inner water and below the bell’s top', mm => { const t = mm.phase(); return Math.max(0, yTop(t) - Hb + 2 - yOut(t)) + Math.max(0, yIn(t) + 1 - (yP + 4)) + Math.max(0, yP + 6 - (yTop(t) - 1)); }, 1e-9).why = 'The tub is too short for this stroke: let down it would strike the gas pipe’s top, or drawn up its rim would leave the water.';
    m.touch('the ropes keep their length', mm => { const t = mm.phase(); let e = 0; for (const sg of [-1, 1]) { const E = inner(t, sg), B = att(t, sg); e += Math.abs(Math.hypot(E[0] - B[0], E[1] - B[1]) - Lr); } return e; }, 1e-6);
    m.setView(-40, F - 24, 40, Pv[1] + 8);
    m.analysis = {
      // the input is the left lever's angle (was the cycle's phase, which is no effort); both levers move alike, a hand on each
      input: { label: 'Levers', unit: '°', fn: mm => { const P = piv(-1), E = inner(mm.phase(), -1); return Math.atan2(E[1] - P[1], E[0] - P[0]) * 180 / PI; }, effort: { value: 2 * 200 * b / 1000, label: 'A hand on each lever’s end, 200 N at ' + b + ' mm' } }, cycle: TAU,
      outputs: [{ label: 'Tub (top)', unit: 'mm', fn: mm => yTop(mm.phase()) }, { label: 'Inner level − outer', force: false /* a water level: it carries no load */, unit: 'mm', fn: mm => d(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Gas drawn per stroke (section)', unit: 'mm²', reduce: 'value', fn: () => (wB - 2 * tW) * A }],
      notes: ['The difference of the levels inside and outside is the pressure (in height of water) the valves need to open; the gas is drawn at little more than that below the atmosphere, so the pump suits a light gas load from a deep shaft.']
    };
  };
  S[473].params = [
    { key: 'Hb', label: 'Inverted tub, height', min: 32, max: 40, step: 1, value: 34, unit: 'mm' },
    { key: 'A', label: 'Stroke', min: 8, max: 18, step: 1, value: 12, unit: 'mm' },
    { key: 'dp', label: 'Valves’ opening pressure (height of water)', min: 0.5, max: 3, step: 0.25, value: 1.5, unit: 'mm' }
  ];
})();
