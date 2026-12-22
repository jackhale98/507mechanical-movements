/* No. 158: a treadle rocked by the foot turns a disk through a connecting-rod on the disk's crank-pin. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, cc } = K;

  /* Brown's view: the disk on its standard (the standard behind it shown dashed), the treadle pivoted on a bracket at the right and reaching
     out to the left under the disk, a connecting-rod from the treadle up to the crank-pin on the disk's face. The foot works the treadle up and
     down; the rod turns the disk (a flywheel carries it over the dead points). The disk's angle is taken as the phase and the treadle's angle
     found from the four-bar (crank, rod, treadle, frame), so everything is exact. Brown draws the crank-pin far out on the disk; with his
     treadle that would throw the treadle's end through more than its height above the floor, so the pin is set at 10 here (rod 42, treadle
     pivot to rod 62), which gives a 20° treadle swing. Parameters: r crank radius, Lc rod, T treadle pivot, Lt pivot to rod, Le treadle length. */
  const treadleRod = (o = {}) => m => {
    const Rd = o.Rd ?? 29, r = o.r ?? 10, Lc = o.Lc ?? 42, T = o.T ?? [37, -44], Lt = o.Lt ?? 62, Le = o.Le ?? 88, a0 = o.a0 ?? 3.8;
    m.baseSpeed = o.speed ?? 1;
    const B = ph => [r * Math.cos(a0 - ph), r * Math.sin(a0 - ph)]; // the disk turns clockwise
    const C = ph => cc(B(ph), Lc, T, Lt, -1);
    const tre = ph => { const c = C(ph); return Math.atan2(c[1] - T[1], c[0] - T[0]); };
    let t0 = Infinity, t1 = -Infinity; for (let i = 0; i < 720; i++) { let v = tre(i / 720 * TAU); if (v < 0) v += TAU; t0 = Math.min(t0, v); t1 = Math.max(t1, v); }

    const yG = Math.min(-58, T[1] + Le * Math.sin(t1) - 4); // the floor lies below the treadle's end at its lowest
    m.drawUnder(R => { R.ground(T[0] - Le - 6, yG, T[0] + 14, yG);
      const g = R.g; g.beginPath(); g.moveTo(-15, yG + 2.5); g.bezierCurveTo(-10, yG + 6, -9, -6, -9, 0); g.arc(0, 0, 9, PI, 0, true); g.bezierCurveTo(9, -6, 10, yG + 6, 15, yG + 2.5); g.closePath(); R.fillStroke('paper', 1.2);
      R.rect(-22, yG, 44, 2.5, 'paper', 1.1);
      g.beginPath(); g.moveTo(T[0] - 8, yG + 2.5); g.lineTo(T[0] - 5, T[1]); g.arc(T[0], T[1], 5, PI, 0, true); g.lineTo(T[0] + 7, yG + 2.5); g.closePath(); R.fillStroke('paper', 1.2); R.rect(T[0] - 11, yG, 22, 2.5, 'paper', 1.1); });
    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'paper', 1.3); R.circle(0, 0, 3.2, 'steel', 1); R.circle(r, 0, 2.6, 'steel', 1); });
    m.script(disk, ph => ({ x: 0, y: 0, a: a0 - ph }));
    // the standard's hidden part, dashed over the disk
    m.drawOver(R => { const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); const y1 = -Math.sqrt(Rd * Rd - 81) ; g.moveTo(-9, y1); g.lineTo(-9, 0); g.arc(0, 0, 9, PI, 0, true); g.lineTo(9, y1); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.9); g.stroke(); g.restore(); });
    const treadle = m.kin(T[0], T[1], 0, 2); treadle.label = 'treadle';
    m.draw(treadle, R => { R.rect(0, -1.6, Le, 3.2, 'wood', 1.1); R.circle(Lt, 0, 1.8, 'wood', 1); R.circle(0, 0, 2.4, 'wood', 1); });
    m.script(treadle, ph => ({ x: T[0], y: T[1], a: tre(ph) }));
    m.addPin(treadle, m.ground, T[0], T[1]); m.addPin(disk, m.ground, 0, 0);
    const rod = m.kin(0, 0, 0, 3); rod.label = 'connecting-rod';
    m.draw(rod, R => R.link(Lc, 2.6, 'steel', [0, Lc], null, []));
    m.script(rod, ph => { const b = B(ph), c = C(ph); return { x: c[0], y: c[1], a: Math.atan2(b[1] - c[1], b[0] - c[0]) }; });
    m.drawOver(R => { const ph = m.phase(), d = tre(ph + 0.01) - tre(ph); R.text(Math.abs(d) < 1e-4 ? '' : d < 0 ? 'treadle rising' : 'treadle trodden down', T[0] - Le / 2, yG - 7, { size: 11 }); });

    // checks, from the parts' own poses
    const at = (part, L) => { const q = part.body.getPosition(), a = part.body.getAngle(); return [q.x + L * Math.cos(a), q.y + L * Math.sin(a)]; };
    m.touch('the rod joins the crank-pin and the treadle', () => { const p = at(disk, r), c0 = at(rod, 0), c1 = at(rod, Lc), q = at(treadle, Lt); return Math.max(Math.hypot(p[0] - c1[0], p[1] - c1[1]), Math.hypot(q[0] - c0[0], q[1] - c0[1])); }, 1e-3);
    m.touch('the treadle stays clear of the floor', () => Math.max(0, yG + 1.6 - at(treadle, Le)[1]), 1e-6);
    m.rel('one turn of the disk for each tread (down and up)', mm => mm.phase(), disk, -1, 0.01);
    m.measure('Treadle swing', () => ((t1 - t0) * 180 / PI).toFixed(0) + '° for one turn of the disk');
    m.analysis = {
 input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Treadle', unit: '°', fn: mm => tre(mm.phase()) * 180 / PI, reverse: true, effort: { force: 300, radius: Le - 8, label: 'Foot near the treadle’s end' },
        driven: mm => tre(mm.phase() + 1e-4) > tre(mm.phase() - 1e-4) /* trodden down */ }], keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The foot drives the disk on the down stroke only; the disk, as a fly-wheel, lifts the treadle again. So the force block counts the down strokes alone: it takes the foot’s force near the treadle’s end and gives the torque on the disk.'] };
    m.setView(T[0] - Le - 6, yG - 12, T[0] + 14, Rd + 5);
  };
  S[158] = m => treadleRod(m.params)(m);
  S[158].params = [
    { key: 'r', label: 'Crank-pin radius', min: 5, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'Lc', label: 'Connecting-rod', min: 30, max: 56, step: 1, value: 42, unit: 'mm' },
    { key: 'Lt', label: 'Treadle pivot to rod', min: 44, max: 76, step: 1, value: 62, unit: 'mm' }
  ];
  S[158].feasible = p => { const ls = [p.r, p.Lc, p.Lt, Math.hypot(37, 44)].sort((x, y) => x - y); return ls[0] !== p.r || ls[0] + ls[3] > ls[1] + ls[2] ? 'The disk can’t go all the way round with these lengths (crank shortest; crank + longest ≤ the other two).' : null; };
})();
