/* No. 213: a winding stop: a pin on the arbor's ratchet wheel moves a notched stop-wheel one notch per turn, until the pin meets its plain rim. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, wrap } = K;
  const deg = 180 / PI;
  /* Brown gives only "another kind of stop for the same purpose" (as No. 212: to limit the turns in winding a watch). His figure:
     below, a saw-toothed wheel on a square arbor (the winding arbor's ratchet wheel); above it a wheel with a few notches on part of
     its rim, a plain rim elsewhere, and a slit from its rim into its central hole; a small pin between them. Read here as: the pin
     stands on the face of the ratchet wheel and works in the plane of the stop-wheel, which lies in front. Each turn of the arbor the
     pin enters a notch, carries the stop-wheel on one notch and leaves it; the slit makes the stop-wheel a split ring that grips its
     stud, so it stays where it is put between turns. When the notches run out, the pin meets the plain rim and the arbor can turn no
     further; turned back, it is stopped in the same way at the other end.
     Kinematics: the notches are radial slots; while the pin is in one, the stop-wheel's angle is the pin's bearing from its centre.
     The pin enters and leaves at the rim, at bearings 2b apart, so the notches are spaced 2b: cos b = (d^2 + Ru^2 - a^2) / (2 d Ru). */
  S[213] = m => {
    const p = m.params, k = Math.round(p.k), d = p.d, Ru = p.Ru, a = p.a, rp = 0.8, U = [0, d];
    const b = Math.acos((d * d + Ru * Ru - a * a) / (2 * d * Ru)), step = 2 * b;
    const fe = Math.acos((a * a + d * d - Ru * Ru) / (2 * a * d));                 // arbor angle (from the line of centres) at which the pin crosses the rim
    const fc = Math.acos((a * a + d * d - (Ru + rp) * (Ru + rp)) / (2 * a * d));   // ... at which the pin's edge first meets the rim
    const pinAt = f => [a * Math.cos(PI / 2 + f), a * Math.sin(PI / 2 + f)];
    const stopAng = f => { const n = Math.floor((f + PI) / TAU), g = f - n * TAU; let w;
      if (g < -fe) w = b; else if (g > fe) w = -b; else { const q = pinAt(g); w = Math.atan2(q[1] - U[1], q[0] - U[0]) + PI / 2; }
      return -n * step + w; };
    // the arbor
    const RL = a + 2.2, zr = 24;
    const arb = m.body(0, 0, 0); arb.label = 'ratchet wheel (winding arbor)'; m.hitCircle(arb, RL); m.pivot(arb, 0, 0, m.ground, { noMount: true });
    const saw = []; for (let i = 0; i < zr; i++) { const a0 = i / zr * TAU, a1 = (i + 1) / zr * TAU; saw.push([RL * Math.cos(a0), RL * Math.sin(a0)], [(RL - 1.6) * Math.cos(a0 + 0.02), (RL - 1.6) * Math.sin(a0 + 0.02)]); void a1; }
    m.draw(arb, R => { R.poly(saw.slice().reverse(), 'brass', 1.1); R.circle(0, 0, 0.32 * RL, 'brass', 0.9); R.rect(-1.3, -1.3, 2.6, 2.6, 'steel', 1); R.circle(0, 0, 0.5, 'paper', 0.8);
      R.circle(0, a, rp, 'steel', 1.1); });
    m.drive(arb, 1.2);
    // the stop-wheel: a split ring on a fixed stud, notches k, plain rim elsewhere
    const ri = 0.48 * Ru, slitW = 0.5, cl = 0.15;
    // each notch is cut by the pin itself: every place the pin takes relative to the stop-wheel, from the moment its edge reaches the rim
    // (the wheel still at rest) through the drive and out again, is cleared with a little play, so the notch has a flared mouth
    const rel = []; for (let i = 0; i <= 160; i++) { const g = -fc - 0.03 + (2 * fc + 0.06) * i / 160, q = pinAt(g), w = stopAng(g), c = Math.cos(-w), s2 = Math.sin(-w), x = q[0] - U[0], y = q[1] - U[1]; rel.push([x * c - y * s2, x * s2 + y * c]); }
    const outline = []; const N = 720, rc = rp + cl;
    for (let i = 0; i <= N; i++) { const t = -PI / 2 + i / N * TAU, ct = Math.cos(t), st = Math.sin(t); let r = Ru;
      for (let j = 0; j < k; j++) { const cj = Math.cos(j * step), sj = Math.sin(j * step);
        for (const q0 of rel) { const qx = q0[0] * cj - q0[1] * sj, qy = q0[0] * sj + q0[1] * cj, pr = qx * ct + qy * st, pe = Math.abs(-qx * st + qy * ct); if (pe < rc && pr > 0) r = Math.min(r, pr - Math.sqrt(rc * rc - pe * pe)); } }
      const dd = wrap(t - PI / 2); if (Math.abs(Ru * Math.sin(dd)) < slitW && Math.cos(dd) > 0) r = Math.min(r, ri / Math.cos(dd));
      outline.push([r * ct, r * st]); }
    // distance from a point (wheel frame) into the wheel's solid, 0 if outside it (the outline is star-shaped about the centre)
    const into = (x, y) => { const r = Math.hypot(x, y); if (r < ri || r > Ru) return 0; const t = mod(Math.atan2(y, x) + PI / 2, TAU) / TAU * N, i = Math.floor(t), u = t - i, q0 = outline[i], q1 = outline[Math.min(N, i + 1)], ro = Math.hypot(q0[0], q0[1]) * (1 - u) + Math.hypot(q1[0], q1[1]) * u; return Math.max(0, ro - r); };
    const sw2 = m.kin(U[0], U[1], 0, 3); sw2.label = 'stop-wheel';
    m.draw(sw2, R => { const g = R.g; R.path(outline); g.moveTo(ri, 0); g.arc(0, 0, ri, 0, TAU, true); R.fillStroke('steel', 1.15); });
    m.script(sw2, f => ({ x: U[0], y: U[1], a: stopAng(f) }));
    m.drawOver(R => { R.circle(U[0], U[1], ri - 0.05, 'iron', 1); R.circle(U[0], U[1], 0.7, 'paper', 0.9); const q = pinAt(m.angleOf(arb)); R.circle(q[0], q[1], rp, 'steel', 1.1); });
    // the arbor turns until the pin meets the plain rim at either end, then back (as a watch is wound up and let down)
    m.swing = [-TAU + fc + 0.01, TAU * (k - 1) + TAU - fc - 0.01];
    // ---- what must hold
    const inside = () => { const q = pinAt(m.angleOf(arb)); return Math.hypot(q[0] - U[0], q[1] - U[1]) < Ru - 0.02; };
    m.touch('the pin lies on the axis of a cut notch while it drives', () => { if (!inside()) return 0; const q = pinAt(m.angleOf(arb)), dx = q[0] - U[0], dy = q[1] - U[1], wa = sw2.body.getAngle(); let best = 1e9;
      for (let j = 0; j < k; j++) { const c = wa - PI / 2 + j * step; if (dx * Math.cos(c) + dy * Math.sin(c) > 0) best = Math.min(best, Math.abs(-dx * Math.sin(c) + dy * Math.cos(c))); } return best; }, 1e-6);
    m.touch('the pin never cuts into the stop-wheel', () => { const q = pinAt(m.angleOf(arb)), wa = sw2.body.getAngle(), c = Math.cos(-wa), s2 = Math.sin(-wa); let dmax = 0;
      for (let i = 0; i < 16; i++) { const x = q[0] + rp * Math.cos(i / 16 * TAU) - U[0], y = q[1] + rp * Math.sin(i / 16 * TAU) - U[1]; dmax = Math.max(dmax, into(x * c - y * s2, x * s2 + y * c)); } return dmax; }, 0.03);
    m.rel('the stop-wheel stands while the pin is out of the notches', arb, sw2, 0, 0.001, () => !inside());
    m.touch('the stop-wheel never goes past its last notch', () => { const w = stopAng(m.angleOf(arb)); return Math.max(0, w - b - 1e-9, -w - (k - 1) * step - b - 1e-9); }, 1e-6);
    m.touch('at the ends of the swing the pin is at the plain rim', mm => { const ph = mm.phase(); if (Math.min(ph - m.swing[0], m.swing[1] - ph) > 0.03) return 0; const q = pinAt(m.angleOf(arb)); return Math.abs(Math.hypot(q[0] - U[0], q[1] - U[1]) - Ru - rp) - 0.2; }, 0.2);
    m.measure('Turns of the arbor allowed', () => String(k));
    m.setView(-Ru - 8, -RL - 5, Ru + 8, d + Ru + 5);
    m.analysis = { force: false /* no force block: a winding stop. The stop-wheel only counts the turns and carries no load beyond its own friction; the force that matters is the arbor's torque taken by the stop at the end */,
      input: { label: 'Arbor', unit: '°', fn: () => m.angleOf(arb) * deg },
      outputs: [{ label: 'Stop-wheel (the other way)', unit: '°', fn: () => -sw2.body.getAngle() * deg }],
      keys: ['dwell', 'ratio'],
      extra: [{ label: 'Notch spacing', unit: '°', reduce: 'value', fn: () => step * deg, digits: 1 }, { label: 'Turns allowed', unit: '', reduce: 'value', fn: () => k, digits: 0 }],
      notes: ['The pin strikes each notch with the stop-wheel at rest, so the wheel is started with a knock: acceptable at winding speed.']
    };
  };
  S[213].note = 'Brown gives no description. Read from his figure: a pin on the winding arbor’s ratchet wheel carries the notched wheel on one notch each turn and is stopped by its plain rim after the last; the slit makes the notched wheel a split ring that grips its stud and holds it between turns.';
  S[213].params = [
    { key: 'k', label: 'Notches (turns allowed)', min: 2, max: 6, step: 1, value: 4, unit: '' },
    { key: 'd', label: 'Distance between the centres', min: 18, max: 26, step: 0.5, value: 21, unit: 'mm' },
    { key: 'Ru', label: 'Radius of the stop-wheel', min: 10, max: 16, step: 0.5, value: 13, unit: 'mm' },
    { key: 'a', label: 'Radius of the pin on the arbor', min: 7, max: 13, step: 0.25, value: 10, unit: 'mm' }
  ];
  S[213].feasible = p => {
    const pen = p.Ru - (p.d - p.a); if (pen < 1.4) return 'The pin would hardly reach into the stop-wheel: bring the wheels closer or set the pin further out.';
    if (p.d - p.a < 0.48 * p.Ru + 2.5) return 'The notches would cut into the stop-wheel’s hole.';
    const b = Math.acos((p.d * p.d + p.Ru * p.Ru - p.a * p.a) / (2 * p.d * p.Ru)); if (2 * b * p.k > 1.6 * PI) return 'So many notches, so widely spaced, would leave no plain rim to stop the pin.';
    return null;
  };
})();
