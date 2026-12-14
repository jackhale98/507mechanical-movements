/* No. 360: continuous rotary motion from oscillating: the rocking beam's cord turns a drum loose on the fly-wheel shaft, and the drum's pawl drives a ratchet-wheel fast on the shaft. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const memo = new Map();
  /* Brown's figure: the beam rocks on its post; each end is an arc struck from its centre. From the left arc hangs a cord with a
     ball, by which the beam is worked; from the right arc a cord goes down to the drum, which turns loose on the fly-wheel shaft and
     carries a pawl; the ratchet-wheel is fast on the shaft. When the right end rises, the cord unwinds the drum (anticlockwise) and
     the pawl drives the ratchet, shaft and fly-wheel; on the return the drum is wound back (Brown does not show by what: a spring
     in the drum is taken) and the pawl clicks back over the teeth while the fly-wheel runs on.
     How the fly-wheel turns is worked out: driven, it turns with the drum; free, it runs on, slowing by friction (speed falling
     as e^(−c t)); the drum catches it again when the drum's speed has risen to the fly-wheel's. Over a cycle the fly-wheel goes
     on a whole number of teeth (c is chosen to make it so), so the pawl meets a tooth's face at the moment it catches. */
  function plan(k, B, z) {
    const st = TAU / z, d = t => k * B * Math.sin(t), dv = t => k * B * Math.cos(t);
    const solve = c => { const t2 = Math.atan(c), w2 = dv(t2); let lo = -PI / 2, hi = 0; // catch t1: drum speed equals the free fly-wheel's
      const f = t1 => dv(t1) - w2 * Math.exp(-c * (t1 + TAU - t2)); for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) hi = mid; else lo = mid; }
      const t1 = (lo + hi) / 2, coast = TAU + t1 - t2; return { c, t1, t2, w2, ds: d(t2) - d(t1) + w2 / c * (1 - Math.exp(-c * coast)) }; };
    const n = Math.max(1, Math.round(solve(0.25).ds / st)); let lo = 0.005, hi = 20;
    for (let i = 0; i < 70; i++) { const mid = Math.sqrt(lo * hi); if (solve(mid).ds > n * st) lo = mid; else hi = mid; }
    const P = solve(Math.sqrt(lo * hi)); P.n = n; P.st = st; P.err = Math.abs(P.ds - n * st);
    // the shaft's angle, cycle by cycle from the catch at t1 (s = 0 there)
    P.s = t => { const kc = Math.floor((t - P.t1) / TAU), u = t - kc * TAU; let v;
      if (u <= P.t2) v = d(u) - d(P.t1); else v = d(P.t2) - d(P.t1) + P.w2 / P.c * (1 - Math.exp(-P.c * (u - P.t2)));
      return kc * P.ds + v; };
    P.on = t => { const u = t - Math.floor((t - P.t1) / TAU) * TAU; return u <= P.t2; };
    P.d = d;
    return P;
  }
  S[360] = m => {
    const { Ra, rd, amp } = m.params, z = 18, B = amp * PI / 180, k = Ra / rd, yO = 0, D = [Ra - rd, -37], Rf = 34, rr = rd * 0.62, hT = rr * 0.18, ext = 0.42;
    const key = [k, B].join(); if (!memo.has(key)) { memo.set(key, plan(k, B, z)); if (memo.size > 20) memo.delete(memo.keys().next().value); }
    const P = memo.get(key), st = TAU / z;
    m.baseSpeed = 1;
    const beta = t => B * Math.sin(t), drumA = t => P.d(t), shaftA = t => P.s(t);
    // ratchet outline: radius rising clockwise from each face, so a pawl going anticlockwise drives it
    const sawR = a => rr - hT + hT * K.mod(-a, st) / st;
    const ratchet = []; for (let i = 0; i < z; i++) { const a0 = -i * st; ratchet.push([rr * Math.cos(a0), rr * Math.sin(a0)], [(rr - hT) * Math.cos(a0), (rr - hT) * Math.sin(a0)]); for (let j = 1; j < 10; j++) { const a = a0 - st * j / 10; ratchet.push([sawR(a) * Math.cos(a), sawR(a) * Math.sin(a)]); } }
    // the pawl on the drum: pivot at drum angle ap0, radius rp; its point rests on the ratchet just behind a face when driving
    const ap0 = 0.9, rp = rr + 1.6, tip0 = -0.03;                   // tip (ratchet frame, relative to the face it drives) when engaged
    const Pp = [rp * Math.cos(ap0), rp * Math.sin(ap0)], T0 = [(rr - hT * 0.97) * Math.cos(tip0), (rr - hT * 0.97) * Math.sin(tip0)], Lp = Math.hypot(T0[0] - Pp[0], T0[1] - Pp[1]);
    // rho = drum − shaft (relative turn); at a catch rho is a face; between catches it falls by n teeth
    const rho = t => drumA(t) - shaftA(t), rho0 = rho(P.t1);
    const pawlTip = t => { const rel = rho(t) - rho0, W = -rel; let r = rr - hT, tip = null; for (let i = 0; i < 16; i++) { tip = K.cc(Pp, Lp, [0, 0], r, 1); const a = Math.atan2(tip[1], tip[0]) - (W); r = sawR(a); } return tip; };
    const fly = m.kin(D[0], D[1], 0, 0); fly.label = 'fly-wheel and ratchet-wheel (fast on the shaft)';
    m.draw(fly, R => { R.circle(0, 0, Rf, 'iron', 1.2); R.circle(0, 0, Rf - 3, 'paper', 0.8); for (let i = 0; i < 6; i++) { R.g.save(); R.g.rotate(i * PI / 3); R.rect(rd + 1, -1.3, Rf - rd - 3, 2.6, 'iron', 0.8); R.g.restore(); } });
    m.script(fly, t => ({ x: D[0], y: D[1], a: shaftA(t) }));
    const drum = m.kin(D[0], D[1], 0, 1); drum.label = 'drum (loose on the shaft) with its pawl';
    m.draw(drum, R => { R.circle(0, 0, rd, 'wood', 1.2); R.circle(0, 0, rd - 1.4, 'paper', 0.8); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; R.line((rd - 0.7) * Math.cos(a), (rd - 0.7) * Math.sin(a), (rd + 0.6) * Math.cos(a + 0.12), (rd + 0.6) * Math.sin(a + 0.12), 0.7); }
      R.circle(Pp[0], Pp[1], 0.9, 'steel', 0.8); });
    m.script(drum, t => ({ x: D[0], y: D[1], a: drumA(t) }));
    const rw = m.kin(D[0], D[1], 0, 2);
    m.draw(rw, R => { R.poly(ratchet, 'steel', 1); R.circle(0, 0, 2, 'iron', 1); R.circle(0, 0, 0.8, 'paper', 0.8); });
    m.script(rw, t => ({ x: D[0], y: D[1], a: shaftA(t) + rho0 }));
    const beam = m.kin(0, yO, 0, 2); beam.label = 'beam';
    const arcHead = s => K.arcPts(0, 0, Ra, (s > 0 ? 0 : PI) - ext, (s > 0 ? 0 : PI) + ext, 18).concat(K.arcPts(0, 0, Ra - 3, (s > 0 ? 0 : PI) + ext, (s > 0 ? 0 : PI) - ext, 18));
    m.draw(beam, R => { R.rect(-Ra + 2, -1.8, 2 * Ra - 4, 3.6, 'wood', 1.1); for (const s of [-1, 1]) { R.poly(arcHead(s), 'wood', 1.1); for (const e of [-0.3, 0.3]) R.line(0, 0, (Ra - 3) * Math.cos((s > 0 ? 0 : PI) + e), (Ra - 3) * Math.sin((s > 0 ? 0 : PI) + e), 1.6); }
      R.circle(0, 0, 3.2, 'iron', 1.1); R.circle(0, 0, 1.2, 'paper', 1); });
    m.script(beam, t => ({ x: 0, y: yO, a: beta(t) }));
    m.addPin(beam, m.ground, 0, yO); m.addPin(fly, m.ground, D[0], D[1]);
    const yBase = D[1] - Rf - 2;
    m.drawUnder(R => { R.poly([[-4, 2], [4, 2], [5.5, yBase], [-5.5, yBase]], 'wood', 1.1); R.poly([[-5, D[1] + 4], [-22, yBase], [-17, yBase], [-3, D[1]]], 'wood', 1); R.poly([[5, D[1] + 4], [D[0] - 4, D[1] + 2], [D[0] - 4, D[1] - 2], [5, D[1]]], 'wood', 1); R.ground(-Ra - 12, yBase, D[0] + Rf + 4, yBase); });
    m.drawOver(R => { const t = m.phase(), b = beta(t);
      // the cords: each wraps its arc from its fastening to the vertical tangent, then hangs straight
      const cord = (s, yEnd) => { const c = s > 0 ? 0 : PI, from = s > 0 ? b + ext : b + PI - ext, pts = K.arcPts(0, yO, Ra + 0.5, from, c, 16); pts.push([s * (Ra + 0.5), yEnd]); R.rope(pts, 0.8); };
      cord(1, D[1]); const yBall = yO - 26 - Ra * b; cord(-1, yBall); R.circle(-Ra - 0.5, yBall - 2.6, 2.6, 'iron', 1.1); R.line(-Ra - 0.5, yBall - 5.2, -Ra - 0.5, yBall - 14, 0.8);
      // the pawl
      const ad = drumA(t), c = Math.cos(ad), s = Math.sin(ad), tip = pawlTip(t), pw = [D[0] + Pp[0] * c - Pp[1] * s, D[1] + Pp[0] * s + Pp[1] * c], tw = [D[0] + tip[0] * c - tip[1] * s, D[1] + tip[0] * s + tip[1] * c];
      R.line(pw[0], pw[1], tw[0], tw[1], 1.8); R.line(pw[0], pw[1], tw[0], tw[1], 0.9, 'steel'); R.circle(pw[0], pw[1], 0.7, 'paper', 0.6);
      if (P.on(t)) R.text('pawl driving', D[0], D[1] - rd - 4, { size: 9.5 }); });
    // ---- what must hold
    const t = () => m.phase();
    m.rel('the drum turns Ra/rd times the beam (the cord unwinds from it as it wraps on the arc)', () => beta(t()), drum, k, 1e-6, () => Math.cos(t()) > 0.1);
    m.rel('while the pawl drives, the fly-wheel turns with the drum', drum, fly, 1, 1e-6, () => P.on(t()) && P.on(t() - 0.02));
    m.touch('the fly-wheel never turns back', () => Math.max(0, shaftA(t() - 0.01) - shaftA(t())), 1e-12);
    m.touch('the drum never gets ahead of the ratchet (the pawl never passes a face)', () => Math.max(0, rho(t()) - rho0 - 1e-9), 1e-9);
    m.touch('the pawl catches a face each time: the fly-wheel goes on a whole number of teeth per stroke', () => P.err, 1e-9);
    m.measure('Fly-wheel', () => P.n + ' teeth per stroke');
    m.setView(-Ra - 10, yBase - 3, D[0] + Rf + 3, Ra * Math.sin(ext + B) + 6);
    m.analysis = {
      force: false, // no force block: the input is time through the cycle, not an effort: the rocking beam is the driver, and the pawl passes its effort to the fly-wheel only for part of each stroke
      input: { label: 'Cycle', unit: '°', fn: () => t() * 180 / PI },
      outputs: [{ label: 'Fly-wheel', unit: '°', fn: () => shaftA(t()) * 180 / PI }, { label: 'Drum', unit: '°', fn: () => drumA(t()) * 180 / PI }, { label: 'Beam', unit: '°', fn: () => beta(t()) * 180 / PI }],
      keys: ['travel', 'dwell'],
      notes: ['The pawl drives for ' + ((P.t2 - P.t1) / TAU * 100).toFixed(0) + '% of each stroke; the rest of the time the fly-wheel runs free. It goes on ' + P.n + ' teeth (' + (P.n * 360 / z).toFixed(0) + '°) per stroke.']
    };
  };
  S[360].params = [
    { key: 'Ra', label: 'Beam’s arcs, radius', min: 25, max: 50, step: 0.5, value: 37, unit: 'mm' },
    { key: 'rd', label: 'Drum, radius', min: 8, max: 20, step: 0.5, value: 14, unit: 'mm' },
    { key: 'amp', label: 'Swing of the beam each way', min: 8, max: 22, step: 1, value: 18, unit: '°' }
  ];
  S[360].feasible = p => p.Ra - p.rd < 12 ? 'The drum would be too close under the beam’s centre for the fly-wheel.' : null;
  S[360].note = 'Brown does not show what winds the drum back on the beam’s return; a spring in the drum is taken. The fly-wheel is taken to slow by a steady friction while free.';
})();
