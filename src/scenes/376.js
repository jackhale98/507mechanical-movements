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
    const tdir = [Math.sin(th), -Math.cos(th)], ndir = [-Math.cos(th), -Math.sin(th)], F0 = [O[0] + R * Math.cos(th), O[1] + R * Math.sin(th)];
    const loc = (f, h) => [F0[0] + f * tdir[0] + h * ndir[0], F0[1] + f * tdir[1] + h * ndir[1]];
    const l1 = 6.6 * sc, l2 = 6.6 * sc, hipH = 12 * sc, Lb = 9 * sc;
    const legs = [{ f: -6.5 * sc, ph: 0, near: true }, { f: 7 * sc, ph: 0.25, near: true }, { f: -6.5 * sc, ph: 0.5, near: false }, { f: 7 * sc, ph: 0.75, near: false }];
    const foot = (t, L) => { const thh = th - L.f / R, D = stride / 2 / R, u = mod(t / Ts + L.ph, 1);
      if (u < duty) { const a = thh - D + Om * Ts * u; return { p: [O[0] + R * Math.cos(a), O[1] + R * Math.sin(a)], a, down: true }; }
      const w = (u - duty) / (1 - duty), a = thh + D - 2 * D * (w - Math.sin(TAU * w) / TAU), lift = 1.8 * sc * Math.sin(PI * w), r = R - lift; return { p: [O[0] + r * Math.cos(a), O[1] + r * Math.sin(a)], a, down: false }; };
    const wheel = m.kin(O[0], O[1], 0, 1); wheel.label = 'tread-wheel';
    m.draw(wheel, Rn => { const g = Rn.g;
      g.beginPath(); g.arc(0, 0, R + 3, 0, TAU); g.moveTo(R, 0); g.arc(0, 0, R, 0, TAU, true); Rn.fillStroke('wood', 1.2);
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; Rn.circle((R + 1.5) * Math.cos(a), (R + 1.5) * Math.sin(a), 0.45, 'ink', 0.3); }
      g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
      for (const rot of [0.4, 0.4 + PI / 2]) { g.save(); g.rotate(rot); for (const d of [-R * 0.42, 0, R * 0.42]) Rn.rect(-R - 2, d - 1.3, 2 * R + 4, 2.6, 'wood', 0.9); g.restore(); }
      g.restore(); Rn.circle(0, 0, 4, 'iron', 1.1); Rn.circle(0, 0, 1.4, 'paper', 1); });
    m.script(wheel, t => ({ x: O[0], y: O[1], a: Om * t }));
    m.addPin(wheel, m.ground, O[0], O[1]);
    const leg = (Rn, L, t, col) => { const hip = loc(L.f, hipH), ft = foot(t, L), kn = K.cc(hip, l1, ft.p, l2, L.f > 0 ? 1 : -1);
      Rn.line(hip[0], hip[1], kn[0], kn[1], 2.6, col); Rn.line(kn[0], kn[1], ft.p[0], ft.p[1], 2, col); Rn.circle(ft.p[0], ft.p[1], 0.8, col, 0.4); };
    m.drawOver(Rn => {
      const t = m.phase();
      for (const L of legs) if (!L.near) leg(Rn, L, t, 'iron');
      // the body, neck, head and tail, in the horse's own frame (forward, up)
      const P = q => q.map(([f, h]) => loc(f * sc, h * sc));
      const body = []; for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; body.push([9 * Math.cos(a), 14 + 3.6 * Math.sin(a)]); }
      Rn.polyline(P([[-8.6, 15.5], [-11, 12], [-11.8, 7]]), 'ink', 1.6);
      Rn.poly(P(body), 'paper', 1.2);
      Rn.poly(P([[5.2, 17.2], [11.6, 21.4], [14, 20.2], [9.4, 12.4]]), 'paper', 1.1);
      Rn.poly(P([[11.6, 21.4], [12.6, 22.4], [19, 18], [18.4, 16.6], [14.8, 18.2], [14, 20.2]]), 'paper', 1.1);
      Rn.poly(P([[12, 22], [12.2, 23.8], [13, 22.2]]), 'paper', 0.8); const eye = loc(14 * sc, 20.6 * sc); Rn.circle(eye[0], eye[1], 0.35 * sc, 'ink', 0.3);
      for (const L of legs) if (L.near) leg(Rn, L, t, 'ink');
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
      notes: ['Power = W × (lever arm) × wheel speed; the lever arm is about R sin(slope). The horse must keep climbing a slope of the same angle.'] };
    m.setView(-R - 8, -R - 8, R + 8, R + 8);
  };
  S[376].params = [
    { key: 'R', label: 'Wheel radius (to the floor)', min: 24, max: 40, step: 1, value: 30, unit: 'mm' },
    { key: 'up', label: 'Horse’s place up the side (from the bottom)', min: 10, max: 45, step: 1, value: 32, unit: '°' }
  ];
})();
