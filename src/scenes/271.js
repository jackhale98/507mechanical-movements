/* No. 271: two-pawl ratchet bar: a hand lever carries two pawls on opposite sides of its pivot; as it rocks, one pawl pushes the toothed bar while the other returns over the teeth, so the bar goes on in both strokes. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, rad = d => d * PI / 180;
  const mod = (a, n) => ((a % n) + n) % n;
  /* Brown's side view: the toothed bar lies along a bed, over a roller at the left end; a post at the right carries the hand lever,
     and two long pawls run from the lever, one pinned above its pivot and one below, to the teeth. Rocking the lever moves the
     pins opposite ways, so one pawl pushes the bar to the left while the other slides back over the slopes of the teeth.
     The bar is pushed by contact only: the lever's swing is given (a sine); a pawl tip pushing on the upright face of a tooth
     drives the bar, a tip moving back rides up the slope and drops into the next notch. That run is worked out once over the
     swing, repeated until it settles, and played back exactly periodically. The bar is endless (its ends are out of view). */
  const memo = new Map();
  function build(p) {
    const key = JSON.stringify(p); if (memo.has(key)) return memo.get(key);
    const { pitch, h, A, e } = p, Pv = [34, 11], lam0 = rad(35), mu = rad(55), L = [44, p.l2], N = 480;
    const lam = t => lam0 + rad(A) * Math.sin(TAU * t);
    const pins = t => { const a = lam(t) + mu, c = Math.cos(a), s = Math.sin(a); return [[Pv[0] + e * c, Pv[1] + e * s], [Pv[0] - e * c, Pv[1] - e * s]]; };
    const sl = h / pitch;
    const rootTip = (P, Lp) => P[0] - Math.sqrt(Lp * Lp - (P[1] + h) ** 2);
    const slopeTip = (P, Lp, x0) => { // tip on the slope y = sl (x - x0) - h, the left intersection with the circle (P, Lp)
      const c = -sl * x0 - h - P[1], a2 = 1 + sl * sl, b2 = 2 * (-P[0] + sl * c), c2 = P[0] * P[0] + c * c - Lp * Lp, d = Math.sqrt(b2 * b2 - 4 * a2 * c2);
      return (-b2 - d) / (2 * a2); };
    // one run of the contact from a given setting of the bar under the pawls; the setting decides which steady feed it falls into
    function run(bStart) {
      let b = bStart; const k = [0, 1].map(j => Math.floor((rootTip(pins(0)[j], L[j]) - b) / pitch));
      const step = t => { const P = pins(t);
        for (let it = 0; it < 4; it++) for (let j = 0; j < 2; j++) {
          for (let n = 0; n < 50; n++) { const x0 = b + k[j] * pitch; if (slopeTip(P[j], L[j], x0) > x0 + pitch) k[j]++; else break; }   // over the top: drops into the next notch
          const xr = rootTip(P[j], L[j]); if (xr < b + k[j] * pitch) b = xr - k[j] * pitch;                                         // against a face: pushes the bar
        }
        return { b, k: k.slice() }; };
      const periods = [];
      for (let rep = 0; rep < 14; rep++) { const tab = []; for (let i = 0; i <= N; i++) tab.push(step(rep + i / N)); periods.push(tab);
        if (rep >= 2) { const pr = periods[rep - 1], adv = tab[N].b - tab[0].b, dk = tab[0].k[0] - pr[0].k[0]; let er = 0;
          for (let i = 0; i <= N; i++) er = Math.max(er, Math.abs(tab[i].b - pr[i].b - adv), Math.abs(tab[i].k[0] - pr[i].k[0] - dk), Math.abs(tab[i].k[1] - pr[i].k[1] - dk)); if (er < 1e-9) break; } }
      return periods.slice(-2);
    }
    // the bar set in at a few places along a tooth: the setting that feeds furthest per swing is used (the most continuous feed)
    let best = null; for (let q = 0; q < 6; q++) { const r = run(-q * pitch / 6), a = r[1][0].b - r[1][N].b; if (!best || a > best.a + 1e-6) best = { r, a }; }
    const [prev, tab] = best.r, adv = tab[N].b - tab[0].b, nT = Math.round(-adv / pitch), dk = tab[0].k[0] - prev[0].k[0];
    let repErr = 0; for (let i = 0; i <= N; i++) repErr = Math.max(repErr, Math.abs(tab[i].b - prev[i].b - adv), Math.abs(tab[i].k[0] - prev[i].k[0] - dk), Math.abs(tab[i].k[1] - prev[i].k[1] - dk));
    if (dk !== nT) repErr += 1;
    // exactly periodic: the run's numerical excess over a whole number of teeth (~1e-12) is spread over the swing
    const ex = adv + nT * pitch, B = tab.map((s, i) => s.b - ex * i / N), KK = tab.map(s => s.k);
    // the pawls' tips from the bar's place and the notch each pawl is in (so a tip is always exactly on the teeth)
    const tipAt = (P, j, b, kk) => { let x0 = b + kk * pitch, x = slopeTip(P, L[j], x0); if (x > x0 + pitch) { x0 += pitch; x = slopeTip(P, L[j], x0); } return x >= x0 ? [x, sl * (x - x0) - h] : [x0, -h]; };
    // advance in each stroke of the lever (the first half swing: pins moving one way; the second: the other)
    const half = B[N / 2] - B[0], half2 = B[N] - B[N / 2];
    let moving = 0; for (let i = 0; i < N; i++) if (B[i + 1] < B[i] - 1e-9) moving++;
    const r = { p, Pv, lam, pins, L, N, B, KK, tipAt, adv: nT * pitch, nT, repErr, half, half2, moving: moving / N, sl };
    memo.set(key, r); if (memo.size > 30) memo.delete(memo.keys().next().value);
    return r;
  }
  const at = (E, t) => { const k = Math.floor(t), f = (t - k) * E.N, i = Math.min(E.N - 1, Math.floor(f)), u = f - i;
    const b = -k * E.adv + E.B[i] * (1 - u) + E.B[i + 1] * u, P = E.pins(t);
    return { b, tips: [0, 1].map(j => E.tipAt(P[j], j, b, E.KK[i][j] + k * E.nT)) }; };
  S[271] = m => {
    const E = build(m.params), { pitch, h } = m.params, Pv = E.Pv, per = 2.2;
    m.baseSpeed = 1 / per;                                     // phase = number of full swings of the lever
    const yb = -6, xL = -70, xR = 70, rr = 4.2, xr = -44;      // bar bottom, its (out of view) ends, the roller under its left end
    // profile of the teeth in world x for bar offset b: faces (upright, facing right) at b + k pitch; slope rising to the right
    const prof = (x, b) => -h + h * mod(x - b, pitch) / pitch;
    m.drawUnder(R => { // the frame: bed, feet, the post, ground
      R.ground(-56, -20, 50, -20);
      R.rect(-38, -13, 70, yb - 0.4 + 13, 'wood', 1.1);
      R.rect(-30, -20, 8, 7, 'wood', 1); R.rect(6, -20, 8, 7, 'wood', 1);
      R.rect(32, -20, 4, Pv[1] + 20 - 1.5, 'wood', 1.1);
      R.rect(xr - 1.2, -20, 2.4, 20 + yb - rr, 'wood', 1);
    });
    const roller = m.kin(xr, yb - rr, 0, 0); roller.label = 'roller';
    m.draw(roller, R => { R.circle(0, 0, rr, 'iron', 1.1); R.circle(0, 0, 1, 'paper', 1); R.line(1.2, 0, rr - 0.6, 0, 1.2); });
    m.script(roller, t => ({ x: xr, y: yb - rr, a: -at(E, t).b / rr }));
    m.addPin(roller, m.ground, xr, yb - rr);
    m.drawUnder(R => { // the bar, endless: its teeth drawn from the bar's offset
      const b = at(E, m.phase()).b, pts = [[xL, yb], [xL, prof(xL, b)]];
      for (let f = b + Math.ceil((xL - b) / pitch) * pitch; f < xR; f += pitch) pts.push([f, 0], [f, -h]);
      pts.push([xR, prof(xR, b)], [xR, yb]); R.poly(pts, 'iron', 1.1);
      for (let x = b + Math.ceil((xL - b) / (6 * pitch)) * 6 * pitch; x < xR; x += 6 * pitch) R.circle(x + pitch * 0.5, (yb - h) / 2, 0.55, 'paper', 0.8); // marks to follow the bar by
    });
    const lever = m.kin(Pv[0], Pv[1], 0, 3); lever.label = 'hand lever';
    m.draw(lever, R => { // handle along the lever angle, a short cross-arm carrying the two pawl pins
      R.link(20, 3, 'steel', [0], null, []);
      R.g.save(); R.g.rotate(rad(55)); R.g.translate(-m.params.e, 0); R.link(2 * m.params.e, 3.2, 'steel', [0, 2 * m.params.e], null, []); R.g.restore();
      R.rect(17, -2.1, 6, 4.2, 'wood', 1);
    });
    m.script(lever, t => ({ x: Pv[0], y: Pv[1], a: E.lam(t) }));
    m.addPin(lever, m.ground, Pv[0], Pv[1]);
    const pawls = [0, 1].map(j => {
      const pw = m.kin(0, 0, 0, 4 + j); pw.label = j ? 'lower pawl' : 'upper pawl';
      m.draw(pw, R => { R.link(E.L[j], 1.8, j ? 'brass' : 'steel', [0], null, []); });
      const pose = t => { const P = E.pins(t)[j], q = at(E, t).tips[j]; return { x: P[0], y: P[1], a: Math.atan2(q[1] - P[1], q[0] - P[0]) }; };
      m.script(pw, pose);
      const P0 = E.pins(0)[j]; m.addPin(pw, lever, P0[0], P0[1]);
      return pw;
    });
    m.drawOver(R => {
      R.text('bar moves this way', -22, 6, { size: 10 }); R.line(-34, 3.2, -10, 3.2, 1, 'accent');
      R.path([[-35, 3.2], [-32, 4.3], [-32, 2.1]]); R.g.fillStyle = R.col('accent'); R.g.fill();
    });
    // ---- what must hold
    m.touch('contact run: the bar goes on a whole number of teeth per swing of the lever, the same in every swing', () => E.repErr + Math.abs(E.adv / pitch - E.nT) + (E.nT >= 1 ? 0 : 1), 1e-6);
    let last = null;
    m.touch('the bar never goes back (to the right)', mm => { const b = at(E, mm.phase()).b, l = last; last = b; return l == null ? 0 : Math.max(0, b - l); }, 1e-9);
    m.touch('each pawl lies on the teeth: its tip on a slope or in the root against an upright face', mm => { const t = mm.phase(), s = at(E, t); let w = 0;
      for (const j of [0, 1]) { const q = s.tips[j], u = mod(q[0] - s.b, pitch); const dSlope = Math.abs(q[1] - prof(q[0], s.b)), dFace = (u < 1e-6 || pitch - u < 1e-6) ? Math.abs(q[1] + h) : 1e9; w = Math.max(w, Math.min(dSlope, dFace)); }
      return w; }, 0.02);
    m.touch('each pawl keeps its length from its pin on the lever to its tip', mm => { const t = mm.phase(), s = at(E, t), P = E.pins(t); return Math.max(...[0, 1].map(j => Math.abs(Math.hypot(s.tips[j][0] - P[j][0], s.tips[j][1] - P[j][1]) - E.L[j]))); }, 0.03);
    m.touch('the bar goes on in both strokes of the lever (each stroke gives at least a quarter of the swing’s travel)', () => Math.max(0, 0.25 - Math.min(E.half, E.half2) / (-E.adv)), 1e-9);
    m.measure('Bar travel per swing', () => E.nT + ' teeth (' + E.adv.toFixed(1) + ' mm)');
    m.measure('Bar standing still', () => ((1 - E.moving) * 100).toFixed(0) + '% of the time');
    m.analysis = {
      input: { label: 'Lever', unit: '°', fn: mm => (E.lam(mm.phase()) - rad(35)) * 180 / PI, effort: { force: 200, radius: 20, label: 'Hand on the lever’s handle' } }, // the lever's own angle (not the phase)
      outputs: [{ label: 'Bar travel (to the left)', unit: 'mm', fn: mm => -at(E, mm.phase()).b }, { force: false /* no force block: the lever is the input itself */, label: 'Lever angle', unit: '°', fn: mm => (E.lam(mm.phase()) - rad(35)) * 180 / PI }],
      keys: ['travel'], cycle: 1,
      extra: [{ label: 'Time the bar stands still', unit: '%', digits: 0, reduce: 'value', fn: () => (1 - E.moving) * 100, warn: v => v > 40 ? 'The bar stands still for much of the swing: the pawls give more of an intermittent than a continuous feed.' : null }],
      notes: ['Each pawl pushes while its pin moves left; the other drops into a fresh notch on its way back. The lost motion at the start of each stroke is the distance from where a pawl drops in to the face it then meets.']
    };
    m.setView(-50, -24, 60, 40);
  };
  S[271].params = [
    { key: 'pitch', label: 'Tooth pitch', min: 1.6, max: 2.8, step: 0.1, value: 2.4, unit: 'mm' },
    { key: 'h', label: 'Tooth depth', min: 0.6, max: 1.9, step: 0.1, value: 1.2, unit: 'mm' },
    { key: 'A', label: 'Lever swing each way', min: 18, max: 30, step: 0.5, value: 22, unit: '°' },
    { key: 'e', label: 'Pawl pins from the pivot', min: 3.3, max: 6, step: 0.1, value: 3.8, unit: 'mm' },
    { key: 'l2', label: 'Lower pawl', min: 30, max: 40, step: 0.1, value: 37.4, unit: 'mm' }
  ];
  S[271].note = 'The bar is shown endless (its ends are out of view), and the lever is drawn with a short cross-arm carrying the two pawl pins, one above and one below its pivot; the pawl lengths are chosen so that each pawl drops into a notch just before its stroke begins, which gives the nearly continuous feed Brown describes.';
  S[271].feasible = p => 2 * p.e * Math.sin(p.A * PI / 180) < p.pitch ? 'The stroke of each pawl is shorter than a tooth: a pawl could not reach the next notch on its own way back, and the bar may stall.'
    : (E => E.nT < 1 || E.repErr > 1e-6)(build(p)) ? 'With this swing the pawls do not drop in regularly, so the bar’s feed is not the same at every swing: change the swing or the pitch a little.' : null;
})();
