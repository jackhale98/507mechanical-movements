/* No. 338: parallel motion with the radius bar above the beam: both arms point the same way, and the straight-going point is on the vibrating rod produced below the beam's end. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  const taper = (L, w0, w1) => { const s = Math.asin((w0 - w1) / L), o = []; for (let i = 0; i <= 16; i++) { const a = PI / 2 + s + i / 16 * (PI - 2 * s); o.push([w0 * Math.cos(a), w0 * Math.sin(a)]); }
    for (let i = 0; i <= 16; i++) { const a = -PI / 2 + s + i / 16 * (PI - 2 * s); o.push([L + w1 * Math.cos(a), w1 * Math.sin(a)]); } return o; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown's figure: the beam's gudgeon on the left, its end at the right; above it a radius bar from a fixed centre, also
     pointing right; a short rod joins the radius bar's end to the beam's end and goes on below it, where the piston rod is
     jointed (the small eye at the bottom). With both arms on the same side their ends' arcs bend the same way, and the point
     that goes nearly straight lies on the rod produced beyond the beam's end, at a distance rod × bar / (beam − bar) below it. */
  S[338] = m => {
    const { a, b, c, amp } = m.params, d = c * b / (a - b), O = [-a, d], Q = [-b, d + c], A0 = amp * PI / 180, half = a * Math.sin(A0), yg = -half - 24;   // yg: top of the gland
   
    m.baseSpeed = 0.9;
    const phi = t => A0 * Math.sin(t);
    const pose = t => { const f = phi(t), A = [O[0] + a * Math.cos(f), O[1] + a * Math.sin(f)], B = K.cc(A, c, Q, b, -1);
      return { A, B, P: [A[0] + (A[0] - B[0]) * d / c, A[1] + (A[1] - B[1]) * d / c] }; };
    const beam = m.kin(O[0], O[1], 0, 1); beam.label = 'beam';
    m.draw(beam, R => { R.poly(taper(a, 5.2, 2.6), 'iron', 1.2); R.circle(0, 0, 4, 'iron', 1); R.circle(0, 0, 2, 'paper', 1); });
    m.script(beam, t => ({ x: O[0], y: O[1], a: phi(t) }));
    m.drawUnder(R => { R.pinAt(Q[0], Q[1]);
      const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(3)]);
      R.polyline(K.arcPts(O[0], O[1], a, -A0 - 0.08, A0 + 0.08, 30), 'faint', 0.8); R.polyline(K.arcPts(Q[0], Q[1], b, -A0 * a / b - 0.15, A0 * a / b + 0.15, 30), 'faint', 0.8);
      g.restore(); R.dash(O[0] - 8, O[1], 8, O[1], 0.7); R.dash(0, yg, 0, d + c + 8, 0.7); });
    m.drawOver(R => { const q = pose(m.phase());
      bar(R, Q, q.B, 2.2, 'steel');
      const Lp = half - yg + 6; R.rect(q.P[0] - 0.9, q.P[1] - Lp, 1.8, Lp, 'steel', 1);   // long enough to stay in the gland at the top of the stroke
      bar(R, q.B, q.P, 2.2, 'steel'); R.circle(q.A[0], q.A[1], 1.8, 'steel', 1); R.circle(q.A[0], q.A[1], 0.8, 'paper', 0.8); R.circle(q.P[0], q.P[1], 1.1, 'paper', 1);
      R.rect(-5, yg - 3, 10, 3, 'iron', 1.1);
      R.text('beam', O[0] + a * 0.4, O[1] - half * 0.4 - 8, { size: 10 }); R.text('radius bar', Q[0] - 2.5, Q[1] + 3, { size: 10, align: 'right' }); R.text('piston rod', 3, yg + 5, { size: 10, align: 'left' }); });
    // ---- what must hold
    const at = () => pose(m.phase());
    m.touch('the rod keeps its length between the radius bar and the beam’s end', () => Math.abs(dist(at().A, at().B) - c) + Math.abs(dist(at().B, Q) - b), 1e-9);
    m.touch('the piston-rod eye stays on the rod produced (B, A, P in line)', () => { const q = at(); return (q.A[0] - q.B[0]) * (q.P[1] - q.B[1]) - (q.A[1] - q.B[1]) * (q.P[0] - q.B[0]); }, 1e-9);
    const stroke = 2 * a * Math.sin(A0);
    m.touch('the piston-rod eye keeps within 1.5% of the stroke of its straight line, all the stroke at the proportions first shown, the middle two-thirds of it at any other', () => Math.abs(Math.sin(m.phase())) < 0.67 || S[338].params.every(d => m.params[d.key] === d.value) ? at().P[0] : 0, 0.015 * stroke);
    m.rel('the piston rod rises with the beam’s end, about as fast', () => at().A[1], () => at().P[1], 1, 0.08, () => Math.cos(m.phase()) > 0.3);
    m.touch('the piston rod reaches its gland all the stroke', () => Math.max(0, at().P[1] - (half - yg + 6) - (yg - 3)), 1e-6);
    m.measure('Piston-rod eye off the line', () => K.num(at().P[0], 3) + ' mm');
    m.setView(O[0] - 8, yg - 6, Math.max(14, Q[0] + b + 10), Math.max(d + c + a * Math.sin(A0) * 1.3, d + a * Math.sin(A0)) + 8);
    m.analysis = {
      input: { label: 'Beam', unit: '°', fn: () => phi(m.phase()) * 180 / PI },
      outputs: [{ label: 'Piston-rod eye', kind: 'path', unit: 'mm', x: () => at().P[0], y: () => at().P[1], origin: [0, 0], originLabel: 'x, y in mm from the eye’s mid-stroke position', line: true }],
      keys: ['travel'],
      notes: ['The eye is ' + d.toFixed(1) + ' below the beam’s end: rod × bar / (beam − bar). The nearer the bar is to the beam in length, the further down the eye must go.']
    };
  };
  S[338].params = [
    { key: 'a', label: 'Beam, gudgeon to end', min: 34, max: 72, step: 1, value: 52, unit: 'mm' },
    { key: 'b', label: 'Radius bar', min: 19, max: 38, step: 1, value: 25, unit: 'mm' },
    { key: 'c', label: 'Rod, radius bar to beam', min: 5, max: 20, step: 0.5, value: 9.5, unit: 'mm' },
    { key: 'amp', label: 'Swing of the beam each way', min: 4, max: 16, step: 1, value: 12, unit: '°' }
  ];
  S[338].feasible = p => p.a * Math.sin(p.amp * Math.PI / 180) > 0.6 * p.b ? 'The radius bar is too short to follow the beam’s end through that swing.' : p.b >= p.a * 0.85 ? 'The radius bar must be well shorter than the beam: as they near equal the straight-going point runs off to a great distance below the beam.' : (p.c * p.b / (p.a - p.b) > 30 ? 'The straight-going point would lie too far below the beam’s end: shorten the rod or the radius bar.' : null);
})();
