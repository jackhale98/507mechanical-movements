/* No. 179: reversing gear for a single engine: the eccentric is loose on the shaft with half a turn of lost motion; to reverse, the eccentric-rod's gab is lifted off the valve-spindle, the valve is worked by hand with the upright lever, and the rod is let down again. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, smooth } = K;
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };

  /* Brown's view: at the right the engine shaft (cut through) with the eccentric and its strap; the eccentric-rod runs to the left and ends in a
     gab (a notch) that drops over a pin on the valve-spindle; the upright reversing lever, pivoted at the floor, is linked to the spindle; a
     curved handle lifts the gab. The eccentric is loose on the shaft: a stud on the shaft bears on one end or the other of a nearly
     semicircular projection on the eccentric's side, so the eccentric is driven a quarter turn and a little ahead of the crank in whichever
     direction the shaft turns, and when the shaft is reversed it turns back nearly half a turn before it picks the eccentric up again.
     The cycle shown: running ahead with the gab down; the gab is lifted; the valve is worked by hand and the engine slows, stops and runs
     astern (the shaft's stud travels back across the gap and takes the eccentric round the other way); the valve is brought under the gab and
     the gab is let down; running astern; and back again. The shaft's speed is given; the eccentric's angle follows from the stud and the
     projection (found once over the cycle); the valve follows the gab when it is down and the hand when it is up. */
  const singleReverse = (o = {}) => m => {
    const e = o.e ?? 5, rE = o.rE ?? 13, Lr = o.Lr ?? 72, yS = o.yS ?? 3, lead = o.lead ?? 0.3, V = o.V ?? 1.6, lift0 = o.lift0 ?? 6;
    const Lp = [-92, -19], Ll = o.Ll ?? 22, Lk = o.Lk ?? 14, Lh = 62; // lever pivot, lever point for the link, link length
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
    m.baseSpeed = 1;
    m.drawOver(R => { const t = m.phase(), f = phi(t), a = Psi(t), E = Ec(t), lf = liftOf(t), G = gab(t, lf), x = vx(t), g = R.g;
      R.ground(Lp[0] - 14, Lp[1] - 4, -50, Lp[1] - 4);
      // the valve-spindle with its coupling, the link pin and the gab pin
      R.rect(-118, yS - 1.6, x + 118 + 3, 3.2, 'steel', 1); R.rect(-112, yS - 4, 2, 8, 'steel', 1); R.rect(-109, yS - 4, 2, 8, 'steel', 1);
      R.guide(-104, yS - 3.4, -96, yS - 3.4, 1); R.guide(-104, yS + 3.4, -96, yS + 3.4, -1);
      // the upright lever and its link
      const k = lever(t), la = Math.atan2(k[1] - Lp[1], k[0] - Lp[0]); g.save(); g.translate(Lp[0], Lp[1]); g.rotate(la); R.link(Lh, 2.6, 'steel', [0, Ll], null, []); R.circle(Lh, 0, 1.6, 'steel', 1); g.restore();
      R.poly([[Lp[0] - 4, Lp[1] - 4], [Lp[0] + 4, Lp[1] - 4], [Lp[0] + 2, Lp[1] + 1], [Lp[0] - 2, Lp[1] + 1]], 'paper', 1); R.pinAt(Lp[0], Lp[1]);
      R.line(k[0], k[1], x - 14, yS, 2.4); R.line(k[0], k[1], x - 14, yS, 1, 'steel'); R.circle(x - 14, yS, 1.3, 'steel', 1); R.circle(k[0], k[1], R.lw(3), 'paper', 1);
      // the lifting handle: pivoted on a stand ahead of the gab, its toe under the rod
      // the lifting handle: pivoted on a stand under the rod, its toe bearing on the rod's under side (angle found from that contact)
      const hp = [-58, yS - 5], ra0 = Math.atan2(G[1] - E[1], G[0] - E[0]), under = x2 => E[1] + (x2 - E[0]) * Math.tan(ra0) - 1.8 / Math.cos(ra0);
      let lo = -0.6, hi = 1.4; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2, tx = hp[0] - 7 * Math.cos(mid), ty = hp[1] + 7 * Math.sin(mid); if (ty > under(tx)) hi = mid; else lo = mid; }
      const ha = lo, toe = [hp[0] - 7 * Math.cos(ha), hp[1] + 7 * Math.sin(ha)], hd = [hp[0] + 20 * Math.cos(1.2 - ha), hp[1] + 20 * Math.sin(1.2 - ha)];
      R.line(toe[0], toe[1], hp[0], hp[1], 2.4); R.line(hp[0], hp[1], hd[0], hd[1], 2.4); R.line(toe[0], toe[1], hp[0], hp[1], 1, 'steel'); R.line(hp[0], hp[1], hd[0], hd[1], 1, 'steel'); R.circle(hd[0], hd[1], 1.6, 'steel', 1);
      R.rect(hp[0] - 1.4, -19, 2.8, hp[1] + 19, 'paper', 1); R.pinAt(hp[0], hp[1]);
      // the eccentric-rod from the strap to the gab: the notch sits over the pin when down
      const ra = Math.atan2(G[1] - E[1], G[0] - E[0]); g.save(); g.translate(E[0], E[1]); g.rotate(ra);
      R.rect(rE + 4, -1.8, Lr - rE - 4 - 3, 3.6, 'iron', 1.1); R.poly([[Lr - 4, -1.8], [Lr + 4, -1.8], [Lr + 4, 2.6], [Lr + 1.6, 2.6], [Lr + 1.6, -0.2], [Lr - 1.6, -0.2], [Lr - 1.6, 2.6], [Lr - 4, 2.6]], 'iron', 1.1); g.restore();
      R.circle(x, yS, 1.4, 'brass', 1); // the gab pin on the spindle
      // the eccentric and strap, the shaft with its stud
      g.save(); g.translate(E[0], E[1]); R.circle(0, 0, rE + 4, 'iron', 1.2); R.rect(-2, rE + 2, 4, 4, 'iron', 1); R.rect(-2, -rE - 6, 4, 4, 'iron', 1); R.circle(0, 0, rE, 'paper', 1.1); g.restore();
      // the projection on the eccentric's face (an arc of radius 7.5 covering the angles the stud cannot enter) and the stud on the shaft
      { const r0 = 7.5, a0 = a + rU + 0.16, a1 = a + rL - 0.16 + TAU, pts = [], pts2 = []; for (let i = 0; i <= 24; i++) { const s = a0 + (a1 - a0) * i / 24; pts.push([r0 * Math.cos(s), r0 * Math.sin(s)]); pts2.push([(r0 - 2.2) * Math.cos(s), (r0 - 2.2) * Math.sin(s)]); } R.poly(pts.concat(pts2.reverse()), 'steel', 1); }
      shaftSection(R, 0, 0, 4.4); g.save(); g.rotate(f); R.rect(4.4, -0.9, 3.4, 1.8, 'iron', 1); g.restore();
      const u = mod(t, H), ahead = mod(t, P) < H;
      R.text(u < 6 ? (ahead ? 'running ahead: the eccentric works the valve' : 'running astern: the eccentric works the valve') : u < 7 ? 'the gab is lifted off the valve-spindle' : u < 11 ? 'the valve is worked by hand: the engine is reversed' : u < 12 ? 'the valve is brought under the gab' : 'the gab is let down', -47, 62, { size: 10 }); });
    // checks
    m.touch('the stud keeps within the gap of the eccentric’s projection', mm => { const t = mm.phase(), r = phi(t) - Psi(t); return Math.max(0, rL - r - 1e-6, r - rU - 1e-6); }, 1e-3);
    m.touch('with the gab down, the valve-spindle goes with the eccentric', mm => { const t = mm.phase(); return liftOf(t) > 0 ? 0 : vx(t) - gab(t, 0)[0]; }, 1e-6);
    m.touch('running, the eccentric is a quarter turn and the lead ahead of the crank in the way it turns', mm => { const t = mm.phase(), u = mod(t, H); if (u > 6) return 0; const d = mod(Psi(t) - phi(t) + PI, TAU) - PI, want = mod(t, P) < H ? PI / 2 + lead : -(PI / 2 + lead); return d - want; }, 1e-3);
    m.touch('the lever’s link keeps its length', mm => { const t = mm.phase(), k = lever(t); return Math.hypot(k[0] - vx(t) + 14, k[1] - yS) - Lk; }, 1e-6);
    m.measure('Shaft', () => { const v = spd(m.phase()); return Math.abs(v) < 0.05 ? 'stopped' : v > 0 ? 'ahead' : 'astern'; });
    m.analysis = { input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, outputs: [{ label: 'Valve-spindle', unit: 'mm', fn: mm => vx(mm.phase()) }, { label: 'Eccentric less shaft', unit: '°', fn: mm => (Psi(mm.phase()) - phi(mm.phase())) * 180 / PI }], keys: ['travel'], cycle: P };
    m.setView(-120, -30, 26, 70);
  };
  S[179] = m => singleReverse(Object.assign({}, m.params, { lead: m.params.lead * Math.PI / 180 }))(m);
  S[179].params = [
    { key: 'e', label: 'Eccentricity', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' },
    { key: 'lead', label: 'Lead of the eccentric', min: 5, max: 30, step: 1, value: 17, unit: '°' },
    { key: 'Lr', label: 'Eccentric-rod', min: 62, max: 80, step: 1, value: 72, unit: 'mm' }
  ];
})();
