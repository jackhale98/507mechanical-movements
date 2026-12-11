/* No. 395: four-way cock: a plug with two curved passages; a quarter turn changes which end of the cylinder takes steam and which exhausts. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown shows only the plug in its two positions (a quarter turn apart), each with two curved passages joining neighbouring
     ports. Here the cock is shown in its place: steam enters at the top port, the bottom port is the exhaust, the left and right
     ports go to the two ends of a cylinder (drawn above it). Plug at 0°: top to left (steam to the left end, the piston goes
     right), right to bottom (the right end exhausts) - Brown's upper figure. Turned a quarter: top to right, left to bottom -
     his lower figure. The plug is turned at each end of the stroke while the piston stands. */
  S[395] = m => {
    const { X, pw } = m.params, rp = 11, Rc = 11, Rh = 15, wP = 3.4, half = pw * PI / 180;   // plug, bore, casing; passage width; ports' half-width (angle)
    const yC = 34, rC = 7, xL = -X - 8, xR = X + 8, wp = 6;                                      // the cylinder, its ends; piston thickness
    const f = t => K.mod(t / TAU, 1);
    const beta = t => { const u = f(t); return u < 0.42 ? 0 : u < 0.5 ? (PI / 2) * K.smooth((u - 0.42) / 0.08) : u < 0.92 ? PI / 2 : (PI / 2) * (1 - K.smooth((u - 0.92) / 0.08)); };
    const xp = t => { const u = f(t); return u < 0.42 ? -X + 2 * X * K.smooth((u - 0.01) / 0.4) : u < 0.5 ? X : u < 0.92 ? X - 2 * X * K.smooth((u - 0.51) / 0.4) : -X; };
    // ports (world angle) and passages (plug angles of their two ends)
    const ports = { right: 0, top: PI / 2, left: PI, bottom: -PI / 2 }, pass = [[PI / 2, PI], [-PI / 2, 0]];
    const open = (a, p) => Math.max(0, 1 - Math.abs(K.wrap(a - p)) / (2 * half));                 // how far a passage's end lies over a port (1: fully)
    const links = t => { const b = beta(t), out = []; for (const [e1, e2] of pass) { const w1 = e1 + b, w2 = e2 + b; let p1 = null, p2 = null, o1 = 0, o2 = 0;
      for (const k in ports) { const o = open(w1, ports[k]); if (o > o1) { o1 = o; p1 = k; } const q = open(w2, ports[k]); if (q > o2) { o2 = q; p2 = k; } }
      if (p1 && p2) out.push([p1, p2, Math.min(o1, o2)]); } return out; };
    const conn = (t, a, b) => links(t).some(l => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a));
    m.baseSpeed = 0.8;
    // the plug: a disc with the two passages, each a band struck from the corner between its ports
    const passPts = (e1) => { const c = [rp * Math.cos(e1) + rp * Math.cos(e1 + PI / 2), rp * Math.sin(e1) + rp * Math.sin(e1 + PI / 2)], a0 = e1 + PI / 2 + PI, out = K.arcPts(c[0], c[1], rp + wP / 2, a0 - PI / 2, a0, 16), inn = K.arcPts(c[0], c[1], rp - wP / 2, a0, a0 - PI / 2, 16);
      return out.concat(inn); };
    const plug = m.kin(0, 0, 0, 2); plug.label = 'plug';
    m.draw(plug, R => { const g = R.g; g.save(); R.path(K.arcPts(0, 0, rp, 0, TAU, 60)); g.clip(); R.circle(0, 0, rp, 'brass', 1.1); for (const [e1] of pass) R.poly(passPts(e1), 'paper', 0.9); g.restore(); R.circle(0, 0, rp, null, 1.1); R.line(0, 0, 0, 0, 1); });
    m.script(plug, t => ({ x: 0, y: 0, a: beta(t) }));
    m.addPin(plug, m.ground, 0, 0);
    const piston = m.kin(0, yC, 0, 2); piston.label = 'piston';
    m.draw(piston, R => { R.rect(-wp / 2, -rC, wp, 2 * rC, 'iron', 1.1); R.rect(wp / 2, -1, xR + 6 - X - wp / 2, 2, 'steel', 1); });
    m.script(piston, t => ({ x: xp(t), y: yC, a: 0 }));
    // pipes: left port to the left end, right port to the right end, the steam pipe up from the top, the exhaust down from the bottom
    const pipeL = [[-Rh, 0], [xL - 5, 0], [xL - 5, yC], [xL, yC]], pipeR = [[Rh, 0], [xR + 5, 0], [xR + 5, yC - rC - 3], [xR - 3, yC - rC - 3], [xR - 3, yC - rC]];
    const pipe = (R, pts, state) => { R.polyline(pts, 'ink', 4.6); R.polyline(pts, state === 's' ? 'accent' : state === 'x' ? 'faint' : 'paper', 2.6); };
    m.drawUnder(R => { const t = m.phase(), sL = conn(t, 'top', 'left') ? 's' : conn(t, 'left', 'bottom') ? 'x' : '', sR = conn(t, 'top', 'right') ? 's' : conn(t, 'right', 'bottom') ? 'x' : '';
      pipe(R, pipeL, sL); pipe(R, pipeR, sR); pipe(R, [[0, Rh], [0, 22]], 's'); pipe(R, [[0, -Rh], [0, -24]], conn(t, 'left', 'bottom') || conn(t, 'right', 'bottom') ? 'x' : '');
      R.circle(0, 0, Rh, 'iron', 1.2); R.circle(0, 0, Rc, 'paper', 1);
      for (const k in ports) { const a = ports[k]; R.poly([[Rc * Math.cos(a - half), Rc * Math.sin(a - half)], [Rh * Math.cos(a - half * 0.7), Rh * Math.sin(a - half * 0.7)], [Rh * Math.cos(a + half * 0.7), Rh * Math.sin(a + half * 0.7)], [Rc * Math.cos(a + half), Rc * Math.sin(a + half)]], 'paper', 0.6); }
      // the cylinder, with what is in each end
      const x = xp(t); R.rect(xL - 1.5, yC - rC - 1.5, xR - xL + 3, 2 * rC + 3, 'iron', 1.2);
      R.g.save(); R.g.globalAlpha = 0.28; R.rect(xL, yC - rC, x - wp / 2 - xL, 2 * rC, sL === 's' ? 'accent' : 'paper', 0.1); R.rect(x + wp / 2, yC - rC, xR - x - wp / 2, 2 * rC, sR === 's' ? 'accent' : 'paper', 0.1); R.g.restore();
      R.rect(xL, yC - rC, x - wp / 2 - xL, 2 * rC, null, 0.6); R.rect(x + wp / 2, yC - rC, xR - x - wp / 2, 2 * rC, null, 0.6);
      R.text('steam in', 2, 24, { size: 9, align: 'left' }); R.text('exhaust', 2, -25, { size: 9, align: 'left' }); });
    m.drawOver(R => { const t = m.phase(), u = f(t);
      R.text(u > 0.42 && u < 0.5 || u > 0.92 ? 'plug turning: ports closed' : conn(t, 'top', 'left') ? 'steam to the left end; the right end exhausts' : 'steam to the right end; the left end exhausts', 0, -32, { size: 9.5 }); });
    // ---- what must hold
    const moving = mm => { const t = mm.phase(); return Math.sign(xp(t + 0.01) - xp(t - 0.01)); };
    m.touch('the piston moves away from the end that has steam (and the other end exhausts)', mm => { const t = mm.phase(), v = moving(mm); if (!v) return 0;
      const ok = v > 0 ? conn(t, 'top', 'left') && conn(t, 'right', 'bottom') : conn(t, 'top', 'right') && conn(t, 'left', 'bottom'); return ok ? 0 : 1; }, 1e-9);
    m.touch('the steam port never opens to the exhaust', mm => conn(mm.phase(), 'top', 'bottom') ? 1 : 0, 1e-9);
    m.touch('the plug turns only while the piston stands at the end of its stroke', mm => { const t = mm.phase(); return Math.abs(beta(t + 0.01) - beta(t - 0.01)) > 1e-9 && moving(mm) ? 1 : 0; }, 1e-9);
    m.touch('the passages lie fully over their ports in each position', mm => { const b = beta(mm.phase()); if (Math.abs(b) > 1e-9 && Math.abs(b - PI / 2) > 1e-9) return 0; return links(mm.phase()).reduce((s, l) => s + (1 - l[2]), 0); }, 1e-9);
    m.rel('the plug stands while the piston moves', mm => mm.phase(), mm => beta(mm.phase()), 0, 0.01, mm => moving(mm) !== 0);
    m.measure('Plug', () => (beta(m.phase()) * 180 / PI).toFixed(0) + '°');
    m.setView(xL - 10, -36, xR + 10, yC + rC + 6);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => f(mm.phase()) }, cycle: TAU,
      outputs: [{ label: 'Piston', unit: 'mm', fn: mm => xp(mm.phase()) }, { label: 'Plug', unit: '°', fn: mm => beta(mm.phase()) * 180 / PI }],
      keys: ['travel'],
      notes: ['Each passage joins two neighbouring ports, so the steam port is joined to one end of the cylinder and the other end to the exhaust; a quarter turn exchanges the ends. Half way round the turn every port is shut.']
    };
  };
  S[395].params = [
    { key: 'X', label: 'Half the piston’s stroke', min: 10, max: 30, step: 1, value: 20, unit: 'mm' },
    { key: 'pw', label: 'Ports, half-width', min: 8, max: 20, step: 1, value: 13, unit: '°' }
  ];
  S[395].note = 'Brown shows only the plug in its two positions; the casing, the pipes and the cylinder are added to show where the steam goes.';
})();
