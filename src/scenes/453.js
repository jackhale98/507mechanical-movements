/* No. 453: double lantern-bellows pump: a rocking beam opens one bellows (drawing water in) while it shuts the other (forcing water out). */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const W = (R, x, y, w, h) => { if (w > 0 && h > 0) { R.g.fillStyle = R.colors.water; R.g.fillRect(x, y, w, h); } };
  const wall = (R, x, y, w, h) => { R.rect(x, y, w, h, 'iron', 1); R.hatchRect(x, y, w, h, 1.2); };
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: two lantern (concertina) bellows standing on a box, a beam pivoted on a central post with a rod down to each
     bellows' top, the handle end of the beam on the right. The box has a compartment under each bellows; each compartment has a
     suction valve in its floor, over the chamber fed by the suction pipe from below, and a delivery valve into the discharge pipe
     that rises between the bellows. Rocking the beam lifts one top (that bellows fills through its suction valve) and presses the
     other down (it empties through its delivery valve): the discharge pipe is fed on both strokes. */
  S[453] = m => {
    const { d, amp, wb } = m.params, A = amp * PI / 180, Y = 46, Lr = 24, yb = 0, hb = 9, xb = d;
    const th = t => A * Math.sin(t);
    const pin = (t, sg) => [sg * d * Math.cos(th(t)), Y + sg * d * Math.sin(th(t))];
    const top = (t, sg) => { const p = pin(t, sg); return p[1] - Math.sqrt(Lr * Lr - (p[0] - sg * xb) ** 2); };
    const h = (t, sg) => top(t, sg) - yb;                                // bellows height
    const dh = (t, sg) => (h(t + 1e-3, sg) - h(t - 1e-3, sg)) / 2e-3;
    const v0 = 0.6 * d * A * 0.05, suc = (t, sg) => K.smooth(K.clamp(dh(t, sg) / v0, 0, 1)), del = (t, sg) => K.smooth(K.clamp(-dh(t, sg) / v0, 0, 1));
    // water delivered up the discharge pipe since phase 0: each bellows' fall × its width (closed form: the falls, summed over the swings)
    // (h is monotonic between the beam's turning points at a quarter and three quarters of the cycle)
    const fallSum = (t, sg) => { const c = Math.floor(t / TAU), u = t - c * TAU, segs = [0, PI / 2, 3 * PI / 2, TAU]; let r = 0;
      for (let i = 0; i < 3; i++) { const a0 = segs[i], a1 = segs[i + 1]; if (u <= a0) break; const e = Math.min(u, a1); r += Math.max(0, h(a0, sg) - h(e, sg)); }
      return c * Math.abs(h(PI / 2, sg) - h(3 * PI / 2, sg)) + r; };
    const delivered = t => wb * (fallSum(t, -1) + fallSum(t, 1));
    m.baseSpeed = 1.2;
    const beam = m.kin(0, Y, 0, 5); beam.label = 'beam';
    m.draw(beam, R => { R.poly([[-d - 3, -1.6], [d + 3, -1.6], [d + 36, -1.2], [d + 36, 1.2], [d + 3, 1.6], [-d - 3, 1.6]], 'wood', 1.1); R.circle(-d, 0, 1, 'paper', 0.8); R.circle(d, 0, 1, 'paper', 0.8); });
    m.script(beam, t => ({ x: 0, y: Y, a: th(t) }));
    for (const sg of [-1, 1]) { const rod = m.kin(0, 0, 0, 4); rod.label = 'rod';
      m.draw(rod, R => R.rect(0, -0.7, Lr, 1.4, 'steel', 0.9));
      m.script(rod, t => { const p = pin(t, sg); const q = [sg * xb, top(t, sg)]; return { x: q[0], y: q[1], a: Math.atan2(p[1] - q[1], p[0] - q[0]) }; }); }
    const bellows = (R, x, hh) => { const n = 5, pts = [], w2 = wb / 2; for (let i = 0; i <= 2 * n; i++) pts.push([x - (i % 2 ? w2 - 2.5 : w2), yb + hh * i / (2 * n)]);
      for (let i = 2 * n; i >= 0; i--) pts.push([x + (i % 2 ? w2 - 2.5 : w2), yb + hh * i / (2 * n)]); R.poly(pts, 'water', 1.1);
      for (let i = 1; i < 2 * n; i += 2) R.line(x - w2 + 2.5, yb + hh * i / (2 * n), x + w2 - 2.5, yb + hh * i / (2 * n), 0.4);
      R.rect(x - w2 - 2, yb + hh, wb + 4, 2.2, 'wood', 1.1); };
    m.drawUnder(R => { const t = m.phase();
      // the post, the discharge pipe between the bellows, the box and the suction chamber below it
      const xe = d + wb / 2, yf = yb - hb;
      R.rect(-3, 2, 6, Y - 2, 'wood', 1);
      W(R, -2.4, yf, 4.8, Y - 8 - yf); R.line(-2.4, yb + 2, -2.4, Y - 7.6, 1.2); R.line(2.4, yb + 2, 2.4, Y - 12.4, 1.2);
      W(R, -14, Y - 12.4, 11.6, 4.8); R.line(-2.4, Y - 7.6, -14, Y - 7.6, 1.2); R.line(2.4, Y - 12.4, -14, Y - 12.4, 1.2);
      W(R, -xe, yf, 2 * xe, hb);
      for (const sg of [-1, 1]) { const g0 = d - 7, g1 = d - 1;
        wall(R, sg > 0 ? g1 : -xe - 2, yf - 2, xe + 2 - g1, 2); wall(R, sg > 0 ? xe : -xe - 2, yf, 2, hb + 2);
        wall(R, sg > 0 ? 2.4 : -4.4, yf + 4.5, 2, hb - 4.5 + 2); wall(R, sg > 0 ? 4.4 : -d + wb / 2, yb, d - wb / 2 - 4.4, 2); }
      wall(R, -(d - 7), yf - 2, 2 * (d - 7), 2); W(R, d - 7, yf - 2, 6, 2); W(R, -d + 1, yf - 2, 6, 2);
      // suction chamber under the box and the suction pipe
      W(R, -d, yf - 9, 2 * d, 7); W(R, -2.4, yf - 22, 4.8, 14);
      R.line(-d, yf - 9, -d, yf - 2, 1.2); R.line(d, yf - 9, d, yf - 2, 1.2); R.line(-d, yf - 9, -2.4, yf - 9, 1.2); R.line(2.4, yf - 9, d, yf - 9, 1.2);
      R.line(-2.4, yf - 9, -2.4, yf - 22, 1.2); R.line(2.4, yf - 9, 2.4, yf - 22, 1.2);
      for (const sg of [-1, 1]) bellows(R, sg * xb, h(t, sg));
    });
    m.drawOver(R => { const t = m.phase(), gg = R.g;
      for (const sg of [-1, 1]) { const so = suc(t, sg), dO = del(t, sg), xs = sg * (d - 4); R.rect(sg * 2.4 - (sg > 0 ? 0 : 0), yb - hb, 0, 0, null, 0);
        // suction valve: a flap over a port in the box's floor; delivery valve: a flap over the port in the riser's side
        gg.save(); gg.translate(xs - sg * 3, yb - hb); gg.rotate(sg > 0 ? 0.9 * so : PI - 0.9 * so); R.rect(0, -0.5, 6, 1, 'iron', 0.9); gg.restore();
        gg.save(); gg.translate(sg * 2.4, yb - hb + 4.5); gg.rotate(-PI / 2 - sg * 0.9 * dO); R.rect(0, -0.5, 4.2, 1, 'iron', 0.9); gg.restore();
        if (so > 0.3) arrow(R, xs, yb - hb - 6, xs, yb - hb + 3);
        if (dO > 0.3) arrow(R, sg * 9, yb - hb + 2, sg * 4.6, yb - hb + 2); }
      if (suc(t, -1) + suc(t, 1) > 0.3) arrow(R, 0, yb - hb - 20, 0, yb - hb - 12);
      if (del(t, -1) + del(t, 1) > 0.3) arrow(R, -9, Y - 10, -15, Y - 10);
      R.pinAt(0, Y);
      const l = dh(t, -1) > 0.05 ? 'left bellows fills, right one empties' : dh(t, -1) < -0.05 ? 'left bellows empties, right one fills' : '';
      R.text(l, 4, -36, { size: 10 }); });
    // ---- what must hold
    m.touch('each bellows: suction valve open only while it opens, delivery valve only while it shuts', mm => { const t = mm.phase(); let e = 0;
      for (const sg of [-1, 1]) e += dh(t, sg) > 0 ? del(t, sg) : suc(t, sg); return e; }, 1e-4);
    m.touch('the beam works them in turn: one opens as the other shuts', mm => { const t = mm.phase(); return Math.max(0, dh(t, -1) * dh(t, 1)); }, 1e-9);
    m.rel('left bellows shutting: the discharge gets its width × its fall', mm => h(mm.phase(), -1), mm => delivered(mm.phase()), -wb, 0.02, mm => dh(mm.phase(), -1) < -0.2);
    m.rel('right bellows shutting: the discharge gets its width × its fall', mm => h(mm.phase(), 1), mm => delivered(mm.phase()), -wb, 0.02, mm => dh(mm.phase(), 1) < -0.2);
    m.touch('the rods keep their length', mm => { const t = mm.phase(); let e = 0; for (const sg of [-1, 1]) { const p = pin(t, sg); e += Math.abs(Math.hypot(p[0] - sg * xb, p[1] - top(t, sg)) - Lr); } return e; }, 1e-9);
    m.setView(-d - wb / 2 - 10, -40, d + 42, Y + 4 + (d + 36) * Math.sin(A));
    m.analysis = {
      input: { label: 'Beam', unit: '°', fn: mm => th(mm.phase()) * 180 / PI, effort: { value: 200 * (d + 36) / 1000, label: 'Hand on the beam’s end, 200 N at ' + (d + 36) + ' mm' } }, cycle: TAU, // the beam's own angle (was the cycle's phase, which is no effort)
      outputs: [{ label: 'Left bellows, height', unit: 'mm', fn: mm => h(mm.phase(), -1) }, { label: 'Right bellows, height', unit: 'mm', fn: mm => h(mm.phase(), 1) }],
      keys: ['travel'],
      notes: ['Each bellows’ figure takes the whole effort as going to it; worked together (one drawing, one forcing) they share it. The force ÷ the bellows’ effective area is the pressure.', 'Each stroke of the beam fills one bellows and empties the other, so the discharge is fed on both strokes, as with a double-acting pump.']
    };
  };
  S[453].params = [
    { key: 'd', label: 'Beam, pivot to each rod', min: 14, max: 22, step: 1, value: 16, unit: 'mm' },
    { key: 'amp', label: 'Beam swing each way', min: 8, max: 24, step: 1, value: 16, unit: '°' },
    { key: 'wb', label: 'Bellows width', min: 12, max: 20, step: 1, value: 18, unit: 'mm' }
  ];
  S[453].feasible = p => p.wb / 2 + 5 > p.d ? 'The bellows are too wide for the beam: they would foul the discharge pipe between them.' : null;
})();
