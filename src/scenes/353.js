/* No. 353: tilt hammer with the helve a lever of the first order: the wipers on the wheel press its tail down, lifting the head, and let it fall on the anvil. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const memo = new Map();
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
  /* Brown's figure: the helve turns on trunnions in a box between its ends; the head at the far end lies over the anvil; the
     wiper wheel (four hooked wipers, turning as his arrow shows, anticlockwise) stands at the tail end. A wiper comes down on the
     tail, presses it down and so lifts the head; when it slips off the tail's end the head falls and strikes. (In No. 74 the
     wipers lift the helve near the head, a lever of the third order; here they press the short tail, first order.)
     Worked out by contact: the head falls under gravity unless that would put the tail into a wiper, when it is pressed just
     clear; it rests on the anvil between blows. Run tooth after tooth until the blow repeats, then played back. */
  function run(cfg) {
    const { Lt, W, Rc, Rt, rt, phiR, nW, alpha } = cfg, per = TAU / nW;
    // one wiper (wheel frame, pointing along +x): a hooked tooth, its leading face (anticlockwise side) curving forward to the point
    const tooth = []; for (let i = 0; i <= 8; i++) { const u = i / 8; tooth.push([(Rc - 0.6) + (Rt - Rc + 0.6) * u, -2.6 * (1 - u) + 1.4 * u * u]); }
    tooth.push([Rt - 0.6, 2.4]); for (let i = 8; i >= 0; i--) { const u = i / 8; tooth.push([(Rc - 0.6) + (Rt - 1.4 - Rc + 0.6) * u, 2.8 + 1.6 * u]); }
    const tail = ph => [Lt * Math.cos(ph), Lt * Math.sin(ph)];
    const gap = (ph, th) => { const T = tail(ph), x = T[0] - W[0], y = T[1] - W[1], d0 = Math.hypot(x, y); if (d0 > Rt + rt + 0.5) return 9; let g = d0 - Rc;
      for (let k = 0; k < nW; k++) { const a = th + k * per, c = Math.cos(-a), s = Math.sin(-a), q = [x * c - y * s, x * s + y * c];
        if (K.pointIn(tooth, q[0], q[1])) return -1; for (let i = 0; i < tooth.length; i++) g = Math.min(g, segD(q, tooth[i], tooth[(i + 1) % tooth.length])); }
      return g - rt; };
    const N = 400, dt = per / N, th0 = cfg.th0; let ph = phiR, om = 0, tab = null, worst = 0, pushes = 0;
    for (let rep = 0; rep < 12; rep++) { const T = new Float64Array(N + 1), Pu = new Uint8Array(N + 1); T[0] = ph; worst = 0;
      for (let i = 1; i <= N; i++) { const th = th0 + (rep * N + i) * dt; let pp = ph + om * dt + alpha * dt * dt / 2, on = om + alpha * dt; if (pp >= phiR) { pp = phiR; on = 0; }
        if (gap(pp, th) < 0) { let lo = pp - 0.8, hi = pp; if (gap(lo, th) < 0) { worst = 1; } for (let j = 0; j < 28; j++) { const mid = (lo + hi) / 2; if (gap(mid, th) < 0) hi = mid; else lo = mid; } on = (lo - ph) / dt; if (ph - lo > 0.06) worst = 1; pp = lo; Pu[i] = 1; }
        ph = pp; om = on; T[i] = ph; }
      const prev = tab; tab = T; cfg.Pu = Pu; if (prev) { let e = 0; for (let i = 0; i <= N; i++) e = Math.max(e, Math.abs(T[i] - prev[i])); if (e < 1e-9) break; } }
    let lo = 1e9, blows = 0; for (let i = 0; i <= N; i++) lo = Math.min(lo, tab[i]); for (let i = 1; i <= N; i++) if (tab[i] === phiR && tab[i - 1] !== phiR) blows++;
    let deep = 0; for (let i = 0; i < N; i++) deep = Math.max(deep, -Math.min(0, gap(tab[i], th0 + i * dt)));
    return { tooth, tab, N, per, worst, lift: phiR - lo, blows, deep, gap, Pu: cfg.Pu, closeErr: Math.abs(tab[N] - tab[0]) };
  }
  S[353] = m => {
    const { Lh, Lt, Rt } = m.params, th0 = 0.65, nW = 4, W = [Lt + 15, 3.2], Rc = 8.5, rt = 1.6, phiR = 0.16, alpha = 3.2, key = [Lh, Lt, Rt].join();
    if (!memo.has(key)) { memo.set(key, run({ Lt, W, Rc, Rt, rt, phiR, nW, alpha, th0 })); if (memo.size > 16) memo.delete(memo.keys().next().value); }
    const C = memo.get(key), { tab, N, per } = C;
    m.baseSpeed = 0.8;
    const phAt = t => { const f = K.mod(t - th0, per) / per * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tab[i] * (1 - u) + tab[i + 1] * u; };
    const wheel = m.kin(W[0], W[1], 0, 1); wheel.label = 'wiper wheel';
    m.draw(wheel, R => { for (let k = 0; k < nW; k++) { R.g.save(); R.g.rotate(k * per); R.poly(C.tooth, 'iron', 1.1); R.g.restore(); } R.circle(0, 0, Rc, 'iron', 1.2); R.circle(0, 0, Rc - 2, null, 0.6); R.circle(0, 0, 1.4, 'paper', 1); });
    m.script(wheel, t => ({ x: W[0], y: W[1], a: t }));
    const helve = m.kin(0, 0, 0, 2); helve.label = 'helve and hammer';
    m.draw(helve, R => { R.rect(-Lh, -1.8, Lh + Lt - 1, 3.6, 'wood', 1.1);
      R.poly([[-Lh - 6, -7], [-Lh + 5, -7], [-Lh + 5, 6], [-Lh - 3, 6], [-Lh - 6, 3]], 'iron', 1.2);                       // the head
      R.poly(K.arcPts(Lt, 0, rt, -PI / 2, PI / 2, 10).concat([[Lt - 3, rt], [Lt - 3, -rt]]), 'steel', 1);                    // the tail's shoe
      R.rect(-3.5, -3.5, 7, 7, 'iron', 1.1); R.circle(0, 0, 1.8, 'steel', 1); R.circle(0, 0, 0.7, 'paper', 0.8); });
    m.script(helve, t => ({ x: 0, y: 0, a: phAt(t) }));
    m.addPin(helve, m.ground, 0, 0); m.addPin(wheel, m.ground, W[0], W[1]);
    const yAnvil = -Lh * Math.sin(phiR) - 7 * Math.cos(phiR);
    m.drawUnder(R => { const xa = -Lh * Math.cos(phiR) + 7 * Math.sin(phiR) - 1, yb = yAnvil - 16;
      R.poly([[xa - 8, yAnvil], [xa + 8, yAnvil], [xa + 8, yAnvil - 3], [xa + 5, yAnvil - 5], [xa + 7, yb], [xa - 7, yb], [xa - 5, yAnvil - 5], [xa - 8, yAnvil - 3]], 'iron', 1.2);
      R.ground(xa - 14, yb, W[0] + 16, yb);
      R.poly([[W[0] - 2, W[1]], [W[0] + 2, W[1]], [W[0] + 3, yb], [W[0] - 3, yb]], 'wood', 1.1); R.poly([[W[0] - 1, yb + 8], [W[0] - 10, yb], [W[0] - 8, yb]], 'wood', 1); R.poly([[W[0] + 1, yb + 8], [W[0] + 10, yb], [W[0] + 8, yb]], 'wood', 1);
      R.poly([[-2.5, 0], [2.5, 0], [3.5, yb], [-3.5, yb]], 'wood', 1.1); });
    m.drawOver(R => R.arrowArc(W[0], W[1], Rt + 3, 0.35 * PI, 0.65 * PI));
    // ---- what must hold
    m.touch('contact run: the blow repeats exactly for every wiper', () => C.closeErr + C.worst, 1e-9);
    m.touch('the tail is never inside a wiper (depth, drawing units)', () => Math.max(C.deep, -Math.min(0, C.gap(helve.body.getAngle(), m.phase()))), 0.02);
    m.touch('one blow for each wiper, the head resting on the anvil between', () => Math.abs(C.blows - 1), 1e-9);
    m.touch('the head never goes below the anvil', () => Math.max(0, helve.body.getAngle() - phiR), 1e-12);
    m.touch('the wipers do lift the head', () => Math.max(0, 0.05 - C.lift), 1e-9);
    m.rel('while a wiper presses the tail down, the head rises Lh/Lt times as far (lever of the first order)', () => Lt * Math.sin(helve.body.getAngle()), () => -Lh * Math.sin(helve.body.getAngle()), -Lh / Lt, 1e-6, () => { const i = Math.round(K.mod(m.phase() - th0, per) / per * N) % N; return C.Pu[i] && C.Pu[(i + 1) % N] && C.Pu[(i + N - 1) % N]; });
    m.measure('Head lifted', () => (Lh * (Math.sin(phiR) - Math.sin(phiR - C.lift))).toFixed(1) + ' mm');
    m.setView(-Lh - 22, yAnvil - 20, W[0] + Rt + 6, Math.max(W[1] + Rt + 6, Lh * Math.sin(C.lift - phiR) + 10));
    m.analysis = {
      input: { label: 'Wiper wheel', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Head (height above the anvil)', unit: 'mm', fn: () => Lh * (Math.sin(phiR) - Math.sin(helve.body.getAngle())),
        driven: mm => { const i = Math.round(K.mod(mm.phase() - th0, per) / per * N) % N; return !!(C.Pu[i] && C.Pu[(i + 1) % N] && C.Pu[(i + N - 1) % N]) || (C.tab[i] === phiR && C.tab[(i + 1) % N] === phiR); } }],   // driven while a wiper presses the tail; at rest on the anvil it is held, not falling
      keys: ['travel', 'dwell'], cycle: per,
      notes: ['The head rises Lh/Lt = ' + (Lh / Lt).toFixed(1) + ' times as far as the wiper presses the tail down: a lever of the first order, the wipers working against a short arm. The force figures are for the lift alone: the head falls on the anvil by its own weight.']
    };
  };
  S[353].params = [
    { key: 'Lh', label: 'Helve, trunnions to head', min: 25, max: 50, step: 0.5, value: 36, unit: 'mm' },
    { key: 'Lt', label: 'Helve, trunnions to tail', min: 12, max: 26, step: 0.5, value: 18, unit: 'mm' },
    { key: 'Rt', label: 'Wipers, reach from the wheel’s centre', min: 14, max: 18, step: 0.5, value: 16.5, unit: 'mm' }
  ];
})();
