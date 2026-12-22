/* No. 39: sun and planet motion. Parametric (Tune panel): teeth on the sun and on the planet, module. */
(function () {
  'use strict';
  const { S, PI, TAU, cc } = window.SceneKit;
  const deg = 180 / PI;
  S[39] = m => { // sun and planet: the planet is fixed to the connecting rod (it does not turn relative to it), the sun is on the flywheel shaft.
    // Exact: the phase is the angle of the arm that keeps the planet in mesh; the beam and rod follow from the linkage (beam pivot,
    // beam length, rod length), and the sun from rolling: zs (sun - arm) = -zp (planet - arm).
    const { zs, zp, mod } = m.params, rs = mod * zs / 2, rp = mod * zp / 2, c = rs + rp, k = zp / zs;
    // the rod is long enough to stand nearly upright, as Brown draws it, and the beam's end works about the line over the sun; both go with the gears
    const Lr = 2.7 * c, Lb = 2.4 * c, Ob = [-2.33 * c, 2.7 * c], rf = Math.max(0.8 * c, 1.25 * rs + 2);
    const pose = a => { const P = [c * Math.cos(a), c * Math.sin(a)], E = cc(P, Lr, Ob, Lb, -1), rho = Math.atan2(E[1] - P[1], E[0] - P[0]);
      const thp = rho - PI / 2; return { P, E, rho, thp, ths: a + k * (a - thp), beam: Math.atan2(E[1] - Ob[1], E[0] - Ob[0]) }; };
    m.baseSpeed = 0.8 / (1 + k);
    const oS = window.MechKit.gearOutline(zs, rs, mod, false), oP = window.MechKit.gearOutline(zp, rp, mod, false);
    // the fly-wheel, keyed to the sun's shaft behind the gears
    const fly = m.kin(0, 0, 0, -1); fly.label = 'fly-wheel'; m.draw(fly, R => { const g = R.g; g.save(); g.globalAlpha = 0.5; R.circle(0, 0, rf, 'iron', 1); R.circle(0, 0, rf * 0.88, 'paper', 0.8);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2 + PI / 4); R.rect(0, -1.3, rf * 0.885, 2.6, 'iron', 0.8); g.restore(); } g.restore(); });
    m.script(fly, a => ({ x: 0, y: 0, a: pose(a).ths }));
    const sun = m.kin(0, 0, 0, 0); sun.label = 'sun'; m.draw(sun, R => { R.gearBody(oS, rs, mod, 'brass', rs > 9 ? 'holes' : 'solid', Math.max(1.2, rs * 0.12)); });
    m.addPin(sun, m.ground, 0, 0); m.mount(0, 0);
    const arm = m.kin(0, 0, 0, 3); arm.label = 'arm'; m.draw(arm, R => R.arm(c, 3, 'iron'));
    const pl = m.kin(c, 0, 0, 2); pl.label = 'planet'; m.draw(pl, R => { R.g.save(); R.g.rotate(PI + PI / zp); R.gearBody(oP, rp, mod, 'steel', rp > 9 ? 'holes' : 'solid', Math.max(1.2, rp * 0.12)); R.g.restore(); }); // turned so its teeth meet the sun's gaps
    const rod = m.kin(c, 0, PI / 2, 4); rod.label = 'connecting rod'; m.draw(rod, R => R.link(Lr, 4.5, 'iron', [Lr], null, []));
    const beam = m.kin(Ob[0], Ob[1], 0, 5); beam.label = 'beam'; m.draw(beam, R => R.link(Lb, 5, 'wood', [0, Lb], null, []));
    m.addPin(beam, m.ground, Ob[0], Ob[1]); m.mount(Ob[0], Ob[1], 'up');
    m.script(sun, a => ({ x: 0, y: 0, a: pose(a).ths }));
    m.script(arm, a => ({ x: 0, y: 0, a }));
    m.script(pl, a => { const q = pose(a); return { x: q.P[0], y: q.P[1], a: q.thp }; });
    m.script(rod, a => { const q = pose(a); return { x: q.P[0], y: q.P[1], a: q.rho }; });
    m.script(beam, a => ({ x: Ob[0], y: Ob[1], a: pose(a).beam }));
    // checks: the planet held by the rod: sun = (1 + zp/zs) x arm - (zp/zs) x planet, so the sun makes 1 + zp/zs turns per orbit (two with
    // Watt's equal gears); the planet stays in mesh; the rod keeps its length to the beam's end; the planet does not turn relative to the rod
    m.touch('the planet rolls on the sun: zs (sun - arm) = -zp (planet - arm)', mm => { const a = mm.phase(), q = pose(a); return zs * (q.ths - a) + zp * (q.thp - a); }, 1e-6);
    m.touch('the sun makes 1 + zp/zs turns per orbit of the planet', mm => pose(mm.phase() + TAU).ths - pose(mm.phase()).ths - (1 + k) * TAU, 1e-6);
    m.rel('the sun turns the same way as the arm', arm, sun, 1 + k, 0.7);
    m.touch('planet in mesh: centres rs + rp apart', () => { const p = pl.body.getPosition(); return Math.hypot(p.x, p.y) - c; }, 0.02);
    m.touch('the rod reaches the beam’s end', mm => { const q = pose(mm.phase()); return Math.hypot(q.E[0] - q.P[0], q.E[1] - q.P[1]) - Lr + Math.hypot(q.E[0] - Ob[0], q.E[1] - Ob[1]) - Lb; }, 0.01);
    m.touch('planet is fixed to the connecting rod', () => { const d = rod.body.getAngle() - pl.body.getAngle() - PI / 2; return Math.atan2(Math.sin(d), Math.cos(d)); }, 1e-6);
    m.setView(Ob[0] - 8, -Math.max(c + rp + mod, rf) - 5, c + rp + mod + 5, Ob[1] + Lb * Math.sin(Math.max(...Array.from({ length: 73 }, (_, i) => pose(i / 72 * TAU).beam))) + 6);
    m.touch('the connecting rod stands within 25° of upright', mm => Math.max(0, Math.abs(pose(mm.phase()).rho - PI / 2) - 25 / deg), 1e-6);
    m.measure('Sun turns per orbit of planet', () => (1 + k).toFixed(k === 1 ? 0 : 2));
    m.analysis = {
      input: { label: 'Sun (flywheel shaft)', unit: '°', fn: () => sun.body.getAngle() * deg },
      outputs: [{ label: 'Beam', unit: '°', fn: () => beam.body.getAngle() * deg, reverse: true, effort: { force: 1000, radius: Lb, label: 'Force on the beam at the rod’s joint, square to it' } },
        { label: 'Planet’s centre, height', force: false /* the same drive seen at the planet: its force block is on the beam */, unit: 'mm', fn: () => pl.body.getPosition().y }],
      keys: ['travel', 'ratio', 'quickReturn'],
      notes: ['In Watt’s engine the beam drives the sun and its fly-wheel, on both strokes (double-acting): the force block takes a force on the beam at the rod’s joint and gives the torque on the sun’s shaft. The sun turns ' + (1 + k).toFixed(2) + ' times for each double stroke, so for the same thrust its torque is that many times less than a plain crank of the same throw would give.'],
      extra: [{ label: 'Turns of the flywheel per double stroke', unit: '', reduce: 'value', fn: () => 1 + k, digits: 2 }, { label: 'Throw of the planet’s centre', unit: 'mm', reduce: 'value', fn: () => c }, { label: 'Length of the connecting rod', unit: 'mm', reduce: 'value', fn: () => Lr }]
    };
  };
  S[39].params = [
    { key: 'zs', label: 'Teeth on the sun', min: 10, max: 40, step: 1, value: 22, unit: '' },
    { key: 'zp', label: 'Teeth on the planet', min: 10, max: 40, step: 1, value: 22, unit: '' },
    { key: 'mod', label: 'Module (tooth size)', min: 0.8, max: 2, step: 0.1, value: 1.4, unit: 'mm' }
  ];
  S[39].note = 'The drawing is worked out exactly from the arm that keeps the planet in mesh: the beam, rod and sun all follow from it, so the motion is the same however the flywheel is driven.';
})();
