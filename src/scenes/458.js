/* No. 458: the common pulley and two buckets: the empty bucket is pulled down to raise the full one. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: a frame and roof over the well; a single pulley hung under the ridge; a rope (chain) over it with a bucket at each
     end, one up at the curb and one down in the water; a trough on the post. The descending empty bucket is pulled down by hand on its
     rope; its weight and the pull raise the full one. Cycle here: left bucket raised full while the right goes down empty; the left is
     emptied into the trough while the right fills under water; then the other way about. */
  S[458] = m => {
    const { rp, depth } = m.params, P = [0, 34], wl = -depth, bh = 8, bw = 7, Lr = P[1] - wl + 10;
    const xL = -rp, xR = rp, yTop = 6, yBot = wl - bh + 1;                        // the bucket's bottom at its top and bottom stops
    const D = [3, 1.6, 3, 1.6], st = t => K.stages(t, D);
    const yLb = t => { const [i, f] = st(t); return i === 0 ? yBot + (yTop - yBot) * K.smooth(f) : i === 1 ? yTop : i === 2 ? yTop + (yBot - yTop) * K.smooth(f) : yBot; };
    const yRb = t => yTop + yBot - yLb(t);                                    // the rope keeps its length
    const fillL = t => { const [i, f] = st(t); return i === 0 ? 1 : i === 1 ? 1 - K.smooth(f) : i === 2 ? 0 : K.smooth(f); };
    const fillR = t => { const [i, f] = st(t); return i === 0 ? 0 : i === 1 ? K.smooth(f) : i === 2 ? 1 : 1 - K.smooth(f); };
    const tilt = (t, side) => { const [i, f] = st(t); return (side < 0 ? i === 1 : i === 3) ? Math.sin(PI * f) * 0.9 : 0; };
    m.baseSpeed = 1;
    const pulley = m.kin(P[0], P[1], 0, 3); pulley.label = 'pulley';
    m.draw(pulley, R => R.pulley(rp, 'iron', 4));
    m.script(pulley, t => ({ x: P[0], y: P[1], a: -(yLb(t) - yLb(0)) / rp }));
    const bucket = (R, x, yb, fill, tl, side) => { const g = R.g, top = yb + bh; g.save(); g.translate(x, top + 4); g.rotate(-side * tl); g.translate(-x, -(top + 4));
      g.beginPath(); g.arc(x, top, bw / 2 - 0.6, 0, PI); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.2); g.stroke();
      R.poly([[x - bw / 2, top], [x + bw / 2, top], [x + bw / 2 - 1, yb], [x - bw / 2 + 1, yb]], 'wood', 1.1);
      if (fill > 0.01) { g.fillStyle = R.colors.water; g.fillRect(x - bw / 2 + 1.4, yb + 0.6, bw - 2.8, (bh - 1.2) * fill); }
      R.line(x - bw / 2 + 0.3, yb + 2.5, x + bw / 2 - 0.3, yb + 2.5, 0.6); R.line(x - bw / 2 + 0.6, yb + 5.5, x + bw / 2 - 0.6, yb + 5.5, 0.6); g.restore(); };
    m.drawUnder(R => { const g = R.g;
      // the well, cut through; the frame and roof; the troughs
      g.fillStyle = R.colors.water; g.fillRect(-15, wl - 14, 30, 14);
      for (const x of [-18, 15]) { R.rect(x, wl - 14, 3, 14 + 0 - wl, 'iron', 1); R.hatchRect(x, wl - 14, 3, -wl + 14, 1.3); }
      R.ground(-46, 0, -18, 0); R.ground(18, 0, 46, 0); R.line(-15, wl - 14, 15, wl - 14, 1.2);
      for (const x of [-22, 19]) R.rect(x, 0, 3, P[1] + 4, 'wood', 1);
      R.poly([[-30, P[1] + 2], [0, P[1] + 16], [30, P[1] + 2], [30, P[1] + 4], [0, P[1] + 18], [-30, P[1] + 4]], 'wood', 1.1);
      R.line(0, P[1] + 15, 0, P[1], 1.6); R.rect(-1.5, P[1] + 4, 3, 2, 'iron', 0.9);
      for (const s of [-1, 1]) { const xt = s * 29; R.poly([[xt - 6, 10], [xt + 6, 10], [xt + 5, 5], [xt - 5, 5]], 'wood', 1); R.rect(s > 0 ? 22 : -25, 7, 3, 2, 'wood', 0.8); } });
    m.drawOver(R => { const t = m.phase(), yl = yLb(t), yr = yRb(t), g = R.g;
      R.rope([[xL, P[1]], [xL, yl + bh + 4]], 0.9); R.rope([[xR, P[1]], [xR, yr + bh + 4]], 0.9);
      bucket(R, xL, yl, fillL(t), tilt(t, -1), -1); bucket(R, xR, yr, fillR(t), tilt(t, 1), 1);
      // the water poured out into the trough on that side
      for (const s of [-1, 1]) { const tl = tilt(t, s); if (tl > 0.5) { g.save(); g.strokeStyle = R.colors.water; g.lineWidth = R.lw(2.4); g.beginPath(); g.moveTo(s * (rp + 4), yTop + 9); g.quadraticCurveTo(s * 22, yTop + 9, s * 27, 9.5); g.stroke(); g.restore(); } }
      const [i] = st(t); if (i === 0) arrow(R, xR + 3, 14, xR + 3, 6); if (i === 2) arrow(R, xL - 3, 14, xL - 3, 6);
      R.text(i === 0 || i === 2 ? 'the empty bucket is pulled down, the full one comes up' : i === 1 || i === 3 ? 'one emptied into the trough, the other fills' : '', 0, wl - 20, { size: 9.5 }); });
    // ---- what must hold
    m.rel('the rope does not slip: the pulley turns clockwise by (left bucket’s rise) ÷ radius', mm => yLb(mm.phase()), pulley, -1 / rp, 1e-6, mm => yLb(mm.phase() + 0.01) - yLb(mm.phase() - 0.01) > 1e-6);
    m.rel('one bucket rises exactly as the other falls', mm => yLb(mm.phase()), mm => yRb(mm.phase()), -1, 1e-9, mm => yLb(mm.phase() + 0.01) - yLb(mm.phase() - 0.01) > 1e-6);
    m.touch('a bucket fills only under the water', mm => { const t = mm.phase(), h = 0.01; let e = 0; if (fillL(t + h) > fillL(t - h) + 1e-9 && yLb(t) + bh * 0.6 > wl) e = 1; if (fillR(t + h) > fillR(t - h) + 1e-9 && yRb(t) + bh * 0.6 > wl) e = 1; return e; }, 1e-9);
    m.touch('a bucket is emptied only up at the curb', mm => { const t = mm.phase(), h = 0.01; let e = 0; if (fillL(t + h) < fillL(t - h) - 1e-9 && yLb(t) < yTop - 1e-6) e = 1; if (fillR(t + h) < fillR(t - h) - 1e-9 && yRb(t) < yTop - 1e-6) e = 1; return e; }, 1e-9);
    m.touch('the buckets keep inside the well', () => Math.max(0, bw / 2 + rp - 15), 1e-9);
    m.setView(-46, wl - 24, 46, P[1] + 20);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => K.mod(mm.phase(), 9.2) / 9.2 }, cycle: 9.2,
      outputs: [{ label: 'Left bucket (height)', unit: 'mm', fn: mm => yLb(mm.phase()) }, { label: 'Pulley', unit: '°', fn: mm => pulley.body.getAngle() * 180 / PI }],
      keys: ['travel'],
      notes: ['The weight of the empty bucket and its rope offsets that of the full one, so the hand lifts only the water and pulls downward, its easiest way.']
    };
  };
  S[458].params = [
    { key: 'rp', label: 'Pulley radius', min: 5, max: 10, step: 0.5, value: 7, unit: 'mm' },
    { key: 'depth', label: 'Depth to the water', min: 20, max: 45, step: 1, value: 34, unit: 'mm' }
  ];
})();
