/* No. 337: Watt's parallel motion with the radius rod on the far side: a short vibrating rod hangs from the beam's end, the radius rod holds its lower end, and the piston rod is on it between. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  // a beam from its gudgeon (radius w0, at the origin) to its end (radius w1, at (L, 0)): the outline round both ends
  const taper = (L, w0, w1) => { const s = Math.asin((w0 - w1) / L), o = []; for (let i = 0; i <= 16; i++) { const a = PI / 2 + s + i / 16 * (PI - 2 * s); o.push([w0 * Math.cos(a), w0 * Math.sin(a)]); }
    for (let i = 0; i <= 16; i++) { const a = -PI / 2 + s + i / 16 * (PI - 2 * s); o.push([L + w1 * Math.cos(a), w1 * Math.sin(a)]); } return o; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown's figure: the beam (gudgeon to the right) ends at the upper left; a short rod hangs from its end; the radius rod,
     from a fixed centre on the left, holds the rod's lower end; the piston rod is jointed to the short rod. The two ends swing on
     arcs that curve opposite ways (his dotted arcs) and a point of the short rod between them goes nearly straight: Watt's
     linkage. That point divides the short rod inversely as the lengths of the arms (beam : radius rod), measured from the
     beam's end: AP : PB = radius rod : beam. Brown says the centre, which is right only for arms of equal length.
     Shown at mid-stroke with beam and radius rod level and the short rod upright; the beam rocks steadily. */
  S[337] = m => {
    const { Lb, Lr, c, amp } = m.params, AP = c * Lr / (Lb + Lr), Ob = [Lb, AP], Or = [-Lr, AP - c], A0 = amp * PI / 180, half = Lb * Math.sin(A0), yg = AP - c - half - 26;   // yg: top of the gland
   
    m.baseSpeed = 0.9;
    const phi = t => PI - A0 * Math.sin(t);                         // the beam's angle at its gudgeon (pointing left)
    const pose = t => { const f = phi(t), A = [Ob[0] + Lb * Math.cos(f), Ob[1] + Lb * Math.sin(f)], B = K.cc(A, c, Or, Lr, 1);
      return { A, B, P: [A[0] + (B[0] - A[0]) * AP / c, A[1] + (B[1] - A[1]) * AP / c], f }; };
    const beam = m.kin(Ob[0], Ob[1], 0, 1); beam.label = 'beam';
    m.draw(beam, R => { R.poly(taper(Lb, 5.6, 2.6), 'iron', 1.2);
      R.circle(0, 0, 3.6, 'iron', 1); R.circle(0, 0, 1.8, 'paper', 1); R.circle(Lb, 0, 1, 'paper', 0.9); });
    m.script(beam, t => ({ x: Ob[0], y: Ob[1], a: phi(t) }));
    m.drawUnder(R => { R.mount(Ob[0], Ob[1] - 3.6, 'down'); R.pinAt(Or[0], Or[1]);
      const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(3)]);
      R.polyline(K.arcPts(Ob[0], Ob[1], Lb, PI - A0 - 0.15, PI + A0 + 0.15, 30), 'faint', 0.8); R.polyline(K.arcPts(Or[0], Or[1], Lr, -A0 * Lb / Lr - 0.2, A0 * Lb / Lr + 0.2, 30), 'faint', 0.8);
      g.restore(); R.dash(0, yg, 0, AP + 10, 0.7); });
    m.drawOver(R => { const q = pose(m.phase());
      bar(R, Or, q.B, 2.2, 'steel');
      const Lp = half - yg + 6; R.rect(q.P[0] - 0.9, q.P[1] - Lp, 1.8, Lp, 'steel', 1);   // the piston rod, long enough to stay in the gland below at the top of the stroke
      bar(R, q.A, q.B, 2.2, 'steel'); R.circle(q.P[0], q.P[1], 1.1, 'paper', 1);
      R.rect(-5, yg - 3, 10, 3, 'iron', 1.1);
      R.text('beam', Ob[0] - 4, Ob[1] + 9, { size: 10 }); R.text('radius rod', Or[0] + Lr * 0.45, Or[1] + half + 4, { size: 10 }); R.text('piston rod', 3, yg + 5, { size: 10, align: 'left' }); });
    // ---- what must hold
    const at = () => pose(m.phase());
    m.touch('the short rod keeps its length between the beam’s end and the radius rod', () => Math.abs(dist(at().A, at().B) - c) + Math.abs(dist(at().B, Or) - Lr), 1e-9);
    const stroke = 2 * Lb * Math.sin(A0);
    m.touch('the piston-rod point keeps within 1.5% of the stroke of its straight line, all the stroke at the proportions first shown, the middle two-thirds of it at any other', () => Math.abs(Math.sin(m.phase())) < 0.67 || S[337].params.every(d => m.params[d.key] === d.value) ? at().P[0] : 0, 0.015 * stroke);
    m.rel('the piston rod rises as the beam’s end does, and as fast at mid-stroke (mean of the stroke)', () => at().A[1], () => at().P[1], 1, 0.05, () => Math.cos(m.phase()) > 0.3);
    m.touch('the piston rod reaches its gland all the stroke', () => Math.max(0, at().P[1] - (half - yg + 6) - (yg - 3)), 1e-6);
    m.measure('Piston-rod point off the line', () => K.num(at().P[0], 3) + ' mm');
    m.setView(Or[0] - 6, yg - 6, Ob[0] + 8, Ob[1] + Lb * Math.sin(A0) + 8);
    m.analysis = {
      input: { label: 'Beam', unit: '°', fn: () => (phi(m.phase()) - PI) * 180 / PI },
      outputs: [{ label: 'Piston-rod point', kind: 'path', unit: 'mm', x: () => at().P[0], y: () => at().P[1], origin: [0, 0], originLabel: 'x, y in mm from the point’s mid-stroke position', line: true }],
      keys: ['travel'], cycle: 2 * PI,
      notes: ['The point is placed so that AP : PB = radius rod : beam. With beam ' + Lb + ' and radius rod ' + Lr + ' it is ' + (AP / c * 100).toFixed(0) + '% of the way down the short rod.']
    };
  };
  S[337].params = [
    { key: 'Lb', label: 'Beam, gudgeon to end', min: 20, max: 46, step: 1, value: 35, unit: 'mm' },
    { key: 'Lr', label: 'Radius rod', min: 18, max: 50, step: 1, value: 25, unit: 'mm' },
    { key: 'c', label: 'Short vibrating rod', min: 9, max: 30, step: 0.5, value: 15, unit: 'mm' },
    { key: 'amp', label: 'Swing of the beam each way', min: 5, max: 23, step: 1, value: 18, unit: '°' }
  ];
  // does the linkage close all through the swing? (at its ends the radius rod must still reach the short rod)
  const closes = p => { const AP = p.c * p.Lr / (p.Lb + p.Lr); return [-1, 1].every(s => { const f = PI - s * p.amp * PI / 180, A = [p.Lb + p.Lb * Math.cos(f), AP + p.Lb * Math.sin(f)], d = dist(A, [-p.Lr, AP - p.c]); return d < p.Lr + p.c - 0.1 && d > Math.abs(p.Lr - p.c) + 0.1; }); };
  S[337].feasible = p => p.Lb * Math.sin(p.amp * Math.PI / 180) > 0.7 * p.Lr ? 'The radius rod is too short to follow the beam’s end through that swing.' : !closes(p) ? 'The short rod cannot join the beam’s end to the radius rod all through that swing: lessen the swing or lengthen the rod.' : null;
  S[337].note = 'Brown puts the piston rod at the centre of the short rod; that is right only when beam and radius rod are of equal length. Here the point divides the rod inversely as their lengths (beam 35, radius rod 25 as he draws them), which is where the path is straightest.';
})();
