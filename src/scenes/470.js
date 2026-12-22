/* No. 470: steam hammer: the cylinder is fixed above, the hammer hangs on the piston rod; steam let in under the piston raises it, and let out, the hammer falls freely. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the cylinder on top of the frame, the piston rod down through its bottom to the hammer-head; the steam pipe enters on
     the left; the valve on the cylinder's side is worked by hand from a lever low on the right, through a rod and the levers over the
     cylinder. Single-acting: the valve lets steam in under the piston and the hammer rises; at the top it is turned to exhaust, and the
     hammer falls by its own weight - freely, the steam escaping as the piston comes down - and strikes the work on the anvil. */
  S[470] = m => {
    const { St, Dc } = m.params, yAnv = -34, work = 5, hh = 12, Lrod = 40, gA = 2 * St / 0.36, Tr = 1.6, Tf = Math.sqrt(2 * St / gA), Td = 0.5, C = Tr + Tf + Td;
    const yLow = yAnv + work + hh, yHi = yLow + St;                     // the hammer-head's top, on the work and at the top
    const ph = t => { const u = K.mod(t, C); if (u < Tr) return { s: 'rise', f: u / Tr, y: yLow + St * (1 - Math.cos(PI * u / Tr)) / 2 }; if (u < Tr + Tf) { const tau = u - Tr; return { s: 'fall', tau, y: yHi - gA * tau * tau / 2 }; } return { s: 'blow', y: yLow }; };
    // the valve: + steam to the underside of the piston, - open to exhaust; turned by hand at the turns
    const valve = t => { const u = K.mod(t, C), e = 0.12; if (u < Tr - e) return 1; if (u < Tr) return 1 - 2 * K.smooth((u - Tr + e) / e); if (u < C - e) return -1; return -1 + 2 * K.smooth((u - C + e) / e); };
    const yCylB = yHi + Lrod - St - 4, Hc = St + 10, rc = Dc / 2;
    m.baseSpeed = 1;
    const ham = m.kin(0, 0, 0, 3); ham.label = 'piston, rod and hammer';
    m.draw(ham, R => { R.rect(-1.6, 0, 3.2, Lrod, 'steel', 1); R.rect(-rc + 0.3, Lrod, 2 * rc - 0.6, 3, 'brass', 1.1);
      R.poly([[-7, 0], [7, 0], [7.8, -hh + 3], [5, -hh], [-5, -hh], [-7.8, -hh + 3]], 'iron', 1.2); R.hatchPoly([[-7, 0], [7, 0], [7.8, -hh + 3], [5, -hh], [-5, -hh], [-7.8, -hh + 3]], 1.6); });
    m.script(ham, t => ({ x: 0, y: ph(t).y, a: 0 }));
    m.drawUnder(R => { const t = m.phase(), q = ph(t), v = valve(t), g = R.g, yP = q.y + Lrod;
      // the frame and anvil, the work
      for (const s of [-1, 1]) R.poly([[s * 12, yCylB - 2], [s * 16, yCylB - 2], [s * 16, yAnv + 20], [s * 26, yAnv - 4], [s * 18, yAnv - 4], [s * 12, yAnv + 18]], 'iron', 1.1);
      R.rect(-30, yAnv - 6, 60, 2, 'iron', 1); R.rect(-8, yAnv - 4, 16, 4, 'iron', 1.1); R.hatchRect(-8, yAnv - 4, 16, 4, 1.4); R.rect(-6, yAnv, 12, work, 'brass', 1); R.text('work', 13, yAnv + 2, { size: 8.5 });
      R.rect(-18, yCylB - 4, 36, 3, 'iron', 1);
      // the cylinder (cut through): steam under the piston while rising; the steam pipe and valve chest on the side
      g.save(); g.globalAlpha = v > 0 ? 0.35 : 0.12; R.rect(-rc, yCylB, 2 * rc, yP - yCylB, 'steel', 0.1); g.restore();
      R.rect(-rc - 2, yCylB, 2, Hc, 'iron', 1); R.rect(rc, yCylB, 2, Hc, 'iron', 1); R.rect(-rc - 2, yCylB + Hc, 2 * rc + 4, 2, 'iron', 1); R.rect(-rc - 2, yCylB - 1, 2 * rc + 4, 1.6, 'iron', 1);
      // the valve chest on the left side: steam from the pipe, the port into the cylinder's bottom, the exhaust below
      R.rect(-rc - 7, yCylB, 5, 10, 'iron', 1); R.rect(-rc - 2.2, yCylB + 1, 2.4, 2.4, 'paper', 0.5);
      R.rect(-40, yCylB + 6, 40 - rc - 7, 3, v > 0 ? 'accent' : 'paper', 1); R.text('steam', -34, yCylB + 11, { size: 8.5 });
      R.rect(-rc - 6, yCylB - 7, 3, 7, v < 0 ? 'faint' : 'paper', 1); R.text('exhaust', -rc - 8, yCylB - 6, { size: 8.5, align: 'right' }); });
    m.drawOver(R => { const t = m.phase(), q = ph(t), v = valve(t), g = R.g;
      // the valve in its chest, and the hand gear: a rod down the right to the hand lever
      const yv = yCylB + 5 + 2 * v; R.rect(-rc - 6.5, yv - 2, 4, 4, 'brass', 1); R.rect(-rc - 5.2, yv + 2, 1.4, yCylB + Hc + 6 - yv - 2, 'steel', 0.8);
      const top = yCylB + Hc + 6; R.line(-rc - 4.5, top, 22, top + 0.8 * v, 1.4); R.line(22, top + 0.8 * v, 22, yAnv + 14 + 0.8 * v, 1.2);
      R.pinAt(rc + 2, top); R.line(22, yAnv + 14 + 0.8 * v, 32, yAnv + 14, 1.6); R.line(32, yAnv + 14, 40, yAnv + 14 - 3 * v, 2); R.circle(40, yAnv + 14 - 3 * v, 1.2, 'iron', 1); R.pinAt(32, yAnv + 14);
      if (v > 0.5) arrow(R, -rc - 2, yCylB + 2.2, -rc + 4, yCylB + 2.2); if (q.s === 'fall') arrow(R, -rc + 2, yCylB + 2.2, -rc - 4.5, yCylB - 5);
      R.text(q.s === 'rise' ? 'steam under the piston: the hammer rises' : q.s === 'fall' ? 'valve to exhaust: the hammer falls freely' : 'the blow', 0, yAnv - 12, { size: 9.5 }); });
    // ---- what must hold
    const acc = t => { const h = 1e-3; return (ph(t + h).y - 2 * ph(t).y + ph(t - h).y) / (h * h); };
    m.touch('falling, the hammer falls freely (acceleration g), the valve open to exhaust', mm => { const t = mm.phase(), q = ph(t); if (q.s !== 'fall' || q.tau < 2e-3 || q.tau > Tf - 2e-3) return 0; return Math.abs(acc(t) + gA) / gA + (valve(t) < -0.99 ? 0 : 1); }, 1e-3);
    m.touch('no steam is let in while the hammer falls; it is let in again only once the blow is struck', mm => { const t = mm.phase(), q = ph(t); return valve(t) > -0.99 && q.s === 'fall' ? 1 : 0; }, 1e-9);
    m.touch('the hammer lands on the work and the piston stays in the cylinder', mm => { const q = ph(mm.phase()); return Math.max(0, yLow - q.y - 1e-6) + Math.max(0, q.y + Lrod + 3 - (yCylB + Hc)) + Math.max(0, yCylB - (q.y + Lrod)); }, 1e-6);
    const vBlow = Math.sqrt(2 * 9810 * St), push = 0.4 * PI * (rc * rc - 1.6 * 1.6);   // real: falling freely, g = 9810 mm/s²; steam at 4 bar (0.4 N/mm²)
    m.measure('Speed at the blow, √(2gh)', () => vBlow.toFixed(0) + ' mm/s (the fall is drawn ' + (Math.sqrt(9810 / gA)).toFixed(0) + ' times slower)');
    m.setView(-44, yAnv - 16, 46, yCylB + Hc + 10);
    m.analysis = {
      input: { label: 'Cycle', unit: '%', fn: mm => 100 * K.mod(mm.phase(), C) / C }, cycle: C,
      outputs: [{ label: 'Hammer', unit: 'mm', fn: mm => ph(mm.phase()).y - yLow }],
      keys: ['travel', 'accel'],
      extra: [{ label: 'Blow (weight × fall), per unit weight', unit: 'mm', reduce: 'value', fn: () => St }, { label: 'Speed at the blow, falling freely', unit: 'mm/s', reduce: 'value', fn: () => vBlow }, { label: 'Heaviest hammer that steam at 4 bar could lift', unit: 'N', reduce: 'value', fn: () => push }],
      notes: ['Single-acting: the blow is only the weight of the hammer falling through the stroke; the steam merely lifts it. Shortening the lift by turning the valve sooner gives a lighter blow.', 'The steam has to lift the whole weight by its push under the piston, on the piston’s area less the rod’s: a wider cylinder can lift a heavier hammer, but doesn’t alter the speed it falls at.', 'The fall is drawn slowed, to be seen; the speeds and accelerations in the plot are of the drawing.']
    };
  };
  S[470].params = [
    { key: 'St', label: 'Lift of the hammer', min: 8, max: 26, step: 1, value: 18, unit: 'mm' },
    { key: 'Dc', label: 'Cylinder bore', min: 10, max: 20, step: 1, value: 16, unit: 'mm' }
  ];
})();
