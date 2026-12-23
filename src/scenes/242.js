/* No. 242: hoist brake. Pulling the lever down draws the strap's ends out, and the strap tightens on the brake-wheel. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  // angle of a wheel whose speed runs linearly between knots [t, w] over one period T (closed form), and its gain per period
  function speedProfile(knots, T) {
    const seg = []; let A = 0; for (let i = 0; i + 1 < knots.length; i++) { const [t0, w0] = knots[i], [t1, w1] = knots[i + 1]; seg.push([t0, t1, w0, w1, A]); A += (w0 + w1) / 2 * (t1 - t0); }
    const per = A;
    return { per, at: t => { const c = Math.floor(t / T), u = t - c * T; for (const [t0, t1, w0, w1, a] of seg) if (u <= t1) { const x = u - t0; return c * per + a + w0 * x + (w1 - w0) / (t1 - t0) * x * x / 2; } return (c + 1) * per; },
      w: t => { const u = mod(t, T); for (const [t0, t1, w0, w1] of seg) if (u <= t1) return w0 + (w1 - w0) * (u - t0) / (t1 - t0); return knots[0][1]; } };
  }
  /* Brown's arrangement: the brake-wheel with the strap round its left side; the strap's ends are pinned to the two short arms of
     the lever (U above, L below), whose fulcrum B is fixed; the long arm is the handle. Pulled down, the lever turns clockwise and
     carries both pins away from the wheel along the strap's runs, so the strap must close on the wheel. Proportions from Brown's
     figure; there the lever is nearly up. Its slack, when the lever is up, is small, as in a real brake.
     The strap is found from its length at every lever angle (it lies on a circle about the wheel's centre, clear of the rim, with
     straight runs on tangents to the pins); the wheel's speed is set by a simple cycle: free, gripped and stopped, released. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), k = P.R / 22;
    const C = [0, 0], Rw = P.R, bt = 1.1, rho0 = Rw + bt / 2;                   // strap centre line lies at rho0 when tight
    const B = [33.6 * k, -3.9 * k], U0 = [28.6 * k, 2.1 * k], L0 = [26.9 * k, -5.3 * k], hd = Math.atan2(3.7, 19.9), H0 = [B[0] + P.H * Math.cos(hd), B[1] + P.H * Math.sin(hd)];
    const thR = o.rest ?? 0.1, slack = P.slack, T = o.period ?? 9, w0 = o.w ?? -0.9;
    const at = (P, th) => { const r = rotP([P[0] - B[0], P[1] - B[1]], th); return [B[0] + r[0], B[1] + r[1]]; };
    const path = (th, rho) => K.loopPath([{ c: at(U0, th), r: 0 }, { c: C, r: rho, s: 1 }, { c: at(L0, th), r: 0 }], false);
    // the strap's length: with the lever up (at thR, a little above Brown's pose) it stands `slack` clear of the rim all round;
    // the lever is pulled down to thG, where the strap lies on the rim (the length of the path falls steadily from thG to thR)
    const Lb = path(thR, rho0 + slack).len;
    let thG; { let lo = thR - 1.2, hi = thR; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (path(mid, rho0).len > Lb) lo = mid; else hi = mid; } thG = (lo + hi) / 2; }
    const rhoOf = th => { let lo = rho0 - 3, hi = rho0 + 6; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (path(th, mid).len > Lb) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    // the cycle: lever up (free), pulled down (2-3 s), wheel brought to rest (3-4.6), held, released (6.2-7.2), free again
    const pull = t => { const u = mod(t, T); return smooth(u - 2) * (1 - smooth(u - 6.2)); };
    const lev = t => thR + (thG - thR) * pull(t);                              // lever angle from Brown's pose: + = raised
    const sp = speedProfile([[0, w0], [3, w0], [4.6, 0], [6.4, 0], [7.6, w0], [T, w0]], T);
    const held = t => { const u = mod(t, T); return u > 3.02 && u < 6.18; }, free = t => { const u = mod(t, T); return u < 1.98 || u > 7.65; };
    m.baseSpeed = 1;
    const wheel = m.kin(C[0], C[1], 0, 1); wheel.label = 'brake-wheel';
    m.draw(wheel, R => { R.circle(0, 0, Rw, 'iron', 1.2); R.circle(0, 0, Rw - 2.4, null, 0.7);
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; R.circle(0.55 * Rw * Math.cos(a), 0.55 * Rw * Math.sin(a), 1.4, 'paper', 0.9); }
      R.circle(0, 0, 0.34 * Rw, 'iron', 1.1); R.circle(0, 0, 4, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(4, 24), 0.9); R.circle(0, 0, 4, null, 1.1); });
    m.script(wheel, t => ({ x: C[0], y: C[1], a: sp.at(t) }));
    const lever = m.kin(B[0], B[1], 0, 3); lever.label = 'lever';
    const loc = P => [P[0] - B[0], P[1] - B[1]];
    m.draw(lever, R => { const u = loc(U0), l = loc(L0), h = loc(H0), g = R.g;
      for (const [q, w] of [[h, 2], [u, 2.2], [l, 2.2]]) { const L = Math.hypot(q[0], q[1]); g.save(); g.rotate(Math.atan2(q[1], q[0])); R.link(L, w, 'steel', [], null, []); g.restore(); }
      R.circle(0, 0, 2.4, 'steel', 1.1); R.circle(u[0], u[1], 1.5, 'steel', 1); R.circle(l[0], l[1], 1.5, 'steel', 1); R.circle(u[0], u[1], 0.6, 'paper', 0.8); R.circle(l[0], l[1], 0.6, 'paper', 0.8); });
    m.script(lever, t => ({ x: B[0], y: B[1], a: lev(t) }));
    m.drawUnder(R => { R.rect(B[0] - 1.2, B[1] - 9, 2.4, 9, 'iron', 1); R.rect(B[0] - 5, B[1] - 11, 10, 2, 'iron', 1); R.hatchRect(B[0] - 5, B[1] - 11, 10, 2, 1.2); });
    const strap = m.kin(0, 0, 0, 2); strap.label = 'strap';   // drawn in world coordinates, between the wheel and the lever
    m.draw(strap, R => { const th = lev(m.phase()), p = path(th, rhoOf(th)); R.polyline(p.pts, 'ink', (bt + 0.45) / R.px); R.polyline(p.pts, 'wood', bt / R.px); });
    m.drawOver(R => { const t = m.phase();
      R.pinAt(B[0], B[1]);
      R.text(held(t) ? 'lever down: the strap grips, the wheel is held' : pull(t) > 0.01 && pull(t) < 0.99 ? (mod(t, T) < 4 ? 'lever pulled down: the strap closes on the wheel' : 'lever let go: the strap slackens') : 'lever up: the strap stands clear of the wheel', 14 * k, -Rw - 9, { size: 10 });
      if (Math.abs(sp.w(t)) > 0.05) R.arrowArc(C[0], C[1], 0.68 * Rw, 2.2, 1.5);
    });
    m.rel('the wheel runs freely (clockwise) while the strap is slack', mm => mm.phase(), mm => sp.at(mm.phase()), w0, 0.01, mm => free(mm.phase()));
    m.rel('the wheel stands while the strap grips', mm => mm.phase(), mm => sp.at(mm.phase()), 0, 0.01, mm => { const u = mod(mm.phase(), T); return u > 4.65 && u < 6.35; });
    m.touch('the strap keeps its length', mm => { const th = lev(mm.phase()); return path(th, rhoOf(th)).len - Lb; }, 1e-6);
    m.touch('the strap never cuts into the wheel', mm => Math.max(0, rho0 - rhoOf(lev(mm.phase()))), 1e-6);
    m.touch('while the lever is down the strap lies on the rim', mm => held(mm.phase()) ? rhoOf(lev(mm.phase())) - rho0 : 0, 1e-6);
    m.touch('the handle going down closes the strap (and up opens it)', mm => { const t = mm.phase(), a = lev(t), b = lev(t + 0.02); if (Math.abs(a - b) < 1e-6) return 0;
      const dy = at(H0, b)[1] - at(H0, a)[1], dr = rhoOf(b) - rhoOf(a); return Math.sign(dy) === Math.sign(dr) ? 0 : 1; }, 0.5);
    // the grip, for a steady pull square to the handle: the strap's two runs bear on the lever at their distances from the fulcrum, and on the
    // rim the tight end (below: the wheel drags the strap upward on its left side) pulls e^(friction × wrap) times the slack one
    const GF = 200, mu = 0.3, grips = (() => { const p = path(thG, rho0).pts, n = p.length, dir = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const u = dir(p[0], p[1]), l = dir(p[n - 1], p[n - 2]), arm = (q, d) => Math.abs((q[0] - B[0]) * d[1] - (q[1] - B[1]) * d[0]); let wrapA = 0; for (let i = 1; i + 2 < n; i++) wrapA += Math.abs(K.wrap(Math.atan2(p[i + 1][1], p[i + 1][0]) - Math.atan2(p[i][1], p[i][0])));
      const e = Math.exp(mu * wrapA), slackT = GF * P.H / (arm(p[0], u) + e * arm(p[n - 1], l)); return { wrap: wrapA, ratio: e, torque: slackT * (e - 1) * rho0 / 1000 }; })();
    m.measure('Strap clearance', () => (rhoOf(lev(m.phase())) - rho0).toFixed(2) + ' mm');
    m.setView(...(o.view || [Math.min(-28, -Rw - 6), Math.min(-36, -Rw - 14), Math.max(58, at(H0, thR)[0] + 5, at(H0, thG)[0] + 5), Math.max(30, Rw + 8, at(H0, thR)[1] + 5)]));
    m.analysis = { cycle: T, input: { label: 'Time in the cycle', unit: 's', fn: mm => mod(mm.phase(), T) },
      outputs: [{ label: 'Strap clearance', unit: 'mm', fn: mm => rhoOf(lev(mm.phase())) - rho0 }, { label: 'Handle end, height', unit: 'mm', fn: mm => at(H0, lev(mm.phase()))[1] }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Lever swing from free to gripping', unit: '°', reduce: 'value', fn: () => (thR - thG) * 180 / PI,
        warn: v => v > 40 ? 'The lever must swing ' + v.toFixed(0) + '° before the strap grips: too much slack for the arms.' : null },
        { label: 'Strap laps the wheel for', unit: '°', reduce: 'value', fn: () => grips.wrap * 180 / PI, digits: 0 }, { label: 'Pull at its tight end ÷ slack end (friction 0.3)', unit: '×', reduce: 'value', fn: () => grips.ratio, digits: 2 },
        { label: 'Holding torque, for ' + GF + ' N on the handle', unit: 'N·m', reduce: 'value', fn: () => grips.torque }],
      notes: ['The strap\u2019s ends are pinned to the lever on short arms, so a long pull on the handle takes up only a little slack, with a large purchase.'] };
  };
  S[242] = fn();
  S[242].note = "Brown says the strap's ends are drawn toward each other; with both ends pinned to the one lever their distance cannot change, so here (as his figure implies) pulling the lever down carries both ends away from the wheel, which tightens the strap.";
  S[242].params = [
    { key: 'R', label: 'Brake-wheel radius', min: 14, max: 30, step: 0.5, value: 22, unit: 'mm' },
    { key: 'H', label: 'Handle, from the fulcrum', min: 10, max: 40, step: 0.5, value: 20.2, unit: 'mm' },
    { key: 'slack', label: 'Strap clearance with the lever up', min: 0.2, max: 1.5, step: 0.05, value: 0.5, unit: 'mm' }
  ];
})();
