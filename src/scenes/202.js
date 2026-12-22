/* No. 202: worm and worm-wheel built for steadiness and power: the screw is waisted to lie round the wheel, so that all its turns are in gear at once. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  // the worm's efficiency from its lead angle λ = atan(lead / 2πr) and the friction angle φ = atan μ: η = tan λ / tan(λ + φ); it locks if λ ≤ φ
  const wormEff = (lead, r, mu = 0.1) => { const l = Math.atan(lead / (2 * Math.PI * r)), f = Math.atan(mu); return { lam: l * 180 / Math.PI, eff: Math.tan(l) / Math.tan(l + f), locks: l <= f }; };
  const { TAU, PI, mod } = K;

  /* Brown's view: the large wheel with sharp V-teeth above, the worm on its shaft below, seen from the side. Compared with No. 30
     the screw is waisted (what is now called a globoid or Hindley worm): its outline is the wheel's own circle, so that every turn of the
     thread along its whole length lies in the wheel's teeth, not only the two or three in the middle.
     Seen from the side, the screw's outline top and bottom is a row of V-teeth (the thread's section), here along the arc of the wheel, that
     travels round that arc by one tooth of the wheel per turn; the lower outline is the same turned half round, so half a pitch on. The
     thread lines on its near face join the two on the slant; the wheel's teeth sit in the moving row as in a (curved) rack.
     Single thread: the wheel turns one tooth per turn of the worm. Kinematic: closed-form in the worm's angle. */
  const heavyWorm = (o = {}) => m => {
    const z = o.z ?? 56, R = o.R ?? 24, p = TAU * R / z, rw = o.rw ?? 5.2, da = TAU / z, turns = o.turns ?? 10, nt = Math.min(turns, Math.floor(0.22 * z)) /* it can't wrap further round than this */, fm = nt * da / 2 /* half the arc of the wheel the worm lies along */, h = 0.32 * p, yw = -(R + rw);
    m.baseSpeed = o.speed ?? 3; // the worm's angle
    const thW = ph => -PI / 2 + ph / z;                 // wheel: a tooth at the bottom at phase 0, anticlockwise
    const shift = ph => p * ph / TAU;                    // the thread's travel along the worm (to the right)
    const tooth = [], tri = u => { u = mod(u, 1); return u < 0.5 ? -1 + 4 * u : 3 - 4 * u; }; // triangle wave: +1 at u = 0.5
    for (let i = 0; i < z; i++) { const c = i * TAU / z, w = PI / z; for (const [a, r] of [[c - w, R - 1.15 * h], [c - w * 0.08, R + h], [c + w * 0.08, R + h]]) tooth.push([r * Math.cos(a), r * Math.sin(a)]); }
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'worm-wheel';
    m.draw(wheel, R2 => { R2.poly(tooth, 'iron', 1.1); R2.circle(0, 0, R - 2.4 * h, null, 0.6); R2.circle(0, 0, 5.6, 'iron', 1.1); R2.circle(0, 0, 3.4, 'steel', 1); R2.hatchPoly(K.arcPts(0, 0, 3.4, 0, TAU, 20), 0.9); R2.line(5.6, 0, R * 0.55, 0, 1.6); });
    m.script(wheel, ph => ({ x: 0, y: 0, a: thW(ph) }));
    m.addPin(wheel, m.ground, 0, 0);
    // the worm, drawn from the phase: outline rows of V-teeth top and bottom, slanting thread lines between
    m.drawOver(R2 => { const ph = m.phase(), g = R2.g, sh = shift(ph) / R, N = 320;
      R2.rect(-46, yw - 1.6, 92, 3.2, 'steel', 1.1);
      const top = [], bot = [], xe = R * Math.sin(fm), cut = x => Math.max(-xe, Math.min(xe, x)); // squared off at the ends
      for (let i = 0; i <= N; i++) { const f = -fm + 2 * fm * i / N, r = R - h * tri((f - sh) / da), q = R - h * tri((f - sh) / da + 0.5); top.push([cut(r * Math.sin(f)), -r * Math.cos(f)]); bot.push([cut(q * Math.sin(f)), 2 * yw + q * Math.cos(f)]); }
      const outline = top.concat(bot.reverse()); R2.poly(outline, 'steel', 1.2);
      g.save(); R2.path(outline); g.clip();
      // crests (heavy) and roots (light), each from its place on the upper outline to the one half a turn on below
      for (let k = Math.floor((-fm - sh) / da) - 1; k <= Math.ceil((fm - sh) / da) + 1; k++) for (const [u, r, w] of [[k + 0.5, R - h, 1.5], [k, R + h, 0.5]]) {
        const f = sh + u * da, f2 = f - da / 2; R2.line(r * Math.sin(f2), 2 * yw + r * Math.cos(f2), r * Math.sin(f), -r * Math.cos(f), w); }
      g.restore(); R2.poly(outline, null, 1.2); });
    const yEnd = 2 * yw + (R - h) * Math.cos(fm); // the lowest point of the worm, at its ends
    m.drawUnder(R2 => { for (const x of [-38, 38]) { R2.rect(x - 2.5, yw - 9, 5, 9, 'iron', 1.1); R2.hatchRect(x - 5, yw - 11, 10, 2, 1.3); R2.line(x - 5, yw - 9, x + 5, yw - 9, 1.1); } });
    m.drawOver(R2 => { R2.arrowArc(0, 0, R * 0.42, -PI * 0.8, -PI * 0.45); R2.text('one tooth per turn of the worm', 0, yEnd - 5, { size: 11 }); });

    // checks
    m.rel('the wheel turns one tooth (1/' + z + ' turn) per turn of the worm, anticlockwise as the thread runs right', mm => mm.phase(), wheel, 1 / z, 1e-6);
    m.rel('the wheel\'s rim moves with the worm\'s thread at the contact', mm => shift(mm.phase()), mm => R * (thW(mm.phase()) + PI / 2), 1, 1e-6);
    m.touch('a wheel tooth stands in each space of the worm\'s outline under it (tooth tips in the thread\'s V)', mm => { const ph = mm.phase(), a = wheel.body.getAngle();
      // along the wheel's pitch circle, from a space of the worm's outline to the nearest tooth of the wheel (the same all along the arc)
      const sp = mod(a + PI / 2 - shift(ph) / R, da) * R; return Math.min(sp, p - sp); }, 0.01);
    m.setView(-46, Math.min(yEnd - 9, yw - 12), 46, R + 4);
    const deg = 180 / PI;
    const WE = wormEff(p, rw);
    m.analysis = {
      input: { label: 'Worm', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => (thW(mm.phase()) - thW(0)) * deg }],
      keys: ['ratio'], eff: WE.eff,
      notes: ['Efficiency allowed for: a single-start worm of lead angle ' + WE.lam.toFixed(1) + '° (lead ÷ 2π × the worm’s pitch radius at its waist), with μ ≈ 0.1 on the thread: η = tan λ / tan(λ + φ) = ' + (100 * WE.eff).toFixed(0) + '%. Bearings and the wheel’s teeth are taken as frictionless.',
        ...(nt < turns ? ['The worm is cut to ' + nt + ' turns: longer, it would wrap so far round the wheel that its ends could not turn clear of the teeth.'] : [])],
      warns: [...(WE.locks ? ['The worm is self-locking at μ ≈ 0.1 (its lead angle is below the friction angle, 5.7°): the wheel cannot turn the worm back, so a load on the wheel is held when the worm stops, and under half the work put in reaches the wheel.'] : [])],
      extra: [{ label: 'Turns of the thread in gear at once', unit: '', reduce: 'value', fn: () => 2 * fm / da, digits: 0 },
        { label: 'The same screw without the waist (as No. 31)', unit: 'turns', reduce: 'value', fn: () => Math.min(2 * fm / da, 2 * Math.sqrt(Math.max(0, R * R - (R - 2 * h) ** 2)) / p), digits: 1 }]
    };
  };
  S[202] = m => heavyWorm(m.params)(m);
  S[202].params = [
    { key: 'z', label: 'Teeth of the wheel', min: 24, max: 90, step: 1, value: 56, unit: '' },
    { key: 'R', label: 'Pitch radius of the wheel', min: 14, max: 30, step: 0.5, value: 24, unit: 'mm' },
    { key: 'rw', label: 'Pitch radius of the worm, at the waist', min: 2, max: 9, step: 0.1, value: 5.2, unit: 'mm' },
    { key: 'turns', label: 'Length of the worm, in turns of thread', min: 3, max: 14, step: 1, value: 10, unit: '' }
  ];
  S[202].feasible = p => { const pitch = 2 * Math.PI * p.R / p.z; return p.rw < 0.4 * pitch + 1 ? 'The worm is too thin for its thread.' : null; };
})();
