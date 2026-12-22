/* No. 376: tread-wheel horse-power: a horse walking up the inside of a large wheel turns it by its weight. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp } = K;
  /* Brown's figure: the wheel face on, a lattice of bars across it, and the horse inside on the lower left, walking up the side.
     The horse stays where it is in space; its weight, standing off to the side of the axle, turns the wheel (here anticlockwise:
     the floor under it runs down toward the bottom) as fast as it walks. The moment is W times the horizontal distance of its
     centre of gravity from the axle; the further up the side it stands, the more it gives (and the harder it must climb).
     Each hoof, while down, moves with the floor (no slip); lifted, it is carried forward to set down again: a four-beat walk. */
  S[376] = m => {
    const { R, up } = m.params, O = [0, 0], th = (270 - up) * PI / 180, Om = 0.22, v = Om * R, sc = R / 30, stride = 9 * sc, duty = 0.62, Ts = stride / (duty * v);
    m.baseSpeed = 1;
    const tdir = [Math.sin(th), -Math.cos(th)], F0 = [O[0] + R * Math.cos(th), O[1] + R * Math.sin(th)];
    // the horse's own frame: forward (f) up the slope but its body tilted a little less than the floor, up (h) square to that, so that
    // it stands as a horse does on a hill, legs near upright; origin on the floor under the middle of its body
    const A = PI - 0.75 * up * PI / 180, fw = [Math.cos(A), Math.sin(A)], uw = [fw[1], -fw[0]];
    const loc = (f, h) => [F0[0] + f * fw[0] + h * uw[0], F0[1] + f * fw[1] + h * uw[1]];
    const hipH = 12.5 * sc;
    const legs = [{ f: -6.2 * sc, ph: 0, near: true }, { f: 6.8 * sc, ph: 0.25, near: true }, { f: -6.2 * sc, ph: 0.5, near: false }, { f: 6.8 * sc, ph: 0.75, near: false }];
    for (const L of legs) { const hp = loc(L.f, hipH), b = hp[0] * uw[0] + hp[1] * uw[1], sd = b + Math.sqrt(b * b + R * R - hp[0] * hp[0] - hp[1] * hp[1]);   // the floor straight below the hip
      L.st = Math.atan2(hp[1] - sd * uw[1], hp[0] - sd * uw[0]); }
    const foot = (t, L) => { const thh = L.st, D = stride / 2 / R, u = mod(t / Ts + L.ph, 1);
      if (u < duty) { const a = thh - D + Om * Ts * u; return { p: [O[0] + R * Math.cos(a), O[1] + R * Math.sin(a)], a, down: true }; }
      const w = (u - duty) / (1 - duty), a = thh + D - 2 * D * (w - Math.sin(TAU * w) / TAU), lift = 1.8 * sc * Math.sin(PI * w), r = R - lift; return { p: [O[0] + r * Math.cos(a), O[1] + r * Math.sin(a)], a, down: false }; };
    // each leg is made just long enough (with a little to spare) for its farthest reach in the stride
    let reach = 0; for (const L of legs) for (let i = 0; i < 200; i++) { const hp = loc(L.f, hipH), q = foot(i / 200 * Ts, L).p; reach = Math.max(reach, Math.hypot(q[0] - hp[0], q[1] - hp[1])); }
    const l1 = reach * 0.515, l2 = reach * 0.515;
    const wheel = m.kin(O[0], O[1], 0, 1); wheel.label = 'tread-wheel';
    m.draw(wheel, Rn => { const g = Rn.g;
      g.beginPath(); g.arc(0, 0, R + 3, 0, TAU); g.moveTo(R, 0); g.arc(0, 0, R, 0, TAU, true); Rn.fillStroke('wood', 1.2);
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; Rn.circle((R + 1.5) * Math.cos(a), (R + 1.5) * Math.sin(a), 0.45, 'ink', 0.3); }
      g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
      for (const rot of [0.4, 0.4 + PI / 2]) { g.save(); g.rotate(rot); for (const d of [-R * 0.42, 0, R * 0.42]) Rn.rect(-R - 2, d - 1.3, 2 * R + 4, 2.6, 'wood', 0.9); g.restore(); }
      g.restore(); Rn.circle(0, 0, 4, 'iron', 1.1); Rn.circle(0, 0, 1.4, 'paper', 1); });
    m.script(wheel, t => ({ x: O[0], y: O[1], a: Om * t }));
    m.addPin(wheel, m.ground, O[0], O[1]);
    // ---- the horse, drawn as an engraver would: a smooth outline with a little hatching, tapering legs, mane and tail.
    const spline = (pts, n = 6) => { const o = [], N = pts.length;   // closed Catmull-Rom curve through the points
      for (let i = 0; i < N; i++) { const p0 = pts[(i + N - 1) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
        for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u;
          o.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u3))); } }
      return o; };
    const horse = spline([[5, 19.2], [0, 18.3], [-6, 18.9], [-9, 17.7], [-10.1, 14.8], [-9.3, 11.9], [-5.6, 11.0], [0, 10.6], [5, 11.0], [8.4, 12.0], [9.7, 14.0],
      [10.4, 16.4], [11.4, 18.6], [12.8, 19.2], [15.0, 17.7], [16.9, 17.8], [17.3, 19.1], [16.1, 21.0], [12.9, 24.4], [12.1, 25.4], [11.8, 26.8], [11.2, 25.4], [10.6, 25.0], [8.6, 22.6]]);
    const tail = spline([[-9.2, 17.6], [-11.4, 16.6], [-12.3, 13.0], [-12.0, 9.4], [-12.8, 7.2], [-11.0, 8.6], [-10.6, 12.0], [-9.8, 15.2]]);
    const hatch = [[[-9.0, 12.6], [-7.4, 11.2]], [[-9.3, 14.0], [-6.4, 11.2]], [[-9.0, 15.5], [-5.2, 11.0]], [[-1.5, 10.8], [1.6, 11.6]], [[1.4, 10.8], [4.2, 11.5]],
      [[9.5, 14.6], [8.0, 12.9]], [[10.4, 16.6], [8.9, 14.4]], [[13.6, 21.4], [14.8, 20.0]]];
    const mane = [[[10.8, 25.2], [9.4, 25.4]], [[10.0, 24.3], [8.4, 24.3]], [[9.1, 23.3], [7.4, 23.1]], [[8.1, 22.2], [6.4, 21.8]], [[7.0, 21.0], [5.4, 20.4]]];
    const leg = (Rn, L, t, fill) => { const hip = loc(L.f, hipH), ft = foot(t, L), kn = K.cc(hip, l1, ft.p, l2, L.f > 0 ? 1 : -1);
      const fet = [kn[0] + (ft.p[0] - kn[0]) * 0.8, kn[1] + (ft.p[1] - kn[1]) * 0.8];
      const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
      const n1 = nrm(hip, kn), n2 = nrm(kn, fet), nk = [(n1[0] + n2[0]) / 2, (n1[1] + n2[1]) / 2], w = [(L.f > 0 ? 1.7 : 2.1) * sc, 0.62 * sc, 0.42 * sc];
      const side = sg => [[hip[0] + sg * n1[0] * w[0], hip[1] + sg * n1[1] * w[0]], [kn[0] + sg * nk[0] * w[1], kn[1] + sg * nk[1] * w[1]], [fet[0] + sg * n2[0] * w[2], fet[1] + sg * n2[1] * w[2]]];
      Rn.poly(side(1).concat(side(-1).reverse()), fill, 0.85);
      // the pastern and hoof, set on the floor (toe up the slope, the way the horse faces)
      const tg = [Math.sin(ft.a), -Math.cos(ft.a)], upF = [-Math.cos(ft.a), -Math.sin(ft.a)], fl = (x, y) => [ft.p[0] + (tg[0] * x + upF[0] * y) * sc, ft.p[1] + (tg[1] * x + upF[1] * y) * sc];
      Rn.poly([fet, fl(0.4, 1.2), fl(-0.5, 1.2)], fill, 0.7);
      Rn.poly([fl(-0.65, 1.25), fl(0.45, 1.25), fl(1.05, 0), fl(-0.75, 0)], 'ink', 0.5); };
    m.drawOver(Rn => {
      const t = m.phase(), P = q => q.map(([f, h]) => loc(f * sc, h * sc)), ln = (a, b, w, c) => { const q = P([a, b]); Rn.line(q[0][0], q[0][1], q[1][0], q[1][1], w, c); };
      for (const L of legs) if (!L.near) leg(Rn, L, t, 'steel');
      Rn.poly(P(tail), 'iron', 0.9); for (const k of [0.35, 0.7]) ln([-9.6 - 1.6 * k, 16.4 - k], [-11.6 - 0.4 * k, 9.4 - 1.2 * k], 0.5, 'paper');
      for (const L of legs) if (L.near) leg(Rn, L, t, 'paper');
      Rn.poly(P(horse), 'paper', 1.2);
      for (const [a, b] of hatch) ln(a, b, 0.55, 'hatch');
      for (const [a, b] of mane) ln(a, b, 0.9, 'ink');
      const eye = loc(12.7 * sc, 23.4 * sc); Rn.circle(eye[0], eye[1], 0.3 * sc, 'ink', 0.3);
      const nos = loc(16.6 * sc, 18.8 * sc); Rn.circle(nos[0], nos[1], 0.2 * sc, 'ink', 0.3);
      Rn.arrowArc(O[0], O[1], R + 6, PI * 1.18, PI * 1.38);
    });
    // ---- what must hold
    for (const [i, L] of legs.entries()) m.touch('hoof ' + (i + 1) + ', while down, is on the floor and goes with it (no slip)', mm => { const t = mm.phase(), a = foot(t, L); if (!a.down || !foot(t + 0.01, L).down) return 0;
      const b = foot(t + 0.01, L); return Math.abs(Math.hypot(a.p[0], a.p[1]) - R) + Math.abs((b.a - a.a) / 0.01 - Om) * R; }, 1e-6);
    for (const [i, L] of legs.entries()) m.touch('leg ' + (i + 1) + ' reaches its hoof', mm => { const hip = loc(L.f, hipH), p = foot(mm.phase(), L).p; return Math.max(0, Math.hypot(p[0] - hip[0], p[1] - hip[1]) - l1 - l2); }, 1e-9);
    m.rel('the wheel turns anticlockwise, steadily, at the horse’s walking speed ÷ R', mm => mm.phase(), wheel, Om, 1e-9);
    const cg = loc(0, hipH + 1.6 * sc), arm = Math.abs(cg[0] - O[0]);
    m.measure('Moment of the horse’s weight', () => 'W × ' + arm.toFixed(1) + ' mm (its offset from the axle)');
    m.analysis = { input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: TAU / Om,
      outputs: [{ label: 'Wheel', unit: '°', fn: () => wheel.body.getAngle() * 180 / PI }], keys: ['travel'],
      extra: [{ label: 'Lever arm of the horse’s weight', unit: 'mm', reduce: 'value', fn: () => arm }, { label: 'Slope the horse climbs', unit: '°', reduce: 'value', fn: () => up }],
      notes: ['Power = W × (lever arm) × wheel speed; the lever arm is how far the horse’s centre of gravity stands to the side of the axle: R sin(slope), ' + (R * Math.sin(up * PI / 180)).toFixed(1) + ' mm, at its feet, less ' + (R * Math.sin(up * PI / 180) - arm).toFixed(1) + ' because its body is above them, nearer the middle. The horse must keep climbing a slope of the same angle.'] };
    m.setView(-R - 8, -R - 8, R + 8, R + 8);
  };
  S[376].params = [
    { key: 'R', label: 'Wheel radius (to the floor)', min: 24, max: 40, step: 1, value: 30, unit: 'mm' },
    { key: 'up', label: 'Horse’s place up the side (from the bottom)', min: 10, max: 45, step: 1, value: 32, unit: '°' }
  ];
})();
