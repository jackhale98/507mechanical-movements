/* No. 325: parallel ruler of two rulers joined by two equal swinging arms (a parallelogram). */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown 325: "two simple rulers, A, B, connected by two pivoted swinging arms, C, C." His figure: A above, B below, the arms sloping
     down to the right. The arms are equal and pivoted at equal spacing on both rulers, so the four pivots are a parallelogram: B keeps
     parallel to A as the arms swing, moving on a circle (it shifts endways as it opens). Here A is held and B swung open and closed. */
  S[325] = m => {
    const { Lr, c, sp, a0, a1 } = m.params, H = 7, x1 = -sp / 2 - 4, x2 = x1 + sp;
    m.baseSpeed = 0.6;
    const ang = t => -(a0 + (a1 - a0) * (0.5 + 0.5 * Math.sin(t))) * PI / 180;     // arm direction (down to the right), from the horizontal
    const off = t => [c * Math.cos(ang(t)), c * Math.sin(ang(t))];
    const A = m.kin(0, 0, 0, 1); A.label = 'ruler A (held)';
    const rul = (R, L) => { R.rect(-Lr / 2, -H / 2, Lr, H, 'wood', 1.2); R.text(L, Lr * 0.15, 0, { size: 11 }); };
    m.draw(A, R => rul(R, 'A'));
    const o0 = off(0), B = m.kin(o0[0] - 6, o0[1], 0, 1); B.label = 'ruler B';
    m.draw(B, R => rul(R, 'B'));
    const bx = -6;                                                                   // B's centre sits 6 to the left of its arm pivots' mid-point
    m.script(B, t => { const o = off(t); return { x: o[0] + bx, y: o[1], a: 0 }; });
    const arms = [x1, x2].map((x, i) => { const b = m.kin(x, 0, 0, 3); b.label = 'arm C'; m.draw(b, R => R.link(c, 2, 'steel', [0, c], null, [])); m.script(b, t => ({ x, y: 0, a: ang(t) })); return b; });
    m.drawOver(R => { const o = off(m.phase()); R.text('C', x1 + o[0] / 2 + 2, o[1] / 2 + 1, { size: 10 }); R.text('C', x2 + o[0] / 2 + 2, o[1] / 2 + 1, { size: 10 }); });
    [x1, x2].forEach((x, i) => m.addPin(arms[i], A, x, 0));
    const tipOf = b => { const p = b.body.getWorldPoint({ x: c, y: 0 }); return [p.x, p.y]; };
    m.touch('the arms’ lower ends sit on B’s pivots (parallelogram closes)', () => { const p = tipOf(arms[0]), q = tipOf(arms[1]), b = B.body.getPosition(); return Math.hypot(p[0] - (x1 + b.x - bx), p[1] - b.y) + Math.hypot(q[0] - (x2 + b.x - bx), q[1] - b.y); }, 1e-9);
    m.touch('B stays parallel to A', () => B.body.getAngle(), 1e-9);
    m.touch('the arms swing together (stay parallel)', () => K.wrap(arms[0].body.getAngle() - arms[1].body.getAngle()), 1e-12);
    m.trail(B, x1 - bx, 0, { max: 300 });
    m.drawOver(R => { const b = B.body.getPosition(); for (const x of [x1, x2]) R.circle(x + b.x - bx, b.y, 0.8, 'paper', 1); });
    m.analysis = { force: false /* no force block: a parallel ruler, moved by hand, carries no load */,
      input: { label: 'Arm angle below the rulers', unit: '°', fn: mm => -ang(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Opening (square to the rulers)', unit: 'mm', fn: () => -B.body.getPosition().y }, { label: 'Endways shift of B', unit: 'mm', fn: () => B.body.getPosition().x - bx }],
      keys: ['travel', 'ratio']
    };
    m.setView(-Lr / 2 - 4, -c - H / 2 - 4, Lr / 2 + c * Math.cos(a0 * PI / 180) - 4, H / 2 + 4);
  };
  S[325].params = [
    { key: 'Lr', label: 'Length of the rulers', min: 40, max: 120, step: 1, value: 78, unit: 'mm' },
    { key: 'c', label: 'Length of the arms C (between pivots)', min: 12, max: 50, step: 0.5, value: 30, unit: 'mm' },
    { key: 'sp', label: 'Spacing of the pivots along a ruler', min: 10, max: 60, step: 0.5, value: 30, unit: 'mm' },
    { key: 'a0', label: 'Arm angle, rulers closest', min: 10, max: 60, step: 1, value: 25, unit: '°' },
    { key: 'a1', label: 'Arm angle, rulers widest', min: 20, max: 85, step: 1, value: 55, unit: '°' }
  ];
  S[325].feasible = p => p.a1 <= p.a0 ? 'The widest setting must be steeper than the closest.' : p.c * Math.sin(p.a0 * PI / 180) < 8 ? 'At the closest setting the rulers would overlap: the arms must hold them at least a ruler’s width apart.' : p.sp + 8 > p.Lr ? 'The pivots must lie on the rulers.' : null;
})();
