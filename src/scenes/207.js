/* No. 207: two worms of opposite hand on one shaft drive two worm-wheels side by side the opposite ways, so the feed-rolls behind them move together at the nip. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  // the worm's efficiency from its lead angle λ = atan(lead / 2πr) and the friction angle φ = atan μ: η = tan λ / tan(λ + φ); it locks if λ ≤ φ
  const wormEff = (lead, r, mu = 0.1) => { const l = Math.atan(lead / (2 * Math.PI * r)), f = Math.atan(mu); return { lam: l * 180 / Math.PI, eff: Math.tan(l) / Math.tan(l + f), locks: l <= f }; };
  const { TAU, PI, mod } = K;

  /* Brown's figure (a modification of No. 195): two equal worm-wheels side by side above one horizontal shaft, each geared with its own
     short worm; the dotted circles are the feed-rolls on the wheels' shafts behind, whose surfaces meet between the wheels.
     For the facing surfaces of the rolls to travel together the wheels must turn opposite ways, so the two worms are of opposite hand:
     turning the shaft runs the left worm's thread to the right and the right worm's to the left. Single threads: each wheel turns one
     tooth per turn of the shaft. Kinematic, closed-form in the shaft's angle. */
  const doubleWorm = (o = {}) => m => {
    const z = o.z ?? 26, R = o.R ?? 12, p = TAU * R / z, mo = p / PI, rs = o.rs ?? 2.6, Rr = o.Rroll ?? R + 3.2, cx = Rr, yw = -(R + rs), Lw = 3.5 * p;
    m.baseSpeed = o.speed ?? 2.4;
    const thL = ph => -PI / 2 + ph / z, thR = ph => -PI / 2 - ph / z; // a tooth at the bottom of each at phase 0
    const outl = window.MechKit.gearOutline(z, R, mo, false);
    const mk = (x, f, name) => { const w = m.kin(x, 0, 0, 1); w.label = name; m.draw(w, R2 => { const g = R2.g; g.save(); g.setLineDash([R2.lw(2), R2.lw(3)]); R2.circle(0, 0, Rr, null, 0.9); g.restore();
        R2.gearBody(outl, R, mo, 'brass', 'holes', 1.6); }); m.script(w, ph => ({ x, y: 0, a: f(ph) })); m.addPin(w, m.ground, x, 0); return w; };
    const wl = mk(-cx, thL, 'left wheel'), wr = mk(cx, thR, 'right wheel');
    const shift = ph => p * ph / TAU;
    m.drawOver(R2 => { const ph = m.phase(), g = R2.g; R2.rect(-36, yw - 1.1, 72, 2.2, 'steel', 1.1);
      for (const [x, hand] of [[-cx, 1], [cx, -1]]) { const x0 = x - Lw / 2; R2.rect(x0, yw - rs - mo, Lw, 2 * (rs + mo), 'steel', 1.1);
        g.save(); g.beginPath(); g.rect(x0, yw - rs - mo, Lw, 2 * (rs + mo)); g.clip();
        for (let k = -6; k <= 6; k++) { const xc = x + mod(hand * shift(ph), p) + (k + 0.5) * p; // where the thread crosses the worm's top (between the wheel's teeth)
          R2.line(xc - hand * p / 2, yw - rs - mo, xc, yw + rs + mo, 2); R2.line(xc - hand * p / 2, yw - rs - mo, xc, yw + rs + mo, 0.5, 'paper'); }
        g.restore(); R2.rect(x0, yw - rs - mo, Lw, 2 * (rs + mo), null, 1.1); }
      R2.arrowArc(-cx, 0, R * 0.45, -PI * 0.8, -PI * 0.45); R2.arrowArc(cx, 0, R * 0.45, -PI * 0.2, -PI * 0.55);
      R2.text('the rolls\' surfaces rise together at the nip', 0, Rr + 3, { size: 11 }); });
    m.drawUnder(R2 => { for (const x of [-32, 32]) { R2.rect(x - 1.8, yw - 7, 3.6, 7, 'iron', 1); R2.hatchRect(x - 4, yw - 9, 8, 2, 1.3); R2.line(x - 4, yw - 7, x + 4, yw - 7, 1); } });

    // checks
    m.rel('left wheel: one tooth per turn of the shaft, anticlockwise (right-hand worm)', mm => mm.phase(), wl, 1 / z, 1e-6);
    m.rel('right wheel: the same, clockwise (left-hand worm)', mm => mm.phase(), wr, -1 / z, 1e-6);
    m.rel('the rolls\' facing surfaces travel the same way at the same speed', mm => Rr * thL(mm.phase()), mm => -Rr * thR(mm.phase()), 1, 1e-6);
    m.touch('each worm\'s thread at the top lies under a tooth of its wheel', mm => { const ph = mm.phase(); let w = 0;
      for (const [wh, x, hand] of [[wl, -cx, 1], [wr, cx, -1]]) { const a = wh.body.getAngle(), k = Math.round((-PI / 2 - a) / (TAU / z)), xt = R * (a + k * TAU / z + PI / 2);
        const d = mod(xt - hand * shift(ph) + p / 2, p) - p / 2; w = Math.max(w, Math.abs(d)); } return w; }, 1e-3);
    m.setView(Math.min(-36, -cx - Rr - 4), yw - 11, Math.max(36, cx + Rr + 4), Rr + 6);
    const deg = 180 / PI;
    const WE = wormEff(p, rs);
    m.analysis = {
      input: { label: 'Shaft', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Left wheel', unit: '°', fn: mm => (thL(mm.phase()) - thL(0)) * deg }, { label: 'Right wheel', unit: '°', fn: mm => (thR(mm.phase()) - thR(0)) * deg }],
      keys: ['ratio'], eff: WE.eff,
      notes: ['Efficiency allowed for: a single-start worm of lead angle ' + WE.lam.toFixed(1) + '° (lead ÷ 2π × the pitch radius of the worms), with μ ≈ 0.1 on the thread: η = tan λ / tan(λ + φ) = ' + (100 * WE.eff).toFixed(0) + '%. Bearings and the wheel’s teeth are taken as frictionless.', 'Both wheels are driven at once: each figure is for that wheel taking the whole of the shaft’s torque; with both rolls loaded the torque is shared between them.'],
      warns: [...(WE.locks ? ['The worm is self-locking at μ ≈ 0.1 (its lead angle is below the friction angle, 5.7°): the wheel cannot turn the worm back, so a load on the wheel is held when the worm stops, and under half the work put in reaches the wheel.'] : [])]
    };
  };
  S[207] = m => doubleWorm(m.params)(m);
  S[207].params = [
    { key: 'z', label: 'Teeth of each wheel', min: 12, max: 50, step: 1, value: 26, unit: '' },
    { key: 'R', label: 'Pitch radius of the wheels', min: 7, max: 18, step: 0.5, value: 12, unit: 'mm' },
    { key: 'rs', label: 'Pitch radius of the worms', min: 1.2, max: 6, step: 0.1, value: 2.6, unit: 'mm' }
  ];
  S[207].feasible = p => { const mo = 2 * p.R / p.z; return p.rs < 1.3 * mo + 0.5 ? 'The worms are too thin for teeth of this size.' : null; };
})();
