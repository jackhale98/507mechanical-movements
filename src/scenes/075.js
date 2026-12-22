/* No. 75. Merged from scenes-fixes-a.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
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
      const ai = i * step, aj = ai + dir * step, aF = aj + phF;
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
  /* ================= 75: pawl on a vibrating bar =================
     Brown: the bar D turns loosely on the wheel's own axis A; the rod C, hanging from its short arm, moves up and down; the pawl B on the long
     arm pushes the teeth so the wheel turns clockwise (Brown's arrow) while C goes down, and slides back over them while C rises.
     A click at the upper right holds the wheel on the back stroke. The rod's lower end runs straight up and down in a guide. */
  S[75] = m => {
    const { z, take, over } = m.params, O = [0, 0], Rr = 20, hh = 3.2, step = TAU / z;
    const psiM = deg(152), adv = take * step, Dl = adv + over * step, /* a little more than the teeth it takes */ psiHi = psiM + Dl / 2, a = 10, rP = Rr + 2.4, alpha = 0.42, Lr = 30;
    const rw = ratchet(z, Rr, hh, 1, [rP * Math.cos(alpha), rP * Math.sin(alpha)]);
    const psi = ph => psiM + Dl / 2 * Math.cos(ph); // the bar's long arm; decreasing = clockwise = the driving stroke
    const W0 = psiHi - Dl + adv - alpha;
    const Wf = ph => { const k = Math.floor(ph / TAU), f = ph - k * TAU; return W0 - k * adv - (f < PI ? clamp(psiHi - psi(ph) - (Dl - adv), 0, adv) : adv); };
    const driving = ph => { const f = mod(ph, TAU); return f > 0.02 && f < PI - 0.02 && psiHi - psi(ph) > Dl - adv + 0.01; };
    const returning = ph => mod(ph, TAU) > PI + 0.02 && mod(ph, TAU) < TAU - 0.02;
    // the pawl, set out on the bar at psi = 0: pivot just outside the rim, tip in the corner of a notch a little way clockwise
    const pw = makePawl([rP, 0], [(Rr - hh) * Math.cos(-alpha), (Rr - hh) * Math.sin(-alpha)], O, Rr, Rr + 2.6);
    const Pof = ph => [rP * Math.cos(psi(ph)), rP * Math.sin(psi(ph))];
    // the click on the frame: its tip sits in a notch corner whenever the wheel rests
    const thQ = W0 + alpha + Math.round((deg(40) - W0 - alpha) / step) * step, Q = [rP * Math.cos(thQ), rP * Math.sin(thQ)], Tq = [(Rr - hh) * Math.cos(thQ - alpha), (Rr - hh) * Math.sin(thQ - alpha)];
    const ck = makePawl(Q, Tq, O, Rr, Rr + 2.8);
    const E = ph => [a * Math.cos(psi(ph) - PI), a * Math.sin(psi(ph) - PI)], xg = E(PI / 2)[0];
    const G = ph => { const e = E(ph); return [xg, e[1] - Math.sqrt(Lr * Lr - (e[0] - xg) ** 2)]; };
    m.baseSpeed = 1.5;
    const wheel = m.kin(O[0], O[1], 0, 1); wheel.label = 'ratchet wheel';
    m.draw(wheel, R => { R.poly(rw.pts, 'brass', 1.1); R.circle(0, 0, Rr - hh - 3, null, 0.7); R.circle(0, 0, 4.2, 'brass', 1); R.circle(0, 0, 2.2, 'paper', 1); });
    m.script(wheel, ph => ({ x: 0, y: 0, a: Wf(ph) }));
    const bar = m.kin(0, 0, psiM, 3); bar.label = 'bar D';
    m.draw(bar, R => { const g = R.g; g.save(); g.translate(-a, 0); R.link(a + rP, 3, 'steel', [0, a + rP], null, []); g.restore(); R.circle(0, 0, 3.6, 'steel', 1); R.circle(0, 0, 2.2, 'paper', 1); });
    m.script(bar, ph => ({ x: 0, y: 0, a: psi(ph) }));
    const rod = m.kin(0, 0, 0, 4); rod.label = 'rod C';
    m.draw(rod, R => R.link(Lr, 2.4, 'iron', [0], null, []));
    m.script(rod, ph => { const e = E(ph), gg = G(ph); return { x: e[0], y: e[1], a: Math.atan2(gg[1] - e[1], gg[0] - e[0]) }; });
    const yGmax = G(0)[1] > G(PI)[1] ? G(0)[1] : G(PI)[1];
    let slot = 0; for (let i = 0; i <= 24; i++) { const e = E(i / 24 * PI), g = G(i / 24 * PI); for (const y of [yGmax + 1, yGmax + 6]) slot = Math.max(slot, Math.abs(e[0] - xg) * (y - g[1]) / (e[1] - g[1])); } slot = 1.3 + slot; // room for the rod’s lean
    m.drawUnder(R => { for (const s of [-1, 1]) { R.rect(xg + s * slot - (s < 0 ? 3 : 0), yGmax + 1, 3, 5, 'iron', 0.9); R.hatchRect(xg + s * slot - (s < 0 ? 3 : 0), yGmax + 1, 3, 5, 1.2); } });
    const state = ph => { const W = Wf(ph), poly = worldPts(rw, O, W), P = Pof(ph), b0 = pw.beta0 + psi(ph), r1 = restTip(P, pw.L, b0, pw.sgn, poly), r2 = restTip(Q, ck.L, ck.beta0, ck.sgn, poly); return { W, poly, P, r1, r2 }; };
    m.drawOver(R => { const ph = m.phase(), st = state(ph);
      if (st.r2) drawPawl(R, ck, Q, st.r2.beta, 'iron', 2.0); R.pinAt(Q[0], Q[1]);
      if (st.r1) drawPawl(R, pw, st.P, st.r1.beta, 'iron', 2.4); const g = R.g; g.save(); g.translate(st.P[0], st.P[1]); R.pinDot(0); g.restore();
      const e = E(ph); g.save(); g.translate(e[0], e[1]); R.pinDot(0); g.restore();
      R.arrowArc(0, 0, Rr + 7, deg(112), deg(72));
      const lb = (s, x, y) => R.text(s, x, y, { size: 12 }); const bp = Pof(ph);
      lb('A', 5.5, 4.5); lb('B', bp[0] - 4, bp[1] + 4); const dn = [-Math.sin(psi(ph)), Math.cos(psi(ph))]; lb('D', 0.45 * bp[0] + 4 * dn[0], 0.45 * bp[1] + 4 * dn[1]); const gg = G(ph); lb('C', xg - 5.5, gg[1] + 1);
    });
    m.rel('wheel turns with the bar while the pawl drives (clockwise)', bar, wheel, 1, 0.02, mm => driving(mm.phase()));
    m.rel('wheel stands while the bar swings back', bar, wheel, 0, 0.02, mm => returning(mm.phase()));
    m.touch('pawl tip rests on the teeth', mm => { const st = state(mm.phase()); return st.r1 ? distToPoly(st.r1.tip, st.poly) : 9; }, 0.02);
    m.touch('pawl tip in the corner of a notch, on the tooth face, while driving', mm => { const ph = mm.phase(); if (!driving(ph)) return 0; const st = state(ph), cn = [(Rr - hh) * Math.cos(psi(ph) - alpha), (Rr - hh) * Math.sin(psi(ph) - alpha)]; return st.r1 ? Math.hypot(st.r1.tip[0] - cn[0], st.r1.tip[1] - cn[1]) : 9; }, 0.05);
    m.touch('click rests on the teeth', mm => { const st = state(mm.phase()); return st.r2 ? distToPoly(st.r2.tip, st.poly) : 9; }, 0.02);
    m.touch('wheel advances only while rod C goes down', mm => { const ph = mm.phase(), e = 0.01, dW = Wf(ph + e) - Wf(ph - e), dy = G(ph + e)[1] - G(ph - e)[1]; return dW < -1e-5 && dy > 1e-3 ? 1 : 0; }, 0.5);
    m.touch('rod C runs straight up and down in its guide', mm => G(mm.phase())[0] - xg, 1e-9);
    m.touch('the wheel gains ' + (take > 1 ? take + ' teeth' : 'one tooth') + ' for each double stroke', () => Wf(TAU + 1) - Wf(1) + adv, 1e-9);
    m.analysis = {
      input: { label: 'Bar D', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Ratchet-wheel A (clockwise)', unit: '°', fn: mm => -Wf(mm.phase()) * 180 / PI, driven: mm => driving(mm.phase()) }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Teeth taken at each double stroke', unit: '', reduce: 'value', fn: () => take, digits: 0 }, { label: 'Swing of the bar', unit: '°', reduce: 'value', fn: () => Dl * 180 / PI, digits: 1 }, { label: 'Stroke of the rod C', unit: 'mm', reduce: 'value', fn: () => Math.abs(G(PI)[1] - G(0)[1]) }]
    };
    m.setView(-36, -41, 38, 34);
    m.measure('Wheel', () => driving(m.phase()) ? 'driven by the pawl (C going down)' : returning(m.phase()) ? 'held by the click; pawl slides back over the teeth' : 'pawl taking up its slack');
  };
  S[75].params = [
    { key: 'z', label: 'Teeth on the ratchet-wheel A', min: 20, max: 40, step: 1, value: 30, unit: '' },
    { key: 'take', label: 'Teeth taken at each stroke', min: 1, max: 2, step: 1, value: 1, unit: '' },
    { key: 'over', label: 'Swing to spare, in teeth', min: 0.05, max: 0.6, step: 0.05, value: 0.25, unit: '' }
  ];
})();
