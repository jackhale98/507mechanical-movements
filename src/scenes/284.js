/* No. 284: saw-mill carriage feed: a crank rocks a bell-crank whose upright arm draws a catch over a ratchet-wheel; a pinion on the ratchet's shaft feeds the carriage's rack. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const mod = (a, n) => ((a % n) + n) % n;
  /* Brown's figure: the crank at the bottom right; a rod up to the horizontal arm of a bell-crank whose fulcrum a is at the top
     left; the bell-crank's upright arm carries the catch, which lies over the ratchet-wheel; a small pawl at the left holds the
     wheel; a pinion on the ratchet's shaft (behind it) works the rack along the carriage. The feed is set by a screw in the
     bell-crank (here: where the rod takes hold of the horizontal arm). The rod and bell-crank are an exact four-bar; the wheel is
     turned by contact only: the catch's tip pulls on the faces of the teeth and slides back over their slopes, the wheel never
     going back (the holding pawl). That run is worked out once over a turn of the crank and played back exactly periodically. */
  const memo = new Map();
  function build(p) {
    const key = JSON.stringify(p); if (memo.has(key)) return memo.get(key);
    const { Lh, z } = p, R = 10, h = 1.1, pt = TAU / z, A = [0, 22], C0 = [30, -12], rc = 4, Lv = 10.5, Lc = 8.8, N = 480;
    const Hx = A[0] + Lh, Lr = Math.hypot(Hx - C0[0], A[1] - C0[1]);                 // the rod: its length makes the arm level at mid stroke
    const gam = th => K.fourBar(C0, A, rc, Lr, Lh, th, -1).psi;                      // bell-crank angle (horizontal arm)
    const Vof = th => { const g = gam(th) - PI / 2; return [A[0] + Lv * Math.cos(g), A[1] + Lv * Math.sin(g)]; };   // the catch's pin on the upright arm
    // teeth: faces at wheel-frame angles k pt (upper end of each gap); in gap k the radius rises from R - h at the face, going clockwise, to R
    const rAt = (phi, f) => R - h + h * (f - phi) / pt;                             // f: the gap's face angle (world), phi in [f - pt, f]
    const dist = (V, phi, f) => { const r = rAt(phi, f); return Math.hypot(r * Math.cos(phi) - V[0], r * Math.sin(phi) - V[1]) - Lc; };
    const rootTip = V => { const q = K.cc([0, 0], R - h, V, Lc, 1), q2 = K.cc([0, 0], R - h, V, Lc, -1), s = q[0] > q2[0] ? q : q2; return Math.atan2(s[1], s[0]); };
    const slopeTip = (V, f) => { let lo = f - pt, hi = f; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (dist(V, mid, f) > 0) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    function run(W0) {
      let W = W0; let k = Math.ceil((rootTip(Vof(0)) - W) / pt);
      const step = th => { const V = Vof(th);
        for (let it = 0; it < 4; it++) {
          for (let n = 0; n < 40; n++) { const f = W + k * pt; if (dist(V, f - pt, f) < 0) k--; else break; }     // over the top of a tooth: drops into the next gap
          const fr = rootTip(V); if (fr > W + k * pt) W = fr - k * pt;                                              // on a face: pulls the wheel round
        }
        return { W, k }; };
      const periods = [];
      for (let rep = 0; rep < 14; rep++) { const tab = []; for (let i = 0; i <= N; i++) tab.push(step(TAU * (rep + i / N))); periods.push(tab);
        if (rep >= 2) { const pr = periods[rep - 1], adv = tab[N].W - tab[0].W, dk = tab[0].k - pr[0].k; let er = 0; for (let i = 0; i <= N; i++) er = Math.max(er, Math.abs(tab[i].W - pr[i].W - adv), Math.abs(tab[i].k - pr[i].k - dk)); if (er < 1e-9) break; } }
      return periods.slice(-2);
    }
    let best = null; for (let q = 0; q < 4; q++) { const r = run(q * pt / 4), a = r[1][N].W - r[1][0].W; if (!best || a > best.a + 1e-6) best = { r, a }; }
    const [prev, tab] = best.r, adv = tab[N].W - tab[0].W, nT = Math.round(adv / pt), dk = tab[0].k - prev[0].k;
    let repErr = 0; for (let i = 0; i <= N; i++) repErr = Math.max(repErr, Math.abs(tab[i].W - prev[i].W - adv), Math.abs(tab[i].k - prev[i].k - dk));
    if (dk !== -nT) repErr += 1;
    const ex = adv - nT * pt, Wt = tab.map((s, i) => s.W - ex * i / N), Kt = tab.map(s => s.k);
    let moving = 0; for (let i = 0; i < N; i++) if (Wt[i + 1] > Wt[i] + 1e-9) moving++;
    const r = { p, R, h, pt, A, C0, rc, Lr, Lv, Lc, Lh, gam, Vof, rAt, slopeTip, rootTip, dist, N, Wt, Kt, adv: nT * pt, nT, repErr, moving: moving / N, z };
    memo.set(key, r); if (memo.size > 30) memo.delete(memo.keys().next().value);
    return r;
  }
  const at = (E, th) => { const c = Math.floor(th / TAU), f = (th / TAU - c) * E.N, i = Math.min(E.N - 1, Math.floor(f)), u = f - i;
    const W = c * E.adv + E.Wt[i] * (1 - u) + E.Wt[i + 1] * u, k = E.Kt[i] - c * E.nT, V = E.Vof(th);
    let fA = W + k * E.pt; if (E.dist(V, fA - E.pt, fA) < 0) fA -= E.pt;                               // between samples the tip may just have dropped
    const fr = E.rootTip(V), phi = fr >= fA ? fA : E.slopeTip(V, fA), r = E.rAt(phi, fA);
    return { W, V, tip: [r * Math.cos(phi), r * Math.sin(phi)], phi, face: fA }; };
  function ratchetPts(z, R, h) { // faces at k pt; going anticlockwise each slope falls from R (just after the face before) to R - h at the face
    const pt = TAU / z, out = []; for (let k = 0; k < z; k++) { const f = k * pt; for (let j = 6; j >= 1; j--) { const r = R - h + h * j / 6; out.push([r * Math.cos(f - pt * j / 6 + (j === 6 ? 1e-4 : 0)), r * Math.sin(f - pt * j / 6 + (j === 6 ? 1e-4 : 0))]); } out.push([(R - h) * Math.cos(f), (R - h) * Math.sin(f)]); } return out; }
  S[284] = m => {
    const E = build(m.params), { R, h, pt, A, C0, rc, Lr, Lv, Lc, Lh } = E, rpn = 3.6, yRack = rpn, outline = ratchetPts(E.z, R, h);
    const crank = m.body(C0[0], C0[1], 0, 'dynamic', { z: 1 }); crank.label = 'crank';
    m.hitCircle(crank, 3);
    m.draw(crank, R2 => { R2.circle(0, 0, rc + 2.4, 'iron', 1.1); R2.circle(0, 0, 1, 'paper', 1); R2.circle(rc, 0, 0.9, 'paper', 1); });
    m.pivot(crank, C0[0], C0[1]);
    const pinC = () => { const a = crank.body.getAngle(); return [C0[0] + rc * Math.cos(a), C0[1] + rc * Math.sin(a)]; };
    const th = () => m.angleOf(crank);
    // the frame and carriage
    m.drawUnder(R2 => {
      R2.rect(-3, -24, 4.5, 52, 'wood', 1); R2.rect(-22, -24, 4, 40, 'wood', 1); R2.rect(36, -24, 4, 40, 'wood', 1);
      R2.rect(-24, -14, 66, 3, 'wood', 1); R2.ground(-28, -24, 46, -24);
      // the carriage with its rack below, endless (ends out of view), moving with the pinion's pitch circle
      const x = -rpn * at(E, th()).W, pitch = 2 * PI * rpn / 12, hw = pitch / 4, tw = hw * 0.62, rw = hw * 1.22, pts = [[-40, yRack + 9]];
      for (let c = x + Math.ceil((-40 - x) / pitch) * pitch; c < 60; c += pitch) pts.push([c - rw, yRack + 1.25 * 0.6], [c - hw, yRack], [c - tw, yRack - 0.6], [c + tw, yRack - 0.6], [c + hw, yRack], [c + rw, yRack + 1.25 * 0.6]);
      pts.push([60, yRack + 9]); R2.poly(pts, 'wood', 1); R2.text('carriage', 17, yRack + 3.6, { size: 10 });
      for (let c = x + Math.ceil((-40 - x) / 12) * 12; c < 60; c += 12) R2.circle(c, yRack + 7, 0.6, 'paper', 0.7);
    });
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'ratchet-wheel';
    m.draw(wheel, R2 => { R2.poly(outline, 'iron', 1); R2.circle(0, 0, R - h - 1.6, 'paper', 0.8); for (let i = 0; i < 4; i++) { R2.g.save(); R2.g.rotate(i * PI / 2); R2.rect(0, -0.8, R - h - 1.2, 1.6, 'iron', 0.8); R2.g.restore(); }
      R2.circle(0, 0, 2.4, 'iron', 1); R2.circle(0, 0, 1, 'paper', 1);
      const g = R2.g; g.save(); g.setLineDash([R2.lw(3), R2.lw(2)]); g.beginPath(); g.arc(0, 0, rpn, 0, TAU); g.strokeStyle = R2.col('ink'); g.lineWidth = R2.lw(0.8); g.stroke(); g.restore(); });
    m.script(wheel, t => ({ x: 0, y: 0, a: at(E, t).W }));
    m.addPin(wheel, m.ground, 0, 0);
    const bell = m.kin(A[0], A[1], 0, 3); bell.label = 'bell-crank';
    m.draw(bell, R2 => { R2.link(Lh + 3, 2.6, 'steel', [0, Lh], null, []); R2.g.save(); R2.g.rotate(-PI / 2); R2.link(Lv, 2.6, 'steel', [0, Lv], null, []); R2.rect(2, -1.7, 4.5, 3.4, 'iron', 0.9); R2.g.restore(); R2.rect(Lh - 3, -1.8, 6, 3.6, null, 0.7); });
    m.script(bell, t => ({ x: A[0], y: A[1], a: E.gam(t) }));
    m.addPin(bell, m.ground, A[0], A[1]);
    const rod = m.kin(0, 0, 0, 2); rod.label = 'rod';
    m.draw(rod, R2 => R2.link(Lr, 2, 'steel', [0, Lr], null, []));
    m.script(rod, t => { const P = [C0[0] + rc * Math.cos(t), C0[1] + rc * Math.sin(t)], g = E.gam(t), H = [A[0] + Lh * Math.cos(g), A[1] + Lh * Math.sin(g)]; return { x: P[0], y: P[1], a: Math.atan2(H[1] - P[1], H[0] - P[0]) }; });
    m.addPin(rod, crank, C0[0] + rc, C0[1]);
    const catchP = m.kin(0, 0, 0, 4); catchP.label = 'catch';
    m.draw(catchP, R2 => { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push([Lc * u, 2.4 * Math.sin(PI * u)]); } R2.polyline(pts, 'ink', 3.4); R2.polyline(pts, 'steel', 1.8); R2.circle(0, 0, 0.8, 'paper', 0.8); });
    m.script(catchP, t => { const s = at(E, t); return { x: s.V[0], y: s.V[1], a: Math.atan2(s.tip[1] - s.V[1], s.tip[0] - s.V[0]) }; });
    // the holding pawl at the left: rests on the teeth (passively), so the wheel can only go anticlockwise
    const Qh = [-11.5, 8.5], Lp = 6.2;
    const holdTip = W => { // its tip on the profile: find the gap whose slope it meets
      const q = K.cc([0, 0], R - h, Qh, Lp, -1), q2 = K.cc([0, 0], R - h, Qh, Lp, 1), s = q[1] > q2[1] ? q : q2, fr = Math.atan2(s[1], s[0]);
      let f = W + Math.ceil((fr - W) / pt - 1e-9) * pt; // face at or after the root-tip angle
      const d = phi => { const r = E.rAt(phi, f); return Math.hypot(r * Math.cos(phi) - Qh[0], r * Math.sin(phi) - Qh[1]) - Lp; };
      let lo = f - pt, hi = f; if (d(lo) * d(hi) > 0) return [(R - h) * Math.cos(fr), (R - h) * Math.sin(fr)];
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (d(mid) * d(lo) > 0) lo = mid; else hi = mid; }
      const r = E.rAt(lo, f); return [r * Math.cos(lo), r * Math.sin(lo)]; };
    m.drawOver(R2 => { const s = at(E, th()), q = holdTip(s.W); R2.g.save(); R2.g.translate(Qh[0], Qh[1]); R2.g.rotate(Math.atan2(q[1] - Qh[1], q[0] - Qh[0])); R2.link(Lp, 1.8, 'steel', [0], null, []); R2.g.restore(); R2.pinAt(Qh[0], Qh[1]);
      R2.text('a', A[0] - 3, A[1] + 2.5, { size: 11 }); R2.arrowArc(0, 0, R + 2.5, 2.0, 2.6); });
    m.drive(crank, 1.4);
    // ---- what must hold
    m.touch('contact run: the wheel goes on a whole number of teeth per turn of the crank, the same every turn', () => E.repErr + (E.nT >= 1 ? 0 : 1), 1e-6);
    let last = null;
    m.touch('the ratchet-wheel never turns back', () => { const w = at(E, th()).W, l = last; last = w; return l == null ? 0 : Math.max(0, l - w); }, 1e-9);
    m.touch('the catch’s tip lies on the teeth (on a slope, or in the root against a face)', () => { const s = at(E, th()), r = Math.hypot(s.tip[0], s.tip[1]); return Math.abs(r - E.rAt(s.phi, s.face)); }, 1e-6);
    m.touch('the catch keeps its length, from its pin on the bell-crank to its tip', () => { const s = at(E, th()); return Math.hypot(s.tip[0] - s.V[0], s.tip[1] - s.V[1]) - Lc; }, 0.02);
    m.touch('the rod keeps its length between crank pin and bell-crank', () => { const P = pinC(), g = bell.body.getAngle(); return Math.hypot(A[0] + Lh * Math.cos(g) - P[0], A[1] + Lh * Math.sin(g) - P[1]) - Lr; }, 1e-6);
    m.measure('Feed per turn of the crank', () => E.nT + ' tooth' + (E.nT > 1 ? 's' : '') + ' = ' + (E.adv * rpn).toFixed(2) + ' mm of carriage');
    m.setView(-28, -28, 46, 34);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => th() * 180 / PI },
      outputs: [{ label: 'Carriage travel', unit: 'mm', fn: () => rpn * at(E, th()).W }, { force: false /* no force block: an intermediate part: the carriage is the output */, label: 'Bell-crank', unit: '°', fn: () => E.gam(th()) * 180 / PI }],
      keys: ['travel', 'dwell'],
      notes: ['The feed per stroke is a whole number of teeth: moving the rod’s hold along the bell-crank’s arm (Brown’s screw) changes the swing and so how many teeth the catch takes each stroke.']
    };
  };
  S[284].params = [
    { key: 'Lh', label: 'Rod’s hold on the bell-crank (the feed screw)', min: 16, max: 33.5, step: 0.5, value: 24, unit: 'mm' },
    { key: 'z', label: 'Ratchet teeth', min: 23, max: 48, step: 1, value: 32, unit: '' }
  ];
  S[284].feasible = p => (E => E.nT < 1 || E.repErr > 1e-6)(build(p)) ? 'With so small a swing the catch does not reach the next tooth: move the rod’s hold in along the arm, or use finer teeth.' : null;
  S[284].note = 'The pinion on the ratchet’s shaft is behind the wheel and is shown dotted; the carriage is shown endless. The feed screw is taken to set where the rod takes hold of the bell-crank’s horizontal arm.';
})();
