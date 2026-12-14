/* No. 157: No. 156 with a connecting-rod from the disk's crank-pin to the elbow lever in place of the slot. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, cc } = K;

  /* Brown's view: the disk at the left, a connecting-rod from its crank-pin up to the end of the elbow lever's upright arm, the lever's
     pivot to the right of the disk, its other arm out to the right with the rod hanging from it. The disk turns anticlockwise; crank,
     connecting-rod and upright arm make a four-bar linkage, so the lever rocks and the rod rises and falls. Brown's figure draws the
     connecting-rod a little too long for the crank to go round (crank + rod would exceed pivot distance + arm); here it is shortened to
     58, the crank-pin set in to 17 and the upright arm made 38 (pivots 54 apart), which keeps his layout, lets the
     crank turn fully and keeps the lever's swing near his. As in 156 the hanging rod passes through a
     swivelling guide below the arm's end. All positions are closed-form functions of the disk's angle. */
  const linkedElbow = (o = {}) => m => {
    const Rd = o.Rd ?? 30, r = o.r ?? 17, P = o.P ?? [54, 2], Lu = o.Lu ?? 38, Lc = o.Lc ?? 58, Lo = o.Lo ?? 33, a0 = o.a0 ?? 2.5;
    const ls = [r, Lu, Lc, Math.hypot(P[0], P[1])].sort((x, y) => x - y); if (ls[0] !== r || ls[0] + ls[3] > ls[1] + ls[2]) console.warn('157: the crank cannot turn fully (Grashof)');
    m.baseSpeed = o.speed ?? 0.9;
    const B = ph => [r * Math.cos(a0 + ph), r * Math.sin(a0 + ph)];
    const C = ph => cc(B(ph), Lc, P, Lu, 1); // the upright arm's end, above the pivot
    const psi = ph => { const c = C(ph); return Math.atan2(c[1] - P[1], c[0] - P[0]); };
    let w0 = Infinity, w1 = -Infinity; for (let i = 0; i < 720; i++) { const w = psi(i / 720 * 2 * PI); w0 = Math.min(w0, w); w1 = Math.max(w1, w); }
    const del = o.del ?? -(w0 + w1) / 2; // the output arm lies level at mid-swing
    const end = ph => { const g = psi(ph) + del; return [P[0] + Lo * Math.cos(g), P[1] + Lo * Math.sin(g)]; };
    let ey0 = Infinity, ey1 = -Infinity, xs0 = Infinity, xs1 = -Infinity; for (let i = 0; i < 360; i++) { const e = end(i / 360 * 2 * PI); ey0 = Math.min(ey0, e[1]); ey1 = Math.max(ey1, e[1]); xs0 = Math.min(xs0, e[0]); xs1 = Math.max(xs1, e[0]); }
    const G = [(xs0 + xs1) / 2, ey0 - (o.gap ?? 16)], Lrod = ey1 - G[1] + 8;
    const rodA = ph => { const e = end(ph); return Math.atan2(e[1] - G[1], e[0] - G[0]); };

    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'paper', 1.3); R.circle(0, 0, 3, 'steel', 1); R.circle(r, 0, 2.6, 'steel', 1); });
    m.script(disk, ph => ({ x: 0, y: 0, a: a0 + ph }));
    const lever = m.kin(P[0], P[1], 0, 2); lever.label = 'elbow lever';
    m.draw(lever, R => { R.link(Lu, 4.4, 'iron', [Lu], null, []); const g = R.g; g.save(); g.rotate(del); R.link(Lo, 4.4, 'iron', [Lo], null, []); g.restore(); R.circle(0, 0, 4, 'iron', 1.2); });
    m.script(lever, ph => ({ x: P[0], y: P[1], a: psi(ph) }));
    m.addPin(lever, m.ground, P[0], P[1]); m.addPin(disk, m.ground, 0, 0);
    const rodC = m.kin(0, 0, 0, 3); rodC.label = 'connecting-rod';
    m.draw(rodC, R => R.link(Lc, 3, 'steel', [0, Lc], null, []));
    m.script(rodC, ph => { const b = B(ph), c = C(ph); return { x: b[0], y: b[1], a: Math.atan2(c[1] - b[1], c[0] - b[0]) }; });
    const rod = m.kin(0, 0, 0, 3); rod.label = 'rod';
    m.draw(rod, R => R.link(Lrod, 4, 'steel', [Lrod], null, []));
    m.script(rod, ph => { const e = end(ph), a = rodA(ph); return { x: e[0] - Lrod * Math.cos(a), y: e[1] - Lrod * Math.sin(a), a }; });
    m.drawOver(R => { const a = rodA(m.phase()), g = R.g; g.save(); g.translate(G[0], G[1]); g.rotate(a); R.rect(-3, -3.6, 6, 7.2, 'brass', 1.1); g.restore(); R.pinAt(G[0], G[1]); });

    // checks, from the parts' own poses
    const tipOf = (part, L) => { const q = part.body.getPosition(), a = part.body.getAngle(); return [q.x + L * Math.cos(a), q.y + L * Math.sin(a)]; };
    m.touch('the connecting-rod joins the crank-pin and the upright arm’s end', () => { const b = tipOf(disk, r), c0 = tipOf(rodC, 0), c1 = tipOf(rodC, Lc), u = tipOf(lever, Lu); return Math.max(Math.hypot(b[0] - c0[0], b[1] - c0[1]), Math.hypot(u[0] - c1[0], u[1] - c1[1])); }, 1e-3);
    m.touch('the rod hangs from the other arm’s end and passes through the swivel guide', () => { const q = rod.body.getPosition(), a = rod.body.getAngle(), e = tipOf(rod, Lrod), g = lever.body.getAngle() + del;
      return Math.max(Math.abs((G[0] - q.x) * Math.sin(a) - (G[1] - q.y) * Math.cos(a)), Math.hypot(e[0] - P[0] - Lo * Math.cos(g), e[1] - P[1] - Lo * Math.sin(g))); }, 1e-3);
    m.touch('the rod’s top is at Lo·sin(ψ + δ) as the lever turns', () => P[1] + Lo * Math.sin(lever.body.getAngle() + del) - tipOf(rod, Lrod)[1], 1e-6);
    m.measure('Lever swing / rod stroke', () => ((w1 - w0) * 180 / PI).toFixed(0) + '° / ' + (ey1 - ey0).toFixed(1) + ' units');
    m.analysis = { input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Rod', unit: 'mm', fn: mm => end(mm.phase())[1] }, { label: 'Elbow lever', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI, force: false /* no force block: the lever carries the crank’s drive to the rod; the load is on the rod */ }], keys: ['travel', 'quickReturn', 'accel'],
      extra: [{ label: 'Transmission angle, least', unit: '°', reduce: 'min', fn: mm => { const ph = mm.phase(), b = B(ph), c = C(ph), u = [c[0] - b[0], c[1] - b[1]], v = [c[0] - P[0], c[1] - P[1]]; const a = Math.acos(Math.abs(u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / PI; return a; }, warn: v => v < 30 ? 'The connecting-rod meets the arm at a flat angle: it pushes along the arm more than it turns it.' : null }] };
    m.setView(-Rd - 4, ey0 - Lrod - 5, P[0] + Lo + 8, Math.max(Rd, P[1] + Lu) + 6);
  };
  S[157] = m => linkedElbow(m.params)(m);
  S[157].params = [
    { key: 'r', label: 'Crank-pin radius', min: 8, max: 24, step: 0.5, value: 17, unit: 'mm' },
    { key: 'Lc', label: 'Connecting-rod', min: 40, max: 80, step: 1, value: 58, unit: 'mm' },
    { key: 'Lu', label: 'Upright arm', min: 26, max: 50, step: 1, value: 38, unit: 'mm' },
    { key: 'Lo', label: 'Arm to the rod', min: 20, max: 44, step: 1, value: 33, unit: 'mm' }
  ];
  S[157].feasible = p => { const ls = [p.r, p.Lu, p.Lc, Math.hypot(54, 2)].sort((x, y) => x - y); return ls[0] !== p.r || ls[0] + ls[3] > ls[1] + ls[2] ? 'The crank can’t go all the way round: the crank-pin radius plus the longest of the other three must not exceed the sum of the remaining two (Grashof), with the crank the shortest.' : null; };
})();
