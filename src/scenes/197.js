/* No. 197: mangle rack: a pinion turning always one way drives a frame to and fro by a row of pins, its shaft rising and falling to pass round the ends. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: a square frame with a row of pins (the rack) along the middle of an oval opening, the pinion gearing with the pins,
     and curved guides at the ends. The pinion's shaft is free to rise and fall (here: in a fixed upright guide), so the pinion runs along
     the top of the pins one way, round the end pin, and along the underside the other way; the frame, guided to move only lengthwise,
     reciprocates while the pinion turns steadily.
     Exact: relative to the frame the pinion's centre runs round the "stadium" at its pitch radius from the row of pins (straight runs and
     half-circles round the end pins). Its shaft only moves up and down, so the frame's position is minus the stadium's x and the pinion's
     height is the stadium's y; a circle rolling round a curve turns by (distance its centre travels) / rp, so the stadium is traversed at
     a constant rate rp per radian of the pinion. Round each end pin the pinion pivots on it (that pin stays in one space of the pinion),
     and the frame slows, stops and returns harmonically. Brown's second remark (frame fixed, shaft on a universal joint so that its end
     traces the same path) is the same motion seen from the frame. */
  const mangleRack = (o = {}) => m => {
    const zp = o.zp ?? 8, nP = o.pins ?? 11, p = o.pitch ?? 3.4, rp = zp * p / TAU, mo = p / PI, Lh = (nP - 1) * p / 2;
    const X0 = 0, Y0 = 0, per = 4 * Lh + TAU * rp; // the stadium's length
    m.baseSpeed = o.speed ?? 1.6;
    // stadium point at distance s (anticlockwise, from under the left end pin): frame-relative pinion centre
    const st = s => { s = mod(s, per); if (s < 2 * Lh) return [-Lh + s, -rp];
      s -= 2 * Lh; if (s < PI * rp) { const t = -PI / 2 + s / rp; return [Lh + rp * Math.cos(t), rp * Math.sin(t)]; }
      s -= PI * rp; if (s < 2 * Lh) return [Lh - s, rp];
      s -= 2 * Lh; const t = PI / 2 + s / rp; return [-Lh + rp * Math.cos(t), rp * Math.sin(t)]; };
    const psi0 = PI / 2 - PI / zp; // a space of the pinion faces the first pin at the start
    const g = ph => st(rp * ph), fx = ph => X0 - g(ph)[0], py = ph => Y0 + g(ph)[1];
    const slotR = 2 * rp + 1.4 * mo, W = 2 * Lh + 2 * slotR + 12, H = 2 * slotR + 7;
    const frame = m.kin(0, Y0, 0, 1); frame.label = 'frame';
    m.draw(frame, R => { const gg = R.g; R.rect(-W / 2, -H / 2, W, H, 'iron', 1.3);
      // the opening in which the pinion and its shaft travel: the stadium widened by the pinion's tips
      const op = []; for (let i = 0; i <= 40; i++) { const t = -PI / 2 + PI * i / 40; op.push([Lh + slotR * Math.cos(t), slotR * Math.sin(t)]); } for (let i = 0; i <= 40; i++) { const t = PI / 2 + PI * i / 40; op.push([-Lh + slotR * Math.cos(t), slotR * Math.sin(t)]); }
      R.path(op); gg.fillStyle = R.colors.paper; gg.fill(); gg.strokeStyle = R.colors.ink; gg.lineWidth = R.lw(1.1); gg.stroke();
      for (const s of [-1, 1]) { gg.beginPath(); gg.arc(s * Lh, 0, slotR + 2.2, s > 0 ? -1.2 : PI - 1.2, s > 0 ? 1.2 : PI + 1.2); gg.strokeStyle = R.colors.ink; gg.lineWidth = R.lw(2.6); gg.stroke(); } // Brown's end guides
      for (let j = 0; j < nP; j++) R.circle(-Lh + j * p, 0, p * 0.2, 'steel', 1); }); // the pins stand out from the frame's back plate
    m.script(frame, ph => ({ x: fx(ph), y: Y0, a: 0 }));
    // fixed guides for the frame, and the upright guide of the pinion's shaft
    m.drawUnder(R => { const span = W / 2 + Lh + rp + 6; R.guide(-span, Y0 + H / 2 + 0.6, span, Y0 + H / 2 + 0.6, -1); R.guide(-span, Y0 - H / 2 - 0.6, span, Y0 - H / 2 - 0.6, 1); });
    const pin = m.kin(X0, Y0, 0, 3); pin.label = 'pinion';
    const po = window.MechKit.gearOutline(zp, rp, mo, false);
    m.draw(pin, R => R.gearBody(po, rp, mo, 'brass', 'solid', 0.8));
    m.script(pin, ph => ({ x: X0, y: py(ph), a: psi0 + ph }));
    m.drawOver(R => { const y = py(m.phase()); R.dash(X0, Y0 - rp - 3, X0, Y0 + H / 2 + 9);
      R.circle(X0, y, 0.75, 'ink', 0.5); R.text('the pinion\'s shaft rises and falls in its guide', X0, Y0 + H / 2 + 11, { size: 11 }); });

    // checks
    const on = (a, b) => mm => { const s = mod(rp * mm.phase(), per); return s > a && s < b; };
    m.rel('under the pins: the frame moves ' + rp.toFixed(2) + ' per radian of the pinion, to the left as it turns anticlockwise', mm => mm.phase(), mm => frame.body.getPosition().x, -rp, 1e-4, on(0.2, 2 * Lh - 0.2));
    m.rel('over the pins: the same speed, to the right', mm => mm.phase(), mm => frame.body.getPosition().x, rp, 1e-4, on(2 * Lh + PI * rp + 0.2, 4 * Lh + PI * rp - 0.2));
    m.touch('the pinion\'s pitch circle touches the row of pins (centre exactly rp from it)', mm => { const P = pin.body.getPosition(), F = frame.body.getPosition(), x = P.x - F.x, y = P.y - F.y, cx = Math.max(-Lh, Math.min(Lh, x)); return Math.hypot(x - cx, y) - rp; }, 1e-6);
    m.touch('the pinion\'s shaft moves only up and down', mm => pin.body.getPosition().x - X0, 1e-9);
    m.measure('Stroke of the frame', () => (2 * (Lh + rp)).toFixed(1) + ' (the row of pins plus the pinion\'s pitch diameter)');
    const span = W / 2 + Lh + rp + 3;
    m.setView(-span, Y0 - H / 2 - 5, span, Y0 + H / 2 + 13);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Frame', unit: 'mm', fn: mm => fx(mm.phase()) }, { force: false /* no force block: the shaft is guided round the ends: not a load */, label: 'Pinion shaft, height', unit: 'mm', fn: mm => py(mm.phase()) },
        { label: 'Pinion shaft, seen from the frame', kind: 'path', unit: 'mm', x: mm => g(mm.phase())[0], y: mm => g(mm.phase())[1], origin: [0, 0], originLabel: 'x, y in mm from the middle of the row of pins' }],
      keys: ['travel', 'ratio', 'accel'],
      cycle: per / rp
    };
  };
  S[197] = m => mangleRack(m.params)(m);
  S[197].params = [
    { key: 'pins', label: 'Pins in the rack', min: 3, max: 20, step: 1, value: 11, unit: '' },
    { key: 'pitch', label: 'Spacing of the pins', min: 2, max: 5, step: 0.1, value: 3.4, unit: 'mm' },
    { key: 'zp', label: 'Pinion teeth', min: 6, max: 14, step: 1, value: 8, unit: '' }
  ];
})();
