/* No. 200: two speeds on one shaft from one driver: a wide bevel-wheel on an inclined shaft gears with two equal bevel-wheels, one on the upright shaft and one on a sleeve round it, at different radii of its face. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;

  /* Brown's figure (an elevation): an upright shaft carrying two equal bevel-wheels, the upper one on a sleeve, the lower one fast on the
     shaft; at the right a wide-faced bevel-wheel on a shaft that slopes down to the right, seen edge-on as the "C" shape, gearing with the
     upper wheel along its top edge and with the lower wheel along its bottom edge.
     For bevels to roll, the axes of each pair must meet at the apex of their pitch cones: the sloping shaft, produced, meets the upright one
     at O, and both wheels' pitch circles lie on cones from O. The upper wheel stands nearer O than the lower one, so the driver's single
     pitch cone (half-angle delta) touches it at a smaller distance from O, i.e. at a smaller radius of the driver: the upper wheel turns
     slower than the lower. Contact lines lie along the cones' common elements, and pure rolling there fixes each speed
     (w_wheel (a_wheel x u) = w_driver (a_driver x u) for the element u). Rotations of all three are shown by tooth lines on the near side.
     The two wheels turn opposite ways. Kinematic: angles are fixed multiples of the driver's. */
  const twoSpeeds = (o = {}) => m => {
    const R = o.R ?? 19, Hu = o.Hu ?? 12, Hl = o.Hl ?? 21, zW = o.z ?? 40;
    const au = Math.atan2(Hu, R), al = Math.atan2(Hl, R), beta = (au - al) / 2, delta = (au + al) / 2; // driver axis slope and half-angle
    const dA = [Math.cos(beta), Math.sin(beta)], uU = [Math.cos(au), Math.sin(au)], uL = [Math.cos(al), -Math.sin(al)];
    const Lu = Math.hypot(R, Hu), Ll = Math.hypot(R, Hl), face = o.face ?? 7;
    const cz = (a, b) => a[0] * b[1] - a[1] * b[0];
    const kU = cz(dA, uU) / cz([0, 1], uU), kL = cz(dA, uL) / cz([0, -1], uL);      // wheel turn per driver turn (right-handed about each axis)
    const rU = Lu * Math.sin(delta), rL = Ll * Math.sin(delta);                       // driver's pitch radius at each contact
    m.baseSpeed = o.speed ?? 0.9;
    const O = [0, 0];
    m.drawOver(R2 => { const ph = m.phase(), g = R2.g;
      // upright shaft (through both), the sleeve above carrying the upper wheel, the sloping shaft
      R2.rect(-1.3, -Hl - 22, 2.6, Hu + Hl + 42, 'steel', 1.1); R2.rect(-2.6, Hu - 1, 5.2, 21, 'steel', 1.1);
      const sx = O[0] + dA[0] * (Ll * Math.cos(delta) + 12), sy = O[1] + dA[1] * (Ll * Math.cos(delta) + 12), s0 = [dA[0] * Lu * Math.cos(delta) * 0.55, dA[1] * Lu * Math.cos(delta) * 0.55];
      // lower wheel (apex O, axis down), web to the shaft
      g.save(); K.bevelElev(R2, [0, -1], PI / 2 - al, Ll - face, Ll, zW, kL * ph, 'brass'); g.restore();
      R2.rect(-R * 0.62, -Hl - 2.2, R * 1.24, 2.2, 'brass', 1); R2.rect(-3.6, -Hl - 4.5, 7.2, 4.5, 'brass', 1);
      // the driver: one wide pitch cone about the sloping axis, from inside the upper contact out past the lower one
      g.save(); g.translate(0, 0); K.bevelElev(R2, dA, delta, Lu - face, Ll + 1.5, 52, ph, 'steel'); g.restore();
      g.save(); const ang = Math.atan2(dA[1], dA[0]); g.translate(s0[0], s0[1]); g.rotate(ang); R2.rect(0, -1.3, Math.hypot(sx - s0[0], sy - s0[1]), 2.6, 'steel', 1.1); g.restore();
      // upper wheel (apex O, axis up), web to the sleeve
      K.bevelElev(R2, [0, 1], PI / 2 - au, Lu - face, Lu, zW, kU * ph, 'brass');
      R2.rect(-R * 0.62, Hu, R * 1.24, 2.2, 'brass', 1); R2.rect(-3.6, Hu, 7.2, 4.5, 'brass', 1);
      R2.dash(0, 0, sx, sy, 0.7); R2.dash(-6, 0, 6, 0, 0.6);
      R2.text('O', -3.5, -2.5, { size: 11 }); R2.text('sleeve: ' + Math.abs(kU).toFixed(2) + ' turn', -R - 18, Hu + 9, { size: 11, align: 'left' }); R2.text('shaft: ' + Math.abs(kL).toFixed(2) + ' turn', -R - 18, -Hl - 4, { size: 11, align: 'left' }); });
    m.drawUnder(R2 => { R2.rect(-4, Hu + 20, 8, 3, 'iron', 1); R2.rect(-4, -Hl - 25, 8, 3, 'iron', 1); });
    // bodies carrying the angles, so the checker reads real parts (not drawn: the drawing above is from the same phase)
    const up = m.kin(0, Hu, 0, 0); up.label = 'upper wheel (sleeve)'; m.script(up, ph => ({ x: 0, y: Hu, a: kU * ph }));
    const lo = m.kin(0, -Hl, 0, 0); lo.label = 'lower wheel (shaft)'; m.script(lo, ph => ({ x: 0, y: -Hl, a: -kL * ph })); // both wheels' angles taken about the upright pointing up
    const dr = m.kin(0, 0, 0, 0); dr.label = 'driver'; m.script(dr, ph => ({ x: 0, y: 0, a: ph }));

    // checks
    m.touch('one pitch cone of the driver passes through both wheels\' pitch circles (its axis bisects the two contact elements)', () => {
      const a1 = Math.acos(dA[0] * uU[0] + dA[1] * uU[1]), a2 = Math.acos(dA[0] * uL[0] + dA[1] * uL[1]); return Math.abs(a1 - delta) + Math.abs(a2 - delta); }, 1e-9);
    m.rel('upper wheel (on the sleeve): driver radius / wheel radius = ' + (rU / R).toFixed(3) + ' turn per turn of the driver', dr, up, kU, 1e-6);
    m.rel('lower wheel (on the shaft): ' + (rL / R).toFixed(3) + ', and the other way', dr, lo, -kL, 1e-6);
    m.touch('the speeds are the driver\'s radii at the two contacts over the wheels\' radius, and the wheels turn opposite ways', () => Math.abs(Math.abs(kU) - rU / R) + Math.abs(Math.abs(kL) - rL / R) + (Math.sign(kU) === Math.sign(-kL) ? 1 : 0), 1e-9);
    m.measure('Speeds', () => 'sleeve ' + Math.abs(kU).toFixed(2) + ', shaft ' + Math.abs(kL).toFixed(2) + ' turn per turn of the driver, opposite ways');
    m.setView(-R - 20, -Hl - 26, Ll + 16, Hu + 24);
    const deg = 180 / PI;
    m.analysis = { notes: ['Both shafts are driven at once: each figure is for that shaft taking the whole of the driver’s torque; with both loaded it is shared between them.'],
      input: { label: 'Driver', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Sleeve (upper wheel)', unit: '°', fn: mm => kU * mm.phase() * deg }, { label: 'Shaft (lower wheel)', unit: '°', fn: mm => -kL * mm.phase() * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Slope of the driving shaft', unit: '°', reduce: 'value', fn: () => -beta * deg }, { label: 'Speed of the shaft ÷ the sleeve', unit: '', reduce: 'value', fn: () => Math.abs(kL / kU) }]
    };
  };
  S[200] = m => twoSpeeds(m.params)(m);
  S[200].params = [
    { key: 'R', label: 'Pitch radius of the two wheels', min: 10, max: 30, step: 0.5, value: 19, unit: 'mm' },
    { key: 'Hu', label: 'Upper wheel above O', min: 5, max: 30, step: 0.5, value: 12, unit: 'mm' },
    { key: 'Hl', label: 'Lower wheel below O', min: 5, max: 30, step: 0.5, value: 21, unit: 'mm' }
  ];
  S[200].feasible = p => Math.atan2(p.Hu, p.R) + Math.atan2(p.Hl, p.R) > 2.4 ? 'The wheels stand too far from O for their size: the driver\'s cone would open out flat.' : null;
})();
