/* No. 408: centrolinead: a blade with two legs set at fixed angles to it at a joint; slid against two pins, its edge always lies on a line through one distant point. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the blade to the right of the joint, the two legs reaching back to the left, the pins close by the joint, and a
     small diagram of the setting. Principle: the joint J stays on the circle through the pins A, B and the vanishing point V,
     because the legs' backs (against the pins) keep a constant angle AJB; the blade's edge keeps a constant angle to a leg, so
     its line (produced back through J) always passes through the fixed point V of that circle. Here V lies to the left beyond
     the pins (Brown's diagram: the lines converge on the far side of the circle); it is shown so the convergence can be seen,
     though in use it lies off the board. The instrument is slid up and down against the pins, ruling lines as it goes. */
  S[408] = m => {
    const { h, Xv, Lb } = m.params, A = [0, h], B = [0, -h], V = [-Xv, 0], xc = (Xv * Xv - h * h) / (2 * Xv), Rc = Xv - xc, Cc = [-xc, 0];
    const phM = Math.asin(0.55 * h / Rc), ph = t => phM * Math.sin(t), J = t => [Cc[0] + Rc * Math.cos(ph(t)), Rc * Math.sin(ph(t))];
    const bladeAng = t => { const j = J(t); return Math.atan2(j[1] - V[1], j[0] - V[0]); };
    const j0 = J(0), legA = Math.atan2(A[1] - j0[1], A[0] - j0[0]), legB = Math.atan2(B[1] - j0[1], B[0] - j0[0]);   // the legs' set angles (to the blade, which is along +x at the start)
    m.baseSpeed = 0.5;
    const ins = m.kin(j0[0], j0[1], 0, 2); ins.label = 'centrolinead';
    const Ll = h * 2.1, w = 2.6;
    m.draw(ins, R => { R.poly([[0, 0], [Lb, 0], [Lb, -w], [0, -w]], 'wood', 1.1);
      for (const [la, s] of [[legA, 1], [legB, -1]]) { const d = [Math.cos(la), Math.sin(la)], n = [d[1] * s, -d[0] * s];   // the leg\u2019s back on the line from J; its body on the outer side, the pins inside the angle
        R.poly([[0, 0], [d[0] * Ll, d[1] * Ll], [d[0] * Ll + n[0] * w, d[1] * Ll + n[1] * w], [n[0] * w, n[1] * w]], 'wood', 1.1); }
      R.circle(0, 0, 3, 'brass', 1); R.circle(0, 0, 0.8, 'paper', 0.8); });
    m.script(ins, t => { const j = J(t); return { x: j[0], y: j[1], a: bladeAng(t) }; });
    const ruled = []; for (let i = 0; i <= 6; i++) ruled.push(-phM * 0.95 + 1.9 * phM * i / 6);
    m.drawUnder(R => { R.g.save(); R.g.setLineDash([R.lw(2), R.lw(3)]); R.polyline(K.arcPts(Cc[0], Cc[1], Rc, -PI, PI, 120), 'faint', 0.7);
      for (const p of ruled) { const j = [Cc[0] + Rc * Math.cos(p), Rc * Math.sin(p)], a = Math.atan2(j[1], j[0] + Xv); R.line(V[0], V[1], j[0], j[1], 0.5, 'faint'); } R.g.restore();
      for (const p of ruled) { const j = [Cc[0] + Rc * Math.cos(p), Rc * Math.sin(p)], a = Math.atan2(j[1], j[0] + Xv); R.line(j[0] + 4 * Math.cos(a), j[1] + 4 * Math.sin(a), j[0] + (Lb - 2) * Math.cos(a), j[1] + (Lb - 2) * Math.sin(a), 0.8, 'accent'); }
      R.circle(V[0], V[1], 0.9, 'ink', 0.6); R.text('V', V[0], V[1] + 3.5, { size: 10 }); });
    m.drawOver(R => { for (const q of [A, B]) R.circle(q[0], q[1], 1.1, 'steel', 1); R.text('pins', -3, h + 3, { size: 9 }); R.text('V lies off the board in use', V[0] + 1, -h * 1.3, { size: 9, align: 'left' }); });
    // ---- what must hold, from the instrument's actual pose
    const lineOff = (la, q) => { const b = ins.body, p = b.getPosition(), a = b.getAngle() + la; return (q[0] - p.x) * Math.sin(a) - (q[1] - p.y) * Math.cos(a); };
    m.touch('the blade’s edge, produced, passes through V', () => lineOff(0, V), 1e-9);
    m.touch('the upper leg’s back bears on its pin', () => lineOff(legA, A), 1e-9);
    m.touch('the lower leg’s back bears on its pin', () => lineOff(legB, B), 1e-9);
    m.measure('Legs set at', () => (legA * 180 / PI).toFixed(1) + '° and ' + (-legB * 180 / PI).toFixed(1) + '° to the blade');
    m.setView(V[0] - 6, -h * 2.2, Lb + 8, h * 2.2);
    m.analysis = {
      force: false, // no force block: a drawing instrument: the blade carries no load
      input: { label: 'Joint, round the circle', unit: '°', fn: mm => ph(mm.phase()) * 180 / PI }, cycle: TAU,
      outputs: [{ label: 'Blade’s direction', unit: '°', fn: mm => bladeAng(mm.phase()) * 180 / PI }, { label: 'Joint', kind: 'path', unit: 'mm', x: mm => J(mm.phase())[0], y: mm => J(mm.phase())[1], origin: [0, 0], originLabel: 'x, y in mm from midway between the pins' }],
      keys: ['travel'],
      notes: ['To set it: draw the circle through the two pins and the point the lines are to meet in, put the joint on the circle and lay the blade to the point, then fix the legs against the pins. The legs need not make equal angles with the blade.']
    };
  };
  S[408].params = [
    { key: 'h', label: 'Half the distance between the pins', min: 6, max: 16, step: 0.5, value: 11, unit: 'mm' },
    { key: 'Xv', label: 'Distance to the vanishing point', min: 30, max: 90, step: 1, value: 46, unit: 'mm' },
    { key: 'Lb', label: 'Blade length', min: 40, max: 90, step: 1, value: 64, unit: 'mm' }
  ];
  S[408].feasible = p => p.Xv < 2.2 * p.h ? 'The vanishing point is too near the pins.' : null;
})();
