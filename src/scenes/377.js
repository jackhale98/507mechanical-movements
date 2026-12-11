/* No. 377: the tread-mill: a wheel with tread-boards round its circumference, turned by the weight of men stepping on the boards. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp } = K;
  /* Brown's figure: the end of the long tread-wheel, its boards standing out round it like steps, on its bearing; a man on the boards
     at the side, holding a rail, stepping up. Here the end view is shown (the boards seen end on), with a spur wheel on the axle
     driving a pinion (to the mill). The man stays where he is; his weight on the boards out at the side turns the wheel (clockwise:
     the boards under him go down), and he must step up one board for each that goes down. Each foot stays on its board while the
     board goes down two spaces, then is lifted to the board now at the top. */
  S[377] = m => {
    const { R } = m.params, n = Math.round(m.params.n), Rc = R - 5, dl = TAU / n, Om = 0.16, Z = 48, z = 12, mG = 0.5, rG = mG * Z / 2, rp = mG * z / 2, pa = PI * 1.2;
    const Pp = [rG * 0 + (rG + rp) * Math.cos(pa), (rG + rp) * Math.sin(pa)];
    m.baseSpeed = 1;
    const Phi = t => -Om * t;
    const sw = 0.32, Tf = 2 * dl / Om, bTop = dl, rf = R - 1.8;
    const boardPt = (b, r) => [r * Math.cos(b) - 0.8 * Math.sin(b), r * Math.sin(b) + 0.8 * Math.cos(b)];   // on the board's upper face
    const footAt = (t, ph) => { const u = mod(t / Tf + ph, 1);
      if (u < 1 - sw) { const b = bTop - 2 * dl * u; return { p: boardPt(b, rf), b, down: true }; }
      const w = (u - (1 - sw)) / sw;
      const q0 = boardPt(bTop - 2 * dl * (1 - sw), rf), q1 = boardPt(bTop - 2 * dl * u + 2 * dl, rf), s = w * w * (3 - 2 * w);
      return { p: [q0[0] + (q1[0] - q0[0]) * s + 3.2 * Math.sin(PI * w), q0[1] + (q1[1] - q0[1]) * s + 1.5 * Math.sin(PI * w)], down: false }; };
    const H = [R + 1, 11], l1 = 8, l2 = 8;
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'tread-wheel';
    m.draw(wheel, Rn => { Rn.circle(0, 0, Rc, 'wood', 1.2); Rn.circle(0, 0, Rc - 2, null, 0.6);
      for (let k = 0; k < n; k++) { const g = Rn.g; g.save(); g.rotate(k * dl); Rn.rect(Rc - 0.5, -0.8, R - Rc + 0.5, 1.6, 'wood', 1); Rn.rect(Rc - 0.5, -0.8, 1.2, -2.2, 'wood', 0.8); g.restore(); }
      for (let k = 0; k < 6; k++) { const a = k * PI / 3; Rn.line(4 * Math.cos(a), 4 * Math.sin(a), (Rc - 2) * Math.cos(a), (Rc - 2) * Math.sin(a), 1.4); }
      Rn.circle(0, 0, 4, 'iron', 1); });
    m.script(wheel, t => ({ x: 0, y: 0, a: Phi(t) }));
    const gear = m.kin(0, 0, 0, 3); gear.label = 'spur wheel'; const og = window.MechKit.gearOutline(Z, rG, mG, false);
    m.draw(gear, Rn => Rn.gearBody(og, rG, mG, 'iron', 'holes', 1.2));
    m.script(gear, t => ({ x: 0, y: 0, a: Phi(t) }));
    m.addPin(gear, m.ground, 0, 0);
    const pin = m.kin(Pp[0], Pp[1], 0, 3); pin.label = 'pinion (to the mill)'; const op = window.MechKit.gearOutline(z, rp, mG, false);
    m.draw(pin, Rn => Rn.gearBody(op, rp, mG, 'steel', 'solid', 0.6));
    const pinA = t => pa + PI - (PI - Z * (pa - Phi(t))) / z;
    m.script(pin, t => ({ x: Pp[0], y: Pp[1], a: pinA(t) }));
    m.addPin(pin, m.ground, Pp[0], Pp[1]);
    m.drawUnder(Rn => { Rn.ground(-R - 8, -R - 6, R + 22, -R - 6); Rn.poly([[-8, -R - 6], [-2, -1], [2, -1], [8, -R - 6]], 'wood', 1.1);
      Rn.rect(R - 6, R + 5, 24, 2, 'wood', 1); Rn.rect(R + 15, -R - 6, 2.4, 2 * R + 8, 'wood', 1); });
    const leg = (Rn, f, col) => { const kn = K.cc(H, l1, f.p, l2, -1); Rn.line(H[0], H[1], kn[0], kn[1], 2.4, col); Rn.line(kn[0], kn[1], f.p[0], f.p[1], 2, col); Rn.line(f.p[0], f.p[1], f.p[0] - 2, f.p[1] + 0.3, 1.8, col); };
    m.drawOver(Rn => { const t = m.phase(), A = footAt(t, 0), B = footAt(t, 0.5);
      leg(Rn, B, 'iron');
      const Sh = [H[0] + 0.5, H[1] + 12]; Rn.line(H[0], H[1], Sh[0], Sh[1], 3.4); Rn.circle(Sh[0] - 0.4, Sh[1] + 3.2, 2.2, 'paper', 1.1);
      const hand = [R - 1.5, R + 5.5], el = K.cc(Sh, 5.6, hand, 5.6, -1); Rn.line(Sh[0], Sh[1] - 0.5, el[0], el[1], 1.8); Rn.line(el[0], el[1], hand[0], hand[1], 1.8);
      leg(Rn, A, 'ink');
      Rn.arrowArc(0, 0, R + 3, PI * 0.35, PI * 0.15);
    });
    // ---- what must hold
    m.rel('the pinion turns Z/z as fast as the wheel, the other way', wheel, pin, -Z / z, 1e-9);
    for (const [i, ph] of [[1, 0], [2, 0.5]]) m.touch('foot ' + i + ', while down, stands on a board and goes down with it', mm => { const t = mm.phase(), f = footAt(t, ph); if (!f.down) return 0;
      const k = Math.round((f.b - Phi(t)) / dl), bw = k * dl + Phi(t); return Math.abs(K.wrap(bw - f.b)) * R; }, 1e-6);
    for (const [i, ph] of [[1, 0], [2, 0.5]]) m.touch('leg ' + i + ' reaches its foot', mm => Math.max(0, Math.hypot(footAt(mm.phase(), ph).p[0] - H[0], footAt(mm.phase(), ph).p[1] - H[1]) - l1 - l2), 1e-9);
    m.touch('the spur wheel and pinion are at the sum of their pitch radii', () => Math.hypot(Pp[0], Pp[1]) - rG - rp, 1e-9);
    m.measure('Climb', () => 'one board (' + (dl * rf).toFixed(1) + ' mm of rise) each ' + (dl / Om).toFixed(1) + ' s');
    m.analysis = { input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: TAU / Om,
      outputs: [{ label: 'Tread-wheel (clockwise)', unit: '°', fn: mm => -Phi(mm.phase()) * 180 / PI }, { label: 'Pinion', unit: '°', fn: () => pin.body.getAngle() * 180 / PI }],
      keys: ['ratio'], extra: [{ label: 'Lever arm of the man’s weight', unit: 'mm', reduce: 'value', fn: () => H[0] }],
      notes: ['The man does work at the rate W × (his height gained per second) = W × R × wheel speed, as if climbing a stair that never ends.'] };
    m.setView(-R - 8, -R - 8, R + 22, R + 8);
  };
  S[377].params = [
    { key: 'R', label: 'Wheel radius (to the board edges)', min: 22, max: 30, step: 0.5, value: 26, unit: 'mm' },
    { key: 'n', label: 'Number of tread-boards', min: 12, max: 24, step: 1, value: 16, unit: '' }
  ];
  S[377].feasible = p => Math.round(p.n) < 14 ? 'The boards are too far apart for a man’s step.' : null;
  S[377].note = 'Shown in end view (Brown draws the wheel’s end and its length together); the spur wheel and pinion that take the power to the mill are added.';
})();
