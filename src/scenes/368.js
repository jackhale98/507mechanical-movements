/* No. 368: describing a spiral (helix) on a cylinder: one spur wheel turns the cylinder through bevel wheels and moves the marking point along it by a rack. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  // ---- a little orthographic 3D for turning frustums (x right, y up, z toward the viewer) ----
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm3 = a => mul3(a, 1 / Math.hypot(a[0], a[1], a[2]));
  function hull(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); }
  // frustum from centre c0 (radius r0) to c1 (radius r1), turned by ang about c0->c1 (right-hand rule); o.n surface lines (teeth)
  function frustum(R, c0, c1, r0, r1, ang, o = {}) {
    const a = nrm3(sub3(c1, c0)), t = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = nrm3(cross3(a, t)), v = cross3(a, u), L = Math.hypot(...sub3(c1, c0));
    const ring = (c, r, b) => add3(c, add3(mul3(u, r * Math.cos(b)), mul3(v, r * Math.sin(b)))), pts = [];
    for (let i = 0; i < 40; i++) { const b = i / 40 * TAU; pts.push(ring(c0, r0, b), ring(c1, r1, b)); }
    R.poly(hull(pts.map(p => [p[0], p[1]])), o.fill || 'iron', 1.1);
    for (let k = 0; k < (o.n || 0); k++) { const b = ang + k / o.n * TAU, e = add3(mul3(u, Math.cos(b)), mul3(v, Math.sin(b))), nz = e[2] * L - a[2] * (r1 - r0);
      if (nz <= 0.05 * L) continue; const p = ring(c0, r0, b), q = ring(c1, r1, b); R.line(p[0], p[1], q[0], q[1], 0.4 + 0.6 * nz / Math.hypot(L, r1 - r0)); }
    for (const [c, r, s] of [[c1, r1, 1], [c0, r0, -1]]) if (r > 0 && s * a[2] > 0.02) { const d = []; for (let i = 0; i < 40; i++) { const p = ring(c, r, i / 40 * TAU); d.push([p[0], p[1]]); }
      R.poly(d, o.face || o.fill || 'iron', 1); if (o.mark) { const p = ring(c, r * 0.8, ang); R.line(c[0], c[1], p[0], p[1], 1.4); } }
  }
  /* Brown's figure: across the top, a shaft carrying at its left end an upright bevel wheel, which drives a flat bevel wheel on the
     cylinder's upright spindle, and at its right a spur wheel, which drives an upright rack hanging in front of it; the rack's lower
     end carries the marking point against the cylinder. Turning the shaft turns the cylinder and moves the point along it together,
     so the point draws a helix of lead 2 pi Rg zh/zv (rack travel per turn of the cylinder). The shaft is turned one way and then back;
     the point goes over the same line again. With the turning used here the point climbs and the new line comes round to the front.
     The bevels are drawn in true projection; about axes pointing away from their apex they turn opposite ways, as their teeth. */
  S[368] = m => {
    const zv = Math.round(m.params.zv), zh = Math.round(m.params.zh), Rg = m.params.Rg, Lo = 13, Li = 8, dv = Math.atan2(zv, zh), dh = PI / 2 - dv;
    const yS = 30, xa = -12, Ap = [xa, yS, 0], Rc = 12, xg = 26, yc0 = -40, yc1 = 0, yb = 6, H = 30, Th = H / Rg, Tc = 14, zg = Math.max(12, Math.round(Rg * 2.4));
    const pg = TAU * Rg / zg, lead = TAU * Rg * zh / zv;
    m.baseSpeed = 1;
    const th = t => -Th * (0.5 - 0.5 * Math.cos(TAU * t / Tc));     // the top shaft (about +x)
    const hb = t => -th(t) * zv / zh;                                 // the flat bevel, about its axis pointing down from the apex
    const cyl = t => -hb(t);                                          // the cylinder, about +y
    const rackY = th0 => -th0 * Rg;                                   // the rack rises as the shaft turns back (its front face moves up)
    const yM0 = yc0 + 5, yM = t => yM0 + rackY(th(t)), Lr = yS + Rg + 3 - yM0;   // the rack: still in gear at its lowest
    m.drawUnder(R => {
      R.rect(-40, yb, 82, 3, 'wood', 1.1); R.ground(-40, yc0 - 4, 42, yc0 - 4); R.rect(xa - 3, yc0 - 4, 6, 4, 'iron', 1);
      for (const x of [-4, 16, 38]) R.rect(x - 1.5, yb + 3, 3, yS - yb - 3, 'wood', 1);
      R.rect(xg - 4, yb - 1, 8, 5, 'iron', 1);
    });
    m.drawOver(R => {
      const t = m.phase(), a = th(t), c = cyl(t), g = R.g;
      // the cylinder and its spindle; the helix drawn on it so far
      R.rect(xa - 1.2, yc1, 2.4, yS - yc1 - Lo * Math.cos(dh), 'steel', 1);
      K.drumSide(R, xa, (yc0 + yc1) / 2, yc1 - yc0, 2 * Rc, c, { r: Rc, fill: 'paper', pitch: 4, shaft: false, vertical: true });
      const pts = []; let run = [];
      for (let i = 0; i <= 240; i++) { const t2 = i / 240 * Th, aa = c + t2 * zv / zh, p = [xa + Rc * Math.cos(aa), yM0 + t2 * Rg];   // the mark made with the shaft at -t2
        if (Math.sin(aa) < 0) run.push(p); else { if (run.length > 1) pts.push(run); run = []; } }
      if (run.length > 1) pts.push(run);
      for (const r of pts) R.polyline(r, 'accent', 1.3);
      // the top shaft, bevel wheels and spur wheel
      R.rect(xa + Lo * Math.cos(dv) - 1, yS - 1.3, 52, 2.6, 'steel', 1);
      frustum(R, [xa + Li * Math.cos(dv), yS, 0], [xa + Lo * Math.cos(dv), yS, 0], Li * Math.sin(dv), Lo * Math.sin(dv), a, { n: zv, fill: 'brass' });
      frustum(R, [xa, yS - Li * Math.cos(dh), 0], [xa, yS - Lo * Math.cos(dh), 0], Li * Math.sin(dh), Lo * Math.sin(dh), hb(t), { n: zh, fill: 'brass' });
      K.drumSide(R, xg, yS, 7, 2 * Rg, -a, { r: Rg, fill: 'iron', teeth: true, pitch: pg, shaft: false });
      // the rack in front of the spur wheel, with the marking arm and point at its foot
      const y0 = yM(t); R.rect(xg - 2, y0, 4, Lr, 'steel', 1);
      for (let k = 1; k < Lr / pg; k++) R.line(xg - 2, y0 + k * pg, xg + 2, y0 + k * pg, 0.9);
      R.rect(xa + Rc + 2, y0 - 1, xg - 2 - xa - Rc - 2, 2, 'steel', 1); R.poly([[xa + Rc + 2, y0 - 1.2], [xa + Rc + 2, y0 + 1.2], [xa + Rc, y0]], 'steel', 1);
      R.arrowArc(xg + 8, yS, 5, PI * 0.3, -PI * 0.3);
    });
    // ---- what must hold
    const fwd = mm => Math.sin(TAU * mm.phase() / Tc) > 0.05;
    m.rel('the flat bevel turns zv/zh times the shaft, the opposite way about axes pointing from the apex', mm => th(mm.phase()), mm => hb(mm.phase()), -zv / zh, 1e-9, fwd);
    m.rel('the rack moves Rg per radian of the spur wheel (its pitch line on the wheel’s pitch circle)', mm => th(mm.phase()), mm => yM(mm.phase()), -Rg, 1e-9, fwd);
    m.rel('the point climbs one lead (2π Rg zh/zv) per turn of the cylinder (clockwise seen from above)', mm => cyl(mm.phase()) / TAU, mm => yM(mm.phase()), -lead, 1e-9, fwd);
    m.touch('the point stays on the cylinder’s length', mm => Math.max(0, yc0 - yM(mm.phase()), yM(mm.phase()) - yc1), 1e-9);
    m.touch('the rack reaches the spur wheel at its lowest', mm => Math.max(0, yS + 1 - (yM(mm.phase()) + Lr)), 1e-9);
    m.touch('the bevels’ pitch cones meet on one line (cone angles add to 90°)', () => Math.abs(Lo * Math.sin(dv) / zv - Lo * Math.sin(dh) / zh), 1e-9);
    m.measure('Helix', () => 'lead ' + lead.toFixed(1) + ' mm per turn of the cylinder');
    m.analysis = { cycle: Tc, input: { label: 'Top shaft (turned back)', unit: '°', fn: mm => -th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'The point on the cylinder, opened out', kind: 'path', unit: 'mm', x: mm => -Rc * cyl(mm.phase()), y: mm => yM(mm.phase()) - yM0, origin: [0, 0], originLabel: 'round the cylinder, along it (mm)', line: { label: 'Off a straight line (a true helix opens out straight)' } },
        { label: 'Cylinder', unit: '°', fn: mm => cyl(mm.phase()) * 180 / PI }, { label: 'Marking point', unit: 'mm', force: false /* a marker: it carries no load */, fn: mm => yM(mm.phase()) - yM0 }],
      keys: ['travel', 'ratio'], extra: [{ label: 'Lead of the helix', unit: 'mm', reduce: 'value', fn: () => lead }] };
    m.setView(-40, yc0 - 6, 42, yM0 + Lr + H + 3);
  };
  S[368].params = [
    { key: 'zv', label: 'Teeth on the upright bevel', min: 10, max: 36, step: 1, value: 24, unit: '' },
    { key: 'zh', label: 'Teeth on the flat bevel (cylinder’s)', min: 10, max: 36, step: 1, value: 16, unit: '' },
    { key: 'Rg', label: 'Spur wheel pitch radius', min: 4, max: 10, step: 0.5, value: 6, unit: 'mm' }
  ];
  S[368].note = 'Brown gives no proportions; the tooth numbers here are chosen to put more than one turn of the helix on the cylinder. The shaft is turned one way and back, the point going over the same line again.';
})();
