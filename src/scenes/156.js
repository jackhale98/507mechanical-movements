/* No. 156: a crank-pin on a turning disk works in the slot of an elbow lever, rocking it; the lever's other arm works an upright rod up and down at a varying speed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI } = K;

  /* Brown's view: the disk at the upper left with its wrist (crank-pin) in the long slot of the elbow lever, the lever's pivot below
     the disk to the right, its short arm out to the right with the rod hanging from it. The disk turns anticlockwise. The slotted arm always
     points at the pin, so it swings back and forth (the pin slides along the slot); the short arm, fixed to it at a right angle, rocks with it
     and the rod (its lower end guided upright) rises and falls. The motion is "variable": the arm swings fastest when the pin is nearest
     the pivot. Everything is a closed-form function of the disk's angle. Parameters: r (wrist radius), P (lever pivot), arm lengths. */
  const slottedElbow = (o = {}) => m => {
    const Rd = o.Rd ?? 30, r = o.r ?? 23, P = o.P ?? [18, -46], Ls = o.Ls ?? Math.hypot(P[0], P[1]) + r + 6, del = o.del ?? -Math.atan2(-P[1], -P[0]), Lo = o.Lo ?? 44, a0 = o.a0 ?? 2.4;
    m.baseSpeed = o.speed ?? 0.9;
    const pin = ph => [r * Math.cos(a0 + ph), r * Math.sin(a0 + ph)];
    const psi = ph => { const q = pin(ph); return Math.atan2(q[1] - P[1], q[0] - P[0]); }; // the slotted arm points at the pin
    const end = ph => { const g = psi(ph) + del; return [P[0] + Lo * Math.cos(g), P[1] + Lo * Math.sin(g)]; };
    const xs = []; for (let i = 0; i < 360; i++) xs.push(end(i / 360 * 2 * PI)[0]); const xg = (Math.min(...xs) + Math.max(...xs)) / 2; // the rod's guide, under the arm end's mean position
    // the rod passes through a swivelling guide at G under the arm's end, so it leans a little as the end swings
    let ey0 = Infinity, ey1 = -Infinity; for (let i = 0; i < 360; i++) { const y = end(i / 360 * 2 * PI)[1]; ey0 = Math.min(ey0, y); ey1 = Math.max(ey1, y); }
    const G = [xg, ey0 - (o.gap ?? 16)], Lrod = ey1 - G[1] + 8;

    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'paper', 1.3); R.circle(0, 0, 3, 'steel', 1); });
    m.script(disk, ph => ({ x: 0, y: 0, a: ph }));
    const lever = m.kin(P[0], P[1], 0, 2); lever.label = 'elbow lever';
    m.draw(lever, R => { R.link(Ls, 9, 'iron', [], [20, Ls - 4], []); const g = R.g; g.save(); g.rotate(del); R.link(Lo, 6, 'iron', [Lo], null, []); g.restore(); R.circle(0, 0, 5.5, 'iron', 1.2); R.circle(0, 0, 2.8, 'paper', 1); });
    m.script(lever, ph => ({ x: P[0], y: P[1], a: psi(ph) }));
    m.addPin(lever, m.ground, P[0], P[1]);
    const rod = m.kin(0, 0, 0, 3); rod.label = 'rod';
    m.draw(rod, R => R.link(Lrod, 4, 'steel', [Lrod], null, []));
    const rodA = ph => { const e = end(ph); return Math.atan2(e[1] - G[1], e[0] - G[0]); };
    m.script(rod, ph => { const e = end(ph), a = rodA(ph); return { x: e[0] - Lrod * Math.cos(a), y: e[1] - Lrod * Math.sin(a), a }; });
    m.drawOver(R => { const a = rodA(m.phase()), g = R.g; g.save(); g.translate(G[0], G[1]); g.rotate(a); R.rect(-3, -3.6, 6, 7.2, 'brass', 1.1); g.restore(); R.pinAt(G[0], G[1]); });
    m.drawOver(R => { const q = pin(m.phase()); R.circle(q[0], q[1], 3.6, 'steel', 1.1); R.hatchPoly(window.MechKit.circlePts(3.4, 20, q[0], q[1]), 0.9); R.circle(q[0], q[1], 3.6, null, 1.1); R.pinAt(0, 0); });

    // checks
    m.touch('the wrist stays on the slot’s centre line', mm => { const ph = mm.phase(), q = pin(ph), a = lever.body.getAngle(); return (q[0] - P[0]) * Math.sin(a) - (q[1] - P[1]) * Math.cos(a); }, 1e-6);
    m.touch('the wrist stays within the slot’s length', mm => { const q = pin(mm.phase()), d = Math.hypot(q[0] - P[0], q[1] - P[1]); return Math.max(0, 20 - d, d - (Ls - 4)); }, 1e-6);
    m.touch('the rod passes through the swivel guide', () => { const q = rod.body.getPosition(), a = rod.body.getAngle(); return (G[0] - q.x) * Math.sin(a) - (G[1] - q.y) * Math.cos(a); }, 1e-3);
    const rodTop = () => { const q = rod.body.getPosition(), a = rod.body.getAngle(); return [q.x + (Lrod) * Math.cos(a), q.y + (Lrod) * Math.sin(a)]; };
    m.touch('the rod is carried by the short arm: its top is at Lo·sin(ψ + δ)', () => P[1] + Lo * Math.sin(lever.body.getAngle() + del) - rodTop()[1], 1e-6);
    m.touch('the rod hangs from the short arm’s end', () => { const e = rodTop(), a = lever.body.getAngle() + del; return Math.hypot(e[0] - P[0] - Lo * Math.cos(a), e[1] - P[1] - Lo * Math.sin(a)); }, 1e-3);
    let lo = Infinity, hi = -Infinity, wl = Infinity, wh = -Infinity; for (let i = 0; i < 720; i++) { const ph = i / 720 * 2 * PI, y = end(ph)[1], w = psi(ph); lo = Math.min(lo, y); hi = Math.max(hi, y); wl = Math.min(wl, w); wh = Math.max(wh, w); }
    m.measure('Lever swing / rod stroke', () => ((wh - wl) * 180 / PI).toFixed(0) + '° / ' + (hi - lo).toFixed(1) + ' units');
    m.analysis = { input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Rod', unit: 'mm', fn: mm => end(mm.phase())[1] }, { label: 'Elbow lever', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI, force: false /* no force block: the lever carries the crank’s drive to the rod; the load is on the rod */ }], keys: ['travel', 'quickReturn', 'accel'] };
    m.setView(-Rd - 14, ey0 - Lrod - 3, P[0] + Lo + 10, P[1] + Ls + 6);
  };
  S[156] = m => slottedElbow(m.params)(m);
  S[156].params = [
    { key: 'r', label: 'Wrist radius on the disk', min: 10, max: 30, step: 0.5, value: 23, unit: 'mm' },
    { key: 'Lo', label: 'Arm to the rod', min: 24, max: 56, step: 1, value: 44, unit: 'mm' }
  ];
  S[156].feasible = p => Math.hypot(18, 46) - p.r < 21 ? 'The wrist would come too near the lever’s pivot, past the end of the slot.' : null;
})();
