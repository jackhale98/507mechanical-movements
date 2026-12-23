/* No. 194: mangle wheel with a single circle of pins: the pinion runs outside the pins and back inside them, so the wheel swings to and fro at equal speeds. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* ---- a mangle wheel, exact and kinematic (shared by Nos. 192-194; a copy is kept in each file) ----
     The pinion's centre runs round a closed path G in the wheel (the groove that guides its shaft); the pinion rolls on the toothed
     curve (or the row of pins) lying at its pitch radius rp to one side of G. Its shaft swings on a universal joint, so in the world
     the pinion's centre stays on one fixed ray from the wheel's axis: the wheel's angle is W(s) = alpha0 - arg G(s), s = distance
     along G. A circle rolling on a curve turns, relative to that curve, by (distance its centre travels) / rp, with the sign of the
     side it rolls on; so the pinion's own angle is W(s) + sigma s / rp + const. That is monotonic in s, so it is inverted once into a
     table, and a pinion turning at constant speed fixes s, the wheel and everything else.
     side = +1: teeth on the outward side of the loop G (the pinion runs inside a toothed channel, Nos. 192, 193);
     side = -1: a row of pins on the inward side (the pinion runs round a tongue of pins, No. 194).
     The tooth curve is made a whole number of pinion pitches long by the caller; teeth (or pins) are laid off along it from the point
     where, at the start, a space of the pinion faces the contact, so they interleave throughout. */
  function mangle(m, c) {
    const G = c.G, n = G.length, rp = c.rp, zp = c.zp, side = c.side, sig = -side, a0 = c.alpha0 ?? -PI / 2, p = TAU * rp / zp, mo = p / PI;
    const s = [0], T = [], N = [], arg = [];
    for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(G[i][0] - G[i - 1][0], G[i][1] - G[i - 1][1]));
    const Lg = s[n - 1] + Math.hypot(G[0][0] - G[n - 1][0], G[0][1] - G[n - 1][1]);
    for (let i = 0; i < n; i++) { const A = G[(i + n - 1) % n], B = G[(i + 1) % n], l = Math.hypot(B[0] - A[0], B[1] - A[1]); T.push([(B[0] - A[0]) / l, (B[1] - A[1]) / l]); N.push([T[i][1], -T[i][0]]); }
    let prev = Math.atan2(G[0][1], G[0][0]); for (let i = 0; i < n; i++) { let t = Math.atan2(G[i][1], G[i][0]); t = prev + K.wrap(t - prev); arg.push(t); prev = t; }
    const dir0 = [side * N[0][0], side * N[0][1]], rel0 = Math.atan2(dir0[1], dir0[0]) - PI / zp;
    const W = arg.map(t => a0 - t), psi = W.map((w, i) => w + rel0 + sig * s[i] / rp);
    const argEnd = arg[n - 1] + K.wrap(Math.atan2(G[0][1], G[0][0]) - arg[n - 1]), dW = -(argEnd - arg[0]); // 0 unless G goes round the axis
    const psiEnd = a0 - argEnd + rel0 + sig * Lg / rp, dPsi = psiEnd - psi[0], dirn = Math.sign(dPsi);
    // phase (pinion turning) -> s, by bisection in the monotonic table
    const at = ph => { const per = Math.abs(dPsi), k = Math.floor(ph / per), u = ph - k * per, target = u; // distance turned within this loop
      let lo = 0, hi = n; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (dirn * (psi[md] - psi[0]) <= target) lo = md; else hi = md; }
      const i = lo, j = (i + 1) % n, si = s[i], sj = j === 0 ? Lg : s[j], pi_ = psi[i], pj = j === 0 ? psiEnd : psi[j], wi = W[i];
      // within the step: the point on the path's own arc (not on its chord, whose corners would show as jumps of speed), found by secants
      let f = (target - dirn * (pi_ - psi[0])) / (dirn * (pj - pi_)), g, w;
      for (let it = 0; it < 4; it++) { g = G.at(i, f); w = wi + K.wrap(a0 - Math.atan2(g[1], g[0]) - wi);
        const e = target - dirn * (w + rel0 + sig * (si + (sj - si) * f) / rp - psi[0]); if (Math.abs(e) < 1e-13) break; f += e / (dirn * (pj - pi_)); }
      return { s: si + (sj - si) * f, g, W: w + k * dW, psi: psi[0] + dirn * ph, k, i }; };
    // the toothed curve (side +1) or the pin row (side -1): G offset by rp to the toothed side
    const Cp = G.map((q, i) => [q[0] + side * rp * N[i][0], q[1] + side * rp * N[i][1]]);
    const sc = [0]; for (let i = 1; i < n; i++) sc.push(sc[i - 1] + Math.hypot(Cp[i][0] - Cp[i - 1][0], Cp[i][1] - Cp[i - 1][1]));
    const Lc = sc[n - 1] + Math.hypot(Cp[0][0] - Cp[n - 1][0], Cp[0][1] - Cp[n - 1][1]);
    return { G, n, s, Lg, N, Cp, sc, Lc, p, mo, rp, zp, side, sig, a0, at, W, psi, rel0, dPsi, dirn, dW };
  }
  // the channel outline: the tooth curve with teeth standing into the channel (toward G) at multiples of the pitch
  function channel(M) {
    const out = [], { Cp, sc, N, p, mo, n, side } = M;
    for (let i = 0; i < n; i++) { const u = mod(sc[i] / p + 0.5, 1) - 0.5, au = Math.abs(u) * 4; // au: 0 at a tooth centre, 1 at the pitch-line flank, 2 mid-space
      let h; if (au < 0.62) h = -mo; else if (au < 1) h = -mo * (1 - au) / 0.38; else if (au < 1.22) h = 1.25 * mo * (au - 1) / 0.22; else h = 1.25 * mo;
      out.push([Cp[i][0] + side * h * N[i][0], Cp[i][1] + side * h * N[i][1]]); }
    return out;
  }
  function loop2(E, Ao, Ai, gam, nArc = 900, nU = 160) { // two arcs about E joined by U-turns at the top: the pinion's path, anticlockwise
    const mid = (Ao + Ai) / 2, rho = (Ao - Ai) / 2, ae = PI / 2 - gam + TAU, as = PI / 2 + gam, P = [];
    for (let i = 0; i < nArc; i++) { const t = as + (ae - as) * i / nArc; P.push([E[0] + Ao * Math.cos(t), E[1] + Ao * Math.sin(t)]); }
    const Uc = [E[0] + mid * Math.cos(ae), E[1] + mid * Math.sin(ae)]; for (let i = 0; i < nU; i++) { const t = ae + PI * i / nU; P.push([Uc[0] + rho * Math.cos(t), Uc[1] + rho * Math.sin(t)]); }
    for (let i = 0; i < nArc; i++) { const t = ae - (ae - as) * i / nArc; P.push([E[0] + Ai * Math.cos(t), E[1] + Ai * Math.sin(t)]); }
    const Us = [E[0] + mid * Math.cos(as), E[1] + mid * Math.sin(as)]; for (let i = 0; i < nU; i++) { const t = as + PI + PI * i / nU; P.push([Us[0] + rho * Math.cos(t), Us[1] + rho * Math.sin(t)]); }
    // the point a fraction f of a step past point i, on the arc itself
    P.at = (i, f) => { const on = (c, r, t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)], k = i + f, i2 = nArc + nU, i3 = i2 + nArc;
      return i < nArc ? on(E, Ao, as + (ae - as) * k / nArc) : i < i2 ? on(Uc, rho, ae + PI * (k - nArc) / nU) : i < i3 ? on(E, Ai, ae - (ae - as) * (k - i2) / nArc) : on(Us, rho, as + PI + PI * (k - i3) / nU); };
    return P;
  }
  // the gap angle at the top that makes the tooth curve a whole number of pitches long (bisection on the length)
  function gapFor(E, Ao, Ai, rp, zp, gam0) {
    const p = TAU * rp / zp, len = g => { const rho = (Ao - Ai) / 2; return (TAU - 2 * g) * (Ao + Ai) + TAU * rho + TAU * rp; };
    const Nt = Math.round(len(gam0) / p); let lo = 0.05, hi = 1.4; for (let i = 0; i < 60; i++) { const md = (lo + hi) / 2; if (len(md) > Nt * p) lo = md; else hi = md; } return (lo + hi) / 2;
  }
  function mangleScene(m, M, o) {
    const Rw = o.Rw, hub = o.hub ?? 5.5, chan = channel(M);
    m.baseSpeed = o.speed ?? 3;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'mangle wheel';
    const groove = M.G.map((q, i) => [q[0] + 0.7 * M.N[i][0], q[1] + 0.7 * M.N[i][1]]), groove2 = M.G.map((q, i) => [q[0] - 0.7 * M.N[i][0], q[1] - 0.7 * M.N[i][1]]);
    m.draw(wheel, R => { R.circle(0, 0, Rw, 'iron', 1.3); R.circle(0, 0, Rw - 1.4, null, 0.6);
      if (M.side > 0) R.poly(chan, 'paper', 1.1);
      else { R.poly(o.wall, 'paper', 1.1); }
      R.poly(groove, null, 0.7); R.poly(groove2, null, 0.7); // the groove that guides the pinion's shaft
      if (o.pins) for (const q of o.pins) { const g = R.g, t = Math.atan2(q[1], q[0]); g.save(); g.translate(q[0], q[1]); g.rotate(t); R.poly(K.arcPts(0, 0, 1, 0, TAU, 12).map(([x, y]) => [x * o.pinL, y * o.pinW]), 'iron', 1); g.restore(); }
      R.circle(0, 0, hub, 'iron', 1.1); R.circle(0, 0, hub * 0.55, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, hub * 0.55, 0, TAU, 24), 0.9); });
    m.script(wheel, ph => ({ x: 0, y: 0, a: M.at(ph).W }));
    const pin = m.kin(0, 0, 0, 3); pin.label = 'pinion';
    const outl = window.MechKit.gearOutline(M.zp, M.rp, M.mo, false);
    m.draw(pin, R => { R.gearBody(outl, M.rp, M.mo, 'steel', 'solid', 0.9); });
    m.script(pin, ph => { const q = M.at(ph), r = Math.hypot(q.g[0], q.g[1]); return { x: r * Math.cos(M.a0), y: r * Math.sin(M.a0), a: q.psi }; });
    let rMin = 1e9, rMax = 0; for (const q of M.G) { const r = Math.hypot(q[0], q[1]); rMin = Math.min(rMin, r); rMax = Math.max(rMax, r); }
    m.drawUnder(R => { const c = Math.cos(M.a0), s = Math.sin(M.a0); R.dash((rMin - 1) * c, (rMin - 1) * s, (Rw + 3) * c, (Rw + 3) * s, 0.8); });
    m.drawOver(R => { const c = Math.cos(M.a0), s = Math.sin(M.a0), q = M.at(m.phase()), r = Math.hypot(q.g[0], q.g[1]); R.circle(r * c, r * s, 0.8, 'ink', 0.5);
      R.text(o.caption ? o.caption(q) : '', 0, Rw + 4, { size: 11 }); });
    // checks: the pinion is in rolling contact with the tooth curve (its centre at rp from it) and clear of it everywhere
    const local = mm => { const q = M.at(mm.phase()); return q.g; };
    m.touch('the pinion\'s pitch circle touches the ' + (M.side > 0 ? 'toothed curve' : 'row of pins') + ' (centre at rp from it, never nearer)', mm => { const g = local(mm); let best = 1e9;
      for (const c of M.Cp) { const x = c[0] - g[0], y = c[1] - g[1], q = x * x + y * y; if (q < best) best = q; } return Math.sqrt(best) - M.rp; }, 0.02);
    // the pinion's centre stays on its ray from the axis (its shaft only swings radially)
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Pinion turned', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => M.at(mm.phase()).W * deg }, { force: false /* no force block: the shaft is guided by the groove: not a load */, label: 'Pinion shaft, from the axis', unit: 'mm', fn: mm => Math.hypot(M.at(mm.phase()).g[0], M.at(mm.phase()).g[1]) }],
      keys: ['travel', 'ratio', 'dwell', 'accel'],
      cycle: Math.abs(M.dPsi), samples: 2880 /* some eight turns of the pinion */, notes: ['One cycle: the pinion goes once round the groove, the wheel there and back.']
    };
    m.touch('the pinion\'s shaft only swings toward and from the axis', mm => { const P = pin.body.getPosition(); return Math.abs(-P.x * Math.sin(M.a0) + P.y * Math.cos(M.a0)); }, 1e-6);
    return { wheel, pin };
  }

  /* Brown's figure: one circle of pins (studs) on the wheel's face, broken at the top; the pinion runs in a channel round the row of pins,
     outside them one way and inside them on the way back, going round the end pin at each end. The channel (the groove of Brown's text,
     which guides the pinion's shaft and keeps it in gear) is the outer line and the heart-shaped inner line. Outside the pins the pinion
     drives the wheel the other way to itself, inside the same way, and since the pins are one circle the speed is the same both ways. */
  const mangle194 = (o = {}) => m => {
    const rp = o.rp ?? 5.4, zp = o.zp ?? 10, Rpin = o.Rpin ?? 21, p = TAU * rp / zp, wl = rp + 1.25 * p / PI + 0.5;
    // as many pins as leave room at the top for the channel to turn round the end pins (the two turns meet in the cusp of the heart)
    const nPins = o.pins ?? 1 + Math.floor((TAU - 2 * Math.asin((rp + wl) / Rpin) - 0.02) * Rpin / p);
    const Th = (nPins - 1) * p / Rpin, gam = (TAU - Th) / 2, E = [0, 0];
    const M = mangle(m, { G: loop2(E, Rpin + rp, Rpin - rp, gam), rp, zp, side: -1, alpha0: -PI / 2 });
    const pins = []; for (let i = 0; i < nPins; i++) { const t = PI / 2 + gam + i * p / Rpin; pins.push([Rpin * Math.cos(t), Rpin * Math.sin(t)]); }
    const wall = M.G.map((q, i) => [q[0] + wl * M.N[i][0], q[1] + wl * M.N[i][1]]);
    const onOuter = q => q.i < 900, onInner = q => q.i >= 1060 && q.i < 1960;
    const { wheel, pin } = mangleScene(m, M, { Rw: Rpin + rp + wl + 2.4, speed: 2.4, pins, pinL: 1.5, pinW: p * 0.2, wall, caption: q => onOuter(q) ? 'outside the pins: the wheel turns against the pinion' : onInner(q) ? 'inside the pins: with the pinion, at the same speed' : 'the pinion goes round the end pin' });
    const away = (q, i0, i1) => q.i > i0 + 25 && q.i < i1 - 25;
    m.rel('outside the pins: the wheel turns the other way, rp/R = ' + (rp / Rpin).toFixed(3) + ' times the pinion', pin, wheel, -rp / Rpin, 0.01, mm => away(M.at(mm.phase()), 0, 900));
    m.rel('inside the pins: the same way, at the same speed rp/R', pin, wheel, rp / Rpin, 0.01, mm => away(M.at(mm.phase()), 1060, 1960));
    const pinsOff = (() => { let w = 0; for (const q of pins) { let b = 1e9; for (let i = 0; i < M.n; i++) { const A = M.Cp[i], B = M.Cp[(i + 1) % M.n], dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((q[0] - A[0]) * dx + (q[1] - A[1]) * dy) / l2)); b = Math.min(b, Math.hypot(A[0] + t * dx - q[0], A[1] + t * dy - q[1])); } w = Math.max(w, b); } return w; })(); // measured once: the pins do not move on the wheel
    m.touch('the pins lie on the pinion\'s pitch circle path (the row is ' + (nPins - 1) + ' pitches long)', () => pinsOff, 0.01);
    m.measure('Wheel : pinion', () => (rp / Rpin).toFixed(3) + ' both ways');
    const Rw = Rpin + rp + wl + 2.4; m.setView(-Rw - 3, -Rw - 6, Rw + 3, Rw + 6);
  };
  S[194] = m => mangle194(m.params)(m);
  S[194].params = [
    { key: 'Rpin', label: 'Radius of the circle of pins', min: 12, max: 34, step: 0.5, value: 21, unit: 'mm' },
    { key: 'rp', label: 'Pinion pitch radius', min: 3, max: 8, step: 0.1, value: 5.4, unit: 'mm' },
    { key: 'zp', label: 'Pinion teeth', min: 7, max: 16, step: 1, value: 10, unit: '' }
  ];
  S[194].feasible = p => { const w = p.rp + 1.25 * 2 * p.rp / p.zp + 0.5; return p.Rpin - p.rp - w < 6.5 ? 'The channel inside the pins would run into the hub: a bigger circle of pins or a smaller pinion.' : (p.rp + w) / p.Rpin > 0.95 ? 'The pinion is too big for the circle of pins to leave room to turn at the ends.' : null; };
})();
