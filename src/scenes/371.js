/* No. 371: a modified mangle wheel: a ring toothed on both faces, with an opening; the pinion works on one face, passes through the opening and works on the other, so the wheel turns nearly a whole turn each way. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, clamp } = K;
  /* Brown's figure: the wheel face on, its ring toothed (crown fashion) on both faces, cut through at the lower left; the pinion,
     on a shaft coming in from the left along a radius, works on the ring's front face. Turning steadily, it drives the wheel until
     the opening comes round to it; there it runs out of teeth, the wheel stops, and the pinion (whose shaft must be free to swing
     a little toward or away from the face, as in other mangle motions) passes through the opening to the back face, where turning
     the same way it drives the wheel back. The wheel so turns 2 pi less the opening's free play each way, at one uniform speed.
     As the face view cannot show the pinion going through, a view across the ring at the pinion is added (looking from the left:
     the ring cut through, its teeth on both faces, and the pinion end on). On the front face the pinion's back drives the ring up
     past it (the wheel turns clockwise); on the back face its front drives the ring down (anticlockwise). */
  S[371] = m => {
    const Z = Math.round(m.params.Z), zp = Math.round(m.params.zp), gD = m.params.gap, Ri = 17, Ro = 23, Rm = 20, tk = 3, pc = TAU * Rm / Z, rp = zp * pc / TAU;
    const g = gD * PI / 180, dp = Math.asin((rp + 0.9) / Rm), A = g - 2 * dp, B = TAU, Th = B - A, ga0 = PI - g / 2 + dp;
    const wp = 6, Ts = Th * Rm / (rp * wp), tau = 1.4, Tc = 2 * (Ts + tau);
    m.baseSpeed = 1;
    const thp = t => wp * t;
    const st = t => { const u = mod(t, Tc); if (u < Ts) return { s: 'front', f: u / Ts }; if (u < Ts + tau) return { s: 'toBack', f: (u - Ts) / tau }; if (u < 2 * Ts + tau) return { s: 'back', f: (u - Ts - tau) / Ts }; return { s: 'toFront', f: (u - 2 * Ts - tau) / tau }; };
    const W = t => { const q = st(t); return q.s === 'front' ? B - Th * q.f : q.s === 'toBack' ? A : q.s === 'back' ? A + Th * q.f : B; };
    const zpin = t => { const q = st(t), zz = tk / 2 + rp + 0.4; return q.s === 'front' ? zz : q.s === 'back' ? -zz : q.s === 'toBack' ? zz * (1 - 2 * smooth(q.f)) : -zz * (1 - 2 * smooth(q.f)); };
    const inGap = w => { const a = mod(w + ga0 - PI + PI, TAU) - PI; return Math.abs(a) <= g / 2 - dp + 1e-9; };   // the opening's centre within its play of the pinion
    const wh = m.kin(0, 0, 0, 1); wh.label = 'mangle wheel';
    const ringPts = (r0, r1) => { const o = [], a0 = ga0 + g / 2, a1 = ga0 - g / 2 + TAU; for (let i = 0; i <= 90; i++) { const a = a0 + (a1 - a0) * i / 90; o.push([r1 * Math.cos(a), r1 * Math.sin(a)]); }
      for (let i = 90; i >= 0; i--) { const a = a0 + (a1 - a0) * i / 90; o.push([r0 * Math.cos(a), r0 * Math.sin(a)]); } return o; };
    const ring = ringPts(Ri, Ro);
    m.draw(wh, R => { R.poly(ring, 'brass', 1.2);
      for (let k = 0; k < Z; k++) { const a = k / Z * TAU; if (Math.abs(mod(a - ga0 + PI, TAU) - PI) < g / 2 + 0.02) continue; R.line(Ri * Math.cos(a), Ri * Math.sin(a), Ro * Math.cos(a), Ro * Math.sin(a), 0.6); }
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.3, pts = []; for (let j = 0; j <= 12; j++) { const u = j / 12, rr = 4 + (Ri - 4.5) * u, aa = a + 0.45 * Math.sin(PI * u); pts.push([rr * Math.cos(aa), rr * Math.sin(aa)]); } R.polyline(pts, 'ink', 3.4); R.polyline(pts, 'iron', 2.2); }
      R.circle(0, 0, Ri, null, 1); R.circle(0, 0, 5, 'iron', 1.1); R.circle(0, 0, 2.2, 'paper', 1); });
    m.script(wh, t => ({ x: 0, y: 0, a: W(t) }));
    m.addPin(wh, m.ground, 0, 0);
    const pinion = R => { const t = m.phase(); K.drumSide(R, -Rm, 0, 5, 2 * rp, -thp(t), { r: rp, fill: 'steel', teeth: true, pitch: pc, shaft: false }); R.rect(-Ro - 16, -0.9, Ro + 16 - Rm - 2.5, 1.8, 'steel', 1); };
    m.drawUnder(R => { if (zpin(m.phase()) < 0) { pinion(R); } });
    m.drawOver(R => { const t = m.phase(), zz = zpin(t), g2 = R.g;
      if (zz >= 0) pinion(R); else { g2.save(); g2.setLineDash([R.lw(3), R.lw(2)]); R.rect(-Rm - 2.5, -rp, 5, 2 * rp, null, 0.9); g2.restore(); }
      // the section across the ring at the pinion, seen from the left (z across, the ring's travel up and down)
      const cx = 36, cy = 0, hh = 14, w = W(t), ps = -thp(t);
      g2.save(); g2.beginPath(); g2.rect(cx - 12, cy - hh, 24, 2 * hh); g2.clip();
      // the ring here: the material at wheel angle a is at height -Rm (a + w - pi) (small angles about the pinion's place)
      const yOf = a => -Rm * (mod(a + w - PI + PI, TAU) - PI), gc = mod(ga0 + w - PI + PI, TAU) - PI;
      const segs = Math.abs(gc) > PI / 2 ? [[-hh - 40, hh + 40]] : [[-hh - 40, yOf(ga0 + g / 2)], [yOf(ga0 - g / 2), hh + 40]];
      for (const [a, b] of segs) R.rect(cx - tk / 2, a, tk, b - a, 'brass', 1);
      for (let k = 0; k < Z; k++) { const a = k / Z * TAU; if (Math.abs(mod(a - ga0 + PI, TAU) - PI) < g / 2 - pc * 0.3 / Rm) continue; const y = yOf(a); if (Math.abs(y) > hh + 2) continue;
        for (const s of [-1, 1]) R.rect(cx + s * tk / 2 + (s < 0 ? -0.8 : 0), y - pc * 0.22, 0.8, pc * 0.44, 'brass', 0.6); }
      g2.restore(); R.rect(cx - 12, cy - hh, 24, 2 * hh, null, 0.7);
      const pz = cx + zz; R.circle(pz, cy, rp + 0.7, 'steel', 1); for (let k = 0; k < zp; k++) { const a = ps + k / zp * TAU; R.line(pz + (rp - 0.6) * Math.cos(a), cy + (rp - 0.6) * Math.sin(a), pz + (rp + 0.7) * Math.cos(a), cy + (rp + 0.7) * Math.sin(a), 0.9); }
      R.circle(pz, cy, 0.8, 'paper', 0.8);
      R.text('across the ring', cx, cy + hh + 3, { size: 8.5 });
      const q = st(t); R.text(q.s === 'front' ? 'on the front face: wheel turns clockwise' : q.s === 'back' ? 'on the back face: wheel turns anticlockwise' : 'through the opening: wheel stands', 8, Ro + 6, { size: 10 });
    });
    // ---- what must hold
    m.rel('on the front face the wheel turns clockwise, rp/Rm as fast as the pinion', mm => thp(mm.phase()), wh, -rp / Rm, 1e-9, mm => st(mm.phase()).s === 'front');
    m.rel('on the back face it turns anticlockwise at the same speed', mm => thp(mm.phase()), wh, rp / Rm, 1e-9, mm => st(mm.phase()).s === 'back');
    m.rel('the wheel stands while the pinion goes through', mm => thp(mm.phase()), wh, 0, 1e-9, mm => /^to/.test(st(mm.phase()).s));
    m.touch('the pinion goes through only where the opening is', mm => { const t = mm.phase(); return /^to/.test(st(t).s) && !inGap(W(t)) ? 1 : 0; }, 0.5);
    m.touch('the pinion is clear of the opening while it drives (it has teeth to work on)', mm => { const t = mm.phase(), q = st(t); return (q.s === 'front' || q.s === 'back') && q.f > 0.01 && q.f < 0.99 && inGap(W(t)) ? 1 : 0; }, 0.5);
    m.measure('Each way', () => (Th * 180 / PI).toFixed(0) + '° of the wheel, ' + (Th * Rm / rp / TAU).toFixed(2) + ' turns of the pinion');
    m.analysis = { cycle: Tc, input: { label: 'Pinion', unit: '°', fn: mm => thp(mm.phase()) * 180 / PI }, outputs: [{ label: 'Wheel', unit: '°', fn: () => wh.body.getAngle() * 180 / PI }],
      keys: ['travel', 'ratio', 'dwell'], notes: ['Uniform speed both ways, with a pause at each end while the pinion changes faces. The opening must be wider than the pinion, and its shaft free to move across the ring’s thickness.'] };
    m.setView(-Ro - 16, -Ro - 4, 50, Ro + 10);
  };
  S[371].params = [
    { key: 'Z', label: 'Teeth round the ring (were it whole)', min: 40, max: 90, step: 1, value: 60, unit: '' },
    { key: 'zp', label: 'Teeth on the pinion', min: 6, max: 14, step: 1, value: 8, unit: '' },
    { key: 'gap', label: 'Opening in the ring', min: 20, max: 70, step: 1, value: 40, unit: '°' }
  ];
  S[371].feasible = p => { const pc = 2 * Math.PI * 20 / Math.round(p.Z), rp = Math.round(p.zp) * pc / (2 * Math.PI); return p.gap * Math.PI / 180 / 2 < Math.asin((rp + 0.9) / 20) + 0.02 ? 'The opening is too narrow for the pinion to pass through.' : null; };
  S[371].note = 'Brown does not say how the pinion gets from one face to the other; its shaft is taken to swing across the ring’s thickness as the opening comes round, as in other mangle motions.';
})();
