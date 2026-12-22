/* No. 336: side-lever marine engine parallel motion: the parallel rods from the side rods' tops are held by short radius arms on a rock-shaft, F. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown's figure: the side lever turns about its shaft low on the left; its end carries the side rod up to the cross-head on the
     piston rod; the parallel rod runs from the cross-head back to the end of a short radius arm on the rock-shaft F, which works
     in fixed bearings above; a second rod (the air-pump side rod) rises from a point of the side lever to the same joint.
     Lever, rods and parallel rod make a parallelogram, a pantograph about the lever's shaft; the lever and the short arm,
     pointing opposite ways, are a Watt linkage whose coupler is the rod from the lever. Its straight-going point must be the
     point of that rod that the pantograph copies onto the cross-head (height h·a/b), which fixes where the rod stands on the
     lever: a² = arm × (b − a). */
  S[336] = m => {
    const { b, h, L2, amp } = m.params, a = (-L2 + Math.sqrt(L2 * L2 + 4 * L2 * b)) / 2, p = h * a / b, c = h, F = [a + L2, h], A0 = amp * PI / 180;
    m.baseSpeed = 0.8;
    const phi = t => A0 * Math.sin(t);
    const pose = t => { const f = phi(t), u = [Math.cos(f), Math.sin(f)], Q = [a * u[0], a * u[1]], Ee = [b * u[0], b * u[1]], C = K.cc(Q, c, F, L2, 1);
      const D = [Q[0] + (C[0] - Q[0]) * h / c, Q[1] + (C[1] - Q[1]) * h / c], E = [D[0] + Ee[0] - Q[0], D[1] + Ee[1] - Q[1]], P = [Q[0] + (C[0] - Q[0]) * p / c, Q[1] + (C[1] - Q[1]) * p / c];
      return { Q, Ee, C, D, E, P }; };
    const half = b * Math.sin(A0), yc1 = h - half - 7, yc0 = yc1 - 2 * half - 9, xc = b,   // the cylinder: its cover just under the cross-head’s lowest place, and deep enough for the stroke
      wc = 2 * (b - a) - 8;
    m.drawUnder(R => { R.rect(xc - wc / 2, yc0, wc, yc1 - yc0, 'iron', 1.2); R.rect(xc - wc / 2 + 1.8, yc0 + 1.8, wc - 3.6, yc1 - yc0 - 3.6, 'paper', 0.8);
      R.rect(xc - wc / 2 - 2, yc1, wc + 4, 2.6, 'iron', 1.1); R.rect(xc - 3, yc1 + 2.6, 6, 2.6, 'iron', 1);
      R.poly([[F[0] - 3.5, F[1]], [F[0] + 3.5, F[1]], [F[0] + 3.5, F[1] + 9], [F[0] - 3.5, F[1] + 9]], 'iron', 1.1); R.ground(F[0] - 8, F[1] + 9, F[0] + 8, F[1] + 9);
      R.mount(0, -4, 'down'); });
    const lever = m.kin(0, 0, 0, 1); lever.label = 'side lever';
    m.draw(lever, R => { R.poly([[0, 5.5], [b, 3], [b, -3], [0, -5.5]], 'iron', 1.2); R.circle(0, 0, 5.5, 'iron', 1.1); R.circle(0, 0, 3.2, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 3.2, 0, 2 * PI, 20), 0.9); R.circle(b, 0, 3, 'iron', 1); R.circle(b, 0, 1.2, 'paper', 1); R.circle(a, 0, 1, 'paper', 0.9); });
    m.script(lever, t => ({ x: 0, y: 0, a: phi(t) }));
    m.drawOver(R => { const q = pose(m.phase());
      const yp = q.E[1] - (h - (yc0 + yc1) / 2), wp = wc - 4; R.rect(q.E[0] - 1, yp, 2, q.E[1] - yp, 'steel', 1); R.rect(b - wp / 2, yp - 1.5, wp, 3, 'brass', 0.9);   // the piston rod and the piston inside the cylinder
      bar(R, q.Q, q.D, 1.8, 'steel'); bar(R, q.Ee, q.E, 2, 'steel'); bar(R, q.D, q.E, 1.8, 'steel'); bar(R, F, q.C, 2.2, 'iron'); R.circle(F[0], F[1], 2.4, 'steel', 1);
      R.rect(q.E[0] - 2.4, q.E[1] - 2.6, 4.8, 7, 'brass', 1); R.circle(q.E[0], q.E[1], 1.2, 'paper', 1);
      R.pinAt(F[0], F[1]);
      R.text('F', F[0] - 5.5, F[1] + 5, { size: 11 }); R.text('cross-head', q.E[0] + 4, q.E[1] + 2, { size: 9.5, align: 'left' }); });
    // ---- what must hold
    const at = () => pose(m.phase());
    m.touch('the rods, the parallel rod and the radius arm keep their lengths', () => { const q = at(); return Math.abs(dist(q.Q, q.D) - h) + Math.abs(dist(q.Ee, q.E) - h) + Math.abs(dist(q.D, q.E) - (b - a)) + Math.abs(dist(q.C, F) - L2); }, 1e-9);
    m.touch('the lever’s shaft, the straight-going point of the rod and the cross-head stay in one line (the pantograph)', () => { const q = at(); return q.P[0] * q.E[1] - q.P[1] * q.E[0]; }, 1e-9);
    m.rel('the cross-head rises b/a times as much as the straight-going point of the rod', () => at().P[1], () => at().E[1], b / a, 1e-6, () => Math.cos(m.phase()) > 0.1);
    const stroke = 2 * b * Math.sin(A0);
    m.touch('the cross-head keeps within 1% of the stroke of its straight line, all the stroke at the proportions first shown, the middle two-thirds of it at any other', () => Math.abs(Math.sin(m.phase())) < 0.67 || S[336].params.every(d => m.params[d.key] === d.value) ? at().E[0] - b : 0, 0.01 * stroke);
    m.measure('Cross-head off the line', () => K.num(at().E[0] - b, 3) + ' mm');
    m.setView(-12, -Math.max(b * Math.sin(A0), 8) - 6, xc + wc / 2 + 20, h + b * Math.sin(A0) + 14);
    m.analysis = {
      input: { label: 'Side lever', unit: '°', fn: () => phi(m.phase()) * 180 / PI },
      outputs: [{ label: 'Cross-head', kind: 'path', unit: 'mm', x: () => at().E[0], y: () => at().E[1], origin: [b, h], originLabel: 'x, y in mm from E at mid-stroke', line: true }],
      keys: ['travel'],
      notes: ['The rod from the lever stands at a = ' + a.toFixed(1) + ' from the shaft, where a² = radius arm × (b − a): then the point the pantograph copies onto the cross-head is the Watt linkage’s straight-going point.']
    };
  };
  S[336].params = [
    { key: 'b', label: 'Side lever, shaft to side rod', min: 40, max: 90, step: 0.5, value: 70, unit: 'mm' },
    { key: 'h', label: 'Rods, lever to parallel rod', min: 40, max: 100, step: 1, value: 72, unit: 'mm' },
    { key: 'L2', label: 'Radius arm on the rock-shaft F', min: 5, max: 30, step: 0.5, value: 10.5, unit: 'mm' },
    { key: 'amp', label: 'Swing of the side lever each way', min: 4, max: 20, step: 1, value: 10, unit: '°' }
  ];
  S[336].note = 'Brown draws the air-pump rod about 0.4 of the way along the side lever; for the short radius arm he shows, the copied point goes straight only with the rod at 0.32 (a² = arm × (b − a)), so it is placed there.';
})();
