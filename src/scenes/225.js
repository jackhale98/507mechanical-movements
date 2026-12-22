/* No. 225. Merged from scenes-fixes-a.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): teeth on the ratchet wheel, lever length, swing of the lever in teeth. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, cc } = K;
  const wrapA = a => mod(a + PI, TAU) - PI;
  const deg = d => d * PI / 180;
  // a strap (pawl, lever) along a polyline, its width tapering from w0 to w1
  function strap(R, pts, w0, w1, fill) {
    const n = pts.length, L = [], Rt = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rt.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
    }
    R.poly(L.concat(Rt.reverse()), fill, 1.1);
  }
  const xf = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a); return [P[0] + p[0] * c - p[1] * s, P[1] + p[0] * s + p[1] * c]; };
  const toLocal = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - P[0], dy = p[1] - P[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  /* ratchet wheel: z sawteeth, tip radius R, depth h. dir = +1: the radial faces look anticlockwise, so a pawl drives the wheel clockwise;
     dir = -1: mirrored, driven anticlockwise. Faces at local angles k*step; the notch corner (R - h) sits on the driven side of each face. */
  function ratchet(z, R, h, dir, Pls) {
    // Pls: the pawl's pivot (or a list of pivots, one per pose it drives in) when its tip sits in a notch corner placed at (R - h, 0).
    // Each face is cut along the arc the pawl tip swings through about its pivot (a hooked face, as Brown draws them), taking of all the
    // poses the arc that hooks least, and turned a little more toward the driven tooth so the tip's path meets the outline only at the corner.
    const step = TAU / z, rc = R - h;
    if (typeof Pls[0] === 'number') Pls = [Pls];
    const arcFace = Pl => { const L = Math.hypot(Pl[0] - rc, Pl[1]), f = [[rc, 0]]; let g = Math.atan2(-Pl[1], rc - Pl[0]);
      const rad = gg => Math.hypot(Pl[0] + L * Math.cos(gg), Pl[1] + L * Math.sin(gg)), sg = rad(g + 0.01) > rad(g - 0.01) ? 1 : -1;
      for (let k = 0; k < 4000 && rad(g) < R; k++) { g += sg * 0.002; f.push([Pl[0] + L * Math.cos(g), Pl[1] + L * Math.sin(g)]); } return f; };
    const tipAng = f => Math.atan2(f[f.length - 1][1], f[f.length - 1][0]);
    let face = null; for (const Pl of Pls) { const f = arcFace(Pl); if (!face || dir * tipAng(f) < dir * tipAng(face)) face = f; }
    const ca = Math.cos(-dir * 0.06), sa = Math.sin(-dir * 0.06);
    face = face.map(q => { const dx = q[0] - rc, dy = q[1]; return [rc + dx * ca - dy * sa, dx * sa + dy * ca]; });
    const fTip = face[face.length - 1], phF = Math.atan2(fTip[1], fTip[0]);
    if (phF * dir > 0) throw new Error('ratchet: the face would overhang the wrong way');
    const sub = face.filter((_, i) => i % Math.max(1, Math.floor(face.length / 8)) === 0 || i === face.length - 1);
    const rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
    const pts = [];
    for (let i = 0; i < z; i++) {
      const ai = dir * i * step, aj = ai + dir * step, aF = aj + phF;
      for (let k = 0; k < 7; k++) { const u = k / 7, a = ai + (aF - ai) * u, r = rc + h * Math.pow(u, 0.8); pts.push([r * Math.cos(a), r * Math.sin(a)]); }
      for (let k = sub.length - 1; k >= 1; k--) pts.push(rot(sub[k], aj));
    }
    return { z, R, h, dir, step, pts };
  }
  const worldPts = (rw, O, W) => rw.pts.map(p => xf(p, O, W));
  // where a pawl hanging from P (length L) comes to rest on the wheel: turn it from beta0 in direction sgn until its tip first meets the outline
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
  // a pawl: pivot P, engaged tip T (both world, in some reference pose). Returns the data to place it on the outline at any pose.
  function makePawl(P, T, O, R, bodyR, bulge = 1, bow = 0) {
    const L = Math.hypot(T[0] - P[0], T[1] - P[1]), be = Math.atan2(T[1] - P[1], T[0] - P[0]);
    // start direction: the side where the tip lies outside the wheel; it falls from there toward the wheel
    const tipAt = b => [P[0] + L * Math.cos(b), P[1] + L * Math.sin(b)], rr = b => Math.hypot(tipAt(b)[0] - O[0], tipAt(b)[1] - O[1]);
    const s = rr(be + 0.8) > rr(be - 0.8) ? 1 : -1;
    // its outline in the pawl's own frame (x along P->T): it follows the rim at bodyR, then drops onto the tip
    const aP = Math.atan2(P[1] - O[1], P[0] - O[0]), aT = Math.atan2(T[1] - O[1], T[0] - O[0]), da = wrapA(aT - aP), line = [];
    const rP = Math.hypot(P[0] - O[0], P[1] - O[1]);
    for (let i = 0; i <= 14; i++) { const u = i / 14, a = aP + da * Math.min(1, u * 1.08), r = u < 0.85 ? rP + (bodyR - rP) * Math.min(1, u * 3) * bulge : bodyR + (Math.hypot(T[0] - O[0], T[1] - O[1]) - bodyR) * (u - 0.85) / 0.15;
      const w = u < 0.85 ? [O[0] + r * Math.cos(a), O[1] + r * Math.sin(a)] : null; if (w) line.push(toLocal(w, P, be)); }
    line.push([L, 0]);
    if (bow) { // a long arm arching away from the wheel, then hooking down onto the tip
      const Ol = toLocal(O, P, be), sy = Ol[1] > 0 ? -1 : 1; line.length = 0;
      for (let i = 0; i <= 16; i++) { const t = i / 16 * 0.86; line.push([t * L, sy * bow * Math.sin(PI * t / 0.86) * (1 - 0.35 * t)]); }
      line.push([L * 0.93, sy * bow * 0.18], [L, 0]); }
    return { P, L, be, beta0: be + s * 0.8, sgn: -s, line };
  }
  function drawPawl(R, pw, P, beta, fill = 'iron', w = 2.2) { strap(R, pw.line.map(p => xf(p, P, beta)), w, 0.7, fill); }
  /* ================= 225: ratchet worked by a swinging lever =================
     Brown: a lever pivoted on the frame beside the wheel stands upright; from its top a long curved pawl reaches over to the teeth at the top
     of the wheel. As the lever swings toward the wheel the pawl pushes a tooth and turns the wheel anticlockwise; swinging back, it is dragged
     over the teeth to the next notch. No click is drawn by Brown; the wheel is taken to be held by its load on the back stroke. */
  S[225] = m => {
    const P0 = m.params, O = [0, 0], z = P0.z ?? 20, Rr = 17, hh = Math.min(4.4, 88 / z), kT = P0.kT ?? 1.3, step = TAU / z, rc = Rr - hh, aT = deg(80);
    const Ll = P0.Ll ?? 46, Gp = [30, 20 - Ll], lamM = PI / 2; // the lever's top stays beside the wheel (Brown's: pivot (30, -26), length 46)
    const tipEnd = [rc * Math.cos(aT), rc * Math.sin(aT)];
    const setup = dl => { const lam = ph => lamM - dl / 2 * Math.cos(ph), Pof = ph => [Gp[0] + Ll * Math.cos(lam(ph)), Gp[1] + Ll * Math.sin(lam(ph))];
      const Pe = Pof(PI), Lp = Math.hypot(Pe[0] - tipEnd[0], Pe[1] - tipEnd[1]);
      const side = (() => { const a1 = cc(O, rc, Pe, Lp, 1), a2 = cc(O, rc, Pe, Lp, -1); return Math.hypot(a1[0] - tipEnd[0], a1[1] - tipEnd[1]) < Math.hypot(a2[0] - tipEnd[0], a2[1] - tipEnd[1]) ? 1 : -1; })();
      const Fd = ph => { const c = cc(O, rc, Pof(ph), Lp, side); return aT + wrapA(Math.atan2(c[1], c[0]) - aT); };
      return { lam, Pof, Lp, side, Fd }; };
    let lo = 0.02, hi = 0.6; for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2, s = setup(mid); if (s.Fd(PI) - s.Fd(0) > kT * step) hi = mid; else lo = mid; } // the swing that carries the wheel round kT teeth' worth of the pawl's travel
    const dl = (lo + hi) / 2, { lam, Pof, Lp, side, Fd } = setup(dl), Fe = Fd(PI), Wb = Fe - step;
    const rw = ratchet(z, Rr, hh, -1, (() => { const o = []; for (let i = 0; i <= 20; i++) { const ph = PI * i / 20, c = cc(O, rc, Pof(ph), Lp, side), a = -Math.atan2(c[1], c[0]), P = Pof(ph);
      o.push([P[0] * Math.cos(a) - P[1] * Math.sin(a), P[0] * Math.sin(a) + P[1] * Math.cos(a)]); } return o; })());
    const Wf = ph => { const k = Math.floor(ph / TAU), f = ph - k * TAU; return Wb + k * step + (f < PI ? clamp(Fd(ph) - (Fe - step), 0, step) : step); };
    const driving = ph => { const f = mod(ph, TAU); return f > 0.02 && f < PI - 0.02 && Fd(ph) - (Fe - step) > 0.01; };
    const returning = ph => mod(ph, TAU) > PI + 0.02 && mod(ph, TAU) < TAU - 0.02;
    const pw = makePawl(Pof(PI), tipEnd, O, Rr, Rr + 5, 1, 3.2);
    m.baseSpeed = 1.4;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'ratchet wheel';
    m.draw(wheel, R => { R.poly(rw.pts, 'brass', 1.1); R.circle(0, 0, 4.4, 'brass', 1); R.circle(0, 0, 2.2, 'paper', 1); R.line(4.4, 0, rc - 3, 0, 1.2); });
    m.script(wheel, ph => ({ x: 0, y: 0, a: Wf(ph) }));
    m.addPin(wheel, m.ground, 0, 0);
    const lever = m.kin(Gp[0], Gp[1], lamM, 3); lever.label = 'lever';
    m.draw(lever, R => R.link(Ll, 3.2, 'steel', [0, Ll], null, []));
    m.script(lever, ph => ({ x: Gp[0], y: Gp[1], a: lam(ph) }));
    m.mount(Gp[0], Gp[1]); m.drawUnder(R => R.ground(Gp[0] - 12, Gp[1] - 7.4, Gp[0] + 8, Gp[1] - 7.4));
    const state = ph => { const W = Wf(ph), poly = worldPts(rw, O, W), P = Pof(ph), r = restTip(P, pw.L, pw.beta0 + (lam(ph) - lam(PI)), pw.sgn, poly); return { W, poly, P, r }; };
    m.drawOver(R => { const ph = m.phase(), st = state(ph), g = R.g;
      if (st.r) drawPawl(R, pw, st.P, st.r.beta, 'steel', 2.8);
      g.save(); g.translate(st.P[0], st.P[1]); R.pinDot(0); g.restore(); R.pinAt(Gp[0], Gp[1]);
    });
    m.rel('wheel stands while the lever swings back', lever, wheel, 0, 0.02, mm => returning(mm.phase()));
    m.touch('pawl tip rests on the teeth', mm => { const st = state(mm.phase()); return st.r ? distToPoly(st.r.tip, st.poly) : 9; }, 0.02);
    m.touch('pawl tip on the face of a tooth whenever the wheel moves', mm => { const ph = mm.phase(); if (!driving(ph)) return 0; const st = state(ph), c = cc(O, rc, st.P, Lp, side); return st.r ? Math.hypot(st.r.tip[0] - c[0], st.r.tip[1] - c[1]) : 9; }, 0.05);
    m.touch('wheel turns anticlockwise, only as the lever swings toward it', mm => { const ph = mm.phase(), e = 0.01, dW = Wf(ph + e) - Wf(ph - e), dl2 = lam(ph + e) - lam(ph - e); return dW < -1e-5 || (dW > 1e-5 && dl2 < -1e-3) ? 1 : 0; }, 0.5);
    m.setView(-26, Math.min(-36, Gp[1] - 10), 40, 34);
    m.analysis = {
      input: { label: 'Lever', unit: '°', fn: () => lever.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Ratchet wheel', unit: '°', fn: () => wheel.body.getAngle() * 180 / PI }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Wheel moved per stroke', unit: '°', reduce: 'value', fn: () => 360 / z, digits: 1 }, { label: 'Lever’s swing', unit: '°', reduce: 'value', fn: () => dl * 180 / PI, digits: 1 }],
      notes: ['The lever swings a little more than one tooth needs (' + kT + ' teeth of pawl travel): the pawl must drop behind the next tooth before it can push, so part of every stroke is lost motion.']
    };
    m.measure('Wheel', () => driving(m.phase()) ? 'pushed round by the pawl' : returning(m.phase()) ? 'stands; the pawl is drawn back over the teeth' : 'pawl taking up its slack');
  };
  S[225].params = [
    { key: 'z', label: 'Teeth on the ratchet wheel', min: 10, max: 36, step: 1, value: 20, unit: '' },
    { key: 'Ll', label: 'Lever, pivot to the pawl’s pin', min: 34, max: 60, step: 0.5, value: 46, unit: 'mm' },
    { key: 'kT', label: 'Pawl travel per stroke, in teeth (more than 1)', min: 1.1, max: 1.9, step: 0.05, value: 1.3, unit: '' }
  ];
})();
