/* No. 139: a fixed pinion inside an internal (racetrack) rack that slides up and down in a frame on wheels: the frame goes to and fro. Parametric (Tune panel): module, pinion teeth, teeth along each side, the rack's rise and fall. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, cc } = K;

  /* Brown's figure: a frame on wheels running on a rail; inside it a rack toothed all round its inside (straight top and bottom, half-round
     ends) that can slide up and down within the frame; the pinion turns on a fixed shaft inside the rack. Two bell-cranks on the top of
     the frame, tied by a rod, are linked to the rack so that it rises and falls level. The pinion drives the top teeth (the frame goes
     left), rolls round the right-hand end (the rack falls and the frame reverses), drives the bottom teeth (the frame goes right) and
     rolls round the left-hand end. Every pose comes from rolling the pinion's pitch circle on the rack's pitch track, so the teeth stay
     in mesh all the way round. Parameters: module mm, pinion teeth zp, end pitch radius h, straight length in teeth ns. */
  const slidingRack = (o = {}) => m => {
    const P0 = m.params, mm = P0.mm ?? o.mm ?? 2, P = PI * mm, zp = P0.zp ?? o.zp ?? 8, r = mm * zp / 2, e = P0.e ?? (o.h ?? 14) - r, h = r + e, Ls = (P0.ns ?? o.ns ?? 6) * P;
    const T1 = Ls / r, T2 = PI * e / r, per = 2 * (T1 + T2), k = r / e; // pinion angle spent on a straight and on an end
    // rack centre (in the frame's slide) and the contact's arc position s on the rack's pitch track, and the contact direction
    const state = t => { const c = Math.floor(t / per), u = t - c * per;
      const w = -TAU * c; // the contact direction, kept continuous
      if (u < T1) return { x: Ls / 2 - r * u, y: -e, s: r * u, ca: PI / 2 + w, ph: 0 };
      if (u < T1 + T2) { const v = u - T1, f = -PI / 2 - k * v; return { x: e * Math.cos(f) - Ls / 2, y: e * Math.sin(f), s: Ls + h * k * v, ca: f + PI + w, ph: 1 }; }
      if (u < 2 * T1 + T2) { const v = u - T1 - T2; return { x: -Ls / 2 + r * v, y: e, s: Ls + PI * h + r * v, ca: -PI / 2 + w, ph: 2 }; }
      const v = u - 2 * T1 - T2, f = PI / 2 - k * v; return { x: e * Math.cos(f) + Ls / 2, y: e * Math.sin(f), s: 2 * Ls + PI * h + h * k * v, ca: f - PI + w, ph: 3 }; };
    const Ltrack = 2 * Ls + TAU * h;
    const C0 = (() => { const q = state(0); return q.s + (q.ca - 0) * r; })(); // s - (-(ca - th) r): gaps on the rack at s = C0 + jP
    // the rack's pitch track: point and inward normal at arc s (rack frame)
    const track = s => { s = mod(s, Ltrack);
      if (s < Ls) return [[-Ls / 2 + s, h], [0, -1]];
      if (s < Ls + PI * h) { const a = PI / 2 - (s - Ls) / h; return [[Ls / 2 + h * Math.cos(a), h * Math.sin(a)], [-Math.cos(a), -Math.sin(a)]]; }
      if (s < 2 * Ls + PI * h) return [[Ls / 2 - (s - Ls - PI * h), -h], [0, 1]];
      const a = -PI / 2 - (s - 2 * Ls - PI * h) / h; return [[-Ls / 2 + h * Math.cos(a), h * Math.sin(a)], [-Math.cos(a), -Math.sin(a)]]; };
    const inner = []; const NS = Math.round(Ltrack / P) * 20;
    for (let i = 0; i < NS; i++) { const s = i / NS * Ltrack, u = mod((s - C0) / P + 0.5, 1) - 0.5, au = Math.abs(u); // u = 0 at a gap's centre
      const off = au < 0.2 ? -1.25 * mm : au < 0.3 ? -1.25 * mm + (au - 0.2) / 0.1 * 1.25 * mm : au < 0.38 ? (au - 0.3) / 0.08 * mm : mm; // inward offset
      const [p, n] = track(s); inner.push([p[0] + off * n[0], p[1] + off * n[1]]); }
    const ro = h + 1.25 * mm + 3.5;
    m.baseSpeed = 0.9;
    // the frame (moves along the rail), the rack (moves with it, and up and down in it)
    const FW = Ls / 2 + ro + 4, FH = ro + e + 4, Yr = -FH - 9; // frame half-width / half-height (inside), rail level
    const frame = m.kin(0, 0, 0, 1); frame.label = 'frame';
    m.draw(frame, R => { const g = R.g; g.beginPath(); g.rect(-FW - 5, -FH - 5, 2 * FW + 10, 2 * FH + 10); g.rect(-FW, -FH, 2 * FW, 2 * FH); R.fillStroke('wood', 1.3);
      for (const s of [-1, 1]) { R.rect(s > 0 ? FW + 5 : -FW - 17, -3, 12, 6, 'iron', 1.1); R.rect(s * (FW - 8) - 2, -FH - 9, 4, 4, 'iron', 1); } });
    m.script(frame, t => ({ x: state(t).x, y: 0, a: 0 }));
    const rack = m.kin(0, 0, 0, 2); rack.label = 'internal rack';
    m.draw(rack, R => { const g = R.g; g.beginPath(); g.moveTo(-Ls / 2, ro); g.lineTo(Ls / 2, ro); g.arc(Ls / 2, 0, ro, PI / 2, -PI / 2, true); g.lineTo(-Ls / 2, -ro); g.arc(-Ls / 2, 0, ro, -PI / 2, PI / 2, true); g.closePath();
      g.moveTo(inner[0][0], inner[0][1]); for (const p of inner) g.lineTo(p[0], p[1]); g.closePath(); R.fillStroke('iron', 1.1);
      for (const s of [-1, 1]) R.rect(s * (Ls / 2) - 2, ro, 4, 3, 'iron', 1); });
    m.script(rack, t => { const q = state(t); return { x: q.x, y: q.y, a: 0 }; });
    const pin = m.gear({ x: 0, y: 0, z: zp, m: mm, fill: 'brass', kin: true, layer: 3 }); pin.label = 'pinion';
    m.script(pin, t => ({ x: 0, y: 0, a: t }));
    m.addPin(pin, m.ground, 0, 0);
    // wheels and rail
    const rw = 4.5, wx = FW - 8;
    m.drawUnder(R => { R.rect(-110, Yr - rw - 3, 220, 3, 'iron', 1.1); R.ground(-110, Yr - rw - 3, 110, Yr - rw - 3); });
    // the bell-cranks on the frame's top and the rod that ties them, each linked down to the rack so that it stays level
    const a1 = 7, a2 = 7, lk = 18, QL = [-Ls / 2 - 7, FH + 9], QR = [Ls / 2 - 7, FH + 9], del = 1.9;
    m.drawOver(R => { const t = m.phase(), q = state(t), g = R.g;
      for (const s of [-1, 1]) { g.save(); g.translate(q.x + s * wx, Yr); g.rotate(-(q.x) / rw); R.circle(0, 0, rw, 'iron', 1.1); R.circle(0, 0, 1.4, 'paper', 1); R.line(1.6, 0, rw - 0.8, 0, 1.2); g.restore(); R.rect(q.x + s * wx - 1.2, Yr, 2.4, -Yr - FH - 5, 'iron', 0.9); }
      const Cs = [];
      for (const Q of [QL, QR]) { const Lug = [q.x + Q[0] + 7, q.y + ro + 3], Qw = [q.x + Q[0], Q[1]], B = cc(Qw, a1, Lug, lk, 1), al = Math.atan2(B[1] - Qw[1], B[0] - Qw[0]), C = [Qw[0] + a2 * Math.cos(al + del), Qw[1] + a2 * Math.sin(al + del)];
        R.line(Lug[0], Lug[1], B[0], B[1], 2); R.line(Qw[0], Qw[1], B[0], B[1], 2.4); R.line(Qw[0], Qw[1], C[0], C[1], 2.4); for (const p of [Lug, B, C]) R.circle(p[0], p[1], R.lw(3), 'paper', 1); R.pinAt(Qw[0], Qw[1]); Cs.push(C);
        R.rect(Qw[0] - 1.5, FH + 5, 3, Q[1] - FH - 5, 'wood', 0.9); }
      R.line(Cs[0][0], Cs[0][1], Cs[1][0], Cs[1][1], 2); for (const p of Cs) R.circle(p[0], p[1], R.lw(3), 'paper', 1);
      R.text(['top teeth: the frame goes left', 'round the right-hand end: the rack falls', 'bottom teeth: the frame goes right', 'round the left-hand end: the rack rises'][q.ph], 0, FH + 26, { size: 10.5 });
    });
    const st = mm2 => state(mm2.phase());
    m.rel('on the top teeth the frame moves -r per radian of the pinion', pin, mm2 => st(mm2).x, -r, 0.01, mm2 => { const u = mod(mm2.phase(), per); return u > 0.02 && u < T1 - 0.02; });
    m.rel('on the bottom teeth it moves +r per radian', pin, mm2 => st(mm2).x, r, 0.01, mm2 => { const u = mod(mm2.phase(), per); return u > T1 + T2 + 0.02 && u < 2 * T1 + T2 - 0.02; });
    m.touch('pinion pitch circle touches the rack\'s pitch track', mm2 => { const p = rack.body.getPosition(), x = -p.x, y = -p.y, dc = Math.hypot(Math.max(0, Math.abs(x) - Ls / 2), y); return (h - dc) - r; }, 0.01);
    m.touch('teeth in phase all round (the contact\'s place on the rack matches the pinion\'s turn)', mm2 => { const q = st(mm2), v = (q.s - (C0 - (q.ca - mm2.phase()) * r)) / Ltrack; return Math.abs(v - Math.round(v)) * Ltrack; }, 0.01);
    m.measure('Frame stroke', () => (Ls + 2 * e).toFixed(1) + ' mm (pinion turns ' + (per / TAU).toFixed(2) + ' times per double stroke)');
    m.setView(-FW - 46, Yr - rw - 8, FW + 46, FH + 32);
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm2 => mm2.phase() * 180 / PI },
      outputs: [{ label: 'Frame', unit: 'mm', fn: mm2 => st(mm2).x }, { label: 'Rack, in the frame', unit: 'mm', fn: mm2 => st(mm2).y, force: false /* no force block: the rack is shifted up and down in the frame to change sides; it carries no load that way */ }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      cycle: per,
      extra: [{ label: 'Pinion turns per double stroke', unit: '', reduce: 'value', fn: () => per / TAU, digits: 2 }]
    };
  };
  S[139] = slidingRack();
  S[139].params = [
    { key: 'mm', label: 'Module (pitch diameter ÷ teeth)', min: 1, max: 3, step: 0.1, value: 2, unit: 'mm' },
    { key: 'zp', label: 'Teeth on the pinion', min: 6, max: 16, step: 1, value: 8, unit: '' },
    { key: 'ns', label: 'Teeth along each straight side of the rack', min: 2, max: 12, step: 1, value: 6, unit: '' },
    { key: 'e', label: 'Rise and fall of the rack in the frame, each way', min: 2, max: 7.5, step: 0.5, value: 6, unit: 'mm' }
  ];
  S[139].feasible = p => p.e < 1.25 * p.mm + 1 ? 'The rack must rise and fall more than the depth of its teeth, or the pinion can’t pass from the top teeth to the bottom ones.' : null;
})();
