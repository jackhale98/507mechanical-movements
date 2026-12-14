/* No. 198: jointed mangle rack: the pinion's axis is fixed; the toothed rack, hung in the frame by rods, is lifted by the pinion at each end so the pinion can follow on the other side. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: a frame running between two pairs of rollers; inside it the rack, an oval ring toothed on its inner edge round an
     oval tongue, is hung from the frame by two long rods (top and bottom) so that it can rise and fall. The pinion turns on a fixed axis
     inside the ring. Running along the upper teeth it drives rack and frame one way; at the end it rolls round the curved end of the
     ring, which lifts (or lowers) the rack on its rods, and then it runs along the lower teeth, driving them back.
     Exact: relative to the rack the pinion's centre runs round a stadium at its pitch radius inside the toothed curve; since the pinion's
     axis is fixed, the rack is at (pinion - stadium point); the rods (parallel, equal) keep the rack upright and fix the frame's position
     from the rack's height; the pinion turns by (distance its centre travels round the stadium) / rp, so the stadium is traversed at a
     constant rate. (Brown's upright strap across the middle of the frame is left out: it would fight the rods' small sideways motion.) */
  const jointedRack = (o = {}) => m => {
    const zp = o.zp ?? 8, p = o.pitch ?? 3, rp = zp * p / TAU, mo = p / PI, h = rp + mo + (o.tongue ?? 3.4), len0 = o.len ?? 14;
    const Pp = [0, 0];
    // half-length of the straight runs so that the toothed curve (stadium of half-height h + rp) is a whole number of pitches
    const Nt = Math.round((4 * len0 + TAU * (h + rp)) / p), Lh = (Nt * p - TAU * (h + rp)) / 4;
    const per = 4 * Lh + TAU * h;
    m.baseSpeed = o.speed ?? 1.5;
    // the pinion's path in the rack's frame, anticlockwise from the left end of the lower run
    const st = s => { s = mod(s, per); if (s < 2 * Lh) return [-Lh + s, -h];
      s -= 2 * Lh; if (s < PI * h) { const t = -PI / 2 + s / h; return [Lh + h * Math.cos(t), h * Math.sin(t)]; }
      s -= PI * h; if (s < 2 * Lh) return [Lh - s, h];
      s -= 2 * Lh; const t = PI / 2 + s / h; return [-Lh + h * Math.cos(t), h * Math.sin(t)]; };
    const rack = ph => { const g = st(rp * ph); return [Pp[0] - g[0], Pp[1] - g[1]]; };
    const gam = ph => Math.asin(rack(ph)[1] / Lr); // the rods' angle (rack centred on the frame when the rods are level)
    const frameX = ph => rack(ph)[0] - Lr * (Math.cos(gam(ph)) - 1);
    const psi0 = -PI / 2 - PI / zp;
    // the toothed curve: a stadium of half-height h + rp, teeth standing inward, laid off from below the left end of the lower run
    const Hc = h + rp, Lc = 4 * Lh + TAU * Hc;
    const cAt = s => { s = mod(s, Lc); if (s < 2 * Lh) return [[-Lh + s, -Hc], [0, -1]];
      s -= 2 * Lh; if (s < PI * Hc) { const t = -PI / 2 + s / Hc; return [[Lh + Hc * Math.cos(t), Hc * Math.sin(t)], [Math.cos(t), Math.sin(t)]]; }
      s -= PI * Hc; if (s < 2 * Lh) return [[Lh - s, Hc], [0, 1]];
      s -= 2 * Lh; const t = PI / 2 + s / Hc; return [[-Lh + Hc * Math.cos(t), Hc * Math.sin(t)], [Math.cos(t), Math.sin(t)]]; };
    const teeth = []; for (let i = 0; i < 1600; i++) { const s = i / 1600 * Lc, [q, nn] = cAt(s), uu = mod(s / p + 0.5, 1) - 0.5, au = Math.abs(uu) * 4;
      let hh; if (au < 0.62) hh = -mo; else if (au < 1) hh = -mo * (1 - au) / 0.38; else if (au < 1.22) hh = 1.25 * mo * (au - 1) / 0.22; else hh = 1.25 * mo;
      teeth.push([q[0] + hh * nn[0], q[1] + hh * nn[1]]); }
    const stad = (L, r, n = 30) => { const o2 = []; for (let i = 0; i <= n; i++) { const t = -PI / 2 + PI * i / n; o2.push([L + r * Math.cos(t), r * Math.sin(t)]); } for (let i = 0; i <= n; i++) { const t = PI / 2 + PI * i / n; o2.push([-L + r * Math.cos(t), r * Math.sin(t)]); } return o2; };
    const tong = h - rp - mo - 0.6, ringR = Hc + 1.25 * mo + 2.4, ax = Lh + ringR - 1.5, ay = Hc - 1, Lr = o.Lr ?? 2 * ax + 6;
    // the frame: an open rectangle running between rollers; the rods' pivots on it
    const xl = ax - Lr - 4, xr = Lh + ringR + 3, FW = xr - xl, FH = 2 * (ringR + h) + 4, fcx = (xl + xr) / 2;
    const frame = m.kin(0, 0, 0, 1); frame.label = 'frame';
    m.draw(frame, R => { const g = R.g; g.beginPath(); g.rect(fcx - FW / 2, -FH / 2, FW, FH); g.rect(fcx - FW / 2 + 2.5, FH / 2 - 2.5, FW - 5, -(FH - 5)); R.fillStroke('wood', 1.2);
      for (const s of [1, -1]) { R.poly([[xl, s * ay - 2], [ax - Lr + 2, s * ay - 2], [ax - Lr + 2, s * ay + 2], [xl, s * ay + 2]], 'wood', 1); } });
    m.script(frame, ph => ({ x: frameX(ph), y: 0, a: 0 }));
    const rk = m.kin(0, 0, 0, 2); rk.label = 'rack';
    m.draw(rk, R => { R.poly(stad(Lh, ringR), 'iron', 1.2); R.poly(teeth, 'paper', 1.1); R.poly(stad(Lh, tong), 'iron', 1.1); R.poly(stad(Lh, tong * 0.4), 'paper', 1);
      for (const s of [1, -1]) { R.poly([[ax - 3, s * ay - 1.6], [ax + 1.6, s * ay - 1.6], [ax + 1.6, s * ay + 1.6], [ax - 3, s * ay + 1.6]], 'iron', 1); } });
    m.script(rk, ph => { const r = rack(ph); return { x: r[0], y: r[1], a: 0 }; });
    rk.pinsLocal = [[ax, ay], [ax, -ay]];
    for (const s of [1, -1]) { const rod = m.kin(0, 0, 0, 4); rod.label = s > 0 ? 'upper rod' : 'lower rod';
      m.draw(rod, R => R.link(Lr, 1.4, 'steel', [0, Lr], null, []));
      m.script(rod, ph => ({ x: frameX(ph) + ax - Lr, y: s * ay, a: gam(ph) })); rod.pinsLocal = [[0, 0]]; }
    const pin = m.kin(Pp[0], Pp[1], 0, 5); pin.label = 'pinion';
    const po = window.MechKit.gearOutline(zp, rp, mo, false);
    m.draw(pin, R => R.gearBody(po, rp, mo, 'brass', 'solid', 0.8));
    m.script(pin, ph => ({ x: Pp[0], y: Pp[1], a: psi0 - ph }));
    m.addPin(pin, m.ground, Pp[0], Pp[1]);
    // rollers above and below the frame
    const rr = 3.2, travel = Lh + h + 2;
    m.drawUnder(R => { for (const x of [fcx - FW / 2 + travel + 4, fcx + FW / 2 - travel - 4]) for (const s of [1, -1]) { R.circle(x, s * (FH / 2 + rr), rr, 'steel', 1.1); R.pinAt(x, s * (FH / 2 + rr)); } });
    m.drawOver(R => { const g = st(rp * m.phase()); R.text(Math.abs(g[1]) < h - 0.01 ? 'the pinion lifts the rack on its rods' : g[1] > 0 ? 'on the upper teeth: the rack moves right' : 'on the lower teeth: the rack moves left', 0, -FH / 2 - 2 * rr - 4, { size: 11 }); });

    // checks
    const on = (a, b) => mm => { const s = mod(rp * mm.phase(), per); return s > a && s < b; };
    m.rel('lower teeth: rack and frame move left ' + rp.toFixed(2) + ' per radian of the pinion (turning clockwise)', mm => mm.phase(), mm => frame.body.getPosition().x, -rp, 1e-4, on(0.2, 2 * Lh - 0.2));
    m.rel('upper teeth: right, at the same speed', mm => mm.phase(), mm => frame.body.getPosition().x, rp, 1e-4, on(2 * Lh + PI * h + 0.2, 4 * Lh + PI * h - 0.2));
    m.touch('the pinion\'s pitch circle rolls inside the toothed curve (its centre on the stadium rp within it)', mm => { const P = pin.body.getPosition(), R0 = rk.body.getPosition(), x = P.x - R0.x, y = P.y - R0.y, cx = Math.max(-Lh, Math.min(Lh, x)); return Math.hypot(x - cx, y) - h; }, 1e-6);
    m.touch('the rods keep their length and stay parallel (the rack does not tilt)', mm => { const F = frame.body.getPosition(), R0 = rk.body.getPosition(); return Math.hypot(R0.x + ax - (F.x + ax - Lr), R0.y + ay - ay) - Lr + rk.body.getAngle(); }, 1e-6);
    m.measure('Stroke', () => (2 * (Lh + h)).toFixed(1) + ' each way; the rack rises and falls ' + (2 * h).toFixed(1));
    m.setView(xl - travel - 2, -FH / 2 - 2 * rr - 7, xr + travel + 2, FH / 2 + 2 * rr + 2);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Frame', unit: 'mm', fn: mm => frameX(mm.phase()) }, { force: false /* no force block: the rack is only lifted over the pinion at the ends: not a load */, label: 'Rack, height in the frame', unit: 'mm', fn: mm => rack(mm.phase())[1] }],
      keys: ['travel', 'ratio', 'accel'],
      cycle: per / rp
    };
  };
  S[198] = m => jointedRack(m.params)(m);
  S[198].params = [
    { key: 'len', label: 'Half-length of the straight teeth', min: 4, max: 30, step: 0.5, value: 14, unit: 'mm' },
    { key: 'pitch', label: 'Pitch of the teeth', min: 2, max: 4.5, step: 0.1, value: 3, unit: 'mm' },
    { key: 'zp', label: 'Pinion teeth', min: 6, max: 14, step: 1, value: 8, unit: '' },
    { key: 'tongue', label: 'Half-width of the guide tongue', min: 1.5, max: 8, step: 0.1, value: 3.4, unit: 'mm' }
  ];
})();
