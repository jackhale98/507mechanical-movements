/* No. 179: reversing gear for a single engine: the eccentric is loose on the shaft with half a turn of lost motion; to reverse, the eccentric-rod's gab is lifted off the valve-spindle, the valve is worked by hand with the upright lever, and the rod is let down again. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, smooth } = K;
  const shaftSection = (R, x, y, r, w = 1.1) => { R.circle(x, y, r, 'paper', w); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), Math.max(0.9, r / 5)); R.circle(x, y, r, null, w); };

  /* Brown's view: at the right the engine shaft (cut through) with the eccentric and its strap; the eccentric-rod runs to the left and ends in a
     gab (a notch) that drops over a pin on the valve-spindle; the upright reversing lever, pivoted at the floor, is linked to the spindle; a
     curved handle lifts the gab. The eccentric is loose on the shaft: a stud on the shaft bears on one end or the other of a nearly
     semicircular projection on the eccentric's side, so the eccentric is driven a quarter turn and a little ahead of the crank in whichever
     direction the shaft turns, and when the shaft is reversed it turns back nearly half a turn before it picks the eccentric up again.
     The cycle shown: running ahead with the gab down; the gab is lifted; the valve is worked by hand and the engine slows, stops and runs
     astern (the shaft's stud travels back across the gap and takes the eccentric round the other way); the valve is brought under the gab and
     the gab is let down; running astern; and back again. The shaft's speed is given; the eccentric's angle follows from the stud and the
     projection (found once over the cycle); the valve follows the gab when it is down and the hand when it is up.
     For legibility at small sizes the stud and the projection, which are hidden inside the eccentric in Brown's figure, are also drawn
     enlarged in a circular detail view above the shaft, with the shaft's direction of turning; the lever stands upright at mid-travel as Brown
     draws it. */
  const singleReverse = (o = {}) => m => {
    const e = o.e ?? 5, rE = o.rE ?? 13, Lr = o.Lr ?? 72, yS = o.yS ?? 3, lead = o.lead ?? 0.3, V = o.V ?? 1.6, lift0 = o.lift0 ?? 6;
    const Ll = o.Ll ?? 22, Lk = o.Lk ?? 14, Lh = 58; // lever: point for the link, link length, lever length
    const Lp = [-Lr - 11 - Lk, yS - Ll]; // the lever's floor pivot, under the link's end so the lever stands upright at mid-travel
    const rU = 3 * PI / 2 - lead, rL = PI / 2 + lead; // the shaft's angle less the eccentric's: running ahead rU, astern rL
    // timing of one half (13 units): run 0-6, lift 6-6.5, reverse the engine 7-11, bring the valve under the gab 11-12, let it down 12-13
    const H = 13, P = 2 * H;
    const spd = t => { const u = mod(t, P), w = (a, b) => V * Math.cos(PI * (u - a) / (b - a)); if (u < 7) return V; if (u < 11) return w(7, 11); if (u < H + 7) return -V; if (u < H + 11) return -w(H + 7, H + 11); return V; };
    // the shaft's angle: integral of spd (closed form per piece)
    const phiP = u => { const c = (a, b, s) => s * V * (b - a) / PI * Math.sin(PI * (Math.min(u, b) - a) / (b - a));
      if (u < 7) return V * u; let x = 7 * V; if (u < 11) return x + c(7, 11, 1); if (u < H + 7) return x - V * (u - 11); x -= V * (H + 7 - 11); if (u < H + 11) return x - c(H + 7, H + 11, 1); return x + V * (u - H - 11); };
    const phi = t => phiP(mod(t, P)); // net turning over the cycle is nil
    // the eccentric: pushed by the stud when the shaft-to-eccentric angle would leave [rL, rU]
    const N = 5200, tab = new Float64Array(N + 1); let psi = phi(0) - rU;
    for (let rep = 0; rep < 2; rep++) for (let i = 0; i <= N; i++) { const f = phi(i / N * P); if (f - psi > rU) psi = f - rU; if (f - psi < rL) psi = f - rL; if (rep === 1) tab[i] = psi; }
    const Psi = t => { const f = mod(t, P) / P * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tab[i] * (1 - u) + tab[i + 1] * u; };
    const Ec = t => { const a = Psi(t); return [e * Math.cos(a), e * Math.sin(a)]; };
    const liftOf = t => { const u = mod(t, H); return u < 6 ? 0 : u < 6.5 ? smooth((u - 6) / 0.5) : u < 12 ? 1 : 1 - smooth(u - 12); };
    const gab = (t, lf) => { const E = Ec(t), y = yS + lift0 * lf; return [E[0] - Math.sqrt(Lr * Lr - (E[1] - y) ** 2), y]; }; // the gab's pin seat
    // the valve: with the gab, or worked by hand (taken over where the gab left it, worked to and fro, brought back under the gab)
    const vx = t => { const u = mod(t, H), t0 = t - u; if (u < 6 || u >= 12) return gab(t, 0)[0];
      const hold = gab(t0 + 6, 0)[0], hand = hold + 6 * Math.sin(PI * smooth((u - 6.5) / 4.5)) * (u > 6.5 ? 1 : 0);
      if (u < 11) return hand; const s = smooth(u - 11); return hand * (1 - s) + gab(t, 0)[0] * s; };
    const lever = t => { const p = [vx(t) - 14, yS]; return K.cc(Lp, Ll, p, Lk, 1); }; // the lever's link point
    // the view: the mechanism along the bottom, the enlarged detail of the shaft above the eccentric
    const X0 = Lp[0] - 33, X1 = rE + 17, Y0 = Lp[1] - 7, Y1 = Y0 + (X1 - X0) / 1.2;
    const Ri = 29, Cx = X1 - Ri - 1, Cy = Y1 - Ri - 2, M = 2.5; // the detail circle: radius, centre, enlargement
    m.baseSpeed = 1;
    m.drawOver(R => { const t = m.phase(), f = phi(t), a = Psi(t), E = Ec(t), lf = liftOf(t), G = gab(t, lf), x = vx(t), g = R.g, u = mod(t, H), ahead = mod(t, P) < H;
      const sp = spd(t), byHand = u >= 6.5 && u < 12, rel = f - a, onEnd = Math.abs(rel - rU) < 2e-3 || Math.abs(rel - rL) < 2e-3;
      R.ground(Lp[0] - 12, Lp[1] - 4, Lp[0] + 50, Lp[1] - 4);
      // the valve-spindle, entering its stuffing-box at the left (it goes on to the valve), with the link pin and the gab pin
      R.rect(X0 - 4, yS - 1.7, x + 3 - X0 + 4, 3.4, 'steel', 1.3);
      R.rect(X0 + 1, yS - 6, 10, 12, 'paper', 1.3); R.hatchRect(X0 + 1, yS - 6, 10, 12, 1.6); R.rect(X0 + 1, yS - 6, 10, 12, null, 1.3); R.rect(X0 + 11, yS - 4, 2.5, 8, 'iron', 1.1);
      // the upright reversing lever and its link
      const k = lever(t), la = Math.atan2(k[1] - Lp[1], k[0] - Lp[0]); g.save(); g.translate(Lp[0], Lp[1]); g.rotate(la); R.link(Lh, 3.2, 'steel', [0, Ll], null, []); R.circle(Lh, 0, 2.4, byHand ? 'accent' : 'steel', 1.2); g.restore();
      R.poly([[Lp[0] - 4.5, Lp[1] - 4], [Lp[0] + 4.5, Lp[1] - 4], [Lp[0] + 2, Lp[1] + 1], [Lp[0] - 2, Lp[1] + 1]], 'paper', 1.2); R.pinAt(Lp[0], Lp[1]);
      R.line(k[0], k[1], x - 14, yS, 3.6); R.line(k[0], k[1], x - 14, yS, 1.6, 'steel'); R.circle(x - 14, yS, 1.5, 'steel', 1.1); R.circle(k[0], k[1], 1.3, 'paper', 1.1);
      // the lifting handle: pivoted on a stand under the rod, its toe bearing on the rod's under side (angle found from that contact)
      const hp = [-Lr + 14, yS - 5], ra0 = Math.atan2(G[1] - E[1], G[0] - E[0]), under = x2 => E[1] + (x2 - E[0]) * Math.tan(ra0) - 1.8 / Math.cos(ra0);
      let lo = -0.6, hi = 1.4; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2, tx = hp[0] - 7 * Math.cos(mid), ty = hp[1] + 7 * Math.sin(mid); if (ty > under(tx)) hi = mid; else lo = mid; }
      const ha = lo, toe = [hp[0] - 7 * Math.cos(ha), hp[1] + 7 * Math.sin(ha)], hd = [hp[0] + 20 * Math.cos(1.2 - ha), hp[1] + 20 * Math.sin(1.2 - ha)];
      R.rect(hp[0] - 1.6, Lp[1] - 4, 3.2, hp[1] - Lp[1] + 4, 'paper', 1.1);
      R.line(toe[0], toe[1], hp[0], hp[1], 3.6); R.line(hp[0], hp[1], hd[0], hd[1], 3.6); R.line(toe[0], toe[1], hp[0], hp[1], 1.6, 'steel'); R.line(hp[0], hp[1], hd[0], hd[1], 1.6, 'steel'); R.circle(hd[0], hd[1], 2, 'steel', 1.1);
      R.pinAt(hp[0], hp[1]);
      // the eccentric-rod from the strap to the gab: the notch sits over the pin when down
      const ra = Math.atan2(G[1] - E[1], G[0] - E[0]); g.save(); g.translate(E[0], E[1]); g.rotate(ra);
      R.rect(rE + 4, -1.8, Lr - rE - 4 - 3, 3.6, 'iron', 1.3); R.poly([[Lr - 4, -1.8], [Lr + 4, -1.8], [Lr + 4, 2.6], [Lr + 1.6, 2.6], [Lr + 1.6, -0.2], [Lr - 1.6, -0.2], [Lr - 1.6, 2.6], [Lr - 4, 2.6]], 'iron', 1.3); g.restore();
      R.circle(x, yS, 1.6, 'brass', 1.1); // the gab pin on the spindle
      // the eccentric and strap, the shaft with its stud (all small here: see the detail)
      g.save(); g.translate(E[0], E[1]); R.circle(0, 0, rE + 4, 'iron', 1.3); R.rect(-2.2, rE + 2, 4.4, 4.4, 'iron', 1.1); R.rect(-2.2, -rE - 6.4, 4.4, 4.4, 'iron', 1.1); R.circle(0, 0, rE, 'steel', 1.2); g.restore();
      const proj = (r0, r1, cx, cy, s) => { const a0 = a + rU + 0.16, a1 = a + rL - 0.16 + TAU, pts = [], pts2 = []; for (let i = 0; i <= 32; i++) { const q = a0 + (a1 - a0) * i / 32; pts.push([cx + s * r0 * Math.cos(q), cy + s * r0 * Math.sin(q)]); pts2.push([cx + s * r1 * Math.cos(q), cy + s * r1 * Math.sin(q)]); } return pts.concat(pts2.reverse()); };
      R.poly(proj(7.5, 5.3, 0, 0, 1), 'brass', 1);
      shaftSection(R, 0, 0, 4.4); g.save(); g.rotate(f); R.rect(4.4, -0.9, 3.4, 1.8, 'accent', 0.9); g.restore();
      // the detail: a dashed ring round the shaft, led up to the enlarged view
      { const r = 9.5, q = Math.atan2(Cy, Cx), d = Math.hypot(Cx, Cy), b = Math.asin((Ri - r) / d);
        g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(1); g.stroke();
        for (const s of [1, -1]) { const n = q + s * (PI / 2 + b); R.line(r * Math.cos(n), r * Math.sin(n), Cx + Ri * Math.cos(n), Cy + Ri * Math.sin(n), 0.8, 'faint'); } g.restore(); }
      g.save(); g.beginPath(); g.arc(Cx, Cy, Ri, 0, TAU); g.fillStyle = R.col('paper'); g.fill(); g.clip();
      { const ex = Cx + M * E[0], ey = Cy + M * E[1];
        R.circle(ex, ey, M * rE, 'steel', 1.4); R.line(ex - 2.5, ey, ex + 2.5, ey, 1.2); R.line(ex, ey - 2.5, ex, ey + 2.5, 1.2); // the eccentric's centre
        // the stud's path across the gap: the lost motion
        const rm = M * 6.4; g.save(); g.setLineDash([R.lw(3), R.lw(3)]); g.beginPath(); g.arc(Cx, Cy, rm, a + rL, a + rU); g.strokeStyle = R.col(onEnd ? 'faint' : 'accent'); g.lineWidth = R.lw(onEnd ? 1.2 : 2); g.stroke(); g.restore();
        R.poly(proj(7.5, 5.3, Cx, Cy, M), 'brass', 1.6);
        shaftSection(R, Cx, Cy, M * 4.4, 1.5);
        g.save(); g.translate(Cx, Cy); g.rotate(f); R.rect(M * 4.2, -M * 0.9, M * 3.6, M * 1.8, 'accent', 1.4); g.restore();
        if (Math.abs(sp) > 0.05) { const s = sp > 0 ? 1 : -1, c = PI / 2 + 0.35; R.arrowArc(Cx, Cy, Ri - 4, c - s * 0.55, c + s * 0.55, 'accent'); } }
      g.restore(); R.circle(Cx, Cy, Ri, null, 1.6);
      // labels and the caption
      const T = (s, x, y, al, sz = 10, col) => R.text(s, x, y, { size: sz, align: al || 'center', color: col });
      T('shaft and eccentric,', Cx - Ri - 3, Cy + 1, 'right', 9.5); T('enlarged', Cx - Ri - 3, Cy - 7, 'right', 9.5);
      T('stud on shaft', Cx - Ri - 3, Cy - 17, 'right', 9, 'accent'); T('projection on eccentric', Cx - Ri - 3, Cy - 25, 'right', 9, '#8a6d1d');
      T('gab', G[0] + 1, G[1] + 9, 'center'); T('eccentric-rod', hp[0] + 24, yS + 9, 'center');
      T('valve-spindle', hp[0] - 19, yS - 9, 'center');
      const top = [Lp[0] + Lh * Math.cos(la), Lp[1] + Lh * Math.sin(la)]; T('reversing', top[0] + 5, top[1] + 3, 'left'); T('lever', top[0] + 5, top[1] - 6, 'left');
      const cap = u < 6 ? (ahead ? 'running ahead' : 'running astern') : u < 6.5 ? 'the gab is lifted' : u < 11 ? 'valve worked by hand; engine reversed' : u < 12 ? 'valve brought under the gab' : 'the gab is let down';
      T(cap, X0 + 2, Y1 - 6, 'left', 11);
      if (u >= 7 && u < 11 && !onEnd) T('stud crosses the gap: eccentric stands', X0 + 2, Y1 - 17, 'left', 9.5, 'accent'); });
    // checks
    m.touch('the stud keeps within the gap of the eccentric’s projection', mm => { const t = mm.phase(), r = phi(t) - Psi(t); return Math.max(0, rL - r - 1e-6, r - rU - 1e-6); }, 1e-3);
    m.touch('with the gab down, the valve-spindle goes with the eccentric', mm => { const t = mm.phase(); return liftOf(t) > 0 ? 0 : vx(t) - gab(t, 0)[0]; }, 1e-6);
    m.touch('running, the eccentric is a quarter turn and the lead ahead of the crank in the way it turns', mm => { const t = mm.phase(), u = mod(t, H); if (u > 6) return 0; const d = mod(Psi(t) - phi(t) + PI, TAU) - PI, want = mod(t, P) < H ? PI / 2 + lead : -(PI / 2 + lead); return d - want; }, 1e-3);
    m.touch('the lever’s link keeps its length', mm => { const t = mm.phase(), k = lever(t); return Math.hypot(k[0] - vx(t) + 14, k[1] - yS) - Lk; }, 1e-6);
    m.measure('Shaft', () => { const v = spd(m.phase()); return Math.abs(v) < 0.05 ? 'stopped' : v > 0 ? 'ahead' : 'astern'; });
    m.analysis = { input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, outputs: [{ label: 'Valve-spindle', unit: 'mm', fn: mm => vx(mm.phase()) }, { label: 'Eccentric less shaft', unit: '°', fn: mm => (Psi(mm.phase()) - phi(mm.phase())) * 180 / PI }], keys: ['travel'], cycle: P };
    m.setView(X0, Y0, X1, Y1);
  };
  S[179] = m => singleReverse(Object.assign({}, m.params, { lead: m.params.lead * Math.PI / 180 }))(m);
  S[179].params = [
    { key: 'e', label: 'Eccentricity', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' },
    { key: 'lead', label: 'Lead of the eccentric', min: 5, max: 30, step: 1, value: 17, unit: '°' },
    { key: 'Lr', label: 'Eccentric-rod', min: 62, max: 80, step: 1, value: 72, unit: 'mm' }
  ];
})();
