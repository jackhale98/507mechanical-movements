/* No. 35: a pinion drives an elliptical gear, kept in gear by a slotted bar and spring. Parametric (Tune panel): the ellipse's axes, teeth. */
(function () {
  'use strict';
  const { S, PI, TAU, deg, toothed, wrap } = window.SceneKit;
  S[35] = m => { // a pinion turning steadily drives an elliptical gear; the pinion's shaft runs in the slot of a bar that turns loosely on
    // the elliptical gear's shaft, and a spring in the slot keeps it in gear. The bar stays put (dir) and the pinion's shaft slides along it.
    // Exact rolling: in the ellipse's frame the pinion's centre runs on the curve parallel to the pitch ellipse at distance rp, and the
    // pinion turns by ds/rp + (turn of the normal) as the contact moves ds along the ellipse.
    const { a, b: bb, z, Nt } = m.params, dir = deg(130), M = 1440;
    const E = [], s = [0], nu = [], psi = [], Q = [];
    for (let i = 0; i <= M; i++) { const t = i / M * TAU; E.push([a * Math.cos(t), bb * Math.sin(t)]); if (i) s.push(s[i - 1] + Math.hypot(E[i][0] - E[i - 1][0], E[i][1] - E[i - 1][1])); }
    const Lp = s[M], pitch = Lp / Nt, mm = pitch / PI, rp = mm * z / 2;
    for (let i = 0; i <= M; i++) { const t = i / M * TAU, nx = bb * Math.cos(t), ny = a * Math.sin(t), h = Math.hypot(nx, ny);
      const q = [E[i][0] + rp * nx / h, E[i][1] + rp * ny / h]; Q.push(q);
      const n0 = Math.atan2(ny, nx), p0 = Math.atan2(q[1], q[0]);
      nu.push(i ? nu[i - 1] + wrap(n0 - nu[i - 1]) : n0); psi.push(i ? psi[i - 1] + wrap(p0 - psi[i - 1]) : p0); }
    // pinion's world angle when the contact is at i: W + (s/rp + nu + c); W = dir - psi. c puts a pinion gap on each ellipse tooth
    // (the ellipse's teeth are centred at s = pitch/4 + k pitch along its outline)
    const c = PI - 3 * PI / (2 * z), phiT = s.map((si, i) => dir - psi[i] + si / rp + nu[i] + c), Phi = phiT[M] - phiT[0];
    const at = ph => { const k = Math.floor((ph - phiT[0]) / Phi), f = ph - k * Phi; let lo = 0, hi = M;
      while (hi - lo > 1) { const md = (lo + hi) >> 1; if (phiT[md] <= f) lo = md; else hi = md; }
      const u = (f - phiT[lo]) / (phiT[hi] - phiT[lo]), ps = psi[lo] + (psi[hi] - psi[lo]) * u + k * TAU;
      return { W: dir - ps, rr: Math.hypot(Q[lo][0], Q[lo][1]) * (1 - u) + Math.hypot(Q[hi][0], Q[hi][1]) * u }; };
    const ell = E.slice(0, M).filter((q, i) => i % 4 === 0);
    const El = m.kin(0, 0, 0, 1); El.label = 'elliptical gear';
    m.draw(El, R => { toothed(R, ell, 'brass', pitch); R.circle(0, 0, 2.4, 'steel', 1); }); m.addPin(El, m.ground, 0, 0); m.mount(0, 0);
    const drv = m.body(-90, 90, 0); m.pivot(drv, -90, 90, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 0.5); m.drive(drv, 2.2);
    m.script(El, ph => ({ x: 0, y: 0, a: at(ph).W }));
    const pin = window.MechKit.gearOutline(z, rp, mm, false), slot = [Math.min(12, bb + rp - 2.9), Math.max(28, a + rp + 6.1)], barL = slot[1] + 2;
    const centre = ph => { const rr = at(ph).rr; return [rr * Math.cos(dir), rr * Math.sin(dir)]; };
    m.drawOver(R => { const ph = m.phase(), rr = at(ph).rr, [cx, cy] = centre(ph), g = R.g;
      g.save(); g.rotate(dir); R.link(barL, 4.4, 'iron', [0], slot, []);
      // the spring between the end of the slot and the pinion's bearing
      const x0 = rr + 1.6, x1 = slot[1] - 0.5, n = 7, zz = [[x0, 0]]; for (let k = 1; k < 2 * n; k++) zz.push([x0 + (x1 - x0) * k / (2 * n), (k % 2 ? 1 : -1) * 1.1]); zz.push([x1, 0]); R.polyline(zz, 'ink', 0.7);
      g.restore();
      g.save(); g.translate(cx, cy); g.rotate(ph); R.gearBody(pin, rp, mm, 'steel', 'solid', 0.8); g.restore();
      R.circle(cx, cy, R.lw(3), 'paper', 1); });
    // checks, from the poses alone: the pinion's pitch circle touches the pitch ellipse; at the contact the two surfaces move together
    // (no slip); the ellipse turns the other way to the pinion; the pinion's shaft stays inside the slot
    const near = (ph, W) => { const [cx, cy] = centre(ph), cw = Math.cos(-W), sw = Math.sin(-W), x = cx * cw - cy * sw, y = cx * sw + cy * cw; let best = 1e9, bi = 0;
      for (let i = 0; i < M; i++) { const dd = Math.hypot(E[i][0] - x, E[i][1] - y); if (dd < best) { best = dd; bi = i; } } return { dist: best, i: bi }; };
    m.touch('pinion pitch circle touches the pitch ellipse', mm2 => near(mm2.phase(), El.body.getAngle()).dist - rp, 0.03);
    let prev = null;
    m.touch('no slip at the contact', mm2 => { const ph = mm2.phase(), W = El.body.getAngle(), P = centre(ph), pv = prev; prev = { ph, W, P }; if (!pv || Math.abs(ph - pv.ph) < 1e-5) return 0;
      const dt = ph - pv.ph, wE = wrap(W - pv.W) / dt, wP = 1, vP = [(P[0] - pv.P[0]) / dt, (P[1] - pv.P[1]) / dt];
      const { i } = near(ph, W), cw = Math.cos(W), sw = Math.sin(W), C = [E[i][0] * cw - E[i][1] * sw, E[i][0] * sw + E[i][1] * cw];
      const vE = [-wE * C[1], wE * C[0]], vQ = [vP[0] - wP * (C[1] - P[1]), vP[1] + wP * (C[0] - P[0])];
      const tx = -(C[1] - P[1]) / rp, ty = (C[0] - P[0]) / rp; return ((vQ[0] - vE[0]) * tx + (vQ[1] - vE[1]) * ty) / rp; }, 0.03);
    m.rel('the ellipse turns against the pinion (direction; its speed varies about this mean)', drv, El, -rp * TAU / Lp, 0.5);
    m.touch('pinion shaft stays in the slot', mm2 => { const rr = at(mm2.phase()).rr; return Math.max(0, slot[0] + 1 - rr, rr - (slot[1] - 1)); }, 0.001);
    const grow = (u, v) => [Math.min(u[0], v[0]), Math.min(u[1], v[1]), Math.max(u[2], v[2]), Math.max(u[3], v[3])], R2D = 180 / PI;
    const ext = Math.max(a + 2 * mm, barL * Math.abs(Math.cos(dir)) + 3);
    m.setView(...grow([-30, -24, 30, 30], [-ext - 2, -a - 2 * mm - 2, a + 2 * mm + 2, Math.max(a + 2 * mm, barL * Math.sin(dir) + 3) + 2]));
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm2 => mm2.phase() * R2D },
      outputs: [{ label: 'Elliptical gear', unit: '°', fn: () => El.body.getAngle() * R2D }, { label: 'Pinion’s shaft along the slot', unit: 'mm', fn: mm2 => at(mm2.phase()).rr, force: false /* no force block: the pinion’s shaft is let float in the slot by its spring; it carries no load */ }],
      keys: ['ratio', 'accel'], cycle: Phi,
      extra: [{ label: 'Ellipse speed, least', unit: '× the pinion', reduce: 'value', fn: () => rp / a, digits: 3 }, { label: 'most', unit: '× the pinion', reduce: 'value', fn: () => rp / bb, digits: 3 },
        { label: 'Travel of the pinion’s shaft in the slot', unit: 'mm', reduce: 'value', fn: () => a - bb }]
    };
    m.measure('Ellipse turns per pinion turn', () => (rp * TAU / Lp).toFixed(3) + ' on average');
  };
  S[35].params = [
    { key: 'a', label: 'Ellipse, half the long axis', min: 12, max: 26, step: 0.5, value: 18, unit: 'mm' },
    { key: 'b', label: 'Ellipse, half the short axis', min: 7.5, max: 17, step: 0.5, value: 11, unit: 'mm' },
    { key: 'z', label: 'Teeth on the pinion', min: 6, max: 10, step: 1, value: 8, unit: '' },
    { key: 'Nt', label: 'Teeth on the elliptical gear', min: 24, max: 60, step: 1, value: 30, unit: '' }
  ];
  // the pinion's pitch circle must fit the sharpest bend of the ellipse (radius b^2 / a at the ends of the long axis)
  S[35].feasible = p => p.b >= p.a ? 'The long axis must be longer than the short one.' : (() => { const h = ((p.a - p.b) / (p.a + p.b)) ** 2, L = Math.PI * (p.a + p.b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))), rp = L / p.Nt / Math.PI * p.z / 2;
    return 1.25 * (L / p.Nt / Math.PI) > 0.5 * p.b * p.b / p.a ? 'The teeth are too coarse for the sharp ends of the ellipse: use more teeth on it, or a rounder ellipse.' : rp > 0.45 * p.b ? 'The pinion is too large beside this ellipse: use fewer teeth on the pinion or more on the ellipse.' : null; })();
})();
