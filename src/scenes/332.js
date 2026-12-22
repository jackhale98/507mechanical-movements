/* No. 332: parallel motion of a side-lever marine engine: radius bar F C, cross-head E, parallel bar E D, on the side lever about A. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown's figure: the side lever turns about A (low on the left); from its end a side rod rises to the cross-head E on the
     piston rod; from a point of the lever nearer A a second rod rises to D, and the parallel bar E D joins their tops, making a
     parallelogram with the lever; the radius bar F C, from a fixed centre F beyond the cylinder, holds the rod at C.
     How it works: the lever and the radius bar, pointing opposite ways, are the two arms of a Watt linkage whose coupler is the
     rod from the lever to C, and the parallelogram is a pantograph about A that copies the straight-going point of that rod
     onto E, enlarged in the ratio (A to the side rod) : (A to the rod). So C is placed where the two conditions agree:
     the point of the rod at height h·a/b must be the one that divides its lower part inversely as the arms. */
  S[332] = m => {
    const { a, b, h, L2, amp } = m.params, p = h * a / b, c = p * (a + L2) / L2, F = [a + L2, c], A0 = amp * PI / 180;
    m.baseSpeed = 0.8;
    const phi = t => A0 * Math.sin(t);
    const pose = t => { const f = phi(t), u = [Math.cos(f), Math.sin(f)], Q = [a * u[0], a * u[1]], Ee = [b * u[0], b * u[1]], C = K.cc(Q, c, F, L2, 1);
      const D = [Q[0] + (C[0] - Q[0]) * h / c, Q[1] + (C[1] - Q[1]) * h / c], E = [D[0] + Ee[0] - Q[0], D[1] + Ee[1] - Q[1]], P = [Q[0] + (C[0] - Q[0]) * p / c, Q[1] + (C[1] - Q[1]) * p / c];
      return { Q, Ee, C, D, E, P }; };
    const half = b * Math.sin(A0), yc1 = h - half - 7, yc0 = yc1 - 2 * half - 9, xc = b,   // the cylinder: its cover just under the cross-head’s lowest place, and deep enough for the stroke
      wc = Math.max(14, (L2 + a - b) * 0.9);
    m.drawUnder(R => { R.rect(xc - wc / 2, yc0, wc, yc1 - yc0, 'iron', 1.2); R.rect(xc - wc / 2 + 1.8, yc0 + 1.8, wc - 3.6, yc1 - yc0 - 3.6, 'paper', 0.8);
      R.rect(xc - wc / 2 - 2, yc1, Math.max(xc + wc / 2 + 2, F[0] + 6) - (xc - wc / 2 - 2), 2.6, 'iron', 1.1);   // the cover, on which F’s bracket stands R.rect(xc - 3, yc1 + 2.6, 6, 2.6, 'iron', 1);
      R.poly([[F[0] + 0.5, F[1] + 2], [F[0] + 5, F[1] + 2], [F[0] + 5, Math.min(yc1 + 2.6, F[1] - 4)], [F[0] - 1, Math.min(yc1 + 2.6, F[1] - 4)]], 'iron', 1);
      R.mount(0, -4, 'down'); });
    const lever = m.kin(0, 0, 0, 1); lever.label = 'side lever';
    m.draw(lever, R => { R.poly([[0, 5.5], [b, 3], [b, -3], [0, -5.5]], 'iron', 1.2); R.circle(0, 0, 5.5, 'iron', 1.1); R.circle(0, 0, 3.2, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 3.2, 0, 2 * PI, 20), 0.9); R.circle(b, 0, 3, 'iron', 1); R.circle(b, 0, 1.2, 'paper', 1); R.circle(a, 0, 1, 'paper', 0.9); });
    m.script(lever, t => ({ x: 0, y: 0, a: phi(t) }));
    m.drawOver(R => { const q = pose(m.phase());
      const yp = q.E[1] - (h - (yc0 + yc1) / 2), wp = wc - 4; R.rect(q.E[0] - 1, yp, 2, q.E[1] - yp, 'steel', 1); R.rect(b - wp / 2, yp - 1.5, wp, 3, 'brass', 0.9);   // the piston rod and the piston inside the cylinder
      bar(R, q.Q, q.D, 1.8, 'steel'); bar(R, q.Ee, q.E, 2, 'steel'); bar(R, q.D, q.E, 1.8, 'steel'); bar(R, F, q.C, 1.8, 'steel');
      R.rect(q.E[0] - 2.4, q.E[1] - 2.6, 4.8, 7, 'brass', 1); R.circle(q.E[0], q.E[1], 1.2, 'paper', 1);
      R.pinAt(F[0], F[1]);
      R.text('A', -7.5, -3, { size: 11 }); R.text('C', q.C[0] - 3.4, q.C[1], { size: 11 }); R.text('D', q.D[0] - 3.4, q.D[1], { size: 11 }); R.text('E', q.E[0] + 4.2, q.E[1] + 2, { size: 11 }); R.text('F', F[0] + 3, F[1] + 3, { size: 11 }); });
    // ---- what must hold
    const at = () => pose(m.phase());
    m.touch('the rods, the parallel bar and the radius bar keep their lengths', () => { const q = at(); return Math.abs(dist(q.Q, q.D) - h) + Math.abs(dist(q.Ee, q.E) - h) + Math.abs(dist(q.D, q.E) - (b - a)) + Math.abs(dist(q.C, F) - L2); }, 1e-9);
    m.touch('A, the straight-going point of the rod and E stay in one line (the pantograph)', () => { const q = at(); return q.P[0] * q.E[1] - q.P[1] * q.E[0]; }, 1e-9);
    m.rel('E rises b/a times as much as the straight-going point of the rod', () => at().P[1], () => at().E[1], b / a, 1e-6, () => Math.cos(m.phase()) > 0.1);
    const stroke = 2 * b * Math.sin(A0);
    m.touch('the cross-head E keeps within 1% of the stroke of its straight line, all the stroke at the proportions first shown, the middle two-thirds of it at any other', () => Math.abs(Math.sin(m.phase())) < 0.67 || S[332].params.every(d => m.params[d.key] === d.value) ? at().E[0] - b : 0, 0.01 * stroke);
    m.measure('Cross-head off the line', () => K.num(at().E[0] - b, 3) + ' mm');
    m.setView(-12, -Math.max(b * Math.sin(A0), 8) - 6, F[0] + 9, h + b * Math.sin(A0) + 8);
    m.analysis = {
      input: { label: 'Side lever', unit: '°', fn: () => phi(m.phase()) * 180 / PI },
      outputs: [{ label: 'Cross-head E', kind: 'path', unit: 'mm', x: () => at().E[0], y: () => at().E[1], origin: [b, h], originLabel: 'x, y in mm from E at mid-stroke', line: true },
        { label: 'Cross-head E (height)', unit: 'mm', fn: () => at().E[1], reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel'],
      notes: ['In the engine the piston drives the side lever (and through it the crank): the force block for the cross-head’s height takes the thrust on the piston rod and gives the torque on the side lever about A, the steam taken as pushing on both strokes (double-acting). The equivalent arm is close to A E × cos(lever’s angle).', 'C is put where the rod’s straight-going point (height h·a/b) divides the rod below C inversely as the lever arm a and the radius bar: that fixes C at ' + c.toFixed(1) + ' up the rod.']
    };
  };
  S[332].params = [
    { key: 'a', label: 'Side lever, A to the rod D', min: 15, max: 40, step: 0.5, value: 32, unit: 'mm' },
    { key: 'b', label: 'Side lever, A to the side rod', min: 52, max: 90, step: 0.5, value: 63, unit: 'mm' },
    { key: 'h', label: 'Rods, lever to parallel bar', min: 40, max: 100, step: 1, value: 72, unit: 'mm' },
    { key: 'L2', label: 'Radius bar F C', min: 36, max: 80, step: 0.5, value: 53, unit: 'mm' },
    { key: 'amp', label: 'Swing of the side lever each way', min: 4, max: 20, step: 1, value: 12, unit: '°' }
  ];
  S[332].feasible = p => p.a >= p.b - 8 ? 'The rod D must be well inside the side rod on the lever.' : (p.h * p.a / p.b) * (p.a + p.L2) / p.L2 > p.h - 3 ? 'C would have to be above D: lengthen the radius bar or the rods.' : null;
})();
