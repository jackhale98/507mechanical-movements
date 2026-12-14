/* No. 322: parallel ruler of two right-angled triangles sliding on their common hypotenuse. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown 322: "made by cutting a quadrangle through the diagonal, forming two right-angled triangles, A and B. It is used by sliding the
     hypotenuse of one triangle upon that of the other." His figure: the rectangle with its diagonal from lower left to upper right, a knob
     on each half (A on the upper-left triangle, B on the lower-right one).
     Here B is held still and A slides along the diagonal, to and fro; every edge of A keeps its direction, so its top and left edges
     move parallel to themselves (a line ruled along A's top edge is parallel to the first). */
  S[322] = m => {
    const { w, h, s } = m.params, dx = w / Math.hypot(w, h), dy = h / Math.hypot(w, h);
    m.baseSpeed = 0.8;
    const off = t => s * Math.sin(t);                             // A's slide along the diagonal
    const B = m.kin(0, 0, 0, 1); B.label = 'triangle B (held)';
    m.draw(B, R => { R.poly([[0, 0], [w, 0], [w, h]], 'wood', 1.2); R.circle(w * 0.68, h * 0.28, Math.min(w, h) * 0.07, 'paper', 1.1); R.text('B', w * 0.68 + 0.5, h * 0.28 + Math.min(w, h) * 0.12, { size: 12 }); });
    const A = m.kin(0, 0, 0, 2); A.label = 'triangle A';
    m.draw(A, R => { R.poly([[0, 0], [w, h], [0, h]], 'wood', 1.2); R.circle(w * 0.2, h * 0.75, Math.min(w, h) * 0.07, 'paper', 1.1); R.text('A', w * 0.2 + Math.min(w, h) * 0.1, h * 0.75, { size: 12 }); });
    m.script(A, t => ({ x: off(t) * dx, y: off(t) * dy, a: 0 }));
    // the lines ruled along A's top edge at the two ends of the slide, and the trace of its corner
    m.drawUnder(R => { for (const k of [-1, 1]) { const y = h + k * s * dy; R.g.save(); R.g.setLineDash([R.lw(4), R.lw(3)]); R.line(-s * dx - 4, y, w + s * dx + 4, y, 0.8, 'accent'); R.g.restore(); } });
    m.trail(A, 0, h, { max: 300 });
    const pA = () => { const q = A.body.getPosition(); return [q.x, q.y]; };
    m.touch('A keeps its direction (no turning)', () => A.body.getAngle(), 1e-9);
    m.touch('A’s hypotenuse lies on B’s (its corner stays on the diagonal)', () => { const [x, y] = pA(); return x * dy - y * dx; }, 1e-9);
    m.touch('A’s top edge moves up h/w as far as it moves along (positions)', () => pA()[1] - pA()[0] * h / w, 1e-9);
    m.analysis = { force: false /* no force block: a parallel ruler, moved by hand, carries no load */,
      input: { label: 'Slide along the diagonal', unit: 'mm', fn: mm => off(mm.phase()) },
      outputs: [{ label: 'Shift of A’s top edge (square to it)', unit: 'mm', fn: () => pA()[1] }, { label: 'Shift along the edge', unit: 'mm', fn: () => pA()[0] }],
      keys: ['travel', 'ratio']
    };
    m.setView(-s * dx - 6, -s * dy - 6, w + s * dx + 6, h + s * dy + 6);
  };
  S[322].params = [
    { key: 'w', label: 'Width of the rectangle', min: 20, max: 80, step: 1, value: 56, unit: 'mm' },
    { key: 'h', label: 'Height of the rectangle', min: 10, max: 60, step: 1, value: 37, unit: 'mm' },
    { key: 's', label: 'Slide each way along the diagonal', min: 2, max: 25, step: 0.5, value: 12, unit: 'mm' }
  ];
})();
