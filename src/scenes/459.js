/* No. 459: reciprocating lift for wells: a wind-wheel turns a worm that is shifted from one worm-wheel to the other by a tappet the rising bucket strikes. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the horizontal wind-wheel at the top on a vertical shaft carrying the spiral (worm); a worm-wheel each side of the
     worm, a rope pulley behind each wheel, one rope over both pulleys with a bucket at each end; in the middle a rocking tappet struck
     by the rising bucket, which shifts the step that carries the foot of the worm's shaft, so the worm drives one wheel at a time.
     The worm always turns the same way; its thread moves the near edge of whichever wheel it is against downward, so the left wheel
     turns clockwise and the right one anticlockwise: in either case the bucket on that side is wound up and the other let down.
     The tappet: the rising bucket lifts its arm to the dead-centre during the last part of its rise; the tappet then falls over and
     carries the worm across (a little lost motion in the link keeps the worm in gear until the dead-centre is reached), while that
     bucket is tipped into its trough. */
  S[459] = m => {
    const { z, rp, S: Srise } = m.params, Rw = 10, rw = 2.5, sh = 1.5, cx = Rw + rw + sh, yA = 24, b0 = 10 * PI / 180, Lt = cx + rp, yT = 12, bh = 8, bw = 7;
    const delta = Lt * Math.sin(b0), T0 = 4, T1 = 1.4, C = 2 * (T0 + T1);
    const st = t => K.stages(t, [T0, T1, T0, T1]);
    const w = z * Srise / (rp * T0), psi = t => w * t;                         // the worm turns steadily
    const s = t => { const [i, f] = st(t); return i === 0 ? Srise * f : i === 1 ? Srise : i === 2 ? Srise * (1 - f) : 0; };   // rope: + raises the left bucket
    const yTopB = yT - bh, yBotB = yTopB - Srise;                              // the left bucket's bottom at the top and bottom
    const yL = t => yBotB + s(t), yR = t => yTopB - s(t);
    // the tappet: + tilts anticlockwise (left arm down); pushed by the rising bucket to the dead-centre, then falls over
    const beta = t => { const [i, f] = st(t);
      const push = (y) => { const top = y + bh, lo = yT - delta; return top <= lo ? null : Math.asin(K.clamp((yT - top) / Lt, -1, 1)); };
      if (i === 0) { const p = push(yL(t)); return p == null ? b0 : p; } if (i === 1) return -b0 * K.smooth(f / 0.6);
      if (i === 2) { const p = push(yR(t)); return p == null ? -b0 : -p; } return b0 * K.smooth(f / 0.6); };
    const xw = t => { const b = beta(t), [i] = st(t); if (i === 0) return -sh; if (i === 2) return sh; return i === 1 ? -sh + 2 * sh * (-b / b0) : sh - 2 * sh * (b / b0); };     // lost motion: moves only past the dead-centre
    const engaged = t => xw(t) <= -sh + 1e-9 ? -1 : xw(t) >= sh - 1e-9 ? 1 : 0;
    const dump = (t, side) => { const [i, f] = st(t); return (side < 0 ? i === 1 : i === 3) ? Math.sin(PI * K.clamp(f / 0.85, 0, 1)) : 0; };
    const fillB = (t, side) => { const [i, f] = st(t), own = side < 0 ? [0, 1, 2, 3] : [2, 3, 0, 1], j = own.indexOf(i);
      return j === 0 ? 1 : j === 1 ? 1 - K.smooth(f / 0.85) : j === 2 ? (f > 0.75 ? 0 : 0) : K.smooth(f); };
    m.baseSpeed = 1;
    const wheel = (x, label) => { const b = m.kin(x, yA, 0, 3); b.label = label;
      m.draw(b, R => { R.circle(0, 0, rp, 'iron', 1.1); R.circle(0, 0, rp - 1.2, null, 0.5);
        for (let k = 0; k < z; k++) { const a = k * TAU / z; R.line(1.5 * Math.cos(a), 1.5 * Math.sin(a), Rw * Math.cos(a), Rw * Math.sin(a), 1.6); R.circle(Rw * Math.cos(a), Rw * Math.sin(a), 0.9, 'steel', 0.8); }
        R.circle(0, 0, 2, 'steel', 1); R.circle(0, 0, 0.7, 'paper', 0.6); }); return b; };
    const wL = wheel(-cx, 'left worm-wheel and pulley'), wR = wheel(cx, 'right worm-wheel and pulley');
    m.script(wL, t => ({ x: -cx, y: yA, a: -s(t) / rp })); m.script(wR, t => ({ x: cx, y: yA, a: -s(t) / rp }));
    const tap = m.kin(0, yT, 0, 4); tap.label = 'tappet';
    m.draw(tap, R => { R.rect(-Lt - 1.5, -0.8, 2 * Lt + 3, 1.6, 'iron', 1); for (const sg of [-1, 1]) { R.rect(sg * Lt - 2.5, -0.8, 1.2, 2.6, 'iron', 0.8); R.rect(sg * Lt + 1.3, -0.8, 1.2, 2.6, 'iron', 0.8); } R.rect(-0.8, -6, 1.6, 6, 'iron', 0.9); });
    m.script(tap, t => ({ x: 0, y: yT, a: beta(t) }));
    const bucket = (R, x, yb, fill, tl, side) => { const g = R.g, top = yb + bh; g.save(); g.translate(x, top); g.rotate(-side * tl * 1.1); g.translate(-x, -top);
      g.beginPath(); g.arc(x, top, bw / 2 - 0.6, 0, PI); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.2); g.stroke();
      R.poly([[x - bw / 2, top], [x + bw / 2, top], [x + bw / 2 - 1, yb], [x - bw / 2 + 1, yb]], 'wood', 1.1);
      if (fill > 0.01) { g.fillStyle = R.colors.water; g.fillRect(x - bw / 2 + 1.4, yb + 0.6, bw - 2.8, (bh - 1.2) * fill); } g.restore(); };
    const wl = yBotB + 5;
    m.drawUnder(R => { const t = m.phase(), g = R.g, x = xw(t), ps = psi(t);
      // the well and its water; the troughs; the frame
      g.fillStyle = R.colors.water; g.fillRect(-28, yBotB - 8, 56, wl - yBotB + 8);
      R.ground(-60, 0, -28, 0); R.ground(28, 0, 60, 0); for (const sg of [-1, 1]) { R.rect(sg > 0 ? 28 : -31, yBotB - 8, 3, -yBotB + 8, 'iron', 1); R.hatchRect(sg > 0 ? 28 : -31, yBotB - 8, 3, -yBotB + 8, 1.3); }
      for (const sg of [-1, 1]) { R.poly([[sg * 36 - 7, 8], [sg * 36 + 7, 8], [sg * 36 + 6, 0], [sg * 36 - 6, 0]], 'wood', 1); R.rect(sg * 36 - 5.5, 0.8, 11, 3.5 + 0 * sg, 'water', 0.1); }
      for (const sg of [-1, 1]) R.rect(sg * 44 - 1.5, 0, 3, 64, 'wood', 1);
      R.rect(-45.5, 62, 91, 3, 'wood', 1);
      // the wind-wheel, seen edge-on, and its shaft down to the worm; the step that carries the worm's foot
      const yW = 50; R.rect(-30, yW, 60, 4, 'wood', 1.1); for (let k = 0; k < 10; k++) { const a = ps / 8 + k * TAU / 10, c = Math.cos(a); if (Math.sin(a) > 0) R.line(30 * c, yW - 0.2, 30 * c, yW + 4.2, 1.4); }
      R.rect(-2, yW + 4, 4, 8, 'iron', 1); R.line(0, yW, x, yA + 7, 2.6, 'ink'); R.line(0, yW, x, yA + 7, 1.4, 'steel');
      R.rect(-1.4, yW - 6, 2.8, 2.2, 'iron', 0.9);
      // the worm (its thread moving down: the near edge of the wheel it drives goes down)
      R.rect(x - rw, yA - 6, 2 * rw, 12, 'steel', 1.1); g.save(); R.path([[x - rw, yA - 6], [x + rw, yA - 6], [x + rw, yA + 6], [x - rw, yA + 6]]); g.clip();
      const pz = TAU * Rw / z, off = K.mod(-ps * pz / TAU, pz); for (let y = yA - 8 + off - pz; y < yA + 8; y += pz) R.line(x - rw, y, x + rw, y + pz * 0.35, 1);
      g.restore(); R.rect(x - 1.5, yA - 10, 3, 4, 'iron', 1); R.rect(x - 4, yA - 12, 8, 2, 'iron', 1); R.line(x, yA - 12, 0, yT - 6, 1, 'ink'); });
    m.drawOver(R => { const t = m.phase(), sl = s(t);
      // the rope: up the outer side of the left pulley, across their tops, down the outer side of the right
      const top = yA + rp, yl = yL(t), yr = yR(t);
      R.rope([[-cx - rp, yl + bh + 3]].concat(K.arcPts(-cx, yA, rp, PI, PI / 2, 10)).concat(K.arcPts(cx, yA, rp, PI / 2, 0, 10)).concat([[cx + rp, yr + bh + 3]]), 0.9);
      bucket(R, -cx - rp, yl, fillB(t, -1), dump(t, -1), -1); bucket(R, cx + rp, yr, fillB(t, 1), dump(t, 1), 1);
      for (const sg of [-1, 1]) if (dump(t, sg) > 0.6) { const g = R.g; g.save(); g.strokeStyle = R.colors.water; g.lineWidth = R.lw(2.2); g.beginPath(); g.moveTo(sg * (cx + rp + 5), yT - 1); g.quadraticCurveTo(sg * 34, yT, sg * 36, 6); g.stroke(); g.restore(); }
      R.pinAt(0, yT);
      const e = engaged(t); R.text(e < 0 ? 'worm on the left wheel: left bucket wound up' : e > 0 ? 'worm on the right wheel: right bucket wound up' : 'tappet over: the worm shifts across', 0, yBotB - 14, { size: 9.5 }); });
    // ---- what must hold
    m.rel('left wheel in gear: it turns clockwise 1/z of the worm', mm => psi(mm.phase()), wL, -1 / z, 1e-6, mm => st(mm.phase())[0] === 0);
    m.rel('right wheel in gear: it turns anticlockwise 1/z of the worm', mm => psi(mm.phase()), wR, 1 / z, 1e-6, mm => st(mm.phase())[0] === 2);
    m.touch('the rope moves only while the worm is in gear with one wheel', mm => { const t = mm.phase(), v = Math.abs(s(t + 1e-3) - s(t - 1e-3)); return v > 1e-9 && engaged(t) === 0 ? 1 : 0; }, 1e-9);
    m.touch('the rising bucket bears on the tappet’s arm while it lifts it', mm => { const t = mm.phase(), [i] = st(t); if (i !== 0 && i !== 2) return 0; const b = beta(t), sg = i === 0 ? -1 : 1, y = i === 0 ? yL(t) : yR(t);
      if (Math.abs(Math.abs(b) - b0) < 1e-9) return 0; return (y + bh) - (yT + sg * Lt * Math.sin(b)); }, 1e-6);
    m.touch('a bucket is tipped only at the top', mm => { const t = mm.phase(); return (dump(t, -1) > 0 && yL(t) < yTopB - 1e-9 ? 1 : 0) + (dump(t, 1) > 0 && yR(t) < yTopB - 1e-9 ? 1 : 0); }, 1e-9);
    m.setView(-60, yBotB - 20, 60, 68);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => K.mod(mm.phase(), C) / C }, cycle: C,
      outputs: [{ label: 'Left bucket (height)', unit: 'mm', fn: mm => yL(mm.phase()) }, { label: 'Worm’s shift', unit: 'mm', fn: mm => xw(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Worm turns per lift', unit: '', reduce: 'value', fn: () => z * Srise / (rp * TAU) }],
      notes: ['The worm is self-locking, so whichever wheel is in gear holds the loaded bucket; the wind may turn the wheel fast while the buckets rise slowly, by the worm’s ratio z : 1.']
    };
  };
  S[459].params = [
    { key: 'z', label: 'Worm-wheel teeth', min: 8, max: 20, step: 1, value: 12, unit: '' },
    { key: 'rp', label: 'Rope pulley radius', min: 5, max: 9, step: 0.5, value: 7, unit: 'mm' },
    { key: 'S', label: 'Lift of a bucket', min: 24, max: 50, step: 1, value: 40, unit: 'mm' }
  ];
  S[459].note = 'Brown does not say how the shift is made to finish; here the tappet is lifted by the bucket to its dead-centre and then falls over by its own weight, carrying the worm across, with a little lost motion so the worm stays in gear until then.';
})();
