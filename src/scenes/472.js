/* No. 472: Grimshaw's compressed-air hammer: an air pump driven from the shaft E fills the reservoir C in the frame; a slide valve on the hammer's cylinder B lets the air in above and below the piston A, as steam in a steam engine. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the driving shaft E across the top with its pulley and a crank; a rod down from the crank to the plunger of the air
     pump D in the base; the hollow frame C is the air reservoir; the hammer cylinder B on the right, its piston A carrying the head, and
     the slide valve on top. Here the slide valve is worked by an eccentric on the shaft E through the rod along the top (the drawn rod
     across the top of Brown's figure), set so the air is let in below the piston while the hammer is to rise and above it for the
     blow; the other side is open to the exhaust. The pump draws air on its up-stroke and drives it into the reservoir on its
     down-stroke. */
  S[472] = m => {
    const { rc, S: St, lag } = m.params, E = [-26, 40], Ld = 46, xP = -26, yHb = -26, xH = 22, Lag = lag * PI / 180;
    const th = t => t;                                                       // the shaft E (clockwise)
    const pin = t => [E[0] + rc * Math.sin(th(t)), E[1] + rc * Math.cos(th(t))];
    const yPl = t => { const p = pin(t); return p[1] - Math.sqrt(Ld * Ld - (p[0] - xP) ** 2); };           // the pump plunger's top
    const vPl = t => (yPl(t + 1e-3) - yPl(t - 1e-3)) / 2e-3;
    const ecc = t => Math.sin(th(t) - Lag);                                  // the slide valve: + air below the piston, - air above
    const yA = t => yHb + 11 + St * (1 - Math.cos(th(t) - Lag)) / 2;   // the hammer piston's place (rises while ecc > 0)
    const vA = t => (yA(t + 1e-3) - yA(t - 1e-3)) / 2e-3;
    const v0 = rc * 0.08, del = t => K.smooth(K.clamp(-vPl(t) / v0, 0, 1)), suc = t => K.smooth(K.clamp(vPl(t) / v0, 0, 1));
    m.baseSpeed = 1.6;
    const shaft = m.kin(E[0], E[1], 0, 4); shaft.label = 'shaft E with its crank';
    m.draw(shaft, R => { R.circle(0, 0, 7, 'iron', 1.1); R.circle(0, 0, 5, null, 0.6); R.link(rc, 3, 'steel', [0, rc], null, []); R.circle(0, 0, 1.5, 'paper', 0.9); });
    m.script(shaft, t => ({ x: E[0], y: E[1], a: PI / 2 - th(t) }));
    const rod = m.kin(0, 0, 0, 5); rod.label = 'pump rod';
    m.draw(rod, R => R.link(Ld, 2.2, 'steel', [0, Ld], null, []));
    m.script(rod, t => { const p = pin(t), q = [xP, yPl(t)]; return { x: q[0], y: q[1], a: Math.atan2(p[1] - q[1], p[0] - q[0]) }; });
    const plunger = m.kin(xP, 0, 0, 3); plunger.label = 'air pump plunger D';
    m.draw(plunger, R => R.rect(-4.6, -5, 9.2, 5, 'brass', 1.1));
    m.script(plunger, t => ({ x: xP, y: yPl(t), a: 0 }));
    const ham = m.kin(xH, 0, 0, 3); ham.label = 'piston A and the head';
    m.draw(ham, R => { R.rect(-5.6, -1.5, 11.2, 3, 'brass', 1.1); R.rect(-1.2, -16, 2.4, 14.5, 'steel', 1); R.rect(-3.5, -22, 7, 6, 'iron', 1.1); R.hatchRect(-3.5, -22, 7, 6, 1.3); });
    m.script(ham, t => ({ x: xH, y: yA(t) + 18, a: 0 }));
    const yCb = yHb + 11 + 18 - 3, yCt = yCb + St + 6;
    // the eccentric on E, set back from the crank by the lag; its rod takes the slide valve's stem along the top
    const ec = 2.5, Le = Math.hypot(xH - 16 - E[0], yCt + 6.4 - E[1]), sl = Math.atan2(E[1] - yCt - 6.4, xH - 16 - E[0]), eC = t => [E[0] + ec * Math.sin(th(t) - Lag + sl), E[1] + ec * Math.cos(th(t) - Lag + sl)],   // (sl: the rod's own slope, allowed for in setting it)
      stem = t => { const c = eC(t); return c[0] + Math.sqrt(Le * Le - (c[1] - yCt - 6.4) ** 2); };
    m.drawUnder(R => { const t = m.phase(), g = R.g, e = ecc(t), ce = eC(t), ya = yA(t) + 18, yp = yPl(t);
      // the frame: hollow, the reservoir C; the anvil under the head
      const fr = [[-40, -40], [40, -40], [40, -36], [32, -36], [30, -24], [14, -24], [12, -36], [6, -36], [8, yCt + 6], [-6, yCt + 6], [-6, 30], [-14, 30], [-14, -20], [-40, -20]];
      R.poly(fr, 'iron', 1.1); g.save(); g.globalAlpha = 0.3; R.poly([[-12, -18], [-12, 28], [-8, 28], [-8, -18]], 'steel', 0.6); g.restore(); R.text('C', -10, 6, { size: 11 });
      R.rect(xH - 7, -24, 14, 3, 'iron', 1); R.rect(xH - 5, -21, 10, 2, 'brass', 0.9);
      R.circle(ce[0], ce[1], 9.6, 'steel', 1); R.circle(ce[0], ce[1], 8.2, 'iron', 1);   // the eccentric in its strap, behind the wheel
      // brackets carrying the hammer's cylinder on the frame
      for (const y of [yCb - 2, yCt - 1]) R.rect(5, y, xH - 7.6 - 5, 2.6, 'iron', 1);
      // the air pump D in the base: barrel, suction valve in its foot, delivery passage into the reservoir
      const hD = E[1] + rc - Ld + 37; R.rect(xP - 6.6, -36, 2, hD, 'paper', 1); R.rect(xP + 4.6, -36, 2, hD, 'paper', 1); R.rect(xP - 6.6, -38, 13.2, 2, 'iron', 1);
      g.save(); g.globalAlpha = 0.15 + 0.35 * del(t); R.rect(xP - 4.6, -36, 9.2, yp - 5 + 36, 'steel', 0.1); g.restore();
      R.rect(xP + 6.6, -34, 8, 2.4, 'paper', 0.8);
      // the hammer's cylinder B, the slide valve's chest on top fed from C, the air above or below the piston
      R.rect(xH - 7.6, yCb, 2, yCt - yCb, 'iron', 1); R.rect(xH + 5.6, yCb, 2, yCt - yCb, 'iron', 1); R.rect(xH - 7.6, yCt, 15.2, 2, 'iron', 1); R.rect(xH - 7.6, yCb - 2, 15.2, 2, 'iron', 1);
      g.save(); g.globalAlpha = 0.4; if (e > 0) R.rect(xH - 5.6, yCb, 11.2, ya - 1.5 - yCb, 'accent', 0.1); else R.rect(xH - 5.6, ya + 1.5, 11.2, yCt - ya - 1.5, 'accent', 0.1); g.restore();
      R.rect(xH - 7, yCt + 2, 14, 6, 'iron', 1); R.rect(-6, yCt + 2.2, xH - 7 + 6, 2, 'accent', 0.9);
      R.rect(xH + 7.6, yCb + 1, 3, yCt + 4 - yCb - 1, e > 0 ? 'accent' : 'faint', 0.8); R.rect(xH + 5.6, yCb + 1, 2, 2, e > 0 ? 'accent' : 'faint', 0.5);
      R.text('B', xH + 13, yCt - 4, { size: 11 }); R.text('D', xP - 10, -26, { size: 11 }); R.text('E', E[0] - 15, E[1] + 6, { size: 11 }); R.text('A', xH - 11, ya + 0.5, { size: 11 }); });
    m.drawOver(R => { const t = m.phase(), g = R.g, e = ecc(t), xs = stem(t), sv = xs - (xH - 16), ce = eC(t), ux = (xs - ce[0]) / Le, uy = (yCt + 6.4 - ce[1]) / Le;
      // slide valve and its rod along the top to the eccentric on E
      R.rect(xH - 3 + sv, yCt + 3.5, 6, 3, 'brass', 1); R.line(xs, yCt + 6.4, xH - 3 + sv, yCt + 6.4, 1.2); for (const [w, c] of [[3.4, 'ink'], [2, 'steel']]) R.line(ce[0] + 9.6 * ux, ce[1] + 9.6 * uy, xs, yCt + 6.4, w, c); R.circle(xs, yCt + 6.4, 0.9, 'paper', 0.9);
      // pump valves: suction flap in the foot, delivery flap into the reservoir
      g.save(); g.translate(xP - 3, -36); g.rotate(0.9 * suc(t)); R.rect(0, -0.4, 6, 0.8, 'iron', 0.8); g.restore();
      g.save(); g.translate(xP + 6.6, -31.6); g.rotate(-PI / 2 + 0.9 * del(t)); R.rect(0, -0.4, 3, 0.8, 'iron', 0.8); g.restore();
      if (del(t) > 0.3) arrow(R, xP + 6, -33, xP + 14, -33); if (suc(t) > 0.3) arrow(R, xP, -44, xP, -37);
      arrow(R, 0, yCt + 3.2, xH - 8, yCt + 3.2);
      R.text(e > 0 ? 'air let in below A: the hammer rises' : 'air let in above A: the head is driven down', 0, -48, { size: 9.5 }); });
    // ---- what must hold
    m.touch('the hammer rises only with the air below its piston, and falls only with it above', mm => { const t = mm.phase(), v = vA(t), e = ecc(t); return Math.abs(v) > 0.2 && Math.sign(v) !== Math.sign(e) ? 1 : 0; }, 1e-9);
    m.touch('pump: suction valve shut on the down-stroke, delivery valve shut on the up-stroke', mm => { const t = mm.phase(); return vPl(t) < 0 ? suc(t) : del(t); }, 1e-4);
    m.touch('the eccentric rod keeps its length, and moves the valve with the eccentric', mm => { const t = mm.phase(), c = eC(t), s = stem(t) - (xH - 16); return Math.max(Math.abs(Math.hypot(stem(t) - c[0], yCt + 6.4 - c[1]) - Le), Math.abs(s - ec / Math.cos(sl) * ecc(t))); }, 0.25);
    m.touch('the pump rod keeps its length', mm => { const t = mm.phase(), p = pin(t); return Math.hypot(p[0] - xP, p[1] - yPl(t)) - Ld; }, 1e-9);
    m.touch('the pump’s plunger stays in its barrel', mm => { const y = yPl(mm.phase()); return Math.max(0, y - (E[1] + rc - Ld + 1), -36 - (y - 5)); }, 1e-9);
    m.touch('the piston stays in its cylinder', mm => { const y = yA(mm.phase()) + 18; return Math.max(0, yCb + 1.5 - y) + Math.max(0, y + 1.5 - yCt); }, 1e-9);
    m.rel('the valve and the pump are worked from the same shaft: one stroke of each per turn', shaft, mm => th(mm.phase()), -1, 1e-6);
    m.setView(-48, -52, 44, E[1] + 16);
    m.analysis = {
      input: { label: 'Shaft E', unit: '°', fn: mm => K.mod(th(mm.phase()), TAU) * 180 / PI },
      outputs: [{ label: 'Hammer', force: false /* the compressed air drives the hammer; the shaft only drives the pump that fills the reservoir */, unit: 'mm', fn: mm => yA(mm.phase()) }, { label: 'Pump plunger', unit: 'mm', fn: mm => yPl(mm.phase()) }],
      keys: ['travel'],
      notes: ['The force on the pump plunger ÷ its area is the pressure it can pump to.', 'Like a double-acting steam hammer, but on air from its own pump: the air above the piston adds to the blow, and the reservoir in the frame keeps the pressure steady between strokes of the pump.']
    };
  };
  S[472].params = [
    { key: 'rc', label: 'Crank radius (pump stroke ÷ 2)', min: 4, max: 9, step: 0.5, value: 6, unit: 'mm' },
    { key: 'S', label: 'Hammer stroke', min: 8, max: 20, step: 1, value: 14, unit: 'mm' },
    { key: 'lag', label: 'Valve setting (eccentric’s angle from the crank)', min: 0, max: 90, step: 5, value: 30, unit: '°' }
  ];
  S[472].note = 'Brown does not say how the slide valve is worked; here it is moved by an eccentric on the shaft E through the rod along the top, so the hammer makes one blow per turn of the shaft.';
})();
