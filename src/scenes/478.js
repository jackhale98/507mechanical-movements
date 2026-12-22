/* No. 478: Ray's steam trap: the waste pipe, fixed at one end, lengthens when full of steam and shuts its own open end against a loaded plunger; full of cooler water it shortens and lets the water out. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the waste pipe A, held fast at B, runs into the hollow sphere C and ends in its middle; opposite its end the plunger
     a works through a stuffing-box in the sphere's side; the loaded elbow lever D presses the plunger towards the pipe's end, as far as
     the stop-screw b and stop c let it. Full of water (cooler), the pipe is short and there is a gap: the water runs out through the
     sphere. Full of steam, the pipe lengthens until its end meets the plunger, which shuts it; more heat only pushes the plunger back
     against the load. The screw b sets the plunger's place, and so the temperature at which the pipe shuts. The pipe's growth is
     drawn much enlarged: a real pipe lengthens about 1/1000 of its length for 80 degrees. */
  S[478] = m => {
    const { L, set } = m.params, xB = -L, rC = 10, x0 = 0, Th = 100, Tw = 40, gro = 3.2 / 60, la = 6;   // gro: drawn growth per degree (enlarged)
    const xs = x0 + set;                                                    // the plunger's face on its stop
    const Tc = Tw + set / (gro * L / 50);
    const D = [4, 2.4, 2, 3.6], C = D.reduce((a, b) => a + b, 0), st = t => K.stages(t, D);
    const T = t => { const [i, f] = st(t); return i === 0 ? Th : i === 1 ? Th - (Th - Tw) * K.smooth(f) : i === 2 ? Tw : Tw + (Th - Tw) * K.smooth(f); };
    const xe = t => x0 + gro * L / 50 * (T(t) - Tw);                       // the pipe's open end
    const tip = t => Math.max(xs, xe(t)), gap = t => Math.max(0, xs - xe(t));
    const lev = t => (tip(t) - xs) / la;                                    // the lever turned off its stop
    const P = [xs + 9, 10];                                                 // the lever's pivot (on a bracket from the sphere)
    m.baseSpeed = 1;
    const plunger = m.kin(0, 0, 0, 3); plunger.label = 'plunger a';
    m.draw(plunger, R => { R.rect(0, -2.2, 9, 4.4, 'steel', 1.1); R.rect(0, -2.6, 0.8, 5.2, 'brass', 0.8); });
    m.script(plunger, t => ({ x: tip(t), y: 0, a: 0 }));
    const lever = m.kin(P[0], P[1], 0, 4); lever.label = 'loaded elbow lever D';
    m.draw(lever, R => { R.rect(-1, -la - 4.5, 2, la + 4.5, 'iron', 1); R.rect(0, -1, 14, 2, 'iron', 1); R.circle(18, 0, 4.5, 'iron', 1.1); R.rect(2, -3.4, 3, 2.4, 'iron', 0.8); R.circle(0, 0, 1, 'paper', 0.6); });
    m.script(lever, t => ({ x: P[0], y: P[1], a: -lev(t) }));
    m.drawUnder(R => { const t = m.phase(), g = R.g, hot = T(t) > Tc;
      // the fixed support B, the sphere C (cut through) with its outlet below, the stuffing-box
      R.rect(xB - 8, -16, 6, 13, 'iron', 1); R.rect(xB - 10, -3, 10, 1, 'iron', 0.8); R.ground(xB - 14, -16, 30, -16);
      g.save(); g.globalAlpha = hot ? 0.3 : 0.1; R.circle(0, 0, rC, 'steel', 0.1); g.restore();
      if (gap(t) > 0.02 && !hot) { g.fillStyle = R.colors.water; g.beginPath(); g.arc(0, 0, rC, PI * 1.05, PI * 1.95); g.fill(); g.fillRect(-2.5, -16, 5, 8); }
      R.path(K.arcPts(0, 0, rC + 1.6, -PI * 0.43, PI * 0.43 + 0, 20).concat(K.arcPts(0, 0, rC, PI * 0.43, -PI * 0.43, 20))); g.fillStyle = R.col('iron'); g.fill('evenodd'); R.polyline(K.arcPts(0, 0, rC + 1.6, -PI * 0.43, PI * 0.43, 20), 'ink', 1); R.polyline(K.arcPts(0, 0, rC, -PI * 0.43, PI * 0.43, 20), 'ink', 1);
      R.path(K.arcPts(0, 0, rC + 1.6, PI * 0.57, PI * 1.4, 20).concat(K.arcPts(0, 0, rC, PI * 1.4, PI * 0.57, 20))); g.fill(); R.polyline(K.arcPts(0, 0, rC + 1.6, PI * 0.57, PI * 1.4, 20), 'ink', 1); R.polyline(K.arcPts(0, 0, rC, PI * 0.57, PI * 1.4, 20), 'ink', 1);
      R.rect(-4.1, -17, 1.6, 8, 'iron', 1); R.rect(2.5, -17, 1.6, 8, 'iron', 1);
      R.rect(rC - 1, -3.6, 6, 7.2, 'iron', 1); R.rect(rC + 5, -4.2, 1.4, 8.4, 'iron', 0.9);
      // the lever's bracket, the stop c on it and the screw b
      R.poly([[rC + 1, 4], [P[0] + 1.5, P[1] - 1.5], [P[0] - 1.5, P[1] + 1.5], [rC - 1, 6]], 'iron', 1);
      R.rect(P[0] + 4, P[1] - 8, 3, 1.6, 'iron', 0.9); R.rect(P[0] + 4.8, P[1] - 6.4, 1.4, 2.8 + 0, 'steel', 0.8);
      // the pipe, fixed at B, stretched to its end (full of water or of steam)
      const e = xe(t); R.rect(xB - 10, -2.4, e - xB + 10, 4.8, 'iron', 1.1); R.rect(xB - 10, -1.2, e - xB + 10, 2.4, hot ? 'paper' : 'water', 0.6); if (hot) { g.save(); g.globalAlpha = 0.3; R.rect(xB - 10, -1.2, e - xB + 10, 2.4, 'steel', 0.1); g.restore(); }
      for (let k = 0; k <= 4; k++) { const x0k = xB + (e - xB) * k / 4; R.line(x0k, -2.4, x0k, -3.4, 0.6); }
      R.text('A', xB + 14, 5, { size: 11 }); R.text('B', xB - 5, -9, { size: 11 }); R.text('C', -2, rC + 5, { size: 11 }); R.text('a', xs + 4, -6, { size: 10 }); R.text('D', P[0] + 22, P[1] + 6, { size: 11 }); R.text('b', P[0] + 9, P[1] - 7, { size: 10 }); R.text('c', P[0] + 1, P[1] - 7, { size: 10 }); });
    m.drawOver(R => { const t = m.phase(), g = R.g, hot = T(t) > Tc;
      if (gap(t) > 0.02 && !hot) { arrow(R, xe(t) - 6, 0, xe(t) + 1.5, 0); arrow(R, 0, -9, 0, -16); }
      R.pinAt(P[0], P[1]);
      R.text(gap(t) > 0.02 ? 'full of water, the pipe is short: open, the water runs out' : 'full of steam, the pipe has grown against the plunger: shut', 0, -24, { size: 9.5 });
      R.text(T(t).toFixed(0) + '°', xB / 2, 6, { size: 9 }); });
    // ---- what must hold
    m.touch('the plunger rests on its stop or on the pipe’s end, whichever is farther', mm => { const t = mm.phase(); return Math.abs(plunger.body.getPosition().x - Math.max(xs, xe(t))); }, 1e-9);
    m.touch('the pipe is shut whenever it is full of steam', mm => { const t = mm.phase(); return T(t) >= Th - 1e-9 && gap(t) > 0 ? 1 : 0; }, 1e-9);
    m.touch('the pipe grows from its fixed end B in proportion to its heat', mm => { const t = mm.phase(); return Math.abs((xe(t) - x0) - gro * L / 50 * (T(t) - Tw)); }, 1e-9);
    m.touch('the lever leaves its stop only when the pipe pushes the plunger back', mm => { const t = mm.phase(); return lev(t) > 1e-12 && xe(t) <= xs ? 1 : 0; }, 1e-9);
    m.measure('Shuts at', () => Tc.toFixed(0) + '°');
    m.setView(xB - 16, -28, P[0] + 26, P[1] + 10);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => K.mod(mm.phase(), C) / C }, cycle: C,
      outputs: [{ label: 'Gap at the pipe’s end', unit: 'mm', fn: mm => gap(mm.phase()) }, { label: 'Pipe’s heat', unit: '°', fn: mm => T(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Shuts at', unit: '°', reduce: 'value', fn: () => Tc }],
      notes: ['The longer the pipe from its fixed end, the more it grows for the same heat; the stop-screw is set so the pipe just shuts a little below the steam’s temperature.']
    };
  };
  S[478].params = [
    { key: 'L', label: 'Pipe, fixed point to its end', min: 30, max: 60, step: 1, value: 46, unit: 'mm' },
    { key: 'set', label: 'Plunger’s stop, beyond the cold pipe’s end', min: 0.5, max: 2.9, step: 0.1, value: 1.8, unit: 'mm' }
  ];
  S[478].feasible = p => { const g = 3.2 / 60 * p.L / 50 * 60; return p.set >= g ? 'The pipe would never grow far enough to reach the plunger: it would never shut.' : null; };
  S[478].note = 'The pipe’s growth with heat is drawn many times enlarged so it can be seen.';
})();
