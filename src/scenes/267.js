/* No. 267: one-way friction pulley. Turning one way the rim wedges the pivoted arms and carries the shaft round; turning the other way it slides past them. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's face view: the rim, and inside it a four-cornered boss fast on the shaft carrying four curved arms on pins, each held
     out against the rim by a small spring. Each arm reaches from its pin to the rim at a point a little clockwise of the pin, so it
     stands at a small angle (gamma) to the rim's radius there. When the rim turns anticlockwise (against Brown's arrow) its rubbing
     drags the arms' ends toward the radius through their pins, where they would have to reach farther than the rim allows: they
     wedge, and the boss and shaft go round with the rim. When the rim turns clockwise (with the arrow) it drags the ends the other
     way, they give a little on their springs and slide, and the shaft stands. The wedge holds if tan gamma is less than the friction
     coefficient. The arms keep the same angle on the boss either way (they touch the rim's inner circle). */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), Rr = 26, rimT = 3, rp = P.rp, ga = P.gamma * PI / 180, mu = o.mu ?? 0.2, n = 4, T = o.period ?? 10, w = o.w ?? 1.1, ct = 1.2;
    const Rc = Rr - ct;                                                         // the arm-end's centre circle (its rounded end touches the rim)
    // triangle O, pin, end centre: |O pin| = rp, |O end| = Rc, angle at the end = gamma; the end lies dA clockwise of the pin
    const angP = PI - Math.asin(Math.min(1, Rc * Math.sin(ga) / rp)), dA = PI - angP - ga, La = rp * Math.sin(dA) / Math.sin(ga);
    const rho = t => (w * T / TAU) * (1 - Math.cos(TAU * t / T));                 // the rim: anticlockwise for half the period, then back
    const sig = t => { const c = Math.floor(t / T), u = t - c * T, half = w * T / PI; return c * half + (u < T / 2 ? rho(u) : half); };   // the shaft: with the rim while it goes anticlockwise
    const arm = k => { const a = k * TAU / n + PI / 4, Pn = [rp * Math.cos(a), rp * Math.sin(a)], E = [Rc * Math.cos(a - dA), Rc * Math.sin(a - dA)]; return { Pn, E }; };
    m.baseSpeed = 1;
    const rim = m.kin(0, 0, 0, 1); rim.label = 'rim';
    m.draw(rim, R => { const g = R.g; g.beginPath(); g.arc(0, 0, Rr + rimT, 0, TAU); g.arc(0, 0, Rr, 0, TAU, true); R.fillStroke('iron', 1.2); R.circle(0, 0, Rr + rimT - 1, null, 0.5);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; R.line((Rr + 0.6) * Math.cos(a), (Rr + 0.6) * Math.sin(a), (Rr + rimT - 1.2) * Math.cos(a), (Rr + rimT - 1.2) * Math.sin(a), 0.8); } });
    m.script(rim, t => ({ x: 0, y: 0, a: rho(t) }));
    const boss = m.kin(0, 0, 0, 2); boss.label = 'boss and shaft';
    const lobe = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, r = rp * 0.92 + rp * 0.36 * Math.pow(Math.abs(Math.cos(2 * (a - PI / 4))), 6); lobe.push([r * Math.cos(a), r * Math.sin(a)]); }
    m.draw(boss, R => { const g = R.g;
      for (let k = 0; k < n; k++) { const { Pn, E } = arm(k), mid = [(Pn[0] + E[0]) / 2, (Pn[1] + E[1]) / 2], L = Math.hypot(E[0] - Pn[0], E[1] - Pn[1]), nx = -(E[1] - Pn[1]) / L, ny = (E[0] - Pn[0]) / L;
        const bulge = 0.28 * L, out = Math.sign(nx * mid[0] + ny * mid[1]) || 1, C = [mid[0] + out * nx * bulge, mid[1] + out * ny * bulge];   // a crescent bowed outward
        const curve = (off) => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, a1 = (1 - u) * (1 - u), b1 = 2 * u * (1 - u), c1 = u * u, x = a1 * Pn[0] + b1 * C[0] + c1 * E[0], y = a1 * Pn[1] + b1 * C[1] + c1 * E[1], k2 = 4 * u * (1 - u); pts.push([x + out * nx * off * k2, y + out * ny * off * k2]); } return pts; };
        const pts = curve(1.4).concat(curve(-0.4).reverse()); R.poly(pts, 'steel', 1); R.circle(E[0], E[1], ct, 'steel', 1); R.circle(Pn[0], Pn[1], 0.8, 'paper', 1);
        const sp = [Pn[0] * 1.55 - ny * 1.2, Pn[1] * 1.55 + nx * 1.2]; R.rect(sp[0] - 0.9, sp[1] - 0.6, 1.8, 1.2, 'iron', 0.8); }   // the little springs
      R.poly(lobe, 'iron', 1.2); for (let k = 0; k < n; k++) { const { Pn } = arm(k); R.circle(Pn[0], Pn[1], 0.9, 'paper', 1); }
      R.circle(0, 0, 4, 'steel', 1.1); R.circle(0, 0, 3.2, null, 0.7); R.line(0.6, 0, 3, 0, 1.4); });
    m.script(boss, t => ({ x: 0, y: 0, a: sig(t) }));
    m.drawOver(R => { const t = m.phase(), u = mod(t, T), cw = u >= T / 2;
      R.arrowArc(0, 0, Rr + rimT + 2.4, cw ? 1.2 : 0.4, cw ? 0.4 : 1.2);
      R.text(cw ? 'rim clockwise (with Brown’s arrow): the arms slide, the shaft stands' : 'rim anticlockwise: the arms wedge, the shaft goes round', 0, -Rr - rimT - 4.5, { size: 10 }); });
    // checks
    m.touch('each arm’s end bears on the rim', mm => { const a = boss.body.getAngle(); let e = 0; for (let k = 0; k < n; k++) { const { E } = arm(k); e = Math.max(e, Math.abs(Math.hypot(E[0], E[1]) + ct - Rr)); } return e; }, 1e-9);
    m.touch('the arms’ pins lie on the boss, an arm’s length from their ends', () => { const { Pn, E } = arm(0); return Math.abs(Math.hypot(Pn[0], Pn[1]) - rp) + Math.abs(Math.hypot(E[0] - Pn[0], E[1] - Pn[1]) - La); }, 1e-9);
    m.touch('the wedge holds: tan gamma below the friction coefficient', () => Math.max(0, Math.tan(ga) - mu), 1e-9);
    m.rel('rim anticlockwise: the shaft goes round with it', rim, boss, 1, 1e-6, mm => { const u = mod(mm.phase(), T); return u > 0.05 && u < T / 2 - 0.05; });
    m.rel('rim clockwise: the shaft stands', rim, boss, 0, 1e-6, mm => { const u = mod(mm.phase(), T); return u > T / 2 + 0.05 && u < T - 0.05; });
    m.analysis = { cycle: T, input: { label: 'Rim', unit: '°', fn: () => rim.body.getAngle() * 180 / PI }, outputs: [{ label: 'Shaft', unit: '°', fn: mm => sig(mm.phase()) * 180 / PI }], keys: ['ratio', 'dwell'],
      extra: [{ label: 'Wedge angle of the arms', unit: '°', reduce: 'value', fn: () => ga * 180 / PI, warn: v => Math.tan(v * PI / 180) > 0.15 ? 'With so steep an arm the wedge may slip under load (needs a friction coefficient above ' + Math.tan(v * PI / 180).toFixed(2) + ').' : null }] };
    m.setView(...(o.view || [-Rr - rimT - 4, -Rr - rimT - 8, Rr + rimT + 4, Rr + rimT + 4]));
  };
  S[267] = fn();
  S[267].params = [
    { key: 'rp', label: 'Pins on the boss, radius', min: 5, max: 12, step: 0.25, value: 7, unit: 'mm' },
    { key: 'gamma', label: 'Wedge angle of the arms (to the radius)', min: 4, max: 11, step: 0.25, value: 8.5, unit: '°' }
  ];
  S[267].feasible = p => 26 - 1.2 > 0 && (25 - 1.2) * Math.sin(p.gamma * Math.PI / 180) / p.rp > 1 ? 'The pins are too near the centre for arms at that angle.' : null;
  S[267].note = 'Brown’s figure also shows straight spokes, which would cross the arms; the rim is drawn here without them (it runs on its own hub on the shaft, not shown).';
})();
