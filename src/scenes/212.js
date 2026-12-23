/* No. 212: Geneva stop: a star wheel with one convex part, a b, among its hollows, which limits the driver to about n - 1 turns. Parametric (Tune panel): slots, pin radius. */
(function () {
  'use strict';
  const { S, PI, TAU, wrap, mod, pointIn } = window.SceneKit;
  // A Geneva wheel, written out here rather than taken from kit.geneva: the kit's wheelAngle adds PI/n, which turns the wheel half a slot
  // pitch away from the pin (the pin then runs through the locking arcs instead of the slots). Here the wheel's angle is 0 when the pin
  // is at the bottom of the slot at local angle PI.
  function geneva(m, n, opt = {}) {
    const a = opt.a ?? 16, d = a / Math.sin(PI / n), Rw = Math.sqrt(d * d - a * a), Rl = opt.lock ?? a * 0.62;
    const al = PI / 2 - PI / n, O = [-d / 2, 0], W = [d / 2, 0];
    const cut = Math.asin(Math.min(0.95, (Rw * Math.sin(PI / n) * 0.9) / Rl)), lockPts = []; for (let i = 0; i <= 120; i++) { const t = cut + (TAU - 2 * cut) * i / 120; lockPts.push([Rl * Math.cos(t), Rl * Math.sin(t)]); }
    const drv = m.body(O[0], O[1], 0); m.hitCircle(drv, Rl); m.hitBox(drv, a / 2, 2, a / 2, 0); m.pivot(drv, O[0], O[1]); drv.z = 2;
    m.draw(drv, R => { R.poly(lockPts, 'iron', 1.2); R.arm(a, 4, 'iron'); R.circle(a, 0, 1.6, 'brass', 1); });
    const wh = m.kin(W[0], W[1], 0, 1);
    const sw = 2.2, slotIn = d - a - 2.2, pts = [];
    for (let i = 0; i <= 720; i++) { const t = i / 720 * TAU; let r = Rw;
      for (let j = 0; j < n - (opt.stop ? 1 : 0); j++) { const c = (j + 0.5) / n * TAU + PI, dd = wrap(t - c), proj = d * Math.cos(dd), perp2 = d * d - proj * proj, rr = (Rl + 0.6) ** 2;
        if (perp2 < rr) { const ent = proj - Math.sqrt(rr - perp2); if (ent > 0) r = Math.min(r, ent); } }
      pts.push([r * Math.cos(t), r * Math.sin(t)]); }
    m.draw(wh, R => { R.poly(pts, 'brass', 1.2); R.g.save(); R.path(pts); R.g.clip(); // the slots, cut only within the wheel's outline
      for (let j = 0; j < n; j++) { const c = j / n * TAU + PI, g = R.g; g.save(); g.rotate(c); g.beginPath(); g.moveTo(Rw + 1, -sw); g.lineTo(slotIn, -sw); g.arc(slotIn, 0, sw, -PI / 2, PI / 2, true); g.lineTo(Rw + 1, sw); g.fillStyle = R.colors.paper; g.fill(); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.1); g.stroke(); g.restore(); }
      R.g.restore(); R.circle(0, 0, 2.2, 'paper', 1); });
    m.addPin(wh, m.ground, W[0], W[1]);
    const wheelAngle = phi => { const c = Math.floor((phi + PI) / TAU), f = phi - c * TAU; let w;
      if (f < -al) w = PI / n; else if (f > al) w = -PI / n; else { const px = a * Math.cos(f) - d, py = a * Math.sin(f); w = wrap(Math.atan2(py, px) - PI); }
      return -c * TAU / n + w; };
    m.script(wh, phi => ({ x: W[0], y: W[1], a: wheelAngle(phi) }));
    m.drive(drv, 1.3);
    // how far into a slot the pin can go when the convex part is coming round to the locking disc: the driver's angle past the line of
    // centres at which that part first bears on the disc (or its corner on the hollow of the disc)
    const cLo = PI + (n - 1) / n * TAU, landAt = r => Math.asin(Math.min(1, sw / r)); // the convex part, from slot n - 1 round to slot 0
    const land = []; for (let i = 0; i <= 60; i++) { const h = landAt(Rw), t = cLo + h + (TAU / n - 2 * h) * i / 60; land.push([Rw * Math.cos(t), Rw * Math.sin(t)]); }
    const bears = f => { const w = wheelAngle(f), t = w - f, c = Math.cos(t), s = Math.sin(t), wx = d * Math.cos(f), wy = -d * Math.sin(f); // the wheel in the driver's frame
      if (land.some(q => { const x = wx + q[0] * c - q[1] * s, y = wy + q[0] * s + q[1] * c; return Math.hypot(x, y) < Rl && pointIn(lockPts, x, y); })) return true;
      return lockPts.some(q => { const x = q[0] - wx, y = q[1] - wy, r = Math.hypot(x, y); if (r > Rw) return false; const u = mod(Math.atan2(y, x) - t - cLo, TAU), h = landAt(r); return u > h && u < TAU / n - h; }); };
    // (at turn 0 the convex part has just left the disc, so it is met turning back, at -fs; at the last turn, by symmetry, going on, at fs)
    let fs = -al; while (fs < al && !bears(-fs)) fs += 0.01; for (let k = 0, h = 0.005; k < 12; k++, h /= 2) fs += bears(-fs) ? -h : h;
    if (opt.stop) m.swing = [-fs + 0.02, TAU * (n - 1) + fs - 0.02]; // the convex part meets the disc at either end and the motion reverses
    const s = Math.max(d / 2 + Rw, d / 2 + a) + 6;
    m.setView(-s, -Rw - 6, s, Rw + 6);
    return { drv, wh, a, d, Rw, Rl, O, W, al, fs, bears };
  }
  const deg = 180 / PI;
  S[212] = m => { // Geneva stop with five slots: four of the parts between them are hollowed to the driver's locking disc, the fifth
    // (a, b) is convex, so when it comes round to the disc the driver can go no further; the motion reverses there
    // tuned by the slots and the distance between the shafts; the pin radius follows (a = d sin(pi/n)) so the pin enters each slot square-on
    const n = m.params.n, G = geneva(m, n, { stop: true, a: m.params.d * Math.sin(PI / n) }), { drv, wh, a, Rw, O, W } = G; drv.label = 'driver A'; wh.label = 'wheel B';
    { // keep Brown's scale on screen so a bigger or smaller wheel shows as one (the view only grows)
      const view = (d, k) => { const aa = d * Math.sin(PI / k), rw = d * Math.cos(PI / k), s2 = Math.max(d / 2 + rw, d / 2 + aa) + 6; return [-s2, -rw - 6, s2, rw + 6]; };
      const v0 = view(S[212].params[1].value, S[212].params[0].value), v1 = view(G.d, n);
      m.setView(Math.min(v0[0], v1[0]), Math.min(v0[1], v1[1]), Math.max(v0[2], v1[2]), Math.max(v0[3], v1[3])); }
    m.measure('Turns allowed between the stops', () => ((n - 1) + G.fs / PI).toFixed(2));
    m.drawOver(R => { const wa = wh.body.getAngle(), at = (r, t) => [W[0] + r * Math.cos(wa + t), W[1] + r * Math.sin(wa + t)], c = PI - PI / n, w = PI / n - Math.asin(2.2 / Rw);
      const da = m.phase() + PI; R.text('A', O[0] + G.Rl * 0.62 * Math.cos(da), O[1] + G.Rl * 0.62 * Math.sin(da), { size: 12 }); R.text('B', ...at(Rw * 0.42, c), { size: 12 });
      R.text('a', ...at(Rw - 2.6, c + w - 0.1), { size: 11 }); R.text('b', ...at(Rw - 2.6, c - w + 0.1), { size: 11 }); });
    // checks: while the driver's pin is inside the wheel it lies on the axis of a cut slot (slots at local angles j TAU/n + PI); while it is
    // outside, the wheel is locked; the wheel never turns more than a full turn; at each end of the swing the convex part is at the disc
    const pinAt = () => { const t = drv.body.getAngle(); return [O[0] + a * Math.cos(t), O[1] + a * Math.sin(t)]; };
    const inside = () => { const p = pinAt(); return Math.hypot(p[0] - W[0], p[1] - W[1]) < Rw - 0.3; };
    m.touch('pin rides on the axis of a slot while inside the wheel', () => { if (!inside()) return 0; const p = pinAt(), dx = p[0] - W[0], dy = p[1] - W[1], wa = wh.body.getAngle();
      let best = 1e9; for (let j = 0; j < n; j++) { const c = wa + j / n * TAU + PI; if (dx * Math.cos(c) + dy * Math.sin(c) > 0) best = Math.min(best, Math.abs(-dx * Math.sin(c) + dy * Math.cos(c))); } return best; }, 0.02);
    m.rel('wheel locked while the pin is out of the slots', drv, wh, 0, 0.03, mm => !inside());
    let acc = 0, last = null;
    m.touch('the wheel turns no more than ' + n + ' steps', () => { const wa = wh.body.getAngle(); if (last !== null) acc += wrap(wa - last); last = wa; return Math.max(0, Math.abs(acc) - TAU - 0.01); }, 0.001);
    m.touch('the convex part stops the disc on the way into its place, and is clear of it until then', () => G.fs < G.al - 0.03 && G.fs > -G.al + 0.03 && G.bears(-G.fs - 0.02) && !G.bears(0.02 - G.fs) ? 0 : 1, 0);
    // for the Tune panel: one turn of the driver indexes the wheel one slot
    m.analysis = {
      input: { label: 'Driver', unit: '°', fn: () => drv.body.getAngle() * deg },
      outputs: [{ label: 'Wheel', unit: '°', fn: () => wh.body.getAngle() * deg }],
      keys: ['dwell', 'ratio', 'accel'],
      extra: [
        { label: 'Index per turn of the driver', unit: '°', reduce: 'value', fn: () => 360 / n, digits: 1 },
        { label: 'Turns between the stops', unit: '', reduce: 'value', fn: () => n - 1 + G.fs / PI, digits: 2 },
        { label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => G.d },
        { label: 'Wheel radius', unit: 'mm', reduce: 'value', fn: () => Rw },
        { label: 'Driver pin radius', unit: 'mm', reduce: 'value', fn: () => a }
      ]
    };
  };
  S[212].params = [
    { key: 'n', label: 'Slots in the wheel', min: 3, max: 12, step: 1, value: 5, unit: '' },
    { key: 'd', label: 'Distance between the shafts', min: 18, max: 40, step: 0.5, value: 27, unit: 'mm' }
  ];
  S[212].feasible = p => {
    const a = p.d * Math.sin(PI / p.n), bottom = p.d - a - 2.2; // the pin's nearest approach to the wheel centre, less the slot's half width
    if (bottom < 4.4) return `With ${p.n} slots the pin runs in to within ${(p.d - a).toFixed(1)} mm of the wheel’s centre, so the slots would cut through its hub. Use more slots or move the shafts further apart.`;
    return null;
  };
})();
