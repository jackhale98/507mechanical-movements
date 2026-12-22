/* No. 148: a pinion turns a large spur-gear whose face carries a closed cam-groove; a crank (lever) with its roller in the groove swings to and fro. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;
  const meshA = (ang, th1, z1, z2) => ang + PI - (PI - z1 * (ang - th1)) / z2;

  /* Brown's figure: the pinion at the left gears with the large spoked wheel; on the wheel's face is a closed groove, longer across than
     up and down; the crank is jointed to the frame at the right and reaches across the wheel to a roller in the groove. As the wheel
     turns, the groove carries the roller up and down twice a turn and the crank swings to and fro about its joint.
     The crank's angle is solved each frame so that its roller lies on the groove's centre line (r(f) = r0 + a cos 2f, wheel frame).
     Parameters: wheel and pinion teeth zw, zp (module mm), groove r0 and a, crank pivot Pv and length Lk. */
  const grooveCrank = (o = {}) => m => {
    const mm = o.mm ?? 2.5, zw = o.zw ?? 40, zp = o.zp ?? 12, rw = mm * zw / 2, rp = mm * zp / 2, r0 = o.r0 ?? 33, a = o.a ?? 9, Pv = o.Pv ?? [78, 11], Lk = o.Lk ?? 85, gw = 2.6;
    const Cp = [-(rw + rp), 0];
    const rf = f => r0 + a * Math.cos(2 * f);
    const thw = t => -t, thp = t => meshA(PI, thw(t), zw, zp); // the wheel turns clockwise
    const g = (b, th) => { const q = [Pv[0] + Lk * Math.cos(b), Pv[1] + Lk * Math.sin(b)], f = Math.atan2(q[1], q[0]) - th; return Math.hypot(q[0], q[1]) - rf(f); };
    const b0 = PI - Math.asin((24 - Pv[1]) / Lk);
    // the crank's angle: the root of g nearest its rest angle b0 (the roller is in the upper part of the groove)
    const beta = t => { const th = thw(t), N = 160, lo = b0 - 0.35, hi = b0 + 0.35; let best = null;
      for (let i = 0; i < N; i++) { let x0 = lo + (hi - lo) * i / N, x1 = lo + (hi - lo) * (i + 1) / N, g0 = g(x0, th), g1 = g(x1, th); if (g0 * g1 > 0) continue;
        for (let k = 0; k < 40; k++) { const xm = (x0 + x1) / 2, gm = g(xm, th); if (g0 * gm <= 0) { x1 = xm; } else { x0 = xm; g0 = gm; } }
        const r = (x0 + x1) / 2; if (best === null || Math.abs(r - b0) < Math.abs(best - b0)) best = r; }
      return best ?? b0; };
    // groove edges, wheel frame
    const band = []; for (let i = 0; i <= 240; i++) band.push(i / 240 * TAU);
    const edge = off => band.map(f => { const r = rf(f), dr = -2 * a * Math.sin(2 * f), nx = r * Math.cos(f) + dr * Math.sin(f), ny = r * Math.sin(f) - dr * Math.cos(f), L = Math.hypot(nx, ny);
      return [r * Math.cos(f) + off * nx / L, r * Math.sin(f) + off * ny / L]; });
    const eo = edge(gw), ei = edge(-gw);
    m.baseSpeed = 0.6;
    m.drawUnder(R => { R.rect(-rw - 2 * rp - 8, -4, 2 * rw + 2 * rp + Pv[0] - rw + 18, 8, 'iron', 1); R.rect(-rw - 2 * rp - 8, -14, 12, 28, 'iron', 1.1); R.rect(Pv[0] - 6, -10, 12, 28, 'iron', 1.1); });
    const wh = m.gear({ x: 0, y: 0, z: zw, m: mm, fill: 'brass', kin: true, layer: 1, web: 'spokes' }); wh.label = 'large gear';
    m.draw(wh, R => { const G = R.g; G.beginPath(); G.moveTo(eo[0][0], eo[0][1]); for (const p of eo) G.lineTo(p[0], p[1]); G.closePath(); G.moveTo(ei[0][0], ei[0][1]); for (const p of ei) G.lineTo(p[0], p[1]); G.closePath();
      G.fillStyle = R.colors.paper; G.fill('evenodd'); R.polyline(eo, 'ink', 1, true); R.polyline(ei, 'ink', 1, true); });
    m.script(wh, t => ({ x: 0, y: 0, a: thw(t) }));
    const pn = m.gear({ x: Cp[0], y: Cp[1], z: zp, m: mm, fill: 'steel', kin: true, layer: 2 }); pn.label = 'pinion';
    m.script(pn, t => ({ x: Cp[0], y: Cp[1], a: thp(t) }));
    m.addPin(wh, m.ground, 0, 0); m.addPin(pn, m.ground, Cp[0], Cp[1]);
    const cr = m.kin(Pv[0], Pv[1], 0, 4); cr.label = 'crank';
    m.draw(cr, R => { R.link(Lk, 3.4, 'steel', [0], null, []); R.circle(Lk, 0, gw - 0.3, 'steel', 1.1); R.circle(Lk, 0, 0.8, 'paper', 0.8); });
    m.script(cr, t => ({ x: Pv[0], y: Pv[1], a: beta(t) }));
    m.addPin(cr, m.ground, Pv[0], Pv[1]);
    m.rel('pinion and wheel turn opposite ways, as zw : zp', wh, pn, -zw / zp, 0.01);
    m.touch('the crank\'s roller rides on the groove\'s centre line', mm2 => { const b = cr.body.getAngle(), q = [Pv[0] + Lk * Math.cos(b), Pv[1] + Lk * Math.sin(b)], th = wh.body.getAngle(), f = Math.atan2(q[1], q[0]) - th; return Math.hypot(q[0], q[1]) - rf(f); }, 0.01);
    let lo = 1e9, hi = -1e9; for (let i = 0; i < 360; i++) { const b = beta(i / 360 * TAU); lo = Math.min(lo, b); hi = Math.max(hi, b); }
    // motion cues: the pinion drives (arrow), the wheel turns the other way, the crank's swing between its extremes (dashed) with a double arrow
    m.drawOver(R => { const g = R.g, rA = rp + mm + 2.5, rW = rw + mm + 2;
      R.arrowArc(Cp[0], Cp[1], rA, PI / 2 - 0.6, PI / 2 + 0.5, 'accent');
      R.arrowArc(0, 0, rW, PI / 2 + 0.25, PI / 2 - 0.35, 'accent');
      g.save(); g.setLineDash([R.lw(4), R.lw(3)]); for (const b of [lo, hi]) R.line(Pv[0], Pv[1], Pv[0] + (Lk + 3) * Math.cos(b), Pv[1] + (Lk + 3) * Math.sin(b), 0.9, 'accent'); g.restore();
      const rS = Lk + 6, bm = (lo + hi) / 2; R.arrowArc(Pv[0], Pv[1], rS, bm, lo - 0.01, 'accent'); R.arrowArc(Pv[0], Pv[1], rS, bm, hi + 0.01, 'accent');
      R.text('pinion (driver)', Cp[0] - 7, -rp - mm - 10, { size: 10 }); R.text('crank', Pv[0], Pv[1] + 17, { size: 10 }); R.line(Pv[0] - 5, Pv[1] + 14.5, Pv[0] - 12, Pv[1] + 4.5, 0.8, 'faint'); });
    m.measure('Crank swing', () => ((hi - lo) * 180 / PI).toFixed(1) + '°, twice per turn of the wheel');
    m.setView(-rw - 2 * rp - 12, -rw - 8, Pv[0] + 12, rw + 8);
    m.analysis = {
      input: { label: 'Large gear', unit: '°', fn: mm2 => mm2.phase() * 180 / PI },
      outputs: [{ label: 'Crank', unit: '°', fn: () => cr.body.getAngle() * 180 / PI }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'], cycle: PI,
      extra: [{ label: 'Turns of the pinion for one swing of the crank, over and back', unit: '', reduce: 'value', fn: () => zw / zp / 2, digits: 2 }],
      notes: ['The curves run over half a turn of the large gear: its groove is an oval, so the crank swings over and back twice in each turn.']
    };
  };
  S[148] = m => grooveCrank(m.params)(m);
  S[148].params = [
    { key: 'a', label: 'Groove, in and out from its mean circle', min: 3, max: 11, step: 0.5, value: 9, unit: 'mm' },
    { key: 'Lk', label: 'Crank, pivot to roller', min: 76, max: 94, step: 1, value: 85, unit: 'mm' },
    { key: 'zp', label: 'Teeth on the pinion', min: 8, max: 18, step: 1, value: 12, unit: '' }
  ];
})();
