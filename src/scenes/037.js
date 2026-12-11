/* No. 37: uniform into variable rotary motion: a long-toothed conical pinion drives a conical wheel through studs set in a spiral, so the wheel's speed changes stud by stud. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure, an elevation: two upright shafts; on the left a conical pinion, large end up, its teeth cut along the whole
     length of its face; on the right a conical wheel, large end down, the two cones lying face to face along one sloping line
     (R1(y) + R2(y) = the centre distance at every height). The wheel carries studs set in a spiral, rising as they go round.
     The pinion turns steadily; each stud in turn lies in a tooth space where the cones meet and is carried on one tooth pitch of
     the pinion. A stud low down meets the pinion's small end against the wheel's large end (wheel slow); one high up meets the
     large end against the small (wheel fast). So the wheel turns at R1/R2 of the pinion's speed at the height of the stud in work,
     quickening stud by stud up the spiral, and drops back to slow when the spiral starts again.
     Kinematics: stud k is in work while the pinion turns from k p to (k+1) p (p = 360 deg / z); the wheel then turns at R1/R2 at the
     stud's height, the other way (external contact). One stud per tooth of the pinion: the studs' heights are spaced evenly from
     near the bottom up to the height at which the wheel goes once round per turn of the pinion. The figure's face view of the studs
     is kept: those on the near half of the wheel are drawn, the far ones hidden. */
  let memo = null;
  function design(p) {
    const key = [p.z, p.R1t, p.R1b].join(','); if (memo && memo.key === key) return memo.D;
    const z = Math.round(p.z), H = 30, R1t = p.R1t, R1b = p.R1b, c = R1t + R1b;
    const R1 = y => R1b + (R1t - R1b) * (y + H / 2) / H, R2 = y => c - R1(y), rho = y => R1(y) / R2(y);
    const y0 = -H / 2 + 3.5, sum = y1 => { let s = 0; for (let k = 0; k < z; k++) s += rho(y0 + (y1 - y0) * k / (z - 1)); return s; };
    let lo = y0 + 0.5, hi = H / 2 - 2; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (sum(mid) > z) hi = mid; else lo = mid; }
    const y1 = (lo + hi) / 2, h = [], r = [], th = [0];
    for (let k = 0; k < z; k++) { h.push(y0 + (y1 - y0) * k / (z - 1)); r.push(rho(h[k])); th.push(th[k] - TAU / z * r[k]); }
    const err = th[z] + TAU;                                                  // should be 0: the wheel goes once round per turn of the pinion
    const beta = h.map((_, k) => PI - (th[k] - 0.5 * TAU / z * r[k]));       // the studs' places on the wheel
    memo = { key, D: { z, H, R1t, R1b, c, R1, R2, rho, h, r, th, err, beta, y0, y1 } }; return memo.D;
  }
  S[37] = m => {
    const D = design(m.params), { z, H, c, R1, R2 } = D, xL = -c / 2, xR = c / 2, pp = TAU / z;
    const stud = f => { const k = Math.floor(mod(f, TAU) / pp); return k; };
    const Th = f => { const n = Math.floor(f / TAU), g = f - n * TAU, k = Math.min(z - 1, Math.floor(g / pp)); return -n * TAU + D.th[k] - (g - k * pp) * D.r[k]; };
    m.baseSpeed = 0.5;
    const top = H / 2, bot = -H / 2, rs = 0.9;
    m.drawUnder(R => { for (const x of [xL, xR]) { R.rect(x - 1.3, top, 2.6, 9, 'steel', 1); R.rect(x - 1.3, bot - 9, 2.6, 9, 'steel', 1); } });
    m.drawOver(R => {
      const f = m.phase(), th = Th(f), g = R.g;
      // the pinion: frustum, large end up, its long teeth along the generators
      const pin = [[xL - R1(bot), bot], [xL + R1(bot), bot], [xL + R1(top), top], [xL - R1(top), top]];
      R.poly(pin, 'brass', 1.2); g.save(); R.path(pin); g.clip();
      for (let j = 0; j < z; j++) { const a = f + j * pp, s = -Math.sin(a); if (s <= 0) continue; R.line(xL + R1(bot) * Math.cos(a), bot, xL + R1(top) * Math.cos(a), top, 0.5 + 0.8 * s); }
      g.restore(); R.rect(xL - R1(top), top, 2 * R1(top), 1.6, 'brass', 1.1);
      // the wheel: frustum, large end down, with its studs (near half only)
      const wh = [[xR - R2(bot), bot], [xR + R2(bot), bot], [xR + R2(top), top], [xR - R2(top), top]];
      R.poly(wh, 'iron', 1.2); R.rect(xR - R2(bot), bot - 1.6, 2 * R2(bot), 1.6, 'iron', 1.1);
      const k0 = stud(f);
      for (let k = 0; k < z; k++) { const a = D.beta[k] + th, s = -Math.sin(a); if (s <= -0.05) continue; const x = xR + R2(D.h[k]) * Math.cos(a);
        R.circle(x, D.h[k], k === k0 ? rs * 1.1 : rs * (0.55 + 0.45 * Math.max(0, s)), k === k0 ? 'accent' : 'paper', 1); }
      R.text('pinion', xL - 6, bot - 4, { size: 10 }); R.text('stud wheel', xR + 8, top + 4, { size: 10 });
    });
    // ---- what must hold
    m.touch('the cones meet along one line (R1 + R2 = centre distance, top and bottom)', () => Math.abs(R1(top) + R2(top) - c) + Math.abs(R1(bot) + R2(bot) - c), 1e-9);
    m.touch('the stud in work lies where the cones meet (within half its step either side)', mm => { const f = mm.phase(), k = stud(f); return Math.max(0, Math.abs(K.wrap(D.beta[k] + Th(f) - PI)) - 0.5 * pp * D.r[k] - 1e-6); }, 1e-6);
    m.touch('no slip where they meet: wheel speed = pinion speed × R1/R2 at the stud’s height, the other way', mm => { const f = mm.phase(), k = stud(f), g = mod(f, TAU) - k * pp; if (g < 0.01 || g > pp - 0.01) return 0;
      return (Th(f + 0.005) - Th(f - 0.005)) / 0.01 + D.rho(D.h[k]); }, 1e-6);
    m.touch('the wheel goes once round, the other way, per turn of the pinion', mm => Th(mm.phase() + TAU) - Th(mm.phase()) + TAU, 1e-6);
    m.measure('Wheel speed', mm => (D.rho(D.h[stud(mm.phase())])).toFixed(2) + ' × pinion');
    m.setView(-c - 6, bot - 12, c + 6, top + 12);
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Stud wheel (the other way)', unit: '°', fn: mm => -Th(mm.phase()) * 180 / PI }],
      keys: ['ratio'],
      extra: [{ label: 'Slowest (first stud)', unit: '× pinion', reduce: 'value', fn: () => D.r[0], digits: 2 }, { label: 'Fastest (last stud)', unit: '× pinion', reduce: 'value', fn: () => D.r[z - 1], digits: 2 }],
      notes: ['On average the wheel turns once for each turn of the pinion: ' + z + ' studs, one for each tooth. Its speed rises stud by stud up the spiral and drops back at once when the first stud comes round again.']
    };
  };
  S[37].note = 'Brown gives no numbers. Here the pinion has 12 teeth and the wheel 12 studs, one per tooth, so the wheel goes once round for each turn of the pinion; the studs rise evenly up the spiral, and each is taken to drive at a steady R1/R2 while it is in work.';
  S[37].params = [
    { key: 'z', label: 'Teeth on the pinion (= studs)', min: 8, max: 18, step: 1, value: 12, unit: '' },
    { key: 'R1t', label: 'Pinion radius, top', min: 9, max: 16, step: 0.5, value: 13, unit: 'mm' },
    { key: 'R1b', label: 'Pinion radius, bottom', min: 3, max: 9, step: 0.5, value: 6, unit: 'mm' }
  ];
  S[37].feasible = p => p.R1t - p.R1b < 3 ? 'The cones need more taper than that to change the speed.' : null;
})();
