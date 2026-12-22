/* No. 236: a lever a carrying two pawls b and c, one each side of its fulcrum: one pushes the ratchet wheel round as the lever goes down, the other as it comes up, so the wheel turns nearly continuously. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, clamp, cc, wrap } = K;

  /* Brown's figure: the hand lever a, its fulcrum near its right end over the wheel; pawl b hangs from the lever to the left of the fulcrum
     and bears on the teeth at the left of the wheel; pawl c hangs from the short arm to the right of the fulcrum and reaches back to the
     teeth at the top. Bringing the handle down, b pushes the left side of the wheel down (anticlockwise, Brown's arrow) while c is drawn
     back over the teeth; bringing it up, c pushes the top of the wheel to the left (anticlockwise again) while b is drawn back.
     Exact here: a driving pawl's tip sits in the corner of a notch (on the root circle, against a tooth's face), so the wheel's angle is the
     tip's; the returning pawl's tip rests on the wheel's outline (it rides up the backs and falls off the faces). The lever's swing is set
     so that the two strokes together move the wheel exactly two teeth (b, on the longer arm, a little more than half), and c's length so that
     it is in a notch when it takes over; then each returning pawl is drawn back two teeth relative to the wheel and drops into a notch just
     as its stroke begins. */
  function restTip(P, L, beta0, sgn, poly) {
    let best = null, bestD = 1e9;
    for (let i = 0; i < poly.length; i++) {
      const q1 = poly[i], q2 = poly[(i + 1) % poly.length], dx = q2[0] - q1[0], dy = q2[1] - q1[1], fx = q1[0] - P[0], fy = q1[1] - P[1];
      const a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - L * L, disc = b * b - 4 * a * c;
      if (disc < 0 || a < 1e-12) continue;
      for (const s of [-1, 1]) { const t = (-b + s * Math.sqrt(disc)) / (2 * a); if (t < -1e-9 || t > 1 + 1e-9) continue;
        const x = q1[0] + t * dx, y = q1[1] + t * dy, be = Math.atan2(y - P[1], x - P[0]), d = mod(sgn * (be - beta0), TAU);
        if (d < bestD) { bestD = d; best = { beta: be, tip: [x, y] }; } }
    }
    return best;
  }
  function distToPoly(p, poly) {
    let best = 1e9;
    for (let i = 0; i < poly.length; i++) { const q1 = poly[i], q2 = poly[(i + 1) % poly.length], dx = q2[0] - q1[0], dy = q2[1] - q1[1], l2 = dx * dx + dy * dy;
      const t = l2 ? clamp(((p[0] - q1[0]) * dx + (p[1] - q1[1]) * dy) / l2, 0, 1) : 0; best = Math.min(best, Math.hypot(p[0] - q1[0] - t * dx, p[1] - q1[1] - t * dy)); }
    return best;
  }
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const twoPawl = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), z = q.z ?? 24, Rw = 20, h = q.h ?? 3.4, rc = Rw - h, pitch = TAU / z;
    const Pv = [8.4, 38.9], ab0 = [-18.9, 2.1], ac0 = [11.2, -8.8], Lb = q.Lb ?? 31.5, Lc0 = 26.9, tb0 = [-15.8, 9.9], tc0 = [-5.3, 20];
    const att = (v, d) => { const r = rot(v, d); return [Pv[0] + r[0], Pv[1] + r[1]]; };
    const pick = (P, L, ref) => { const a1 = cc([0, 0], rc, P, L, 1), a2 = cc([0, 0], rc, P, L, -1); return Math.hypot(a1[0] - ref[0], a1[1] - ref[1]) < Math.hypot(a2[0] - ref[0], a2[1] - ref[1]) ? 1 : -1; };
    const sb = pick(att(ab0, 0), Lb, tb0), angB = d => { const t = cc([0, 0], rc, att(ab0, d), Lb, sb); return Math.atan2(t[1], t[0]); };
    // c: Brown's arm; its length L such that it is in a notch when it starts, for the lever's half swing A (handle down at +A) that makes the
    // two strokes together two teeth
    const cSet = L => { const s = pick(att(ac0, 0), L, tc0), ang = d => { const t = cc([0, 0], rc, att(ac0, d), L, s); return Math.atan2(t[1], t[0]); }; return { v: ac0, s, ang }; };
    const strokeB = A => wrap(angB(A) - angB(-A)), strokeC = (c, A) => wrap(c.ang(-A) - c.ang(A));
    const swingFor = c => { let lo = 0.005, hi = 0.5; for (let k = 0; k < 40; k++) { const A = (lo + hi) / 2; if (strokeB(A) + strokeC(c, A) > 2 * pitch) hi = A; else lo = A; } return (lo + hi) / 2; };
    const phaseErr = L => { const c = cSet(L), A = swingFor(c); return mod(c.ang(A) - angB(A) + pitch / 2, pitch) - pitch / 2; };
    const roots = []; { let L1 = Lc0 - 7, e1 = phaseErr(L1); for (let x = L1 + 0.5; x <= Lc0 + 7; x += 0.5) { const e2 = phaseErr(x);
      if (e1 * e2 <= 0 && Math.abs(e1 - e2) < pitch / 2) { let a = L1, b = x, fa = e1; for (let k = 0; k < 40; k++) { const c = (a + b) / 2, fc = phaseErr(c); if (fc * fa <= 0) b = c; else { a = c; fa = fc; } } roots.push((a + b) / 2); } L1 = x; e1 = e2; } }
    const Lc = roots.sort((x, y) => Math.abs(x - Lc0) - Math.abs(y - Lc0))[0];
    if (!isFinite(Lc)) throw new Error('236: no length of c puts it in a notch');
    const C = cSet(Lc), angC = C.ang, A = swingFor(C), sB = strokeB(A);
    // the wheel: faces at k pitch, root just clockwise of each face, the back rising clockwise to the next tip
    const wheel = []; for (let k = 0; k < z; k++) { const a = k * pitch; wheel.push([rc * Math.cos(a), rc * Math.sin(a)], [Rw * Math.cos(a), Rw * Math.sin(a)]);
      for (let j = 1; j < 6; j++) { const u = j / 6, aa = a + pitch * u, r = Rw - h * u; wheel.push([r * Math.cos(aa), r * Math.sin(aa)]); } }
    const W0 = angB(-A);
    const st = ph => { const n = Math.floor(ph / TAU), u = ph - n * TAU, d = -A * Math.cos(u), bDrives = u < PI;
      const W = W0 + 2 * n * pitch + (bDrives ? wrap(angB(d) - angB(-A)) : sB + wrap(angC(d) - angC(A)));
      return { d, W, bDrives }; };
    m.baseSpeed = q.speed ?? 0.8;
    const wh = m.kin(0, 0, 0, 1); wh.label = 'ratchet wheel';
    m.draw(wh, R => { R.poly(wheel, 'brass', 1.1); R.circle(0, 0, 5.2, 'brass', 1); R.circle(0, 0, 2.8, 'paper', 1); });
    m.script(wh, ph => ({ x: 0, y: 0, a: st(ph).W }));
    m.addPin(wh, m.ground, 0, 0);
    const lever = m.kin(Pv[0], Pv[1], 0, 3); lever.label = 'lever a';
    const vC = C.v, handle = [-62, 2.4];
    m.draw(lever, R => { const g = R.g; g.beginPath(); g.moveTo(handle[0], handle[1] + 0.9); g.lineTo(ab0[0], ab0[1] + 2.0); g.lineTo(0, 2.6); g.lineTo(vC[0] + 1.4, vC[1] + 2.0); g.lineTo(vC[0] + 2.2, vC[1] - 0.6); g.lineTo(vC[0] - 1.2, vC[1] - 1.8); g.lineTo(-1.4, -2.6); g.lineTo(ab0[0], ab0[1] - 2.0); g.lineTo(handle[0], handle[1] - 0.9); g.closePath(); R.fillStroke('steel', 1.2);
      R.circle(handle[0], handle[1], 0.9, 'steel', 1); R.text('a', 4, 5.4, { size: 11 }); });
    m.script(lever, ph => ({ x: Pv[0], y: Pv[1], a: st(ph).d }));
    m.addPin(lever, m.ground, Pv[0], Pv[1]);
    // pawls: driving, the tip is in its notch; returning, it rests on the outline (turning toward the wheel from outside)
    const fall = (P, L, s, poly) => { const t = cc([0, 0], rc, P, L, s), be = Math.atan2(t[1] - P[1], t[0] - P[0]);
      return restTip(P, L, be + s * 0.3, -s, poly); }; // from just within the wheel out to where the tip lies on it
    const pawlB = (s, poly) => { const P = att(ab0, s.d); if (s.bDrives) { const t = cc([0, 0], rc, P, Lb, sb); return { P, tip: t, driving: true }; }
      const r = fall(P, Lb, sb, poly); return { P, tip: r ? r.tip : [NaN, NaN], driving: false }; };
    const pawlC = (s, poly) => { const P = att(vC, s.d); if (!s.bDrives) { const t = cc([0, 0], rc, P, Lc, C.s); return { P, tip: t, driving: true }; }
      const r = fall(P, Lc, C.s, poly); return { P, tip: r ? r.tip : [NaN, NaN], driving: false }; };
    const both = ph => { const s = st(ph), poly = wheel.map(p => rot(p, s.W)); return { s, poly, b: pawlB(s, poly), c: pawlC(s, poly) }; };
    // a pawl's outline, along x from its pivot to its tip at L, the wheel on its left (y > 0): its under side is hollowed as much as the teeth
    // behind its own notch need over the whole swing, its nose stands against the tooth's face
    const env = ['b', 'c'].map(k => { const y = new Array(40).fill(1.2); y.lean = 0.3; for (let i = 0; i < 74; i++) { const B = both(i < 72 ? i / 72 * TAU + 1e-6 : (i - 71) * PI - 1e-6), pw = B[k], at = Math.atan2(pw.tip[1], pw.tip[0]), be = Math.atan2(pw.tip[1] - pw.P[1], pw.tip[0] - pw.P[0]);
      for (const v of B.poly) { const da = wrap(Math.atan2(v[1], v[0]) - at); if (da > 0.2 * pitch || da < -1.2) continue; const l = rot([v[0] - pw.P[0], v[1] - pw.P[1]], -be), j = Math.floor(l[0]);
        if (da > -0.3 * pitch) { if (pw.driving && l[1] < -h / 3) y.lean = Math.max(y.lean, (Math.hypot(pw.tip[0] - pw.P[0], pw.tip[1] - pw.P[1]) - l[0]) / -l[1] + 0.03); continue; }
        for (const n of [j - 1, j, j + 1]) if (n >= 0 && n < 40) y[n] = Math.min(y[n], l[1] - 0.1); } } return y; });
    const pawlPts = (L, k) => { const o = [], e = env[k === 'b' ? 0 : 1], up = [], lo = []; for (let i = 0; i <= 10; i++) { const a = PI / 2 + PI * i / 10; o.push([1.7 * Math.cos(a), 1.7 * Math.sin(a)]); }
      const n = Math.round(L - 4); for (let i = 1; i <= n; i++) { const x = 2 + (L - 4) * i / n, y = Math.min(1.7 - 1.7 * i / n, e[Math.min(39, Math.floor(x))]); lo.push([x, y]); up.push([x, Math.min(-1.7 - 0.9 * i / n, y - 2)]); }
      const t = up[up.length - 1]; t[0] = L + t[1] * e.lean; return o.concat(up, [[L, 0]], lo.reverse()); };
    const drawPawl = (R, pw, name, lx) => { const g = R.g, dx = pw.tip[0] - pw.P[0], dy = pw.tip[1] - pw.P[1], L = Math.hypot(dx, dy);
      g.save(); g.translate(pw.P[0], pw.P[1]); g.rotate(Math.atan2(dy, dx)); R.poly(pawlPts(L, name), 'iron', 1.1); g.restore();
      g.save(); g.translate(pw.P[0], pw.P[1]); R.pinDot(0); g.restore(); R.text(name, pw.P[0] + dx * 0.5 + lx[0], pw.P[1] + dy * 0.5 + lx[1], { size: 11 }); };
    m.drawOver(R => { const B = both(m.phase()); drawPawl(R, B.b, 'b', [-4.6, 0]); drawPawl(R, B.c, 'c', [0.5, -3]); });
    // checks
    m.touch('both pawl tips are on the teeth all the time', mm => { const B = both(mm.phase()); return distToPoly(B.b.tip, B.poly) + distToPoly(B.c.tip, B.poly); }, 1e-6);
    m.touch('the driving pawl sits in the corner of a notch, against a tooth\'s face', mm => { const B = both(mm.phase()), t = B.s.bDrives ? B.b.tip : B.c.tip;
      return Math.abs(Math.hypot(...t) - rc) + rc * Math.abs(mod(Math.atan2(t[1], t[0]) - B.s.W + pitch / 2, pitch) - pitch / 2); }, 1e-6);
    m.touch('the wheel turns only anticlockwise, two teeth for each full swing of the lever', mm => { const ph = mm.phase(), a = st(ph).W, b = st(ph + 1e-4).W; return Math.max(0, a - b) + Math.abs(st(ph + TAU).W - a - 2 * pitch); }, 1e-9);
    m.touch('neither pawl cuts into the wheel', mm => { const B = both(mm.phase()); let w = 0; for (const k of ['b', 'c']) { const pw = B[k], dx = pw.tip[0] - pw.P[0], dy = pw.tip[1] - pw.P[1], L = Math.hypot(dx, dy), pts = pawlPts(L, k).map(p => { const r = rot(p, Math.atan2(dy, dx)); return [pw.P[0] + r[0], pw.P[1] + r[1]]; });
      for (const t of B.poly) if (K.pointIn(pts, t[0], t[1])) w = Math.max(w, distToPoly(t, pts)); } return w; }, 0.3);
    m.touch('the pawls change over without a jump (each returning pawl is in a notch as its stroke begins)', mm => { const ph = mm.phase(), n = Math.floor(ph / PI), e = 1e-7;
      const x = both(n * PI - e), y = both(n * PI + e); return Math.hypot(x.b.tip[0] - y.b.tip[0], x.b.tip[1] - y.b.tip[1]) + Math.hypot(x.c.tip[0] - y.c.tip[0], x.c.tip[1] - y.c.tip[1]); }, 1e-4);
    m.measure('Driving', () => st(m.phase()).bDrives ? 'b (lever going down)' : 'c (lever coming up)');
    m.analysis = {
      input: { label: 'Lever a', unit: '°', fn: () => st(m.phase()).d * 180 / PI, effort: { force: 200, radius: 62, label: 'Hand on the lever’s handle' } }, // the lever's own angle (not the phase)
      outputs: [{ label: 'Wheel', unit: '°', fn: () => st(m.phase()).W * 180 / PI }, { force: false /* no force block: the lever is the input itself */, label: 'Lever a', unit: '°', fn: () => st(m.phase()).d * 180 / PI }],
      keys: ['travel', 'ratio', 'dwell'],
      extra: [{ label: 'Swing of the lever', unit: '°', reduce: 'value', fn: () => 2 * A * 180 / PI, digits: 1 }, { label: 'Moved by b, in teeth', unit: '', reduce: 'value', fn: () => sB / pitch, digits: 2 }, { label: 'Moved by c, in teeth', unit: '', reduce: 'value', fn: () => 2 - sB / pitch, digits: 2 }]
    };
    m.setView(-64, -23, 30, Pv[1] + 62 * Math.sin(A) + 6);
  };
  S[236] = twoPawl();
  S[236].params = [
    { key: 'z', label: 'Teeth on the wheel', min: 20, max: 36, step: 1, value: 24, unit: '' },
    { key: 'h', label: 'Depth of the teeth', min: 1.6, max: 3.4, step: 0.1, value: 3.4, unit: 'mm' }
  ];
})();
