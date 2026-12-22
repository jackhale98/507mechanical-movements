/* No. 482: Powers's gas regulator: a large inverted cup H, floating on the outlet pressure in a mercury seal, works through a lever a notched valve D dipping in mercury over the inlet, so the burners get an even pressure whatever the main does. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the case with its dome, the inlet E rising inside to the valve D (an inverted cup with notches b in its rim, the
     rim standing in a channel of quicksilver round the pipe), the lever d, and the larger inverted cup H whose rim dips in quicksilver
     all round with no notches; the outlet F to the burners. Laid out here so the pressures act as Brown says: H stands over a tube from
     the gas chamber, so the gas at the burners' pressure fills it, while its outside is open to the air (the dome is vented); the valve's
     rod rises through a quicksilver seal to the lever. The gas passes from E up into D and out through the notches over the
     quicksilver. Worked as a balance: H floats where the burners' pressure on it holds its weight (a little more as it rises, the
     quicksilver it lifts adding); the lever sets D's notches so that what passes them, opening × √(main − burners), equals what the
     burners burn, n × √(burners' pressure). The main's pressure and the number of burners lit change; the burners' pressure hardly does. */
  S[482] = m => {
    const { a, b, hn } = m.params, imm0 = 0.5, open0 = hn - imm0, kap = 0.012, P0 = 1.0, kb = 0.2, cv = 1;
    const pin = t => 2.2 + 0.8 * Math.sin(0.7 * t) + 0.2 * Math.sin(1.9 * t), nb = t => 6 + 4 * Math.sin(0.33 * t + 0.6) * (0.5 + 0.5 * Math.cos(0.11 * t));
    const pout = z => P0 + kap * a * Math.sin(z), openOf = z => Math.max(0, open0 - b * Math.sin(z));
    const solve = t => { const pi = pin(t), n = nb(t), f = z => cv * openOf(z) * Math.sqrt(Math.max(0, pi - pout(z))) - n * kb * Math.sqrt(pout(z));
      if (f(0) <= 0) { const o = open0, q = n * kb; return { z: 0, p: pi * o * o / (o * o + q * q), sat: true, n, pi }; }
      let lo = 0, hi = Math.asin(Math.min(1, open0 / b)); for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; } const z = (lo + hi) / 2; return { z, p: pout(z), sat: false, n, pi }; };
    m.baseSpeed = 1;
    const xH = -a, xD = b, yRoof = 4, rH = 8,
      need = Math.max(4, a * open0 / b) + 1, dH = need + 3.4, up = Math.max(0, need - 5.8), yHg = 12 + up, yF = 26 + up + Math.max(0, dH - 9), yTop = yF + 8, yH0 = yHg - need,   // H's rim stands need deep in the quicksilver, so it still dips when H is at its highest; dH: H's depth, to clear its tube
      yE = -6, yHgD = -7, rD = 3.6, yD0 = yHgD - imm0;
    m.drawUnder(R => { const t = m.phase(), s = solve(t), g = R.g;
      // the gas chamber (tinted by the burners' pressure), the inlet pipe (by the main's)
      fillA(R, [[-30, -14], [24, -14], [24, yRoof], [-30, yRoof]], 'accent', 0.1 + 0.12 * s.p);
      fillA(R, [[xD - 1.6, -22], [xD + 1.6, -22], [xD + 1.6, yE], [xD - 1.6, yE]], 'accent', 0.1 + 0.12 * s.pi);
      R.poly([[-30, -14], [24, -14], [24, yRoof + 1.5], [-30, yRoof + 1.5]], null, 1.4); R.rect(-30, yRoof, 54, 1.5, 'iron', 1);
      R.rect(xD - 2.2, -22, 0.6, 22 + yE, 'iron', 0.8); R.rect(xD + 1.6, -22, 0.6, 22 + yE, 'iron', 0.8); R.text('E', xD + 4, -19, { size: 10 }); R.text('main', xD + 4, -23, { size: 7.5 });
      // D's quicksilver channel round the pipe
      R.poly([[xD + 2.2, yHgD - 3], [xD + rD + 2, yHgD - 3], [xD + rD + 2, yHgD + 1], [xD + rD + 1.4, yHgD + 1], [xD + rD + 1.4, yHgD - 2.4], [xD + 2.2, yHgD - 2.4], [xD + 2.2, yHgD - 3]], 'iron', 0.9); R.poly([[xD - 2.2, yHgD - 3], [xD - 2.2, yHgD - 2.4], [xD - rD - 1.4, yHgD - 2.4], [xD - rD - 1.4, yHgD + 1], [xD - rD - 2, yHgD + 1], [xD - rD - 2, yHgD - 3]], 'iron', 0.9);
      for (const sg of [-1, 1]) fillA(R, [[xD + sg * 2.2, yHgD - 2.4], [xD + sg * (rD + 1.4), yHgD - 2.4], [xD + sg * (rD + 1.4), yHgD], [xD + sg * 2.2, yHgD]], 'steel', 1);
      // the outlet F to the burners
      R.rect(-38, -8, 8, 3, 'iron', 0.9); fillA(R, [[-38, -7.4], [-30, -7.4], [-30, -5.6], [-38, -5.6]], 'accent', 0.1 + 0.12 * s.p); R.text('F', -34, -11, { size: 10 });
      // the dome over the roof, open to the air at its top; H's tube from the chamber and its quicksilver trough
      R.polyline([[-30, yRoof + 1.5], [-30, yTop - 4], [-20, yTop], [16, yTop], [24, yTop - 4], [24, yRoof + 1.5]], 'ink', 1.3); R.rect(-2, yTop, 4, 4, 'paper', 1); R.text('to the air', 4, yTop + 3, { size: 7.5, align: 'left' });
      fillA(R, [[xH - 2.4, yRoof], [xH + 2.4, yRoof], [xH + 2.4, yHg + 2], [xH - 2.4, yHg + 2]], 'accent', 0.1 + 0.12 * s.p); R.rect(xH - 3, yRoof + 1.5, 0.6, yHg + 0.5 - yRoof, 'iron', 0.8); R.rect(xH + 2.4, yRoof + 1.5, 0.6, yHg + 0.5 - yRoof, 'iron', 0.8);
      R.rect(xH - rH - 2, yRoof + 1.5, 0.8, yHg + 1 - yRoof, 'iron', 0.8); R.rect(xH + rH + 1.2, yRoof + 1.5, 0.8, yHg + 1 - yRoof, 'iron', 0.8);
      for (const sg of [-1, 1]) fillA(R, [[xH + sg * 3, yRoof + 1.5], [xH + sg * (rH + 1.2), yRoof + 1.5], [xH + sg * (rH + 1.2), yHg], [xH + sg * 3, yHg]], 'steel', 1);
      // the seal for D's rod through the roof, and the lever's post
      R.rect(xD - 1.6, yRoof + 1.5, 3.2, 3, 'paper', 0.9); fillA(R, [[xD - 1.4, yRoof + 1.5], [xD + 1.4, yRoof + 1.5], [xD + 1.4, yRoof + 3.5], [xD - 1.4, yRoof + 3.5]], 'steel', 1);
      R.rect(-1, yRoof + 1.5, 2, yF - yRoof - 1.5, 'iron', 1); R.text('d', 3, yF + 3.5, { size: 10 });
    });
    m.drawOver(R => { const t = m.phase(), s = solve(t), z = s.z, g = R.g, rise = a * Math.sin(z), drop = b * Math.sin(z), op = openOf(z);
      // H: inverted cup on its rod; the gas inside it
      const yr = yH0 + rise; fillA(R, [[xH - rH + 0.6, yHg], [xH + rH - 0.6, yHg], [xH + rH - 0.6, yr + dH - 0.6], [xH - rH + 0.6, yr + dH - 0.6]], 'accent', 0.1 + 0.12 * s.p);
      R.poly([[xH - rH, yr], [xH - rH, yr + dH], [xH + rH, yr + dH], [xH + rH, yr], [xH + rH - 0.6, yr], [xH + rH - 0.6, yr + dH - 0.6], [xH - rH + 0.6, yr + dH - 0.6], [xH - rH + 0.6, yr]], 'iron', 1); R.text('H', xH + 5, yr + dH - 3, { size: 11 });
      // the lever and its rods
      const L = [xH, yF + rise], Rr = [xD, yF - drop]; R.line(L[0], L[1], Rr[0], Rr[1], 2.6, 'ink'); R.line(L[0], L[1], Rr[0], Rr[1], 1.6, 'steel'); R.pinAt(0, yF);
      R.line(xH, yr + dH, xH, yF + rise, 1.4); R.line(xD, yD0 - drop + 6, xD, yF - drop, 1.2);
      // D: an inverted cup with notches b in its rim, standing in the quicksilver
      const yd = yD0 - drop; R.poly([[xD - rD, yd], [xD - rD, yd + 6], [xD + rD, yd + 6], [xD + rD, yd], [xD + rD - 0.5, yd], [xD + rD - 0.5, yd + 5.5], [xD - rD + 0.5, yd + 5.5], [xD - rD + 0.5, yd]], 'brass', 1);
      for (const sg of [-1, 1]) R.rect(xD + sg * rD - (sg > 0 ? 0.55 : -0.05), yd, 0.5, hn, 'paper', 0.6);
      if (op > 0.05) for (const sg of [-1, 1]) { R.line(xD + sg * rD, yHgD + op / 2 + 0.3, xD + sg * (rD + 4), yHgD + op / 2 + 2.5, 1.1, 'accent'); }
      R.text('D', xD + rD + 2.5, yd + 5, { size: 10 });
      R.text('main ' + s.pi.toFixed(2) + ' in of water;  ' + s.n.toFixed(1) + ' burners;  at the burners ' + s.p.toFixed(3) + (s.sat ? ' (valve wide open)' : ''), -4, -28, { size: 8.5 }); });
    // ---- what must hold
    m.touch('what passes the notches equals what the burners burn', mm => { const s = solve(mm.phase()); return s.sat ? 0 : Math.abs(cv * openOf(s.z) * Math.sqrt(s.pi - s.p) - s.n * kb * Math.sqrt(s.p)); }, 1e-6);
    m.touch('while it regulates, the burners’ pressure keeps within 10% of its setting', mm => { const s = solve(mm.phase()); return s.sat ? 0 : Math.max(0, Math.abs(s.p - P0) - 0.1); }, 1e-9);
    m.rel('when H rises the valve goes down into the quicksilver, b/a as far', mm => a * Math.sin(solve(mm.phase()).z), mm => -b * Math.sin(solve(mm.phase()).z), -b / a, 1e-6, mm => { const t = mm.phase(); return solve(t + 0.02).z > solve(t).z + 1e-5; });
    m.touch('H’s rim always stays in its quicksilver (no gas escapes round it)', mm => Math.max(0, yH0 + a * Math.sin(solve(mm.phase()).z) - (yHg - 0.2), yRoof + 1.6 - yH0), 1e-9);
    m.touch('H’s top clears the tube that feeds it', mm => Math.max(0, yHg + 2.4 - (yH0 + dH - 0.6)), 1e-9);
    m.measure('At the burners', () => solve(m.phase()).p.toFixed(3) + ' in of water');
    m.setView(-40, -30, 26, yTop + 6);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: 60,
      outputs: [{ label: 'Pressure at the burners', unit: 'in water', fn: mm => solve(mm.phase()).p }, { label: 'Pressure in the main', unit: 'in water', fn: mm => solve(mm.phase()).pi }, { label: 'Valve opening (notches clear of the quicksilver)', unit: 'mm', fn: mm => openOf(solve(mm.phase()).z) }],
      keys: ['travel'],
      notes: ['H floats at whatever height the burners’ pressure on its inside can hold it; since that pressure is set by H’s weight over its area, it scarcely changes, and the valve takes whatever opening the flow needs.', 'Only when the main falls too low, or too many burners are lit, does the valve open fully and the regulator lose control.']
    };
  };
  S[482].params = [
    { key: 'a', label: 'Lever, fulcrum to H', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'b', label: 'Lever, fulcrum to D', min: 6, max: 14, step: 0.5, value: 10, unit: 'mm' },
    { key: 'hn', label: 'Depth of the notches b', min: 2.5, max: 6, step: 0.25, value: 4, unit: 'mm' }
  ];
  S[482].note = 'Brown’s figure leaves the pressures on H unclear; here the gas at the burners’ pressure fills H from below through a tube and the air presses on its outside (the dome is vented), with the valve’s rod rising to the lever through a quicksilver seal.';
})();
