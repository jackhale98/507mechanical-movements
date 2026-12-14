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
    // the man's hip; his legs are made just long enough (with a little to spare) to reach the lowest board he stands on
    const H = [R + 2.5, 16.5]; let reach = 0; for (let i = 0; i < 400; i++) for (const ph of [0, 0.5]) { const q = footAt(i / 400 * Tf, ph).p; reach = Math.max(reach, Math.hypot(q[0] - H[0], q[1] - H[1])); }
    const l1 = reach * 0.52, l2 = reach * 0.52;
    const Sh = [H[0] - 1.4, H[1] + 12.4], hand = [R - 4.6, H[1] + 21], Hd = [Sh[0] - 0.5, Sh[1] + 4.1];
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
      Rn.rect(R - 6, hand[1] - 1, 24, 2, 'wood', 1); Rn.rect(R + 15, -R - 6, 2.4, hand[1] - 1 + R + 6, 'wood', 1); });
    // ---- the man, in profile facing the wheel, drawn in the engraving's manner: outlined limbs and jacket, striped trousers, a cap
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
    const limb = (Rn, pts, ws, fill, stripes) => {   // a tapering limb through the joints pts, half-widths ws
      const N = pts.map((q, i) => { const a = nrm(pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]); return a; });
      const side = sg => pts.map((q, i) => [q[0] + sg * N[i][0] * ws[i], q[1] + sg * N[i][1] * ws[i]]);
      Rn.poly(side(1).concat(side(-1).reverse()), fill, 0.9);
      if (stripes) for (const k of [-0.45, 0, 0.45]) for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1];
        Rn.line(a[0] + N[i][0] * ws[i] * k, a[1] + N[i][1] * ws[i] * k, b[0] + N[i + 1][0] * ws[i + 1] * k, b[1] + N[i + 1][1] * ws[i + 1] * k, 0.45, 'hatch'); } };
    const leg = (Rn, f, fill) => { const kn = K.cc(H, l1, f.p, l2, -1), an = [f.p[0] + 0.15, f.p[1] + 1.0];
      limb(Rn, [H, kn, an], [1.8, 1.1, 0.72], fill, true);
      // the boot: heel over the board's edge side, toe toward the wheel
      Rn.poly([[an[0] + 0.75, an[1] + 0.2], [f.p[0] + 0.9, f.p[1]], [f.p[0] - 2.3, f.p[1]], [f.p[0] - 2.4, f.p[1] + 0.5], [an[0] - 1.0, an[1] + 0.4]], 'ink', 0.6); };
    m.drawOver(Rn => { const t = m.phase(), A = footAt(t, 0), B = footAt(t, 0.5);
      leg(Rn, B, 'steel');
      // the far arm, then the jacket, then the near leg and arm
      const el2 = K.cc(Sh, 6.2, [hand[0] + 1.8, hand[1]], 6.2, 1); limb(Rn, [[Sh[0] + 0.3, Sh[1] - 0.2], el2, [hand[0] + 1.8, hand[1]]], [1.15, 0.9, 0.62], 'steel', false);
      Rn.poly([[H[0] - 2.8, H[1] - 2.0], [H[0] + 2.9, H[1] - 2.0], [H[0] + 3.2, H[1] + 5.0], [Sh[0] + 2.7, Sh[1] - 0.7], [Sh[0] + 1.4, Sh[1] + 0.7], [Sh[0] - 1.6, Sh[1] + 0.6],
        [Sh[0] - 2.4, Sh[1] - 1.6], [H[0] - 3.0, H[1] + 6.0]], 'paper', 1.1);
      for (const k of [0, 1, 2]) Rn.line(H[0] + 1.6 - k * 0.2, H[1] + 0.5 + k * 2.6, H[0] + 2.4 - k * 0.15, H[1] + 2.2 + k * 2.6, 0.5, 'hatch');
      Rn.line(H[0] - 2.9, H[1] - 0.5, H[0] + 3.0, H[1] - 0.5, 0.6, 'ink');   // the jacket's hem line / belt
      leg(Rn, A, 'paper');
      // the head: neck, head, ear, cap with its peak toward the wheel
      Rn.poly([[Sh[0] - 0.8, Sh[1] + 0.2], [Sh[0] + 0.8, Sh[1] + 0.2], [Hd[0] + 0.7, Hd[1] - 1.4], [Hd[0] - 0.8, Hd[1] - 1.6]], 'paper', 0.8);
      Rn.circle(Hd[0], Hd[1], 2.3, 'paper', 1.0); Rn.circle(Hd[0] + 0.35, Hd[1] - 0.1, 0.4, null, 0.5);
      Rn.poly([[Hd[0] - 2.35, Hd[1] + 0.45], [Hd[0] - 1.95, Hd[1] + 1.85], [Hd[0] - 0.35, Hd[1] + 2.75], [Hd[0] + 1.6, Hd[1] + 2.3], [Hd[0] + 2.4, Hd[1] + 0.6]], 'iron', 0.9);
      Rn.poly([[Hd[0] - 2.35, Hd[1] + 0.45], [Hd[0] - 3.7, Hd[1] + 0.2], [Hd[0] - 3.6, Hd[1] + 0.65], [Hd[0] - 2.0, Hd[1] + 1.1]], 'ink', 0.5);
      const el = K.cc(Sh, 6.2, hand, 6.2, 1); limb(Rn, [[Sh[0] - 0.4, Sh[1] - 0.2], el, hand], [1.2, 0.95, 0.68], 'paper', false);
      Rn.circle(hand[0], hand[1] + 0.1, 0.8, 'paper', 0.8);
      Rn.arrowArc(0, 0, R + 3, PI * 0.85, PI * 0.65);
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
    m.setView(-R - 8, -R - 8, R + 22, Math.max(R + 8, hand[1] + 3));
  };
  S[377].params = [
    { key: 'R', label: 'Wheel radius (to the board edges)', min: 22, max: 30, step: 0.5, value: 26, unit: 'mm' },
    { key: 'n', label: 'Number of tread-boards', min: 12, max: 24, step: 1, value: 16, unit: '' }
  ];
  S[377].feasible = p => Math.round(p.n) < 14 ? 'The boards are too far apart for a man’s step.' : null;
  S[377].note = 'Shown in end view (Brown draws the wheel’s end and its length together); the spur wheel and pinion that take the power to the mill are added.';
})();
