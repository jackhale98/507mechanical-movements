/* No. 343: parallel motion for an upright engine: two radius rods A, A from the framing hold the ends of a short vibrating piece on the top of the piston rod; the connecting rod works the crank overhead. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown's figure: the crank shaft overhead in the entablature, the fly-wheel behind; the connecting rod comes down to the
     top of the piston rod, where a short vibrating piece is jointed at its middle; a radius rod A from the left-hand column
     holds the piece's upper end, another from the right-hand column its lower end. Arms of equal length on opposite sides:
     Watt's linkage, whose middle point goes nearly straight. Shown at the engine's pace: the crank turns steadily and the
     piston-rod top is placed exactly (on the linkage's curve, at the connecting rod's length from the crank pin). */
  S[343] = m => {
    const { L, c, r, Lc } = m.params, Ol = [-L, c / 2], Or = [L, -c / 2], H = Lc, Rf = Math.max(L + 10, 1.25 * (L + 6));
    const thMax = Math.asin(Math.min(0.95, (r * 1.2 + 2) / L));
    const linkAt = th => { const U = [Ol[0] + L * Math.cos(th), Ol[1] + L * Math.sin(th)], D = K.cc(U, c, Or, L, -1); return { U, D, P: [(U[0] + D[0]) / 2, (U[1] + D[1]) / 2] }; };
    const crank = m.body(0, H, 0); m.hitCircle(crank, 2); m.pivot(crank, 0, H, m.ground, { hidden: true, noMount: true }); crank.label = 'crank';
    const pinOf = a => [r * Math.cos(a), H + r * Math.sin(a)];
    let memo = { a: NaN };
    const pose = a => { if (a === memo.a) return memo; const Kp = pinOf(a); let lo = -thMax, hi = thMax;
      for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (dist(linkAt(mid).P, Kp) > Lc) lo = mid; else hi = mid; }
      const th = (lo + hi) / 2; memo = Object.assign({ a, th, K: Kp }, linkAt(th)); return memo; };
    m.drawUnder(R => { const g = R.g, a = crank.body.getAngle(); g.save(); g.translate(0, H); g.rotate(a); R.circle(0, 0, Rf, 'iron', 1.2); R.circle(0, 0, Rf - 3, 'paper', 0.8);
      for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); R.rect(4, -1.2, Rf - 6, 2.4, 'iron', 0.8); g.restore(); } g.restore();
      for (const s of [-1, 1]) R.rect(s > 0 ? L + 1.5 : -L - 6.5, -r - c - 22, 5, H + r + c + 18, 'wood', 1.1);
      R.rect(-L - 12, H - 4, 2 * L + 24, 6, 'wood', 1.1);
      R.rect(-9, -r - c - 34, 18, 12, 'iron', 1.2); R.rect(-12, -r - c - 22, 24, 2.4, 'iron', 1); R.rect(-3, -r - c - 19.6, 6, 2.2, 'iron', 1); });
    m.draw(crank, R => { R.poly([[0, -3.6], [r, -2.2], [r, 2.2], [0, 3.6]], 'iron', 1.1); R.circle(0, 0, 4, 'iron', 1.1); R.circle(0, 0, 1.4, 'paper', 1); R.circle(r, 0, 1.6, 'steel', 1); });
    crank.z = 1;
    m.drawOver(R => { const q = pose(crank.body.getAngle());
      R.rect(q.P[0] - 1, -r - c - 19, 2, q.P[1] + r + c + 19, 'steel', 1);   // the piston rod, from its gland
      bar(R, Ol, q.U, 2.4, 'steel'); bar(R, Or, q.D, 2.4, 'steel'); bar(R, q.U, q.D, 2.6, 'iron');
      bar(R, q.P, q.K, 2.6, 'steel');
      R.circle(q.P[0], q.P[1], 1.4, 'paper', 1); R.circle(q.K[0], q.K[1], 1.4, 'paper', 1);
      R.pinAt(Ol[0], Ol[1]); R.pinAt(Or[0], Or[1]);
      R.text('A', Ol[0] + L * 0.45, Ol[1] + 4.5, { size: 11 }); R.text('A', Or[0] - L * 0.45, Or[1] - 5, { size: 11 }); });
    m.drive(crank, 1.1);
    // ---- what must hold
    const at = () => pose(crank.body.getAngle());
    m.touch('the connecting rod keeps its length, crank pin to piston-rod top', () => dist(at().P, at().K) - Lc, 1e-6);
    m.touch('the radius rods and the vibrating piece keep their lengths', () => Math.abs(dist(at().U, Ol) - L) + Math.abs(dist(at().D, Or) - L) + Math.abs(dist(at().U, at().D) - c), 1e-9);
    const top = pose(PI / 2).P[1], bot = pose(-PI / 2).P[1]; memo = { a: NaN };
    m.touch('the stroke is twice the crank (top at the top centre, bottom at the bottom centre)', () => Math.abs(top - bot - 2 * r) / (2 * r), 2e-3);
    m.touch('the piston-rod top keeps within 1.5% of the stroke of its straight line', () => at().P[0], 0.03 * r);
    m.rel('the piston rises while the crank pin rises', () => crank.body.getAngle(), () => at().P[1], r, 0.35, () => Math.abs(K.wrap(crank.body.getAngle())) < 0.5);
    m.setView(-Rf - 4, -r - c - 36, Rf + 4, H + Rf + 3);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(crank) * 180 / PI },
      outputs: [{ label: 'Piston-rod top', kind: 'path', unit: 'mm', x: () => at().P[0], y: () => at().P[1], origin: [0, 0], originLabel: 'x, y in mm from the mid-stroke position', line: true },
        { label: 'Piston (height)', unit: 'mm', fn: () => at().P[1], reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['In the engine the piston drives the crank: the force block for the piston’s height takes the thrust on the piston rod and gives the torque on the crank, the steam taken as pushing on both strokes (double-acting).', 'Equal radius rods: the middle of the vibrating piece is the point that goes straight. Its path is a long figure eight; only the middle of it is used, so the crank must be well shorter than the rods.']
    };
  };
  S[343].params = [
    { key: 'L', label: 'Radius rods A, A', min: 15, max: 45, step: 0.5, value: 30, unit: 'mm' },
    { key: 'c', label: 'Vibrating piece', min: 8, max: 30, step: 0.5, value: 16, unit: 'mm' },
    { key: 'r', label: 'Crank radius', min: 4, max: 18, step: 0.5, value: 12, unit: 'mm' },
    { key: 'Lc', label: 'Connecting rod', min: 30, max: 90, step: 1, value: 52, unit: 'mm' }
  ];
  // how far the middle of the piece is carried off the line within the stroke (r up or down: the linkage is the same both ways)
  const offLine = ({ L, c, r }) => { let x = 0; for (let i = 0; i <= 300; i++) { const th = Math.asin(Math.min(0.95, (r * 1.2 + 2) / L)) * i / 300, U = [-L + L * Math.cos(th), c / 2 + L * Math.sin(th)], D = K.cc(U, c, [L, -c / 2], L, -1); x = Math.max(x, Math.abs(U[0] + D[0]) / 2); if ((U[1] + D[1]) / 2 > r) break; } return x; };
  S[343].feasible = p => p.r > 0.5 * p.L || offLine(p) > 0.0298 * p.r ? 'The crank is too long for the radius rods: the piston-rod top would be carried well off its line, onto the bends of the figure-eight curve.' : p.Lc < 2.5 * p.r ? 'The connecting rod is too short for the crank.' : null;
  S[343].note = 'Brown draws the crank nearly as long as the radius rods, which would carry the piston-rod top well off the line; here the crank is 0.4 of the radius rods, where the middle of the piece keeps within a fraction of a per cent of the stroke.';
})();
