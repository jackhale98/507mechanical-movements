/* No. 341: "grasshopper" beam engine: the beam's far end rides on a rocking pillar A, the piston works its near end, a radius bar B gives the parallel motion, and the crank shaft is close to the cylinder. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown's figure: the cylinder on the left; the beam's left end P carries the piston rod; its right end R is jointed to the
     top of the rocking pillar A, whose foot turns on the bed; the connecting rod goes down from the beam, a little way from P,
     to the crank under it; the radius bar B, from a bracket on the wall, holds the beam.
     The pillar lets R go nearly level to and fro; the radius bar holds a point of the beam on its arc, and between them P goes
     nearly straight (Evans's straight line). The radius bar's joint on the beam is placed where P's path is straightest
     (found when the engine is built); the bar lies along the beam at mid-stroke. The crank turns steadily; the beam's pose is
     found exactly from the connecting rod's length, the pillar's from the radius bar's. */
  S[341] = m => {
    const { Lb, q, r, H, w } = m.params, Lp = H + 2, G = [Lb, -Lp], W = [-w, 0], O = [q, -H], Lc = Math.hypot(H, r);
    const solvePs = (th, q2, rho) => { const u = [Math.cos(th), Math.sin(th)];
      const f = ps => Math.hypot(G[0] + Lp * Math.cos(ps) - (Lb - q2) * u[0] - W[0], G[1] + Lp * Math.sin(ps) - (Lb - q2) * u[1] - W[1]) - rho;
      let lo = PI / 2 - 0.5, hi = PI / 2 + 0.5, flo = f(lo); for (let i = 0; i < 38; i++) { const mid = (lo + hi) / 2, fm = f(mid); if (fm * flo > 0) { lo = mid; flo = fm; } else hi = mid; }
      const ps = (lo + hi) / 2, R = [G[0] + Lp * Math.cos(ps), G[1] + Lp * Math.sin(ps)];
      return { th, ps, R, u, P: [R[0] - Lb * u[0], R[1] - Lb * u[1]], Q: [R[0] - (Lb - q) * u[0], R[1] - (Lb - q) * u[1]] }; };
    // the radius bar's joint on the beam: where P's path over the stroke is straightest
    const thA = Math.min(0.4, 1.2 * r / Lb), spread = q2 => { let lo = 1e9, hi = -1e9; for (let i = -8; i <= 8; i++) { const x = solvePs(thA * i / 8, q2, q2 + w).P[0]; lo = Math.min(lo, x); hi = Math.max(hi, x); } return hi - lo; };
    let a0 = Math.max(q + 3, Lb * 0.2), b0 = Lb * 0.85; for (let i = 0; i < 26; i++) { const m1 = a0 + (b0 - a0) * 0.382, m2 = a0 + (b0 - a0) * 0.618; if (spread(m1) < spread(m2)) b0 = m2; else a0 = m1; }
    const q2 = (a0 + b0) / 2, rho = q2 + w;
    const crank = m.body(O[0], O[1], 0); m.hitCircle(crank, 2); m.pivot(crank, O[0], O[1], m.ground, { hidden: true, noMount: true }); crank.label = 'crank';
    let memo = { a: NaN };
    const pose = a => { if (a === memo.a) return memo; const Kp = [O[0] + r * Math.cos(a), O[1] + r * Math.sin(a)]; let lo = -0.6, hi = 0.6;
      for (let i = 0; i < 36; i++) { const mid = (lo + hi) / 2; if (dist(solvePs(mid, q2, rho).Q, Kp) > Lc) lo = mid; else hi = mid; }
      const s = solvePs((lo + hi) / 2, q2, rho); s.K = Kp; s.J = [s.R[0] - (Lb - q2) * s.u[0], s.R[1] - (Lb - q2) * s.u[1]]; s.a = a; memo = s; return s; };
    // the piston's stroke, half; the cylinder's top cover just clears the beam's end at the bottom of it, and the bed lies below the crank pin's circle
    let sP = 0; for (let i = 0; i < 24; i++) sP = Math.max(sP, Math.abs(pose(i / 24 * TAU).P[1])); sP += 0.05 * r;
    const yT = -sP - 13, yG = -Math.max(H + r + 4, 3 * sP + 20), rodP = (sP + 13 - yG) / 2;
    m.drawUnder(R => { R.ground(-w - 22, yG, Lb + 12, yG); const yP = pose(crank.body.getAngle()).P[1];
      R.rect(-11, yG, 22, yT - yG, 'iron', 1.2); R.rect(-9.4, yG + 1.6, 18.8, yT - yG - 1.6, 'paper', 0.8); R.rect(-0.9, yP - rodP, 1.8, yT - yP + rodP, 'steel', 1); R.rect(-9.4, yP - rodP - 1.6, 18.8, 3.2, 'brass', 1.1);
      R.rect(-13, yT, 26, 2.4, 'iron', 1); R.rect(-3.5, yT + 2.4, 7, 2.4, 'iron', 1);
      R.poly([[O[0] - 7, yG], [O[0] + 7, yG], [O[0] + 4, O[1] + 4], [O[0] - 4, O[1] + 4]], 'iron', 1.1);
      R.poly([[G[0] - 8, yG], [G[0] + 8, yG], [G[0] + 4, G[1] + 4], [G[0] - 4, G[1] + 4]], 'iron', 1.1);
      R.ground(-w - 6, -12, -w - 6, 14); R.rect(-w - 6, -3, 4, 6, 'iron', 1); });
    m.draw(crank, R => { R.poly([[0, -3.4], [r, -2.2], [r, 2.2], [0, 3.4]], 'iron', 1.1); R.circle(0, 0, 4, 'iron', 1); R.circle(0, 0, 1.4, 'paper', 1); R.circle(r, 0, 1.5, 'steel', 1); });
    crank.z = 1;
    const beam = m.kin(0, 0, 0, 2); beam.label = 'beam';
    m.draw(beam, R => { R.poly([[-2.5, 2.6], [Lb * 0.35, 5.5], [Lb + 2.5, 3], [Lb + 2.5, -3], [Lb * 0.35, -3.4], [-2.5, -2.6]], 'iron', 1.2); for (const x of [0, q, Lb]) R.circle(x, 0, 1.3, 'paper', 1); });
    m.script(beam, a => { const s = pose(a); return { x: s.P[0], y: s.P[1], a: s.th }; });
    m.drawOver(R => { const s = pose(crank.body.getAngle());
      R.rect(s.P[0] - 0.9, yT + 4.8, 1.8, s.P[1] - yT - 4.8, 'steel', 1);                   // piston rod, through its gland
      bar(R, G, s.R, 3, 'iron'); bar(R, s.Q, s.K, 2.4, 'steel'); bar(R, W, s.J, 2, 'steel');
      R.pinAt(G[0], G[1]); R.pinAt(W[0], W[1]); R.circle(s.J[0], s.J[1], 1.2, 'paper', 1);
      R.text('A', Lb - 5, -Lp * 0.45, { size: 11 }); R.text('B', W[0] - 0.5, W[1] + 5, { size: 11 }); });
    m.drive(crank, 1.0);
    // ---- what must hold
    const at = () => pose(crank.body.getAngle());
    m.touch('the connecting rod keeps its length', () => dist(at().Q, at().K) - Lc, 1e-5);
    m.touch('the radius bar and the pillar keep their lengths', () => Math.abs(dist(at().J, W) - rho) + Math.abs(dist(at().R, G) - Lp), 1e-6);
    m.touch('the piston-rod end keeps within 1% of the stroke of its straight line', () => at().P[0], 0.02 * r).why = 'The connecting rod joins the beam too far from the piston end: the pillar and radius bar can’t keep the piston rod straight.';
    m.touch('the crank pin stays above the bed', () => Math.max(0, yG + 2.5 - at().K[1]), 1e-9);
    m.touch('the piston stays inside the cylinder', () => { const y = at().P[1] - rodP; return Math.max(0, y + 1.6 - yT, yG + 1.6 - y + 1.6); }, 1e-9);
    m.rel('the piston falls as the crank pin falls on the near side', () => crank.body.getAngle(), () => at().P[1], -r * Lb / (Lb - q), 0.15, () => Math.abs(K.wrap(crank.body.getAngle() - PI)) < 0.5);
    m.setView(-w - 24, yG - 4, Lb + 14, sP + 9);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(crank) * 180 / PI },
      outputs: [{ label: 'Piston-rod end', kind: 'path', unit: 'mm', x: () => at().P[0], y: () => at().P[1], origin: [0, 0], originLabel: 'x, y in mm from the mid-stroke position', line: true },
        { label: 'Piston (height)', unit: 'mm', fn: () => at().P[1], reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'quickReturn'],
      notes: ['In the engine the piston drives the crank: the force block for the piston’s height takes the thrust on the piston rod and gives the torque on the crank, the steam taken as pushing on both strokes (double-acting).', 'The piston’s stroke is the crank’s throw enlarged in the ratio beam : (pillar end to connecting rod): ' + (Lb / (Lb - q)).toFixed(2) + '. The radius bar joins the beam ' + q2.toFixed(1) + ' from the piston end.']
    };
  };
  S[341].params = [
    { key: 'Lb', label: 'Beam, piston to pillar', min: 60, max: 110, step: 1, value: 82, unit: 'mm' },
    { key: 'q', label: 'Piston end to connecting rod', min: 12, max: 38, step: 1, value: 24, unit: 'mm' },
    { key: 'r', label: 'Crank radius', min: 6, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'H', label: 'Crank shaft below the beam', min: 40, max: 80, step: 1, value: 56, unit: 'mm' },
    { key: 'w', label: 'Radius bar’s bracket, behind the piston rod', min: 3, max: 20, step: 0.5, value: 6, unit: 'mm' }
  ];
  S[341].feasible = p => p.r * p.Lb / (p.Lb - p.q) > 0.25 * p.Lb ? 'The stroke is too long for the beam: the pillar and radius bar could not keep the piston rod straight.' : null;
  S[341].note = 'Brown draws the radius bar short and joined near the connecting rod; for the piston rod to go straight it must lie along the beam at mid-stroke and join it nearer the middle, so it is placed there.';
})();
