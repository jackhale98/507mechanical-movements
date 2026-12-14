/* No. 46: fusee and spring box. Parametric (Tune panel): spring box radius, fusee end radii, height, groove pitch. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, cc } = K;
  /* ---------- helpers for this file ---------- */
  // F(t) = integral of a periodic f from 0 to t (period T), tabulated once; exact to O(h^3) inside a cell
  function periodicIntegral(f, T, N = 4096) {
    const h = T / N, tab = new Float64Array(N + 1); let acc = 0;
    for (let i = 0; i < N; i++) { tab[i] = acc; const t0 = i * h; acc += (f(t0) + 4 * f(t0 + h / 2) + f(t0 + h)) / 6 * h; }
    tab[N] = acc; const per = acc;
    return t => { const k = Math.floor(t / T), v = t - k * T, i = Math.min(N - 1, Math.floor(v / h)), t0 = i * h, dt = v - t0; return k * per + tab[i] + dt * f(t0 + dt / 2); };
  }
  /* ================= 46: fusee and spring box =================
     Side elevation: the spring box (barrel) at the left, the fusee at the right with its large end down, as Brown draws it.
     The fusee is geared to the train, so while the watch goes it turns steadily; the chain leaves it and winds onto the barrel.
     Brown: "the chain is on the small diameter of the fusee when the watch is wound up", so running down the chain leaves the fusee
     at the small (upper) end first and works down to the large end, where the weakened spring gets the longer lever.
     The profile is worked out so that spring pull x fusee radius stays constant for a spring whose pull falls linearly as it uncoils.
     Winding (the key turns the fusee back) draws the chain back onto the fusee. */
  S[46] = m => {
    const { Rb, r0, rEnd, H, p } = m.params, xb = -6 - Rb, xF = 6 + rEnd, yTop = H / 2, yBot = -H / 2, Th = TAU * (yTop - yBot) / p, N = 2000;
    // integrate dthb/dthf = rf/Rb with rf = r0 * T(0) / T(thb), T(thb) = 1 - c*thb; choose c so the fusee ends at rEnd
    const build = c => { const tb = new Float64Array(N + 1), rf = new Float64Array(N + 1); tb[0] = 0; for (let i = 0; i <= N; i++) { rf[i] = r0 / (1 - c * tb[i]); if (i < N) { const h = Th / N, mid = tb[i] + rf[i] / Rb * h / 2; tb[i + 1] = tb[i] + r0 / (1 - c * mid) / Rb * h; } } return { tb, rf, bad: tb.some((v, i) => !(1 - c * v > 0.05) || (i > 0 && !(v > tb[i - 1]))) }; };
    let lo = 0, hi = 1; for (let k = 0; k < 60; k++) { const c = (lo + hi) / 2, b = build(c); if (b.bad || b.rf[N] > rEnd) hi = c; else lo = c; }
    const cS = lo, B = build(cS), lerp = (tab, th) => { const fr = clamp(th / Th, 0, 1) * N, i = Math.min(N - 1, Math.floor(fr)), u = fr - i; return tab[i] * (1 - u) + tab[i + 1] * u; };
    const rfAt = th => lerp(B.rf, th), tbAt = th => lerp(B.tb, th), yAt = th => yTop - p * th / TAU, rfY = y => rfAt((yTop - y) / p * TAU);
    const thfOfTb = tb => { let l = 0, h = Th; for (let k = 0; k < 40; k++) { const mid = (l + h) / 2; if (tbAt(mid) < tb) l = mid; else h = mid; } return (l + h) / 2; };
    const Tr = 30, Tw = 8, Tc = Tr + Tw;
    const thf = ph => { const k = mod(ph, Tc); return k < Tr ? Th * k / Tr : Th * (1 - smooth((k - Tr) / Tw)); };
    const running = ph => mod(ph, Tc) < Tr;
    m.baseSpeed = 1;
    const fz = m.kin(-90, 90, 0, 0); fz.label = 'fusee'; m.script(fz, ph => ({ a: -thf(ph) }));
    const br = m.kin(-90, -90, 0, 0); br.label = 'barrel'; m.script(br, ph => ({ a: -tbAt(thf(ph)) }));
    const chain = (R, pts, sv) => { const g = R.g; R.polyline(pts, 'ink', 2.2); g.save(); R.path(pts, false); g.setLineDash([R.lw(2.2), R.lw(1.4)]); g.lineDashOffset = sv; g.strokeStyle = R.colors.steel; g.lineWidth = R.lw(1.1); g.stroke(); g.restore(); };
    m.drawOver(R => {
      const ph = m.phase(), tf = thf(ph), tb = tbAt(tf), yc = yAt(tf), rc = rfAt(tf), g = R.g, sv = tb * Rb;
      // arbors (fixed) and the barrel
      R.rect(xb - 1.2, yBot - 10, 2.4, H + 20, 'steel', 1); R.rect(xF - 1.2, yBot - 12, 2.4, H + 22, 'steel', 1);
      const bt = yTop + 3, bbm = yBot - 3; R.rect(xb - Rb, bbm, 2 * Rb, bt - bbm, 'brass', 1.1); R.rect(xb - Rb - 0.6, bt - 1.2, 2 * Rb + 1.2, 1.8, 'brass', 1); R.rect(xb - Rb - 0.6, bbm - 0.6, 2 * Rb + 1.2, 1.8, 'brass', 1);
      for (let k = 0; k < 12; k++) { const a = k * TAU / 12 - tb, c = Math.cos(a); if (c < 0.05) continue; const x = xb + Rb * Math.sin(a); R.line(x, bbm + 1.2, x, bt - 1.2, 0.3 + 0.5 * c); }
      // chain on the barrel: wound on since the watch was last wound, at the heights the fusee then had
      for (let j = 0; j >= -Math.ceil(B.tb[N] / TAU) - 1; j--) { const pts = []; for (let i = 0; i <= 24; i++) { const al = -PI / 2 + PI * i / 24, bb2 = al + tb + TAU * j; if (bb2 > tb + 1e-9 || bb2 < 0) continue; pts.push([xb + Rb * Math.sin(al), yAt(thfOfTb(bb2))]); } if (pts.length > 1) chain(R, pts, sv); }
      // the fusee, large end down, on its great wheel
      const prof = []; for (let i = 0; i <= 30; i++) { const y = yTop + 1.5 - (yTop - yBot + 3) * i / 30; prof.push([xF + rfY(clamp(y, yBot, yTop)), y]); }
      const fpoly = prof.concat(prof.slice().reverse().map(q => [2 * xF - q[0], q[1]]));
      R.rect(xF - Math.max(14, rEnd + 2), yBot - 4.4, 2 * Math.max(14, rEnd + 2), 2.6, 'brass', 1.1); R.poly(fpoly, 'brass', 1.1);
      // its spiral groove on the near side (moves down as the fusee unwinds), the chain still on it below the point where it leaves
      for (let j = -1; j <= Math.ceil(Th / TAU) + 1; j++) { const gp = [], cp = []; for (let i = 0; i <= 24; i++) { const al = -PI / 2 + PI * i / 24, be = al + tf + TAU * j; if (be < 0 || be > Th) continue; const y = yAt(be), q = [xF + rfY(y) * Math.sin(al), y]; gp.push(q); if (be >= tf) cp.push(q); }
        if (gp.length > 1) R.polyline(gp, 'ink', 0.5); if (cp.length > 1) chain(R, cp, sv); }
      // the free run of chain, from where it leaves the fusee to where it reaches the barrel
      chain(R, [[xF, yc], [xb, yc]], sv);
      R.text(running(ph) ? 'running down: chain leaves the fusee at radius ' + rc.toFixed(1) : 'winding: the key turns the fusee back', 0, yTop + 12, { size: 10.5 });
      R.text('spring box', xb, yBot - 15, { size: 10 }); R.text('fusee', xF, yBot - 15, { size: 10 });
    });
    m.touch('barrel and fusee pay out the same chain', mm => { const ph = mm.phase(), e = 1e-3, t0 = thf(ph - e), t1 = thf(ph + e); return Rb * (tbAt(t1) - tbAt(t0)) - rfAt(thf(ph)) * (t1 - t0); }, 2e-3);
    m.touch('spring pull × fusee radius stays constant', mm => { const tf = thf(mm.phase()); return (1 - cS * tbAt(tf)) * rfAt(tf) / r0 - 1; }, 0.01);
    m.touch('running down, the chain leaves the fusee from the small end toward the large', mm => { const ph = mm.phase(); const e = 0.01; if (!running(ph) || !running(ph + e)) return 0; return Math.max(0, yAt(thf(ph + e)) - yAt(thf(ph))) + Math.max(0, rfAt(thf(ph)) - rfAt(thf(ph + e))); }, 1e-9);
    const grow = (u, v) => [Math.min(u[0], v[0]), Math.min(u[1], v[1]), Math.max(u[2], v[2]), Math.max(u[3], v[3])], deg = 180 / PI;
    m.setView(...grow([-36, -30, 36, 28], [xb - Rb - 6, yBot - 18, xF + Math.max(14, rEnd) + 4, yTop + 16]));
    m.analysis = {
      force: false, // no force block: the spring in the box is the prime mover and drives the fusee; the fusee only winds it, and the chain’s radius carries no load

      input: { label: 'Fusee turned', unit: '°', fn: mm => thf(mm.phase()) * deg },
      outputs: [{ label: 'Chain leaves the fusee at radius', unit: 'mm', fn: mm => rfAt(thf(mm.phase())) }, { label: 'Spring box (barrel)', unit: '°', fn: mm => -tbAt(thf(mm.phase())) * deg }],
      keys: ['travel', 'ratio'], cycle: Tc,
      extra: [{ label: 'Spring’s pull when run down, of its pull when wound', unit: '%', reduce: 'value', fn: () => 100 * (1 - cS * B.tb[N]), digits: 0 },
        { label: 'Turns of the fusee from wound to run down', unit: '', reduce: 'value', fn: () => Th / TAU, digits: 1 },
        { label: 'Turns of the spring box', unit: '', reduce: 'value', fn: () => B.tb[N] / TAU, digits: 2 }]
    };
    m.measure('Chain on the fusee at radius', () => rfAt(thf(m.phase())).toFixed(1) + ' (small end when wound, large end when run down)');
  };
  S[46].params = [
    { key: 'Rb', label: 'Spring box radius', min: 6, max: 18, step: 0.5, value: 12, unit: 'mm' },
    { key: 'r0', label: 'Fusee, small end radius', min: 2, max: 8, step: 0.1, value: 4.6, unit: 'mm' },
    { key: 'rEnd', label: 'Fusee, large end radius', min: 6, max: 18, step: 0.5, value: 12, unit: 'mm' },
    { key: 'H', label: 'Height of the fusee', min: 12, max: 40, step: 1, value: 24, unit: 'mm' },
    { key: 'p', label: 'Pitch of the chain’s spiral groove', min: 1.5, max: 5, step: 0.1, value: 3, unit: 'mm' }
  ];
  S[46].feasible = p => p.r0 >= p.rEnd ? 'The large end of the fusee must be larger than the small end.' : null;
})();
