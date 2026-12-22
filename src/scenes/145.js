/* No. 145: a rocking beam drives a crank and fly-wheel through a lever whose other end is jointed to a standard sliding to and fro. Parametric (Tune panel): crank radius, lever, where the rod joins the lever, connecting-rod, beam. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, cc } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  const kbar = (m, L, w, fill, z = 3) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });

  /* Brown's figure: the fly-wheel at the left with its crank; a horizontal lever from the crank-pin to the top of a small standard
     on the right, which slides on the base; the connecting-rod hangs from the end of the beam (pivoted at its right-hand end above)
     to a point along the lever. (Brown's text says the standard is at the left; his figure, followed here, has it at the right.)
     As the beam rocks, the rod drives the lever, the lever turns the crank, and the standard slides to and fro to let the lever's end
     follow. Every pose follows from the crank angle: the standard's place from the lever's length, the beam's from the rod's.
     Parameters: crank radius e, lever length Ll, rod's joint along the lever lam, beam pivot B, beam length Lb, rod length Lc. */
  const beamStandard = (o = {}) => m => {
    const P0 = m.params, e = P0.e ?? o.e ?? 8, Ll = P0.Ll ?? o.Ll ?? 48, lam = P0.lam ?? o.lam ?? 0.55, B = o.B ?? [55.5, 43.5], Lb = P0.Lb ?? o.Lb ?? 31.5, Lc = P0.Lc ?? o.Lc ?? 40.5, Rf = Math.max(25, e + 6);
    const pose = t => { const P = [e * Math.cos(t), e * Math.sin(t)], Sx = P[0] + Math.sqrt(Ll * Ll - P[1] * P[1]), Sp = [Sx, 0];
      const M = [P[0] + lam * (Sx - P[0]), P[1] * (1 - lam)], E = cc(B, Lb, M, Lc, -1); return { P, Sp, M, E }; };
    m.baseSpeed = 0.9;
    const fly = m.kin(0, 0, 0, 1); fly.label = 'fly-wheel';
    m.draw(fly, R => { R.circle(0, 0, Rf, 'iron', 1.3); R.circle(0, 0, Rf - 3, 'paper', 1); for (let i = 0; i < 4; i++) { R.g.save(); R.g.rotate(i * PI / 2 + PI / 4); R.rect(3, -1.2, Rf - 5, 2.4, 'iron', 1); R.g.restore(); }
      R.circle(0, 0, 4, 'iron', 1.1); R.rect(0, -2, e, 4, 'steel', 1); R.circle(e, 0, 2.4, 'steel', 1); });
    m.script(fly, t => ({ x: 0, y: 0, a: t }));
    m.addPin(fly, m.ground, 0, 0);
    const lever = kbar(m, Ll, 3, 'steel', 4); lever.label = 'lever';
    m.script(lever, t => { const q = pose(t); return between(q.P, q.Sp); });
    const rod = kbar(m, Lc, 2.6, 'steel', 5); rod.label = 'connecting-rod';
    m.script(rod, t => { const q = pose(t); return between(q.E, q.M); });
    const beam = m.kin(B[0], B[1], 0, 3); beam.label = 'beam';
    m.draw(beam, R => { const g = R.g; g.beginPath(); g.arc(0, 0, 6, -PI / 2, PI / 2, true); g.lineTo(Lb, 2.4); g.arc(Lb, 0, 2.4, PI / 2, -PI / 2, true); g.closePath(); R.fillStroke('iron', 1.2); R.circle(0, 0, 3.4, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(3.4, 20), 0.8); R.circle(0, 0, 3.4, null, 1); });
    m.script(beam, t => { const q = pose(t); return { x: B[0], y: B[1], a: Math.atan2(q.E[1] - B[1], q.E[0] - B[0]) }; });
    const std = m.kin(0, 0, 0, 2); std.label = 'sliding standard';
    m.draw(std, R => { R.poly([[-7, -13], [7, -13], [7, -10], [2.2, -8], [1.6, 0], [-1.6, 0], [-2.2, -8], [-7, -10]], 'iron', 1.1); });
    m.script(std, t => ({ x: pose(t).Sp[0], y: 0, a: 0 }));
    m.drawUnder(R => { R.ground(-40, -13, -28, -13); R.ground(28, -13, 70, -13); R.ground(-28, -28, 28, -28); R.line(-28, -13, -28, -28, 1.2); R.line(28, -13, 28, -28, 1.2);
      R.rect(B[0] - 2, B[1], 4, 12, 'iron', 1); R.ground(B[0] - 10, B[1] + 12 + 2.2, B[0] + 10, B[1] + 12 + 2.2); });
    m.drawOver(R => { const q = pose(m.phase()); for (const p of [q.P, q.Sp, q.M, q.E]) R.circle(p[0], p[1], R.lw(3.2), 'paper', 1); });
    m.rel('the fly-wheel turns steadily', mm => mm.phase(), fly, 1, 0.01);
    m.touch('the lever spans crank-pin to standard', mm => { const a = wp(fly, e, 0), b = std.body.getPosition(); return Math.hypot(b.x - a[0], b.y - a[1]) - Ll; }, 0.01);
    m.touch('the rod spans beam end to lever', mm => { const a = wp(beam, Lb, 0), b = wp(lever, lam * Ll, 0); return Math.hypot(b[0] - a[0], b[1] - a[1]) - Lc; }, 0.01);
    m.touch('the standard stays on its slide', mm => std.body.getPosition().y, 0.001);
    let lo = 1e9, hi = -1e9, blo = 1e9, bhi = -1e9; for (let i = 0; i < 360; i++) { const q = pose(i / 360 * TAU); lo = Math.min(lo, q.Sp[0]); hi = Math.max(hi, q.Sp[0]); const b = Math.atan2(B[1] - q.E[1], B[0] - q.E[0]); blo = Math.min(blo, b); bhi = Math.max(bhi, b); }
    m.measure('Standard travel / beam swing', () => (hi - lo).toFixed(1) + ' mm / ' + ((bhi - blo) * 180 / PI).toFixed(1) + '°');
    m.setView(Math.min(-36, -Rf - 8), -32, Math.max(68, hi + 10), 60);
    m.analysis = {
      input: { label: 'Fly-wheel (crank)', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Beam', unit: '°', fn: () => beam.body.getAngle() * 180 / PI, reverse: true, effort: { force: 1000, radius: Lb, label: 'Force on the beam at the rod’s joint, square to it' } },
        { label: 'Sliding standard', force: false /* guided by the lever: it carries no load of its own */, unit: 'mm', fn: () => std.body.getPosition().x }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Rod’s angle to the beam, least (how well the beam can turn the crank)', unit: '°', reduce: 'min', fn: mm => { const q = pose(mm.phase()), a = Math.atan2(q.E[1] - B[1], q.E[0] - B[0]), r = Math.atan2(q.M[1] - q.E[1], q.M[0] - q.E[0]); const d = Math.abs(Math.sin(r - a)); return Math.asin(Math.min(1, d)) * 180 / PI; },
        warn: v => v < 25 ? 'At some point the rod pulls nearly along the beam: there the beam can hardly turn the crank, and the fly-wheel must carry it through.' : null }],
      notes: ['In Brown’s use the beam drives and the fly-wheel is driven; the curves are drawn against the fly-wheel, which turns steadily. The force block takes a force on the beam at the rod’s joint (both ways, as a double-acting engine gives it) and gives the torque on the fly-wheel’s shaft.']
    };
  };
  // the same geometry, for the check before building: does the rod reach between the beam and the lever all the way round?
  function reachable(p) { const B = [55.5, 43.5];
    for (let i = 0; i < 120; i++) { const t = i / 120 * TAU, P = [p.e * Math.cos(t), p.e * Math.sin(t)], Sx = P[0] + Math.sqrt(p.Ll * p.Ll - P[1] * P[1]), M = [P[0] + p.lam * (Sx - P[0]), P[1] * (1 - p.lam)], d = Math.hypot(M[0] - B[0], M[1] - B[1]);
      if (d > p.Lb + p.Lc - 0.5 || d < Math.abs(p.Lb - p.Lc) + 0.5) return false; }
    return true; }
  S[145] = beamStandard();
  S[145].params = [
    { key: 'e', label: 'Crank radius', min: 3, max: 16, step: 0.5, value: 8, unit: 'mm' },
    { key: 'Ll', label: 'Lever, crank-pin to standard', min: 24, max: 70, step: 0.5, value: 48, unit: 'mm' },
    { key: 'lam', label: 'Rod’s joint along the lever (share from the crank-pin)', min: 0.2, max: 0.9, step: 0.01, value: 0.55, unit: '' },
    { key: 'Lc', label: 'Connecting-rod', min: 24, max: 60, step: 0.5, value: 40.5, unit: 'mm' },
    { key: 'Lb', label: 'Beam, pivot to the rod', min: 16, max: 46, step: 0.5, value: 31.5, unit: 'mm' }
  ];
  S[145].feasible = p => {
    if (p.Ll < p.e + 8) return 'The lever must be well longer than the crank.';
    if (!reachable(p)) return 'The connecting-rod can’t span from the beam to the lever all the way round: at some point it would have to stretch or fold flat. Change the rod or the beam.';
    return null;
  };
})();
