/* No. 333: a parallel motion "used only in particular cases": a floating beam carried by a radius bar and a rocking link, with a Watt linkage hung beneath it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown gives no description. His figure, read as drawn: the beam has no fixed centre; its middle C is held by a radius bar
     from a fixed centre on the left, and its right end E by a link from a fixed centre below; from C hangs a rod, whose lower
     end is held by a diagonal bar from that same lower centre; a rod hangs from the beam's left end A. The radius bar, the
     hanging rod and the diagonal bar are a Watt linkage (arms pointing opposite ways), so the middle of the hanging rod (the
     eye Brown draws there) goes nearly straight: that is where the piston rod is jointed. The beam, carried by the radius bar
     and the link, rocks and swings its far end A through a long curve.
     Brown's lengths are kept for the radius bar, the hanging rod and the beam; the diagonal bar is made equal to the radius bar
     (as the eye at the middle requires) and lies level at mid-stroke, the link standing upright under E. */
  S[333] = m => {
    const { R0, V, Lk, amp } = m.params, G1 = [-R0, 0], J0 = [0, -V], G2 = [R0, -V], E0 = [R0, -V + Lk], bE = dist([0, 0], E0), aC = 48.6, A0 = amp * PI / 180;
    m.baseSpeed = 0.8;
    const pose = t => { const al = A0 * Math.sin(t), C = [G1[0] + R0 * Math.cos(al), G1[1] + R0 * Math.sin(al)];
      const J = K.cc(C, V, G2, R0, -1), E = K.cc(C, bE, G2, Lk, 1), A = [C[0] + (C[0] - E[0]) * aC / bE, C[1] + (C[1] - E[1]) * aC / bE];
      return { al, C, J, E, A, M: [(C[0] + J[0]) / 2, (C[1] + J[1]) / 2] }; };
    const p0 = pose(0);
    if (dist(p0.J, J0) > 1e-6 || dist(p0.E, E0) > 1e-6) throw new Error('333: wrong assembly');
    const beam = m.kin(0, 0, 0, 2); beam.label = 'beam';
    const ux = E0[0] / bE;
    m.draw(beam, R => { R.poly([[-aC - 3, 2.6], [0, 6], [bE + 3, 2.6], [bE + 3, -2.6], [0, -4.5], [-aC - 3, -2.6]], 'iron', 1.2);
      R.circle(0, 0, 5.2, 'iron', 1); R.circle(0, 0, 3.6, null, 0.8); for (const x of [-aC, 0, bE]) R.circle(x, 0, 1.2, 'paper', 1); });
    m.script(beam, t => { const q = pose(t); return { x: q.C[0], y: q.C[1], a: Math.atan2(q.E[1] - q.C[1], q.E[0] - q.C[0]) }; });
    m.drawUnder(R => { for (const g of [G1, G2]) { R.mount(g[0], g[1] - 2.2, 'down'); } R.dash(0, -V - 26, 0, 10, 0.6); });
    m.drawOver(R => { const q = pose(m.phase());
      bar(R, G1, q.C, 2.4, 'steel'); bar(R, G2, q.E, 2.4, 'steel'); bar(R, q.C, q.J, 2.2, 'steel'); bar(R, G2, q.J, 2.2, 'steel');
      R.rect(q.M[0] - 0.8, -V - 22, 1.6, q.M[1] + V + 22, 'steel', 0.9); R.rect(-4.5, -V - 25, 9, 3, 'iron', 1);
      R.circle(q.M[0], q.M[1], 1.5, 'brass', 1); R.circle(q.M[0], q.M[1], 0.6, 'paper', 0.8);
      bar(R, q.A, [q.A[0] - 1, q.A[1] - 11], 2, 'steel');
      R.pinAt(G1[0], G1[1]); R.pinAt(G2[0], G2[1]);
      R.text('piston rod', 2.5, -V - 15, { size: 9.5, align: 'left' }); });
    // ---- what must hold
    const at = () => pose(m.phase());
    m.touch('radius bar, hanging rod, diagonal bar, link and beam keep their lengths', () => { const q = at(); return Math.abs(dist(q.C, G1) - R0) + Math.abs(dist(q.C, q.J) - V) + Math.abs(dist(q.J, G2) - R0) + Math.abs(dist(q.E, G2) - Lk) + Math.abs(dist(q.C, q.E) - bE); }, 1e-9);
    const stroke = 2 * R0 * Math.sin(A0);
    m.touch('the eye in the middle of the hanging rod keeps within 1.5% of the stroke of its straight line, all the stroke at the proportions first shown, the middle two-thirds of it at any other', () => Math.abs(Math.sin(m.phase())) < 0.67 || S[333].params.every(d => m.params[d.key] === d.value) ? at().M[0] : 0, 0.015 * stroke);
    m.rel('the eye rises with the beam’s middle, as fast (equal arms)', () => at().C[1], () => at().M[1], 1, 0.03, () => Math.cos(m.phase()) > 0.3);
    m.measure('Eye off the line', () => K.num(at().M[0], 3) + ' mm');
    m.setView(-aC - 12, -V - 30, R0 + 10, aC * 0.35 + R0 * Math.sin(A0) * 2.2 + 8);
    m.analysis = {
      input: { label: 'Radius bar', unit: '°', fn: () => at().al * 180 / PI },
      outputs: [{ label: 'Eye on the hanging rod (piston rod)', kind: 'path', unit: 'mm', x: () => at().M[0], y: () => at().M[1], origin: [0, -V / 2], originLabel: 'x, y in mm from the eye at mid-stroke', line: true },
        { label: 'End A of the beam', kind: 'path', unit: 'mm', x: () => at().A[0], y: () => at().A[1], origin: p0.A, originLabel: 'x, y in mm from A at mid-stroke' }],
      keys: ['travel']
    };
  };
  S[333].feasible = p => { const G2 = [p.R0, -p.V], bE = Math.hypot(p.R0, p.Lk - p.V), A = p.amp * PI / 180;
    return [-1, 1].every(s => { const C = [-p.R0 + p.R0 * Math.cos(A), s * p.R0 * Math.sin(A)], d = dist(C, G2);
      return d < Math.min(p.V + p.R0, bE + p.Lk) - 0.1 && d > Math.max(Math.abs(p.V - p.R0), Math.abs(bE - p.Lk)) + 0.1; }) ? null : 'The link or the hanging rod cannot follow the beam through that swing: lessen the swing, lengthen the link or shorten the hanging rod.'; };
  S[333].params = [
    { key: 'R0', label: 'Radius bar (and diagonal bar)', min: 25, max: 60, step: 0.5, value: 45.8, unit: 'mm' },
    { key: 'V', label: 'Hanging rod', min: 20, max: 44, step: 0.5, value: 36.7, unit: 'mm' },
    { key: 'Lk', label: 'Link under the beam’s end', min: 17, max: 34, step: 0.5, value: 22, unit: 'mm' },
    { key: 'amp', label: 'Swing of the radius bar each way', min: 4, max: 18, step: 1, value: 14, unit: '°' }
  ];
  S[333].note = 'Brown gives no description. It is read here as a beam carried by a radius bar and a link, with a Watt linkage (radius bar, hanging rod, diagonal bar) under it whose middle eye carries the piston rod; the diagonal bar is made equal to the radius bar, as an eye at the middle needs, and the rod at the beam’s left end is shown as drawn, its use not stated.';
})();
