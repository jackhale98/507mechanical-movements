/* No. 450: ordinary force pump with two valves: a solid piston draws water in through the suction-valve and forces it out through the outlet-valve up the delivery-pipe. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the barrel (above the water) with a solid piston; a suction-valve at its foot on the suction-pipe; from its foot a
     passage to the outlet-valve under a dome at the bottom of the delivery-pipe, which rises at the left; the handle at the top,
     its end held by a swinging link (bridle) from a pin on a post, so that the piston-rod, pinned to the handle, can go straight
     up and down. Piston rising: suction-valve open, outlet-valve shut, water follows the piston up into the barrel. Piston falling:
     suction-valve shut, the water forced out through the outlet-valve and up the delivery-pipe, to any height the work allows. */
  S[450] = m => {
    const { Rb, a, lam } = m.params, xr = 0, Lh = 34, lb = 6, la = lam * PI / 180, l0 = 0.05, Lrod = 20, tp = 3;
    const G = [xr - a * Math.cos(l0) - 0.4, 30];                       // the bridle's pin on its post
    const lamAt = t => l0 + la * Math.sin(t);
    const pose = t => { const l = lamAt(t), Fx = xr - a * Math.cos(l), Fy = G[1] - Math.sqrt(lb * lb - (Fx - G[0]) ** 2), P = [xr, Fy + a * Math.sin(l)]; return { l, F: [Fx, Fy], P }; };
    const yp = t => pose(t).P[1] - Lrod, vp = t => (yp(t + 1e-4) - yp(t - 1e-4)) / 2e-4;
    const yHi = Math.max(...Array.from({ length: 73 }, (_, i) => yp(i / 72 * TAU))), yLo = Math.min(...Array.from({ length: 73 }, (_, i) => yp(i / 72 * TAU)));
    const yTop = yHi + tp / 2 + 4, yBot = yLo - tp / 2 - 3, A = PI * Rb * Rb;
    const xD = -Rb - 12, wd = 2.6;                                      // the delivery-pipe
    const vmx = Math.max(...Array.from({ length: 72 }, (_, i) => Math.abs((pose(i / 72 * TAU + 1e-4).P[1] - pose(i / 72 * TAU - 1e-4).P[1]) / 2e-4)));
    const sucOpen = t => K.clamp(vp(t) / vmx / 0.5, 0, 1), outOpen = t => K.clamp(-vp(t) / vmx / 0.5, 0, 1);
    m.baseSpeed = 1.2;
    const handle = m.kin(0, 0, 0, 5); handle.label = 'handle';
    m.draw(handle, R => { const g = R.g; g.beginPath(); g.moveTo(0, 0.8); g.lineTo(a, 0.9); g.quadraticCurveTo(Lh * 0.75, 0.8, Lh, -6); g.lineTo(Lh, -7.6); g.quadraticCurveTo(Lh * 0.72, -0.9, a, -0.9); g.lineTo(0, -0.8); g.closePath(); R.fillStroke('iron', 1.1);
      R.circle(Lh + 0.3, -7.8, 1.6, 'iron', 1); R.circle(0, 0, 1.1, 'paper', 0.9); R.circle(a, 0, 1.1, 'paper', 0.9); });
    m.script(handle, t => { const p = pose(t); return { x: p.F[0], y: p.F[1], a: p.l }; });
    const link = m.kin(G[0], G[1], 0, 4); link.label = 'bridle (swinging link)';
    m.draw(link, R => R.link(lb, 1.8, 'steel', [0, lb], null, []));
    m.script(link, t => { const p = pose(t); return { x: G[0], y: G[1], a: Math.atan2(p.F[1] - G[1], p.F[0] - G[0]) }; });
    m.addPin(link, m.ground, G[0], G[1]);
    const piston = m.kin(xr, 0, 0, 3); piston.label = 'piston';
    m.draw(piston, R => { R.rect(-Rb + 0.2, -tp / 2, 2 * Rb - 0.4, tp, 'brass', 1.1); R.rect(-Rb + 0.2, -0.4, 2 * Rb - 0.4, 0.8, 'iron', 0.5); R.rect(-0.8, tp / 2, 1.6, Lrod - tp / 2, 'steel', 0.9); });
    m.script(piston, t => ({ x: xr, y: yp(t), a: 0 }));
    const yV = yBot;                                                // the outlet-valve's seat, under its dome
    m.drawUnder(R => { const t = m.phase(), y = yp(t);
      // water: in the barrel under the piston, the passages, the delivery-pipe (full), the suction-pipe
      fillA(R, [[-Rb, yBot], [Rb, yBot], [Rb, y - tp / 2], [-Rb, y - tp / 2]], 'water', 0.45);
      fillA(R, [[-1.8, yBot - 20], [1.8, yBot - 20], [1.8, yBot], [-1.8, yBot]], 'water', 0.45);
      fillA(R, [[xD - wd / 2 - 2, yV - 3], [-Rb + 2.4, yV - 3], [-Rb + 2.4, yV], [xD + wd / 2 + 2, yV], [xD + wd / 2, yV + 4], [xD + wd / 2, G[1] + 2], [xD - wd / 2, G[1] + 2], [xD - wd / 2, yV + 4], [xD - wd / 2 - 2, yV]], 'water', 0.45);
      // the barrel and its foot, the suction-pipe; the passage, the dome, the delivery-pipe; the post for the bridle
      for (const sg of [-1, 1]) { R.rect(sg > 0 ? Rb : -Rb - 1.6, yBot, 1.6, yTop - yBot, 'iron', 1); R.hatchRect(sg > 0 ? Rb : -Rb - 1.6, yBot, 1.6, yTop - yBot, 1.2); }
      R.rect(-Rb + 2.4, yBot - 1.6, Rb - 4.2, 1.6, 'iron', 0.8); R.rect(1.8, yBot - 1.6, Rb - 0.2, 1.6, 'iron', 0.8);   // the barrel's foot: the suction port in the middle, the passage's mouth at the left
      R.rect(-2.6, yBot - 20, 0.8, 18.4, 'iron', 0.8); R.rect(1.8, yBot - 20, 0.8, 18.4, 'iron', 0.8);
      R.poly([[-Rb - 1.6, yV], [xD + wd / 2 + 2, yV], [xD + wd / 2 + 2, yV + 0.8], [-Rb - 1.6, yV + 0.8]], 'iron', 0.8);
      R.poly([[-Rb + 2.4, yV - 3], [xD - wd / 2 - 2, yV - 3], [xD - wd / 2 - 2, yV], [xD - wd / 2 - 2.8, yV], [xD - wd / 2 - 2.8, yV - 3.8], [-Rb + 2.4, yV - 3.8]], 'iron', 0.8); R.rect(-Rb + 2.4, yV - 3.8, 0.8, 2.2, 'iron', 0.8);
      R.poly([[xD - wd / 2 - 2.8, yV], [xD - wd / 2 - 2, yV], [xD - wd / 2, yV + 4], [xD - wd / 2, G[1] + 2], [xD - wd / 2 - 0.8, G[1] + 2], [xD - wd / 2 - 0.8, yV + 4.4]], 'iron', 0.8);
      R.poly([[xD + wd / 2 + 2.8, yV + 0.8], [xD + wd / 2 + 2, yV + 0.8], [xD + wd / 2, yV + 4], [xD + wd / 2, G[1] + 2], [xD + wd / 2 + 0.8, G[1] + 2], [xD + wd / 2 + 0.8, yV + 4.4]], 'iron', 0.8);
      R.rect(xD - wd / 2 - 2, yV - 0.4, 1.6, 0.8, 'iron', 0.6); R.rect(xD + wd / 2 + 0.4, yV - 0.4, 1.6, 0.8, 'iron', 0.6);              // the outlet-valve's seat
      R.rect(G[0] - 0.8, yTop, 1.6, G[1] - yTop, 'iron', 0.9); R.rect(G[0] - 1.6, G[1] - 0.6, 3.2, 1.6, 'iron', 0.9);
      R.text('delivery', xD - 2.6, G[1] + 3.6, { size: 8 }); R.text('suction', 3.2, yBot - 18, { size: 8, align: 'left' });
    });
    m.drawOver(R => { const t = m.phase(), g = R.g, v = vp(t), os = sucOpen(t), oo = outOpen(t);
      g.save(); g.translate(-1.8, yBot); g.rotate(os * 0.9); R.rect(0, 0, 3.6, 0.8, 'brass', 0.8); g.restore();
      g.save(); g.translate(xD - wd / 2 - 2, yV + 0.4); g.rotate(oo * 0.9); R.rect(0, 0, wd + 4, 0.7, 'brass', 0.8); g.restore();
      const arrow = (x, y0, d) => { if (Math.abs(d) < 0.3) return; R.line(x, y0, x, y0 + d, 1.3, 'accent'); const s2 = Math.sign(d); R.poly([[x, y0 + d + s2 * 1.2], [x - 0.8, y0 + d - s2 * 0.2], [x + 0.8, y0 + d - s2 * 0.2]], 'accent', 0.1); };
      arrow(xD, yV + 10, 6 * oo); arrow(0, yBot - 13, 6 * os);
      R.text(v > 0 ? 'piston rising: suction-valve open, outlet-valve shut' : 'piston falling: suction-valve shut, water forced up through the outlet-valve', 0, yBot - 23, { size: 8.5 }); });
    // ---- what must hold
    m.touch('the bridle keeps its length (post pin to the handle’s end)', mm => { const p = pose(mm.phase()); return Math.hypot(p.F[0] - G[0], p.F[1] - G[1]) - lb; }, 1e-9);
    m.touch('the piston-rod stays upright (its pin on the handle keeps to the barrel’s axis)', mm => Math.abs(pose(mm.phase()).P[0] - xr), 1e-9);
    m.touch('the piston stays in the barrel', mm => { const y = yp(mm.phase()); return Math.max(0, y + tp / 2 - yTop, yBot - (y - tp / 2)); }, 1e-9);
    m.touch('the two valves are never open together', mm => sucOpen(mm.phase()) * outOpen(mm.phase()), 1e-12);
    m.touch('the suction-valve opens only as the piston rises, the outlet-valve only as it falls', mm => { const t = mm.phase(), v = vp(t); return (sucOpen(t) > 0 && v <= 0) || (outOpen(t) > 0 && v >= 0) ? 1 : 0; }, 0.5);
    m.rel('the piston rises and falls with the handle: a·cos(handle) per radian, less the bridle’s give (going up)', mm => lamAt(mm.phase()), mm => yp(mm.phase()), a * Math.cos(l0), 0.12, mm => vp(mm.phase()) > 0.05);
    m.measure('Stroke', () => (yHi - yLo).toFixed(1) + ' mm; delivered per stroke ' + (A * (yHi - yLo)).toFixed(0) + ' mm³');
    m.setView(xD - 10, yBot - 26, xr + Lh + 6, G[1] + 6);
    m.analysis = {
      input: { label: 'Handle', unit: '°', fn: mm => lamAt(mm.phase()) * 180 / PI, effort: { value: 200 * Lh / 1000, label: 'Hand on the knob, 200 N at ' + Lh + ' mm' } },
      outputs: [{ label: 'Piston', unit: 'mm', fn: mm => yp(mm.phase()) }],
      keys: ['travel', 'ma'], ma: { label: 'Force on the piston ÷ force at the knob, least', scale: Lh },
      notes: ['The force on the piston ÷ its area is the pressure it works against: on a 75 mm (3 in) barrel each kN is 2.3 bar, a head of about 23 m of water.', 'The bridle lets the handle’s end swing a little sideways so the rod can go straight up and down: no side-thrust on the piston.', 'It delivers only on the down-stroke; an air-vessel on the delivery-pipe is added where a steady stream is wanted.']
    };
  };
  S[450].params = [
    { key: 'Rb', label: 'Barrel radius', min: 4, max: 8, step: 0.5, value: 5.5, unit: 'mm' },
    { key: 'a', label: 'Handle, end to the rod’s pin', min: 6, max: 14, step: 0.5, value: 9, unit: 'mm' },
    { key: 'lam', label: 'Handle’s swing each way', min: 8, max: 30, step: 1, value: 20, unit: '°' }
  ];
})();
