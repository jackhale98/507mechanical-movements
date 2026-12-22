/* No. 471: Hotchkiss's atmospheric hammer: a crank drives the cylinder up and down; the hammer's piston inside rides on cushions of air, lifted by the air below and thrown down by the air compressed above. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the crank A on the driving shaft at the top, the rod D down to the cylinder B, which slides in the frame's guides;
     inside it the piston, whose rod carries the hammer-head C below; a hole e in the middle of the cylinder's side. With the piston
     away from the hole on one side, the air on the other side of it is shut in and squeezed, while the air on the hole's side breathes
     freely. As the cylinder rises, the air below the piston is squeezed and lifts the hammer; as it comes down, the air above is
     squeezed and stores the energy that, as the crank turns the bottom centre, drives the hammer down for the blow.
     Worked here as it would run: the hammer's motion is found by integrating its equation of motion (its weight and the two air
     cushions, compressed adiabatically from the moment the piston closes the hole) over many turns until it repeats exactly; the
     blow is taken as dead (the hammer stops on the work). One turn of that steady motion is then played back. */
  const run = (rc, yW, rps) => { const Ld = 30, H = 10, w = 3, g = 9810 / rps ** 2, k = 12800 / rps ** 2, gam = 1.4,   // time in turns: g = 9.81 m/s², and k = the air's pressure × the piston's area ÷ the hammer's mass (1.2 kg)
      Lh = 20, n = 1500, dt = 1 / n;
    const yc = th => rc * Math.cos(th) - Math.sqrt(Ld * Ld - (rc * Math.sin(th)) ** 2);
    const pl = u => u < w / 2 ? Math.pow(H / (H + u - w / 2), gam) : 1, pu = u => u > -w / 2 ? Math.pow(H / (H - u - w / 2), gam) : 1;
    const f = (t, y, v) => { const u = y - yc(TAU * t); return [v, k * (pl(u) - pu(u)) - g]; };
    let t = 0, y = yc(0), v = 0, Y = null, V = null, prev = null, err = 1e9;
    for (let c = 0; c < 60; c++) { const ys = new Float64Array(n + 1), vs = new Float64Array(n + 1);
      for (let i = 0; i <= n; i++) { ys[i] = y; vs[i] = v; if (i === n) break;
        const a1 = f(t, y, v), a2 = f(t + dt / 2, y + dt / 2 * a1[0], v + dt / 2 * a1[1]), a3 = f(t + dt / 2, y + dt / 2 * a2[0], v + dt / 2 * a2[1]), a4 = f(t + dt, y + dt * a3[0], v + dt * a3[1]);
        y += dt / 6 * (a1[0] + 2 * a2[0] + 2 * a3[0] + a4[0]); v += dt / 6 * (a1[1] + 2 * a2[1] + 2 * a3[1] + a4[1]); t += dt;
        if (y - Lh <= yW && v < 0) { y = yW + Lh; v = 0; } }
      if (prev) { err = 0; for (let i = 0; i <= n; i += 25) err = Math.max(err, Math.abs(ys[i] - prev[i])); }
      prev = ys; Y = ys; V = vs; t = Math.round(t); if (err < 1e-6) break; }
    return { Y, V, n, yc, H, w, Lh, Ld, err, pl, pu }; };
  const memo = {};
  S[471] = m => {
    const { rc, drop, rpm } = m.params, rps = rpm / 60, yW = -45 - drop, key = rc + ':' + yW + ':' + rpm, M = memo[key] || (memo[key] = run(rc, yW, rps)), { Y, V, n, yc, H, w, Lh, Ld } = M;
    const Y0 = 40, cOff = -(H + 2);                                         // the crank shaft; the cylinder's middle below its pin
    const at = t => { const x = K.mod(t / TAU, 1) * n, i = Math.min(n - 1, Math.floor(x)), u = x - i; return { y: Y[i] * (1 - u) + Y[i + 1] * u, v: V[i] * (1 - u) + V[i + 1] * u }; };
    const cylC = t => Y0 + yc(t) + cOff, pis = t => Y0 + at(t).y + cOff, rel = t => at(t).y - yc(t);
    m.baseSpeed = 0.9;
    const crank = m.kin(0, Y0, 0, 4); crank.label = 'crank A';
    m.draw(crank, R => { R.circle(0, 0, rc + 3, 'iron', 1.1); R.circle(0, 0, 2.4, 'steel', 1); R.circle(0, rc, 1.4, 'paper', 0.9); });
    m.script(crank, t => ({ x: 0, y: Y0, a: -t }));
    const rod = m.kin(0, 0, 0, 3); rod.label = 'rod D';
    m.draw(rod, R => R.link(Ld, 2.6, 'steel', [0, Ld], null, []));
    m.script(rod, t => { const p = [rc * Math.sin(t), Y0 + rc * Math.cos(t)], q = [0, Y0 + yc(t)]; return { x: q[0], y: q[1], a: Math.atan2(p[1] - q[1], p[0] - q[0]) }; });
    const cyl = m.kin(0, 0, 0, 2); cyl.label = 'cylinder B';
    const rB = 7;
    m.draw(cyl, R => { R.rect(-rB - 2, -H - 2, 2, 2 * H + 4, 'iron', 1.1); R.rect(rB, -H - 2, 2, 2 * H + 4, 'iron', 1.1); R.rect(-rB - 2, H, 2 * rB + 4, 2, 'iron', 1.1); R.rect(-rB - 2, -H - 2, 2 * rB + 4, 2, 'iron', 1.1);
      R.rect(-1.2, H + 2, 2.4, -cOff - H - 2, 'iron', 1); R.rect(-rB - 2.2, -0.7, 2.6, 1.4, 'paper', 0.6); });
    m.script(cyl, t => ({ x: 0, y: cylC(t), a: 0 }));
    const ham = m.kin(0, 0, 0, 3); ham.label = 'piston and hammer-head C';
    m.draw(ham, R => { R.rect(-rB + 0.2, -w / 2, 2 * rB - 0.4, w, 'brass', 1.1); R.rect(-1.2, -Lh + 6, 2.4, Lh - 6, 'steel', 1);
      R.poly([[-6, -Lh + 6], [6, -Lh + 6], [5, -Lh], [-5, -Lh]], 'iron', 1.2); R.hatchPoly([[-6, -Lh + 6], [6, -Lh + 6], [5, -Lh], [-5, -Lh]], 1.4); });
    m.script(ham, t => ({ x: 0, y: pis(t), a: 0 }));
    m.drawUnder(R => { const t = m.phase(), c = cylC(t), p = pis(t), u = rel(t), g = R.g;
      // the frame and its guides, the anvil and the work
      for (const s of [-1, 1]) { R.poly([[s * 12, Y0 + 6], [s * 15, Y0 + 6], [s * 15, Y0 + yW - 2 + cOff - 2], [s * 22, Y0 + yW + cOff - 14], [s * 17, Y0 + yW + cOff - 14], [s * 12, Y0 + yW + cOff]], 'iron', 1); R.guide(s * 12, Y0 - 34, s * 12, Y0 - 4, s > 0 ? 1 : -1); }
      R.rect(-15, Y0 + 4, 30, 3, 'iron', 1);
      const yWw = Y0 + yW + cOff; R.rect(-9, yWw - 8, 18, 5, 'iron', 1.1); R.hatchRect(-9, yWw - 8, 18, 5, 1.4); R.rect(-6, yWw - 3, 12, 3, 'brass', 1);
      R.rect(-24, yWw - 14, 48, 2, 'iron', 1);
      // the air in the cylinder, darker where it is squeezed
      const pl = M.pl(u), pu = M.pu(u);
      g.save(); g.globalAlpha = Math.min(0.6, 0.12 + 0.25 * (pl - 1)); R.rect(-rB, c - H, 2 * rB, p - w / 2 - (c - H), 'steel', 0.1); g.restore();
      g.save(); g.globalAlpha = Math.min(0.6, 0.12 + 0.25 * (pu - 1)); R.rect(-rB, p + w / 2, 2 * rB, c + H - p - w / 2, 'steel', 0.1); g.restore(); });
    m.drawOver(R => { const t = m.phase(), c = cylC(t), u = rel(t), q = at(t);
      R.text('A', 6, Y0 + 5, { size: 10 }); R.line(rB + 1, c + 4, 17, c + 4, 0.5); R.text('B', 18.5, c + 4, { size: 10 }); R.line(-rB - 2.4, c, -17, c, 0.5); R.text('e', -18.5, c, { size: 10 }); R.text('C', 9, pis(t) - Lh + 3, { size: 10 }); R.text('D', 5, Y0 - 14, { size: 10 });
      const cap = q.v === 0 && pis(t) - Lh <= Y0 + yW + cOff + 1e-6 ? 'the blow: the hammer rests on the work' : u < -w / 2 ? 'air below squeezed: the hammer is lifted' : u > w / 2 ? 'air above squeezed: driving the hammer down' : 'the piston covers the hole e';
      R.text(cap, 0, Y0 + yW + cOff - 20, { size: 9.5 }); R.arrowArc(0, Y0, rc + 6, PI * 0.35, -PI * 0.05); });
    // ---- what must hold
    m.touch('the motion repeats exactly every turn (the steady running found)', () => M.err, 1e-4).why = 'At this speed and setting the hammer doesn’t settle to the same blow every turn.';
    m.touch('the piston stays inside the cylinder', mm => Math.max(0, Math.abs(rel(mm.phase())) - (H - w / 2 - 0.4)), 1e-9);
    m.touch('the hammer never goes below the work', mm => Math.max(0, Y0 + yW + cOff - (pis(mm.phase()) - Lh) - 1e-6), 1e-9);
    const vBlow = (() => { let v = 0; for (let i = 1; i <= n; i++) if (V[i] === 0 && V[i - 1] < 0) v = Math.min(v, V[i - 1]); return -v; })() * rps, iBlow = (() => { let v = 0, j = 0; for (let i = 1; i <= n; i++) if (V[i] === 0 && V[i - 1] < v) { v = V[i - 1]; j = i; } return j / n * 360; })();
    m.touch('the hammer strikes a blow every turn', () => vBlow > 120 ? 0 : 1, 1e-9).why = 'The hammer only just reaches the work: set the work higher, or lengthen the crank.';
    m.touch('the blow falls as the crank passes the bottom centre', () => Math.max(0, 170 - iBlow, iBlow - 215), 1e-9).why = 'The hammer strikes before the crank is near the bottom centre, while the cylinder is still coming down: set the work lower.';
    m.touch('the rod D keeps its length (crank pin to cylinder)', mm => { const t = mm.phase(), p = [rc * Math.sin(t), Y0 + rc * Math.cos(t)]; return Math.hypot(p[0], p[1] - (Y0 + yc(t))) - Ld; }, 1e-9);
    m.measure('Speed at the blow', () => vBlow.toFixed(0) + ' mm/s, ' + Math.abs(iBlow - 180).toFixed(0) + (iBlow < 180 ? '° before' : '° past') + ' the crank’s bottom centre');
    m.setView(-30, Y0 + yW + cOff - 26, 30, Y0 + rc + 8);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: mm => K.mod(mm.phase(), TAU) * 180 / PI },
      outputs: [{ label: 'Hammer-head', force: false /* the head rides on air cushions, not joined to the crank: its force is the air's, not set by the motion */, unit: 'mm', fn: mm => pis(mm.phase()) }, { label: 'Cylinder', unit: 'mm', fn: mm => cylC(mm.phase()) }, { label: 'Piston in the cylinder', force: false /* the piston's motion in the cylinder is the air cushions' doing, not a load the crank drives */, unit: 'mm', fn: mm => rel(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Speed at the blow', unit: 'mm/s', reduce: 'value', fn: () => vBlow }, { label: 'Speed at the blow ÷ greatest speed of the cylinder', unit: '×', reduce: 'value', fn: () => { let c = 0; for (let i = 0; i < 360; i++) c = Math.max(c, Math.abs(yc((i + 1) * PI / 180) - yc(i * PI / 180)) * 360); return vBlow / rps / c; } }],
      notes: ['The hammer is never rigidly joined to the crank: the air cushions soften the shock on the crank and let the head strike harder than the crank alone would drive it. Work set lower or higher changes the timing and force of the blow.']
    };
  };
  S[471].params = [
    { key: 'rc', label: 'Crank radius', min: 9, max: 10.5, step: 0.5, value: 10, unit: 'mm' },
    { key: 'drop', label: 'Work set lower by', min: 15, max: 18, step: 0.5, value: 17, unit: 'mm' },
    { key: 'rpm', label: 'Speed of the shaft', min: 400, max: 540, step: 10, value: 480, unit: 'rpm' }
  ];
  S[471].note = 'The hammer’s motion is not given by Brown; here it is computed from its weight and the air cushions (one turn of the steady running is shown), with a dead blow on the work. The hammer is taken as 1.2 kg on a piston 14 mm across, in air at the ordinary pressure, and the drawing is slowed.';
})();
