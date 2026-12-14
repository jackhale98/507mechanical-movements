/* No. 195: feed-roll drive: one endless screw between two equal worm-wheels turns them opposite ways, so their facing surfaces move together. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  // the worm's efficiency from its lead angle λ = atan(lead / 2πr) and the friction angle φ = atan μ: η = tan λ / tan(λ + φ); it locks if λ ≤ φ
  const wormEff = (lead, r, mu = 0.1) => { const l = Math.atan(lead / (2 * Math.PI * r)), f = Math.atan(mu); return { lam: l * 180 / Math.PI, eff: Math.tan(l) / Math.tan(l + f), locks: l <= f }; };
  const { TAU, PI, mod } = K;

  /* Brown's view: two equal wheels one above the other, the endless screw lying across the narrow gap between them with its shaft running
     out both sides. Only the upper wheel's teeth are seen; the lower wheel's are on its far side (drawn here as a dashed pitch circle).
     A screw advances its thread along its axis by one lead per turn, top and bottom alike, so the upper wheel's lowest point and the lower
     wheel's highest point are both carried the same way: the wheels turn in opposite senses and the surfaces facing each other (and the
     feed-rolls on the same shafts) travel together, as Brown says. Single thread: each wheel turns one tooth per turn of the screw.
     The screw is seen from the side, so its thread lines run across it and travel along it; the thread at the screw's top always lies in
     a space of the upper wheel. Kinematic: everything is a closed-form function of the screw's angle. */
  const feedRolls = (o = {}) => m => {
    const z = o.z ?? 24, Rw = o.R ?? 16, p = TAU * Rw / z, mo = p / PI, rs = o.rs ?? 3.4, yT = Rw + rs, yB = -(Rw + rs), Lw = o.Lw ?? 4.5 * p;
    m.baseSpeed = o.speed ?? 2.4; // the screw's angle
    const thT = ph => -PI / 2 + PI / z + ph / z, thB = ph => PI / 2 + PI / z - ph / z;
    const top = m.kin(0, yT, 0, 1); top.label = 'upper wheel';
    const outl = window.MechKit.gearOutline(z, Rw, mo, false);
    m.draw(top, R => { R.gearBody(outl, Rw, mo, 'brass', 'holes', 2.2); });
    m.script(top, ph => ({ x: 0, y: yT, a: thT(ph) }));
    const bot = m.kin(0, yB, 0, 1); bot.label = 'lower wheel';
    m.draw(bot, R => { const g = R.g; R.circle(0, 0, Rw + mo, 'brass', 1.2); g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.circle(0, 0, Rw, null, 0.6); g.restore();
      R.circle(0, 0, 4.4, 'brass', 1); R.circle(0, 0, 2.2, 'paper', 1); R.line(4.4, 0, Rw * 0.7, 0, 1.6); R.circle(Rw * 0.62, 0.0, 0.7, 'ink', 0.5); });
    m.script(bot, ph => ({ x: 0, y: yB, a: thB(ph) }));
    m.addPin(top, m.ground, 0, yT); m.addPin(bot, m.ground, 0, yB);
    // the screw and its shaft, in front of both wheels
    const screwX = ph => p * ph / TAU; // axial travel of the thread
    m.drawOver(R => { const ph = m.phase(), g = R.g;
      R.rect(-44, -1.4, 88, 2.8, 'steel', 1.1);
      const x0 = -Lw / 2, x1 = Lw / 2; R.rect(x0, -rs - mo, x1 - x0, 2 * (rs + mo), 'steel', 1.2);
      g.save(); g.beginPath(); g.rect(x0, -rs - mo, x1 - x0, 2 * (rs + mo)); g.clip();
      for (let k = -8; k <= 8; k++) { const xc = mod(screwX(ph), p) + k * p; // where the thread crosses the screw's top, at xc
        R.line(xc - p / 2, -rs - mo, xc, rs + mo, 2.2); R.line(xc - p / 2, -rs - mo, xc, rs + mo, 0.6, 'paper'); }
      g.restore(); R.rect(x0, -rs - mo, x1 - x0, 2 * (rs + mo), null, 1.2);
      R.arrowArc(0, yT, Rw * 0.45, -PI * 0.85, -PI * 0.55); R.arrowArc(0, yB, Rw * 0.45, PI * 0.85, PI * 0.55);
      R.text('the facing surfaces move together', 0, yB - Rw - 4.5, { size: 11 }); });
    m.drawUnder(R => { R.mount(-40, -1.4, 'down'); R.mount(40, -1.4, 'down'); R.rect(-41.5, -1.6, 3, 3.2, 'iron', 1); R.rect(38.5, -1.6, 3, 3.2, 'iron', 1); });

    // checks
    m.rel('upper wheel: one tooth (1/' + z + ' turn) per turn of the screw, anticlockwise', mm => mm.phase(), top, 1 / z, 1e-6);
    m.rel('lower wheel: the same, clockwise', mm => mm.phase(), bot, -1 / z, 1e-6);
    m.rel('at the nip both surfaces travel the same way and speed (the upper\'s lowest point and the lower\'s highest)', mm => Rw * mm.phase() / z, mm => -Rw * (thB(mm.phase())), 1, 1e-6);
    m.rel('the screw\'s thread travels with the upper wheel\'s rim at the contact', mm => screwX(mm.phase()), mm => Rw * thT(mm.phase()), 1, 1e-6);
    m.touch('the thread at the screw\'s top lies in a space of the upper wheel', mm => { const ph = mm.phase(), xr = mod(screwX(ph) + p / 2, p) - p / 2;
      const gap = top.body.getAngle() + PI / z, d = mod(gap + PI / 2 + PI / z, TAU / z) - PI / z, xg = Rw * d; return mod(xr - xg + p / 2, p) - p / 2; }, 1e-3);
    m.setView(-46, yB - Rw - 8, 46, yT + Rw + 3);
    const deg = 180 / PI;
    const WE = wormEff(p, rs);
    m.analysis = {
      input: { label: 'Screw', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Upper wheel', unit: '°', fn: mm => (thT(mm.phase()) - thT(0)) * deg }, { label: 'Lower wheel', unit: '°', fn: mm => (thB(mm.phase()) - thB(0)) * deg }],
      keys: ['ratio'], eff: WE.eff,
      notes: ['Efficiency allowed for: a single-start worm of lead angle ' + WE.lam.toFixed(1) + '° (lead ÷ 2π × the pitch radius of the screw), with μ ≈ 0.1 on the thread: η = tan λ / tan(λ + φ) = ' + (100 * WE.eff).toFixed(0) + '%. Bearings and the wheel’s teeth are taken as frictionless.', 'Both wheels are driven at once: each figure is for that wheel taking the whole of the screw’s torque; with both rolls loaded the torque is shared between them.'],
      warns: [...(WE.locks ? ['The worm is self-locking at μ ≈ 0.1 (its lead angle is below the friction angle, 5.7°): the wheel cannot turn the worm back, so a load on the wheel is held when the worm stops, and under half the work put in reaches the wheel.'] : [])],
      extra: [{ label: 'Surface speed of the rolls ÷ thread speed', unit: '', reduce: 'value', fn: () => 1 }]
    };
  };
  S[195] = m => feedRolls(m.params)(m);
  S[195].params = [
    { key: 'z', label: 'Teeth of each wheel', min: 12, max: 60, step: 1, value: 24, unit: '' },
    { key: 'R', label: 'Pitch radius of the wheels', min: 8, max: 24, step: 0.5, value: 16, unit: 'mm' },
    { key: 'rs', label: 'Pitch radius of the screw', min: 1.5, max: 8, step: 0.1, value: 3.4, unit: 'mm' }
  ];
  S[195].feasible = p => { const mo = 2 * p.R / p.z; return p.rs < 1.3 * mo + 0.6 ? 'The screw is too thin for teeth of this size: its root would be cut through.' : null; };
})();
