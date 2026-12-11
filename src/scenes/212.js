/* No. 212: Geneva stop: a star wheel whose uncut slot limits the driver to n - 1 turns. Parametric (Tune panel): slots, pin radius. */
(function () {
  'use strict';
  const { S, PI, TAU, wrap } = window.SceneKit;
  // A Geneva wheel, written out here rather than taken from kit.geneva: the kit's wheelAngle adds PI/n, which turns the wheel half a slot
  // pitch away from the pin (the pin then runs through the locking arcs instead of the slots). Here the wheel's angle is 0 when the pin
  // is at the bottom of the slot at local angle PI.
  function geneva(m, n, opt = {}) {
    const a = opt.a ?? 16, d = a / Math.sin(PI / n), Rw = Math.sqrt(d * d - a * a), Rl = opt.lock ?? a * 0.62;
    const al = PI / 2 - PI / n, O = [-d / 2, 0], W = [d / 2, 0];
    const drv = m.body(O[0], O[1], 0); m.hitCircle(drv, Rl); m.hitBox(drv, a / 2, 2, a / 2, 0); m.pivot(drv, O[0], O[1]); drv.z = 2;
    m.draw(drv, R => { const g = R.g; g.beginPath(); const cut = Math.asin(Math.min(0.95, (Rw * Math.sin(PI / n) * 0.9) / Rl));
      g.arc(0, 0, Rl, cut, TAU - cut); g.closePath(); R.fillStroke('iron', 1.2); R.arm(a, 4, 'iron'); R.circle(a, 0, 1.6, 'brass', 1); });
    const wh = m.kin(W[0], W[1], 0, 1);
    const sw = 2.2, slotIn = d - a - 2.2, pts = [];
    for (let i = 0; i <= 720; i++) { const t = i / 720 * TAU; let r = Rw;
      for (let j = 0; j < n; j++) { const c = (j + 0.5) / n * TAU + PI, dd = wrap(t - c), proj = d * Math.cos(dd), perp2 = d * d - proj * proj, rr = (Rl + 0.6) ** 2;
        if (perp2 < rr) { const ent = proj - Math.sqrt(rr - perp2); if (ent > 0) r = Math.min(r, ent); } }
      pts.push([r * Math.cos(t), r * Math.sin(t)]); }
    const stopSlot = opt.stop ? n - 1 : -1; // left uncut: its convex rim stops the pin
    m.draw(wh, R => { R.poly(pts, 'brass', 1.2);
      for (let j = 0; j < n; j++) { if (j === stopSlot) continue; const c = j / n * TAU + PI, g = R.g; g.save(); g.rotate(c); g.beginPath(); g.moveTo(Rw + 1, -sw); g.lineTo(slotIn, -sw); g.arc(slotIn, 0, sw, -PI / 2, PI / 2, true); g.lineTo(Rw + 1, sw); g.fillStyle = R.colors.paper; g.fill(); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.1); g.stroke(); g.restore(); }
      R.circle(0, 0, 2.2, 'paper', 1); });
    m.addPin(wh, m.ground, W[0], W[1]);
    const wheelAngle = phi => { const c = Math.floor((phi + PI) / TAU), f = phi - c * TAU; let w;
      if (f < -al) w = PI / n; else if (f > al) w = -PI / n; else { const px = a * Math.cos(f) - d, py = a * Math.sin(f); w = wrap(Math.atan2(py, px) - PI); }
      return -c * TAU / n + w; };
    m.script(wh, phi => ({ x: W[0], y: W[1], a: wheelAngle(phi) }));
    m.drive(drv, 1.3);
    if (opt.stop) m.swing = [-TAU + al + 0.03, TAU * (n - 1) - al - 0.03]; // the pin meets the uncut rim at either end and the motion reverses
    const s = Math.max(d / 2 + Rw, d / 2 + a) + 6;
    m.setView(-s, -Rw - 6, s, Rw + 6);
    return { drv, wh, a, d, Rw, O, W, al, stopSlot };
  }
  const deg = 180 / PI;
  S[212] = m => { // Geneva stop with five slots, one left uncut: the driver can make four turns and is then stopped by the uncut convex
    // part (a, b) of the wheel; the motion reverses there
    const n = m.params.n, G = geneva(m, n, { stop: true, a: m.params.a }), { drv, wh, a, Rw, O, W } = G; drv.label = 'driver A'; wh.label = 'wheel B';
    m.measure('Turns allowed before the stop', () => String(n - 1));
    // checks: while the driver's pin is inside the wheel it lies on the axis of a cut slot (slots at local angles j TAU/n + PI); while it is
    // outside, the wheel is locked; the wheel never turns more than (n - 1) steps; at each end of the swing the pin stands at the uncut rim
    const pinAt = () => { const t = drv.body.getAngle(); return [O[0] + a * Math.cos(t), O[1] + a * Math.sin(t)]; };
    const inside = () => { const p = pinAt(); return Math.hypot(p[0] - W[0], p[1] - W[1]) < Rw - 0.3; };
    m.touch('pin rides on the axis of a cut slot while inside the wheel', () => { if (!inside()) return 0; const p = pinAt(), dx = p[0] - W[0], dy = p[1] - W[1], wa = wh.body.getAngle();
      let best = 1e9; for (let j = 0; j < n; j++) { if (j === G.stopSlot) continue; const c = wa + j / n * TAU + PI; if (dx * Math.cos(c) + dy * Math.sin(c) > 0) best = Math.min(best, Math.abs(-dx * Math.sin(c) + dy * Math.cos(c))); } return best; }, 0.02);
    m.rel('wheel locked while the pin is out of the slots', drv, wh, 0, 0.03, mm => !inside());
    let acc = 0, last = null;
    m.touch('the wheel turns no more than ' + (n - 1) + ' steps', () => { const wa = wh.body.getAngle(); if (last !== null) acc += wrap(wa - last); last = wa; return Math.max(0, Math.abs(acc) - (n - 1) * TAU / n - 0.01); }, 0.001);
    m.touch('at the ends of the swing the pin is at the mouth of the uncut slot', mm => { const ph = mm.phase(); if (Math.min(ph - m.swing[0], m.swing[1] - ph) > 0.03) return 0;
      const p = pinAt(), c = wh.body.getAngle() + G.stopSlot / n * TAU + PI; return Math.hypot(p[0] - W[0] - Rw * Math.cos(c), p[1] - W[1] - Rw * Math.sin(c)); }, 1.0);
    // for the Tune panel: one turn of the driver indexes the wheel one slot
    m.analysis = {
      input: { label: 'Driver', unit: '°', fn: () => drv.body.getAngle() * deg },
      outputs: [{ label: 'Wheel', unit: '°', fn: () => wh.body.getAngle() * deg }],
      keys: ['dwell', 'ratio', 'accel'],
      extra: [
        { label: 'Index per turn of the driver', unit: '°', reduce: 'value', fn: () => 360 / n, digits: 1 },
        { label: 'Turns before the stop', unit: '', reduce: 'value', fn: () => n - 1, digits: 0 },
        { label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => G.d },
        { label: 'Wheel radius', unit: 'mm', reduce: 'value', fn: () => Rw }
      ]
    };
  };
  S[212].params = [
    { key: 'n', label: 'Slots in the wheel', min: 3, max: 12, step: 1, value: 5, unit: '' },
    { key: 'a', label: 'Driver pin radius', min: 8, max: 30, step: 0.5, value: 16, unit: 'mm' }
  ];
  S[212].feasible = p => {
    const d = p.a / Math.sin(PI / p.n), bottom = d - p.a - 2.2; // the pin's nearest approach to the wheel centre, less the slot's half width
    if (bottom < 4.4) return `With ${p.n} slots the pin runs in to within ${(d - p.a).toFixed(1)} mm of the wheel’s centre, so the slots would cut through its hub. Use more slots or a longer pin radius.`;
    return null;
  };
})();
