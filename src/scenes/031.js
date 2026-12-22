/* No. 31: worm and wheel. Parametric (Tune panel): wheel teeth, module, number of threads on the worm. */
(function () {
  'use strict';
  const { S, PI, TAU, mod } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[31] = m => { // worm and wheel, side view: in section the worm's thread is a rack, so it meshes with the wheel tooth for tooth
    // purely kinematic: the worm turns steadily (phase = worm angle) and the wheel turns one tooth per worm turn
    const { z, mod: mm, n } = m.params, r = mm * z / 2, pitch = PI * mm, lead = n * pitch, W0 = [0, 24 - r - 6]; // the worm's axis stays where Brown has it
    const wheel = m.gear({ x: W0[0], y: W0[1], z, m: mm, fill: 'brass', kin: true }); wheel.label = 'wheel';
    m.addPin(wheel, m.ground, W0[0], W0[1]); m.mount(W0[0], W0[1]);
    m.script(wheel, ph => ({ x: W0[0], y: W0[1], a: PI / 2 + n * ph / z })); // CCW: the wheel's top moves to the left; n teeth per worm turn
    m.baseSpeed = 3;
    const wy = W0[1] + r; // the worm's pitch line touches the wheel's pitch circle at the top
    // thread section moves with the wheel's top: shift = -phi * pitch / TAU; a crest sits over a wheel gap at phi = 0
    const shiftOf = ph => -ph / TAU * lead + pitch / 2;
    m.drawOver(R => {
      const g = R.g, phi = m.phase(), x0 = -30, x1 = 30, add = mm, ded = 1.25 * mm, Rw = 3.25 * mm, sh = shiftOf(phi);
      const low = []; for (let k = -14; k <= 14; k++) { const c = mod(sh, pitch) + k * pitch, hw = pitch * 0.25, tw = hw * 0.62, rw = hw * 1.22; for (const [dx, dy] of [[-rw, ded], [-hw, 0], [-tw, -add], [tw, -add], [hw, 0], [rw, ded]]) low.push([c + dx, wy + dy]); }
      const top = low.map(([x, y]) => [x + pitch / 2, 2 * (wy + Rw) - y]).reverse();
      g.save(); g.beginPath(); g.rect(x0, wy - 4, x1 - x0, 2 * Rw + 8); g.clip();
      R.poly(low.concat(top), 'steel', 1.1);
      // the thread seen on the near side of the worm runs on a slant from each lower crest to the upper crest half a pitch along
      for (let k = -14; k <= 14; k++) { const c = mod(sh, pitch) + k * pitch; R.line(c, wy - add, c + lead / 2, wy + 2 * Rw + add, 0.7); }
      g.restore();
      R.rect(x0 - 12, wy + Rw - 1.8, 12, 3.6, 'iron', 1); R.rect(x1, wy + Rw - 1.8, 12, 3.6, 'iron', 1);
      R.dash(-44, wy + Rw, 44, wy + Rw);
    });
    // checks: wheel turns 1/z of the worm; the thread at the contact moves with the wheel's top
    m.rel('wheel turns ' + (n > 1 ? n + ' teeth' : 'one tooth') + ' per worm turn', mm2 => mm2.phase(), wheel, n / z);
    m.rel('thread moves with the wheel rim at the contact', wheel, mm2 => shiftOf(mm2.phase()), -r);
    m.setView(...grow([-46, -38, 46, 36], [-Math.max(46, r + 6), W0[1] - r - mm * 2 - 4, Math.max(46, r + 6), wy + 2 * 3.25 * mm + 7.6]));
    m.measure('Worm turns per wheel turn', () => (z / n).toFixed(n > 1 ? 2 : 0));
    const lam = Math.atan(lead / (TAU * 3.25 * mm)), phi = Math.atan(0.1); // lead angle at the worm's pitch radius; angle of friction
    m.analysis = {
      input: { label: 'Worm', unit: '°', fn: mm2 => mm2.phase() * deg },
      outputs: [{ label: 'Wheel', unit: '°', fn: () => (wheel.body.getAngle() - PI / 2) * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Worm turns per turn of the wheel', unit: '', reduce: 'value', fn: () => z / n, digits: 2 },
        { label: 'Wheel, pitch diameter', unit: 'mm', reduce: 'value', fn: () => 2 * r }, { label: 'Distance between the shafts', unit: 'mm', reduce: 'value', fn: () => r + 3.25 * mm },
        { label: 'Lead angle of the thread', unit: '°', reduce: 'value', fn: () => lam * deg, digits: 1,
          warn: v => v > phi * deg ? 'The lead angle is above the angle of friction (μ ≈ 0.1), so a load on the wheel can drive the worm backwards, the more easily the steeper the thread: do not rely on the worm to hold it.' : null }],
      // the worm's efficiency from its lead angle λ, with μ ≈ 0.1 on the thread: tan λ ÷ tan(λ + φ), φ = atan μ
      eff: Math.tan(lam) / Math.tan(lam + phi),
      notes: [`Efficiency allowed for: ${Math.round(100 * Math.tan(lam) / Math.tan(lam + phi))}%, the worm’s from its lead angle (${(lam * deg).toFixed(1)}°) with a friction coefficient of about 0.1 on the thread, tan λ ÷ tan(λ + φ); bearings not counted.`],
      warns: lam <= phi ? ['Self-locking: the lead angle is below the angle of friction, so the wheel cannot drive the worm backwards, and under 50% of the effort reaches the wheel.'] : []
    };
  };
  S[31].params = [
    { key: 'z', label: 'Teeth on the wheel', min: 12, max: 60, step: 1, value: 30, unit: '' },
    { key: 'mod', label: 'Module (tooth size)', min: 0.8, max: 2.4, step: 0.1, value: 1.6, unit: 'mm' },
    { key: 'n', label: 'Threads (starts) on the worm', min: 1, max: 4, step: 1, value: 1, unit: '' }
  ];
})();
