/* No. 390: oscillating into rotary motion: a rocking semicircle works two loose pulleys by an open and a crossed band; ratchets on the fly-wheel shaft are driven by pawls on the pulleys, first by one, then by the other. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp } = K;
  /* Brown's figure: the semicircular piece A on a lever rocking about the fulcrum a; the bands C (open) and D (crossed), their ends
     fast to A's ends, run round two pulleys loose on the fly-wheel B's shaft; each pulley carries a pawl working in a ratchet fast on
     the shaft. Rocking A one way turns the open band's pulley the same way and the crossed band's pulley the other way, each RA/rp
     times A's swing; the ratchets' teeth face so that whichever pulley is going anticlockwise drives the shaft, the other's pawl
     clicking back over the teeth. The shaft is worked out by contact: it turns only as the driving pawl pushes it, so at each reversal
     there is a little lost motion while the other pawl takes up its tooth (a heavy fly-wheel would carry the shaft through it). The
     two pulleys are on one shaft, one behind the other: the front one (C) and its pawl are drawn solid, the back one (D) faint. */
  const memo = new Map();
  S[390] = m => {
    const { RA, rp, amp } = m.params, a0 = [0, 30], B = [0, -18], z = 12, step = TAU / z, Rr = rp * 0.62, hh = rp * 0.16, k = RA / rp, T = 3.2, Am = amp * PI / 180, rB = 15;
    m.baseSpeed = 1;
    const al = t => Am * (2 / PI) * Math.asin(0.985 * Math.sin(TAU * t / T)) / ((2 / PI) * Math.asin(0.985));
    const P1 = t => k * al(t), P2 = t => -k * al(t);
    const key = [RA, rp, amp].join();
    const sim = memo.get(key) || (() => {
      const N = 720, c = [0.3 * step, 0.7 * step]; let s = 0, kk = [0, 0]; const tabs = [], eng = [];
      for (let rep = 0; rep < 8; rep++) { const tab = new Float64Array(N + 1), en = new Int8Array(N + 1);
        for (let i = 0; i <= N; i++) { const t = (rep + i / N) * T, P = [P1(t), P2(t)];
          for (let j = 0; j < 2; j++) { const ph = P[j] - s + c[j]; while (ph < kk[j] * step) kk[j]--; }          // a pawl going back clicks over the teeth
          let e = -1; for (let j = 0; j < 2; j++) { const need = P[j] + c[j] - (kk[j] + 1) * step; if (need > s) { s = need; e = j; } }   // the face ahead of a pawl going forward carries the shaft
          for (let j = 0; j < 2; j++) { const ph = P[j] - s + c[j]; while (ph < kk[j] * step) kk[j]--; }
          tab[i] = s; en[i] = e; }
        tabs.push(tab); eng.push(en); if (rep >= 2) { const A = tabs[rep], Bt = tabs[rep - 1], adv = A[N] - A[0]; let er = 0; for (let i = 0; i <= N; i++) er = Math.max(er, Math.abs(A[i] - Bt[i] - adv)); if (er < 1e-9) break; } }
      const tab = tabs[tabs.length - 1], prev = tabs[tabs.length - 2], en = eng[eng.length - 1], adv = tab[N] - tab[0]; let er = 0; for (let i = 0; i <= N; i++) er = Math.max(er, Math.abs(tab[i] - prev[i] - adv));
      const at = t => { const cyc = Math.floor(t / T), x = (t / T - cyc) * N, i = Math.min(N - 1, Math.floor(x)), v = x - i; return cyc * adv + tab[i] * (1 - v) + tab[i + 1] * v - tab[0]; };
      const o = { at, adv, er, en, N, c }; memo.set(key, o); if (memo.size > 20) memo.delete(memo.keys().next().value); return o; })();
    const sh = t => sim.at(t);
    const driving = (t, j) => { const x = mod(t, T) / T * sim.N, i = Math.round(x), i0 = Math.max(0, i - 2), i1 = Math.min(sim.N, i + 2); for (let q = i0; q <= i1; q++) if (sim.en[q] !== j) return false; return true; };
    // bands: the open one leaves A's left side for the pulley's left and comes back from its right; the crossed one crosses over
    const band = (t, crossed) => { const aa = al(t), s1 = K.tangentLine(a0, RA, B, crossed ? -rp : rp), s2 = K.tangentLine(B, crossed ? -rp : rp, a0, RA);
      const ang = (p, c) => Math.atan2(p[1] - c[1], p[0] - c[0]);
      let aT1 = ang(s1[0], a0); while (aT1 < PI + aa) aT1 += TAU; while (aT1 > PI + aa + TAU) aT1 -= TAU;
      let aT2 = ang(s2[1], a0); while (aT2 > TAU + aa) aT2 -= TAU; while (aT2 < aa + PI) aT2 += TAU;
      const w1 = K.arcPts(a0[0], a0[1], RA, PI + aa, aT1, 10), w3 = K.arcPts(a0[0], a0[1], RA, aT2, TAU + aa, 10);
      let b0 = ang(s1[1], B), b1 = ang(s2[0], B), d = b1 - b0; if (!crossed) { while (d < 0) d += TAU; } else { while (d > 0) d -= TAU; }
      const w2 = K.arcPts(B[0], B[1], rp, b0, b0 + d, 14);
      const pts = w1.concat(w2, w3), len = RA * (aT1 - PI - aa) + Math.hypot(s1[1][0] - s1[0][0], s1[1][1] - s1[0][1]) + rp * Math.abs(d) + Math.hypot(s2[1][0] - s2[0][0], s2[1][1] - s2[0][1]) + RA * (TAU + aa - aT2);
      return { pts, len, w1: aT1 - PI - aa, w3: TAU + aa - aT2 }; };
    const L1 = band(0, false).len, L2 = band(0, true).len;
    const sawR = x => Rr - hh * (mod(x, step) / step);              // each tooth's face at a multiple of the step, its back falling away anticlockwise
    const ratchet = []; for (let i = 0; i < z; i++) { const q0 = i * step; ratchet.push([(Rr - hh) * Math.cos(q0 - 1e-3), (Rr - hh) * Math.sin(q0 - 1e-3)]); for (let j = 0; j <= 5; j++) { const q = q0 + 1e-3 + (step - 2e-3) * j / 5; ratchet.push([sawR(q) * Math.cos(q), sawR(q) * Math.sin(q)]); } }
    // a pawl pivoted on its pulley (radius 0.86 rp), its point on the ratchet
    const pawlTip = (Pang, sAng) => { const Pv = [0.86 * rp * Math.cos(Pang), 0.86 * rp * Math.sin(Pang)], Lp = 0.5 * rp; let rho = Rr - hh / 2, tp = null;
      for (let it = 0; it < 12; it++) { const c1 = K.cc(Pv, Lp, [0, 0], rho, 1), c2 = K.cc(Pv, Lp, [0, 0], rho, -1); tp = K.wrap(Math.atan2(c1[1], c1[0]) - Pang) > K.wrap(Math.atan2(c2[1], c2[0]) - Pang) ? c1 : c2; rho = sawR(Math.atan2(tp[1], tp[0]) - sAng); }
      return [Pv, tp]; };
    const d0 = (() => { const Pv = [0.86 * rp, 0], c1 = K.cc(Pv, 0.5 * rp, [0, 0], Rr - hh, 1), c2 = K.cc(Pv, 0.5 * rp, [0, 0], Rr - hh, -1); return Math.max(Math.atan2(c1[1], c1[0]), Math.atan2(c2[1], c2[0])); })();   // the pawl's point, at the foot of a face, is this far ahead of its pivot
    const fly = m.kin(B[0], B[1], 0, 1); fly.label = 'fly-wheel B';
    m.draw(fly, R => { R.circle(0, 0, rB, 'iron', 1.3); R.circle(0, 0, rB - 2.4, 'paper', 1); for (let i = 0; i < 4; i++) { const g = R.g; g.save(); g.rotate(i * PI / 2); R.rect(0, -1, rB - 2.4, 2, 'iron', 0.9); g.restore(); } });
    m.script(fly, t => ({ x: B[0], y: B[1], a: sh(t) }));
    m.addPin(fly, m.ground, B[0], B[1]);
    const Ap = m.kin(a0[0], a0[1], 0, 3); Ap.label = 'semicircle A and its lever';
    m.draw(Ap, R => { const g = R.g; g.beginPath(); g.arc(0, 0, RA + 1.6, PI, TAU); g.arc(0, 0, RA - 1.6, TAU, PI, true); g.closePath(); R.fillStroke('iron', 1.2);
      R.rect(-RA - 8, -1.6, 2 * RA + 16, 3.2, 'wood', 1.1); for (const s of [-1, 1]) R.line(0, 0, s * (RA - 1.6) * Math.cos(PI / 4), -(RA - 1.6) * Math.sin(PI / 4), 1.6); R.circle(0, 0, 2, 'paper', 1); });
    m.script(Ap, t => ({ x: a0[0], y: a0[1], a: al(t) }));
    m.addPin(Ap, m.ground, a0[0], a0[1]);
    m.drawOver(R => { const t = m.phase(), s = sh(t), g = R.g;
      // back pulley (D) with its ratchet and pawl, faint; then the front pulley (C)
      for (const [j, P, fill, alpha] of [[1, P2(t), 'steel', 0.45], [0, P1(t), 'brass', 1]]) { g.save(); g.globalAlpha = alpha; g.translate(B[0], B[1]);
        g.beginPath(); g.arc(0, 0, rp, 0, TAU); g.arc(0, 0, rp - 1.1, TAU, 0, true); R.fillStroke(fill, 1); for (let i = 0; i < 3; i++) { const q = P + i * TAU / 3; R.line((Rr + 0.2) * Math.cos(q), (Rr + 0.2) * Math.sin(q), (rp - 1.1) * Math.cos(q), (rp - 1.1) * Math.sin(q), 0.7); }
        const rj = s - sim.c[j] + d0; g.save(); g.rotate(rj); R.poly(ratchet, 'steel', 0.9); g.restore();
        const [Pv, tp] = pawlTip(P, rj); R.line(Pv[0], Pv[1], tp[0], tp[1], 1.4); R.circle(Pv[0], Pv[1], 0.5, 'paper', 0.6); g.restore(); }
      R.circle(B[0], B[1], 0.9, 'ink', 0.5);
      const bc = band(t, false), bd = band(t, true); K.band(R, bd.pts, 0, 0.8); K.band(R, bc.pts, 0, 0.8);
      R.text('a', a0[0] + 3, a0[1] - 4, { size: 11 }); R.text('A', a0[0], a0[1] - RA * 0.68, { size: 11 }); R.text('B', B[0] - rB - 3, B[1] - rB * 0.5, { size: 11 }); R.text('C', (RA + rp) / 2 + 3, 5, { size: 11 }); R.text('D', 0, a0[1] - RA - 5, { size: 11 });
      R.arrowArc(B[0], B[1], rB + 2.5, -PI * 0.15, PI * 0.15); });
    // ---- what must hold
    m.touch('the open band C keeps its length', mm => band(mm.phase(), false).len - L1, 1e-6);
    m.touch('the crossed band D keeps its length', mm => band(mm.phase(), true).len - L2, 1e-6);
    m.touch('both bands stay wrapped on A (their ends never run off past the tangent points)', mm => { const t = mm.phase(); return Math.max(0, -band(t, false).w1, -band(t, false).w3, -band(t, true).w1, -band(t, true).w3); }, 1e-9);
    const fwd = mm => Math.cos(TAU * mm.phase() / T) > 0.05, back = mm => Math.cos(TAU * mm.phase() / T) < -0.05;
    m.rel('pulley C (open band) turns with A, RA/rp times as far', mm => al(mm.phase()), mm => P1(mm.phase()), k, 1e-9, fwd);
    m.rel('pulley D (crossed band) turns against A, RA/rp times as far', mm => al(mm.phase()), mm => P2(mm.phase()), -k, 1e-9, fwd);
    m.rel('A swinging anticlockwise: C’s pawl drives the shaft with it', mm => P1(mm.phase()), mm => sh(mm.phase()), 1, 2e-3, mm => fwd(mm) && driving(mm.phase(), 0));
    m.rel('A swinging clockwise: D’s pawl drives the shaft with it', mm => P2(mm.phase()), mm => sh(mm.phase()), 1, 2e-3, mm => back(mm) && driving(mm.phase(), 1));
    m.touch('the shaft never turns back', mm => Math.max(0, sh(mm.phase()) - sh(mm.phase() + 0.01)), 1e-9);
    m.touch('contact run: the same advance every swing', () => sim.er + (sim.adv > 0 ? 0 : 1), 1e-6);
    m.measure('Fly-wheel', () => (sim.adv / TAU).toFixed(3) + ' turn per double swing of A (both strokes drive)');
    m.analysis = { cycle: T, input: { label: 'Semicircle A', unit: '°', fn: mm => al(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Fly-wheel shaft', unit: '°', fn: mm => sh(mm.phase()) * 180 / PI }, { label: 'Pulley C', force: false /* an intermediate part: the load is on the fly-wheel shaft */, unit: '°', fn: mm => P1(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell', 'ratio'], extra: [{ label: 'Lost at each reversal (the free pawl taking up its tooth), at most', unit: '°', reduce: 'value', fn: () => 360 / z }],
      notes: ['Both strokes of A drive the shaft the same way. With a heavy fly-wheel the shaft runs on through the reversals and the pawls only drive while their pulleys go faster than it.'] };
    m.setView(-RA - 10, B[1] - rB - 4, RA + 10, a0[1] + Math.max(6, (RA + 8) * Math.sin(Am) + 3.5));
  };
  S[390].params = [
    { key: 'RA', label: 'Radius of the semicircle A', min: 16, max: 26, step: 0.5, value: 22, unit: 'mm' },
    { key: 'rp', label: 'Radius of the pulleys', min: 4, max: 8, step: 0.25, value: 5.5, unit: 'mm' },
    { key: 'amp', label: 'Swing of A each way', min: 5, max: 18, step: 0.5, value: 14, unit: '°' }
  ];
  S[390].feasible = p => { const D = 48, psi = Math.asin((p.RA - p.rp) / D) * 180 / Math.PI; return p.amp > psi - 1 ? 'A swings so far that the open band would run off its end.' : null; };
  S[390].note = 'Without a fly-wheel heavy enough to carry it, the shaft pauses at each reversal while the other pawl takes up its tooth; the scene shows that lost motion. The two pulleys lie one behind the other on the shaft.';
})();
