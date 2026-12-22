/* No. 222: a spur wheel turning on an eccentric centre drives a pinion kept in mesh by a link from the wheel's centre to the pinion's; the pinion, linked also to the centre of the left wheel, turns it with a varying speed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, wrap, cc } = K;

  /* Brown's figure: left, a wheel on a fixed centre; middle, the pinion, held by a link from the left wheel's centre; lower right, an
     ordinary spur wheel turning about a pin set off from its centre (the dotted circle is the space it sweeps). A second link joins the
     eccentric wheel's own centre to the pinion's, so the pinion is always at the right pitching from both wheels while the eccentric wheel's
     centre goes round. Exact: the pinion's centre is where the two link circles cross; each mesh is rolling of pitch circles, so the pinion's
     angle follows from the eccentric wheel's and the second link's direction, and the left wheel's from the pinion's and the first link's
     (the tooth-phase formulas of mech.js mesh(), which keep the teeth interleaved). The eccentric wheel is the driver, turning steadily. */
  const eccentricLink = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), mo = q.module ?? 1.5, zA = q.zA ?? 22, zP = q.zP ?? 16, zC = q.zC ?? 22, rA = mo * zA / 2, rP = mo * zP / 2, rC = mo * zC / 2, e = q.e ?? 7;
    const L1 = rA + rP, L2 = rC + rP, dAE = 0.82 * (L1 + L2), A = [0, 0], E = [dAE * 0.640, -dAE * 0.768]; // E below and to the right of A, as Brown draws it
    const G = ph => [E[0] + e * Math.cos(ph), E[1] + e * Math.sin(ph)]; // the eccentric wheel's centre; its angle is ph
    const Q = ph => cc(A, L1, G(ph), L2, 1); // the pinion's centre: the crossing to the right of the line from the left wheel to the eccentric one
    const l1r = Math.atan2(Q(0)[1] - A[1], Q(0)[0] - A[0]), l2r = (() => { const q = Q(0), g = G(0); return Math.atan2(q[1] - g[1], q[0] - g[0]); })();
    const pose = ph => { const q = Q(ph), g = G(ph);
      const l2 = l2r + wrap(Math.atan2(q[1] - g[1], q[0] - g[0]) - l2r), l1 = l1r + wrap(Math.atan2(q[1] - A[1], q[0] - A[0]) - l1r); // the links swing, never go round
      const thC = ph, thP = l2 + PI - (PI - zC * (l2 - thC)) / zP; // mesh(): eccentric wheel to pinion along l2
      const thA = l1 + PI - (PI - zP * ((l1 + PI) - thP)) / zA; // mesh(): pinion to left wheel along l1 + PI
      return { q, g, l1, l2, thC, thP, thA }; };
    m.baseSpeed = o.speed ?? 0.6;
    const oA = window.MechKit.gearOutline(zA, rA, mo, false), oP = window.MechKit.gearOutline(zP, rP, mo, false), oC = window.MechKit.gearOutline(zC, rC, mo, false);
    const gA = m.kin(A[0], A[1], 0, 1); gA.label = 'left wheel';
    m.draw(gA, R => R.gearBody(oA, rA, mo, 'brass', 'holes', 1.4));
    m.script(gA, ph => ({ x: A[0], y: A[1], a: pose(ph).thA }));
    m.addPin(gA, m.ground, A[0], A[1]);
    const gC = m.kin(0, 0, 0, 1); gC.label = 'eccentric wheel';
    // drawn about its own centre; the fixed pin E it turns on is e from the centre, at local angle PI
    m.draw(gC, R => { R.gearBody(oC, rC, mo, 'brass', 'solid', 1.4); R.circle(-e, 0, 2.2, 'iron', 1); });
    m.script(gC, ph => { const g = G(ph); return { x: g[0], y: g[1], a: ph }; });
    const gP = m.kin(0, 0, 0, 2); gP.label = 'pinion';
    m.draw(gP, R => R.gearBody(oP, rP, mo, 'steel', 'solid', 1.2));
    m.script(gP, ph => { const p = pose(ph); return { x: p.q[0], y: p.q[1], a: p.thP }; });
    const k1 = m.kin(0, 0, 0, 4); k1.label = 'link 1'; m.draw(k1, R => R.link(L1, 2.2, 'iron', [0, L1], null, []));
    m.script(k1, ph => { const p = pose(ph); return { x: A[0], y: A[1], a: p.l1 }; });
    const k2 = m.kin(0, 0, 0, 4); k2.label = 'link 2'; m.draw(k2, R => R.link(L2, 2.2, 'iron', [0, L2], null, []));
    m.script(k2, ph => { const p = pose(ph); return { x: p.g[0], y: p.g[1], a: p.l2 }; });
    m.drawUnder(R => { const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); g.arc(E[0], E[1], rC + e + mo, 0, TAU); g.strokeStyle = R.colors.faint; g.lineWidth = R.lw(0.9); g.stroke(); g.restore(); });
    m.drawOver(R => { R.pinAt(E[0], E[1]); R.pinAt(A[0], A[1]); });
    // checks
    m.touch('pinion at pitching distance from both wheels (the links hold it)', mm => { const p = pose(mm.phase()); return Math.abs(Math.hypot(p.q[0] - A[0], p.q[1] - A[1]) - L1) + Math.abs(Math.hypot(p.q[0] - p.g[0], p.q[1] - p.g[1]) - L2); }, 1e-9);
    const rate = (f, ph) => (f(ph + 1e-4) - f(ph - 1e-4)) / 2e-4;
    m.touch('pitch circles roll on each other (no slip at either mesh)', mm => { const ph = mm.phase(), p = pose(ph);
      const s1 = rC * (rate(x => pose(x).thC, ph) - rate(x => pose(x).l2, ph)) + rP * (rate(x => pose(x).thP, ph) - rate(x => pose(x).l2, ph));
      const s2 = rP * (rate(x => pose(x).thP, ph) - rate(x => pose(x).l1, ph)) + rA * (rate(x => pose(x).thA, ph) - rate(x => pose(x).l1, ph)); return Math.abs(s1) + Math.abs(s2); }, 1e-4);
    m.touch('left wheel goes round the same way as the eccentric wheel, ' + (zC / zA).toFixed(2) + ' turns per turn', mm => { const ph = mm.phase(); return Math.abs(pose(ph + TAU).thA - pose(ph).thA - zC / zA * TAU); }, 1e-6); // with a small wheel far off its centre it may run back a little on the way
    m.measure('Speed of the left wheel / eccentric wheel', () => rate(x => pose(x).thA, m.phase()).toFixed(2));
    m.analysis = {
      input: { label: 'Eccentric wheel', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Left wheel', unit: '°', fn: () => pose(m.phase()).thA * 180 / PI }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Mean turns of the left wheel per turn', unit: '', reduce: 'value', fn: () => zC / zA, digits: 3 }]
    };
    let top = rA; for (let i = 0; i < 72; i++) top = Math.max(top, Q(i / 72 * TAU)[1] + rP);
    m.setView(Math.min(A[0] - rA - 4, E[0] - rC - e - 4), E[1] - rC - e - 4, Math.max(E[0] + rC + e + 4, A[0] + L1 + rP + 4), top + mo + 4);
  };
  S[222] = eccentricLink();
  S[222].params = [
    { key: 'zA', label: 'Teeth, left wheel', min: 12, max: 36, step: 1, value: 22, unit: '' },
    { key: 'zP', label: 'Teeth, pinion', min: 8, max: 30, step: 1, value: 16, unit: '' },
    { key: 'zC', label: 'Teeth, eccentric wheel', min: 12, max: 36, step: 1, value: 22, unit: '' },
    { key: 'e', label: 'Eccentricity (pin to wheel centre)', min: 0, max: 14, step: 0.5, value: 7, unit: 'mm' }
  ];
  S[222].feasible = p => { const mo = 1.5, rA = mo * p.zA / 2, rP = mo * p.zP / 2, rC = mo * p.zC / 2, L1 = rA + rP, L2 = rC + rP, dAE = 0.82 * (L1 + L2);
    if (dAE + p.e >= L1 + L2) return 'At its farthest the eccentric wheel’s centre is out of reach of the two links: the pinion would be pulled out of mesh. Use less eccentricity.';
    if (dAE - p.e < rA + rC + 2 * mo + 1) return 'At its nearest the eccentric wheel would run into the left wheel. Use less eccentricity or a larger pinion.';
    if (p.e > rC - 3) return 'The eccentric pin would lie outside the wheel’s body. Use less eccentricity.';
    return null; };
})();
