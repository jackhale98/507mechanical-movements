/* No. 394: Parsons's endless rack: an oblong frame toothed all round inside, on the piston rod of an oscillating engine, turns a pinion continuously one way; flanges on the pinion running against a guide keep it in gear round the ends. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, GO = window.MechKit.gearOutline;
  /* Brown's figure: the oblong frame, toothed inside along both sides and round both ends, on the end of a piston rod (right);
     the pinion inside it on a fixed shaft; his arrow shows the frame going left. As the frame goes to and fro the pinion works on
     its lower teeth one way and its upper teeth the other, passing round the toothed ends between, so it turns always the same
     way: a crank's work without dead centres. To pass round the ends the frame must move across the stroke too, which the
     oscillating cylinder allows: the rod swings about the cylinder's trunnions. The pinion is kept in gear by a flange running
     against the edge of a guide plate (the groove's side) inside the frame. Here: pinion centre fixed; the point of the frame
     under it runs round the stadium-shaped path (offset from the pitch line by the pinion's radius); the frame is placed so that
     point is at the pinion and its axis passes through the trunnion. Rolling without slip: pinion turns -1/r_pinion radians
     relative to the frame for each unit of that path, round the ends too. */
  const memo = new Map();
  S[394] = m => {
    const { k, j, zp } = m.params, mod = 1.1, p = PI * mod, rp = mod * zp / 2, Rr = mod * j, rho = Rr - rp, Ls = k * p, Lt = 2 * Ls + TAU * rho, fr = rp - 1.8 * mod;
    const c = s => { s = K.mod(s, Lt); if (s < Ls) return { p: [-Ls / 2 + s, -rho], nu: -PI / 2, u: s };
      if (s < Ls + PI * rho) { const a = -PI / 2 + (s - Ls) / rho; return { p: [Ls / 2 + rho * Math.cos(a), rho * Math.sin(a)], nu: a, u: Ls + (s - Ls) * Rr / rho }; }
      if (s < 2 * Ls + PI * rho) { const d = s - Ls - PI * rho; return { p: [Ls / 2 - d, rho], nu: PI / 2, u: Ls + PI * Rr + d }; }
      const a = PI / 2 + (s - 2 * Ls - PI * rho) / rho; return { p: [-Ls / 2 + rho * Math.cos(a), rho * Math.sin(a)], nu: a, u: 2 * Ls + PI * Rr + (s - 2 * Ls - PI * rho) * Rr / rho }; };
    const pitchPt = u => { const Lp = 2 * Ls + TAU * Rr; u = K.mod(u, Lp); if (u < Ls) return [[-Ls / 2 + u, -Rr], -PI / 2]; if (u < Ls + PI * Rr) { const a = -PI / 2 + (u - Ls) / Rr; return [[Ls / 2 + Rr * Math.cos(a), Rr * Math.sin(a)], a]; }
      if (u < 2 * Ls + PI * Rr) { const d = u - Ls - PI * Rr; return [[Ls / 2 - d, Rr], PI / 2]; } const a = PI / 2 + (u - 2 * Ls - PI * Rr) / Rr; return [[-Ls / 2 + Rr * Math.cos(a), Rr * Math.sin(a)], a]; };
    const key = [k, j, zp].join();
    if (!memo.has(key)) { const nT = 2 * k + 2 * j, inner = [], hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22;
      for (let i = 0; i < nT; i++) { const u0 = i * p; for (const [du, dr] of [[-p / 2, 1.25], [-rw, 1.25], [-hw, 0], [-tw, -1], [tw, -1], [hw, 0], [rw, 1.25]]) { const [q, nu] = pitchPt(u0 + du); inner.push([q[0] + Math.cos(nu) * dr * mod, q[1] + Math.sin(nu) * dr * mod]); } }
      const outer = []; for (let i = 0; i < 120; i++) { const [q, nu] = pitchPt(i / 120 * (2 * Ls + TAU * Rr)); outer.push([q[0] + Math.cos(nu) * 4.2, q[1] + Math.sin(nu) * 4.2]); }
      const island = []; for (let i = 0; i < 120; i++) { const [q, nu] = pitchPt(i / 120 * (2 * Ls + TAU * Rr)); island.push([q[0] - Math.cos(nu) * (Rr - rho + fr), q[1] - Math.sin(nu) * (Rr - rho + fr)]); }
      memo.set(key, { inner, outer, island, gear: GO(zp, rp, mod) }); if (memo.size > 12) memo.delete(memo.keys().next().value); }
    const G = memo.get(key);
    const T = [Ls / 2 + rho + Rr + 30, 0], Dt = T[0];                                     // the cylinder's trunnion, on the line through the pinion's centre
    const pose = s => { const q = c(s), ph = Math.asin(q.p[1] / Dt), F = [-(q.p[0] * Math.cos(ph) - q.p[1] * Math.sin(ph)), -(q.p[0] * Math.sin(ph) + q.p[1] * Math.cos(ph))]; return { F, ph, q }; };
    const c0 = -PI / 2 - PI / zp;                                                        // pinion's angle in the frame at s = 0: a space at the contact, over the tooth there
    const sOf = t => rp * t, rel = s => c0 - s / rp;
    m.baseSpeed = 2.2;
    const fr_ = m.kin(0, 0, 0, 1); fr_.label = 'endless rack (frame and piston rod)';
    m.draw(fr_, R => { const g = R.g; R.path(G.outer); g.moveTo(G.inner[0][0], G.inner[0][1]); for (let i = G.inner.length - 1; i >= 0; i--) g.lineTo(G.inner[i][0], G.inner[i][1]); g.closePath(); R.fillStroke('iron', 1.1);
      R.poly(G.island, 'brass', 1); R.rect(Ls / 2 + Rr + 4, -1.6, T[0] + 26 - (Ls / 2 + Rr + 4), 3.2, 'steel', 1); });
    m.script(fr_, t => { const P = pose(sOf(t)); return { x: P.F[0], y: P.F[1], a: P.ph }; });
    const pin = m.kin(0, 0, 0, 2); pin.label = 'pinion';
    m.draw(pin, R => { R.circle(0, 0, fr, 'steel', 0.9); R.gearBody(G.gear, rp, mod, 'brass', 'solid', 1.1); });
    m.script(pin, t => { const P = pose(sOf(t)); return { x: 0, y: 0, a: P.ph + rel(sOf(t)) }; });
    m.addPin(pin, m.ground, 0, 0);
    const cyl = m.kin(T[0], T[1], 0, 3); cyl.label = 'oscillating cylinder';
    m.draw(cyl, R => { R.rect(6, -7, 30, 14, 'iron', 1.2); R.rect(0, -2.6, 6, 5.2, 'iron', 1); R.circle(0, 0, 2.2, 'steel', 1); R.circle(0, 0, 0.8, 'paper', 0.6); });
    m.script(cyl, t => ({ x: T[0], y: T[1], a: pose(sOf(t)).ph }));
    m.drawOver(R => { const P = pose(sOf(m.phase())), v = Math.cos(P.q.nu) > 0.99 ? 0 : 1; R.text(Math.abs(P.q.nu + PI / 2) < 1e-9 ? 'on the lower teeth: frame going left' : Math.abs(P.q.nu - PI / 2) < 1e-9 ? 'on the upper teeth: frame going right' : 'round the end: the rod swings on its trunnions', (T[0] + 28 - Ls - rho - Rr) / 2, -Rr - rho - 9, { size: 9.5 });
      R.arrowArc(0, 0, rp + 3.5, 0.6, -0.6); });
    // ---- what must hold
    const fp = () => { const b = fr_.body, q = b.getPosition(), a = b.getAngle(); return { F: [q.x, q.y], a }; };
    m.touch('the pinion’s centre is on the frame’s pitch-offset path (in gear all round)', mm => { const P = pose(sOf(mm.phase())), f = fp(), w = [f.F[0] + P.q.p[0] * Math.cos(f.a) - P.q.p[1] * Math.sin(f.a), f.F[1] + P.q.p[0] * Math.sin(f.a) + P.q.p[1] * Math.cos(f.a)]; return Math.hypot(w[0], w[1]); }, 1e-9);
    m.touch('the piston rod (frame’s axis) passes through the trunnion', () => { const f = fp(); return (T[0] - f.F[0]) * Math.sin(f.a) - (T[1] - f.F[1]) * Math.cos(f.a); }, 1e-9);
    m.touch('teeth interleave at the contact, along the sides and round the ends', mm => { const s = sOf(mm.phase()), q = c(s), v = (q.nu - rel(s)) * zp / TAU - 0.5 - q.u / p; return Math.abs(K.mod(v + 0.5, 1) - 0.5); }, 1e-6);
    m.rel('rolling: the pinion turns 1/r relative to the frame per unit of path, always the same way', () => sOf(m.phase()), () => rel(sOf(m.phase())), -1 / rp, 1e-6);
    m.measure('Pinion turns per double stroke', () => ((2 * Ls + TAU * Rr) / (TAU * rp) - 1).toFixed(2) + ' (teeth round the frame ÷ pinion teeth, less one)');
    m.setView(-Ls - rho - Rr - 10, -Rr - rho - 12, T[0] + 38, Rr + rho + 7);
    m.analysis = {
      input: { label: 'Pinion (turns)', unit: '°', fn: mm => mm.phase() * 180 / PI }, cycle: (2 * Ls + TAU * rho) / rp,
      // the piston's travel along the swinging cylinder (the frame's distance from the trunnion, from where it is on the straight teeth)
      outputs: [{ label: 'Frame (piston rod) along its stroke', unit: 'mm', fn: mm => { const P = pose(sOf(mm.phase())); return -P.q.p[0] - Dt * (Math.cos(P.ph) - 1); }, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } },
        { label: 'Rod’s swing', force: false /* the cylinder swings on its trunnions: no work is done on it */, unit: '°', fn: mm => pose(sOf(mm.phase())).ph * 180 / PI }],
      keys: ['travel', 'quickReturn'],
      notes: ['The piston drives the pinion: the force block takes the thrust on the piston rod (along the cylinder) and gives the torque on the pinion, the steam taken as pushing on both strokes (double-acting). On the straight teeth the torque is the thrust × the pinion’s pitch radius, ' + rp.toFixed(1) + ' mm; round the ends it falls to nothing where the piston stops and turns back. Unlike a crank, the frame cannot stick there: the teeth carry it round, so a flywheel need only carry the pinion over the short stretch at each end.', 'On the straight teeth the piston moves at a steady pinion’s pitch speed; round the ends it slows to a stop and reverses as the pinion carries the frame across. The pinion makes (teeth round the frame ÷ its teeth − 1) turns per double stroke.']
    };
  };
  S[394].params = [
    { key: 'k', label: 'Teeth along each side', min: 4, max: 12, step: 1, value: 8, unit: '' },
    { key: 'j', label: 'Teeth round each end', min: 12, max: 20, step: 1, value: 15, unit: '' },
    { key: 'zp', label: 'Pinion teeth', min: 8, max: 14, step: 1, value: 10, unit: '' }
  ];
  S[394].feasible = p => p.j < p.zp + 3 ? 'The ends are too tight for the pinion to pass round.' : null;
})();
