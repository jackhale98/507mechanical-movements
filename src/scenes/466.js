/* No. 466. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  /* ---------------- 466: hydrostatic press ----------------
     Brown: the press on the left (the solid ram in its cylinder, the platen, the bale, the head and columns), the force pump on the right
     standing in its cistern, worked by a hand lever pivoted at its left end with the handle running off to the right; the pump delivers
     through a valve into the small pipe that leads under the ram. Each down-stroke of the plunger (diameter d) puts its volume under the ram
     (diameter D): the ram rises stroke × (d/D)². On the up-stroke the delivery valve shuts and the ram holds; the suction valve lets the barrel
     fill from the cistern. After some strokes the release cock is opened and the ram sinks back. */
  S[466] = m => {
    const { d, D, s } = m.params, k2 = (d / D) ** 2, N = 6, pb = d / 2 + 0.6,  xr = -26, xp = 24, Fl = [12, 22], al = 12;
    const Ur = TAU * 1.4, Cyc = N * TAU + Ur;
    const st = ph => { const c = Math.floor(ph / Cyc), v = ph - c * Cyc;
      if (v < N * TAU) { const k = Math.floor(v / TAU), u = v - k * TAU, down = k * s + (u < PI ? s / 2 * (1 - Math.cos(u)) : s);
        return { pump: true, y: Fl[1] + s / 2 * Math.cos(v), v: -s / 2 * Math.sin(v), rise: k2 * down, rel: 0 }; }
      const tau = (v - N * TAU) / Ur; return { pump: false, y: Fl[1] + s / 2, v: 0, rise: k2 * N * s * (1 - smooth(tau)), rel: Math.sin(PI * tau) }; };
    const v0 = 1.2, delOpen = q => q.pump ? smooth(clamp(-q.v / v0, 0, 1)) : 0, sucOpen = q => q.pump ? smooth(clamp(q.v / v0, 0, 1)) : 0;
    const yR0 = -6, cylB = -44, headY = 22;
    m.baseSpeed = 2.6;
    const lever = m.kin(Fl[0], Fl[1], 0, 5); lever.label = 'hand lever';
    m.draw(lever, R => { R.link(46, 3.2, 'wood', [0], [al - 3, al + 3], []); R.circle(46, 0, 2, 'wood', 1); });
    m.script(lever, ph => { const q = st(ph); return { x: Fl[0], y: Fl[1], a: Math.atan2(q.y - Fl[1], xp - Fl[0]) }; });
    const plunger = m.kin(xp, 0, 0, 3); plunger.label = 'plunger';
    m.draw(plunger, R => { R.rect(-d / 2, -36, d, 36, 'steel', 1.1); R.rect(-2, -1.2, 4, 2.4, 'steel', 1); });
    m.script(plunger, ph => ({ x: xp, y: st(ph).y, a: 0 }));
    const ram = m.kin(xr, yR0, 0, 2); ram.label = 'ram';
    m.draw(ram, R => { R.rect(-D / 2, -30, D, 30, 'steel', 1.2); R.rect(-17, 0, 34, 3, 'iron', 1.1); });
    m.script(ram, ph => ({ x: xr, y: yR0 + st(ph).rise, a: 0 }));
    const W = (R, x, y, w, h) => { R.g.fillStyle = R.colors.water; R.g.fillRect(x, y, w, h); };
    const wall = (R, x, y, w, h) => { R.rect(x, y, w, h, 'iron', 1); R.hatchRect(x, y, w, h, 1.2); };
    m.drawUnder(R => { const q = st(m.phase()), yr = yR0 + q.rise;
      // cistern and pump barrel
      W(R, 10, -48, 34, 14); R.line(9, -48, 45, -48, 1.4); R.line(9, -48, 9, -26, 1.4); R.line(45, -48, 45, -26, 1.4);
      W(R, xp - pb, -36, 2 * pb, 34); wall(R, xp - 6, -32, 6 - pb, 32); wall(R, xp + pb, -36, 6 - pb, 36); wall(R, xp - 7, 0, 14, 3);
      W(R, xp - 2, -44, 4, 10); R.line(xp - 2.2, -44, xp - 2.2, -36, 1.2); R.line(xp + 2.2, -44, xp + 2.2, -36, 1.2);
      // delivery valve box beside the barrel, and the pipe to the press
      W(R, 8, -30, 8.4, 10); wall(R, 6, -32, 2, 8); wall(R, 6, -21, 2, 3); wall(R, 6, -20, 10.4, 2); wall(R, 6, -32, 12, 2);
      W(R, -9, -24, 17, 3); W(R, -9, -52, 3, 31); W(R, xr - 1.5, -52, -6 - xr + 1.5, 3); W(R, xr - 1.5, -52, 3, 8);
      R.line(-9, -21, 6, -21, 1.1); R.line(-6, -24, 6, -24, 1.1); R.line(-9, -21, -9, -52, 1.1); R.line(-6, -24, -6, -49, 1.1); R.line(xr + 1.5, -49, -6, -49, 1.1); R.line(xr - 1.5, -52, -9, -52, 1.1);
      // ram cylinder (cut through), water under the ram
      W(R, xr - D / 2 - 0.6, cylB, D + 1.2, (yr - 30) - cylB);
      wall(R, xr - D / 2 - 4.6, cylB - 4, 4, 42); wall(R, xr + D / 2 + 0.6, cylB - 4, 4, 42); wall(R, xr - D / 2 - 4.6, cylB - 4, D + 9.2, 4);
      R.line(xr - 1.5, cylB - 4, xr - 1.5, -49, 1); R.line(xr + 1.5, cylB - 4, xr + 1.5, -49, 1);
      // press frame: columns and head; ticks on the right column mark one stroke's rise of the platen
      for (let i = 0; i <= N; i++) R.line(xr + 17.6, yR0 + 3 + i * k2 * s, xr + 18.5, yR0 + 3 + i * k2 * s, 0.8);
      for (const sg of [-1, 1]) R.rect(xr + sg * 20 - 1.5, -6, 3, headY + 6, 'iron', 1);
      R.rect(xr - 24, headY, 48, 6, 'iron', 1.2); R.hatchRect(xr - 24, headY, 48, 6, 1.4);
      // the bale between platen and head
      const top = yr + 3, hb = headY - top; R.rect(xr - 13, top, 26, hb, 'paper', 1.1); R.line(xr, top, xr, headY, 0.8); R.line(xr - 13, top + hb / 2, xr + 13, top + hb / 2, 0.8);
      // lever post
      R.rect(Fl[0] - 1.4, 1.5, 2.8, Fl[1] - 1.5, 'iron', 1); R.rect(Fl[0] - 1.4, 0.6, xp - 7 - Fl[0] + 1.4, 2.4, 'iron', 1);
    });
    m.drawOver(R => { const ph = m.phase(), q = st(ph), gg = R.g, dO = delOpen(q), sO = sucOpen(q);
      // suction valve at the barrel's foot, delivery valve in its box, release cock on the pipe
      R.rect(xp - 3.6, -36.8, 1.6, 1.2, 'iron', 1); R.rect(xp + 2, -36.8, 1.6, 1.2, 'iron', 1); gg.save(); gg.translate(xp, -35.6 + 2.2 * sO); R.rect(-2.8, 0, 5.6, 1.2, 'iron', 1); gg.restore();
      R.rect(8, -27, 2, 1, 'iron', 1); R.rect(14.4, -27, 2, 1, 'iron', 1); gg.save(); gg.translate(12.2, -26 + 2.2 * dO); R.rect(-2.6, 0, 5.2, 1.2, 'iron', 1); gg.restore();
      R.rect(16.4, -30.6, 1.8, 2.6, 'water', 0); R.g.fillStyle = R.colors.water; R.g.fillRect(16, -30.4, 8.2 - pb, 2.2); // passage from the barrel's foot into the valve box
      gg.save(); gg.translate(-7.5, -38); gg.rotate(q.rel * PI / 2); R.rect(-0.8, -0.8, 7, 1.6, 'brass', 1); gg.restore(); R.circle(-7.5, -38, 1.4, 'brass', 1);
      R.circle(xp, q.y, R.lw(3), 'paper', 1); R.pinAt(Fl[0], Fl[1]);
      R.text(!q.pump ? 'release cock open: the ram sinks back' : q.v < -0.2 ? 'down-stroke: delivery valve open, ram rises' : q.v > 0.2 ? 'up-stroke: suction valve open, ram holds' : '', 0, 38, { size: 10 });
      R.text('d', xp + 5.5, 8, { size: 10 }); R.text('D', xr, yR0 + q.rise - 15, { size: 11 });
    });
    const down = mm2 => -st(mm2.phase()).y, ramY = mm2 => st(mm2.phase()).rise;
    m.rel('down-stroke: ram rises plunger travel × (d/D)²', down, ramY, k2, 0.01, mm2 => { const q = st(mm2.phase()); return q.pump && q.v < -0.05; });
    m.rel('up-stroke: delivery valve shut, the ram holds', down, ramY, 0, 0.01, mm2 => { const q = st(mm2.phase()); return q.pump && q.v > 0.05; });
    m.touch('valves: suction shut on the down-stroke, delivery shut on the up-stroke', mm2 => { const q = st(mm2.phase()); return q.v < 0 ? sucOpen(q) : delOpen(q); }, 0.0001);
    m.touch('plunger pin stays in the lever’s slot', mm2 => { const q = st(mm2.phase()), a2 = lever.body.getAngle(), r = [xp - Fl[0], q.y - Fl[1]], along = r[0] * Math.cos(a2) + r[1] * Math.sin(a2);
      return Math.abs(-r[0] * Math.sin(a2) + r[1] * Math.cos(a2)) + Math.max(0, Math.abs(along - al) - 3); }, 0.01);
    m.measure('Force gain', () => '(D/d)² = ' + (1 / k2).toFixed(1));
    m.setView(-52, -56, 60, 42);
    m.analysis = {
      input: { label: 'Hand lever', unit: '°', fn: mm2 => Math.atan2(st(mm2.phase()).y - Fl[1], xp - Fl[0]) * 180 / PI, effort: { force: 200, radius: 46, label: 'Hand on the lever’s end' } }, cycle: Cyc,
      outputs: [{ label: 'Ram', unit: 'mm', fn: ramY }, { label: 'Plunger', force: false /* a part on the way: the load is on the ram */, unit: 'mm', fn: mm2 => st(mm2.phase()).y }],
      keys: ['travel'],
      extra: [{ label: 'Force gain, plunger to ram (D/d)²', unit: '×', reduce: 'value', fn: () => 1 / k2 }, { label: 'With the lever’s gain (about ' + (46 / al).toFixed(1) + ')', unit: '×', reduce: 'value', fn: () => 46 / al / k2 }, { label: 'Ram’s rise each stroke', unit: 'mm', reduce: 'value', fn: () => k2 * s }],
      notes: ['The pressure is the same all through the water, so the forces are as the areas: with a ram thirty times the plunger’s diameter, 30² = 900 times the force, less friction. What is gained in force is lost in travel.', 'The force figures are for the pumping strokes; while the plunger draws, the delivery valve holds the ram.']
    };
  };
  S[466].params = [
    { key: 'D', label: 'Ram diameter (D)', min: 14, max: 24, step: 1, value: 18, unit: 'mm' },
    { key: 'd', label: 'Pump plunger diameter (d)', min: 3, max: 6, step: 0.5, value: 6, unit: 'mm' },
    { key: 's', label: 'Pump stroke', min: 6, max: 16, step: 1, value: 12, unit: 'mm' }
  ];
})();
