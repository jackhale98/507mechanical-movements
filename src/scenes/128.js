/* No. 128: a shaft with three wipers (rollers on arms) drives a rectangular frame to and fro by its two inner projections. Parametric (Tune panel): reach of the wipers, roller radius. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg } = K;

  /* Brown's figure: the frame, with a lug at each end sliding in guides, surrounds the shaft. Inside it a block hangs from the top at the
     right and a tongue rises from the bottom at the left. The three wipers turn clockwise (Brown's arrow): a roller passing over the top
     meets the left face of the top block and drives the frame to the right; a roller passing under the bottom meets the right face of
     the tongue and drives it back. Between pushes the frame stands. The frame's place is worked out from contact: at each step it moves
     only as far as a roller forces it (face or corner), so every push, rolling over a corner, and dwell comes from the shapes.
     Parameters: wiper radius rho, roller radius rr, face offsets a (top block, right of centre) and b (tongue, left of centre),
     heights of the block's underside yt and the tongue's top yb. */
  // the frame's motion: it moves only as far as a roller pushes it. Tabulated over one period (after settling), with the worst overlap found
  function frameMotion(rho, rr, a, b, yt, yb, n) {
    const C = (psi, k) => { const f = PI / 2 - psi + k * TAU / n; return [rho * Math.cos(f), rho * Math.sin(f)]; }; // roller centre, psi = clockwise turn
    // the frame position X must lie between these bounds (from the top block and from the tongue)
    const lowerB = (psi, X) => { let lo = -1e9; for (let k = 0; k < n; k++) { const [cx, cy] = C(psi, k); if (cy <= yt - rr || cx > X + a + 0.5) continue;
      lo = Math.max(lo, cx - a + (cy >= yt ? rr : Math.sqrt(rr * rr - (yt - cy) ** 2))); } return lo; };
    const upperB = (psi, X) => { let hi = 1e9; for (let k = 0; k < n; k++) { const [cx, cy] = C(psi, k); if (cy >= yb + rr || cx < X - b - 0.5) continue;
      hi = Math.min(hi, cx + b - (cy <= yb ? rr : Math.sqrt(rr * rr - (cy - yb) ** 2))); } return hi; };
    // tabulate one period (a third of a turn) after settling: the frame moves only as far as it is pushed
    const N = 1200, per = TAU / n, tab = new Float64Array(N + 1); let X = 0, worstJam = 0;
    for (let rep = 0; rep < 3; rep++) for (let i = 0; i <= N; i++) { const psi = i / N * per, lo = lowerB(psi, X), hi = upperB(psi, X);
      if (rep === 2) worstJam = Math.max(worstJam, lo - hi); X = Math.min(Math.max(X, lo), hi); if (rep === 2) tab[i] = X; }
    let xmin = 1e9, xmax = -1e9; for (const v of tab) { xmin = Math.min(xmin, v); xmax = Math.max(xmax, v); }
    return { C, lowerB, upperB, tab, worstJam, xmin, xmax, per, N };
  }
  const wiperFrame = (o = {}) => m => {
    const P0 = m.params, rho = P0.rho ?? o.rho ?? 20, rr = P0.rr ?? o.rr ?? 4, a = o.a ?? 12, b = o.b ?? 12, yt = o.yt ?? 15, yb = o.yb ?? -15, n = 3;
    const { C, lowerB, upperB, tab, worstJam, xmin, xmax, per, N } = frameMotion(rho, rr, a, b, yt, yb, n);
    const Xof = psi => { const f = mod(psi, per) / per * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tab[i] * (1 - u) + tab[i + 1] * u; };
    const xc = (xmin + xmax) / 2; // the frame is drawn about the middle of its travel
    m.baseSpeed = 0.8;
    const shaft = m.kin(0, 0, 0, 3); shaft.label = 'wiper shaft';
    m.draw(shaft, R => { for (let k = 0; k < n; k++) { const f = PI / 2 + k * TAU / n; R.g.save(); R.g.rotate(f); R.rect(0, -1.7, rho, 3.4, 'iron', 1.1); R.circle(rho, 0, rr, 'steel', 1.1); R.circle(rho, 0, 1, 'paper', 0.8); R.g.restore(); }
      R.circle(0, 0, 6, 'iron', 1.2); R.circle(0, 0, 3.2, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(3.2, 20), 0.9); });
    m.script(shaft, t => ({ x: 0, y: 0, a: -t }));
    m.addPin(shaft, m.ground, 0, 0);
    const W = rho + rr + (xmax - xmin) / 2 + 4, H = rho + rr + 4, T = 5, half = (xmax - xmin) / 2, g0 = W + T + half + 1, Lt = 2 * half + 9; // inner half-width and half-height, wall thickness; the guides start clear of the frame, and its tongues never leave them
    const frame = m.kin(0, 0, 0, 1); frame.label = 'frame';
    m.draw(frame, R => { const x0 = -xc; // in the frame's own coordinates the faces are at x = a and x = -b; its walls centre on the middle of its travel
      const outer = [[x0 - W - T, -H - T], [x0 + W + T, -H - T], [x0 + W + T, H + T], [x0 - W - T, H + T]];
      const inner = [[x0 - W, -H], [-b - 7, -H], [-b - 7, yb], [-b, yb], [-b, -H], [x0 + W, -H], [x0 + W, yt], [a, yt], [a, H], [x0 - W, H]];
      const g = R.g; R.path(outer); g.moveTo(inner[0][0], inner[0][1]); for (const p of inner) g.lineTo(p[0], p[1]); g.closePath(); R.fillStroke('iron', 1.3);
      for (const s of [-1, 1]) R.rect(s > 0 ? x0 + W + T : x0 - W - T - Lt, -4, Lt, 8, 'iron', 1.2); });
    m.script(frame, t => ({ x: Xof(t), y: 0, a: 0 }));
    m.drawUnder(R => { for (const s of [-1, 1]) { R.guide(g0, s * 4.6, g0 + 14, s * 4.6, -s); R.guide(-g0 - 14, s * 4.6, -g0, s * 4.6, -s); } });
    m.touch('each tongue stays in its guide', mm => Math.max(0, g0 + 5 - (W + T + Lt - Math.abs(Xof(mm.phase()) - xc))), 0.01);
    m.drawOver(R => { R.arrowArc(0, 0, 11, deg(150), deg(100)); });
    // which roller is on a face (not a corner), and its centre
    const onFace = (t, k) => { const [cx, cy] = C(t, k), X = Xof(t); return (cy > yt + 0.05 && Math.abs(cx + rr - (X + a)) < 1e-3) || (cy < yb - 0.05 && Math.abs(cx - rr - (X - b)) < 1e-3); };
    const facing = t => { for (let k = 0; k < n; k++) if (onFace(t, k)) return k; return -1; };
    // the top face and the bottom face each on their own: over a whole cycle the two strokes sum to nothing
    for (const top of [true, false]) m.rel('a roller on a face carries the frame with it (top: rightward, bottom: leftward)' + (top ? '' : ', bottom'), mm => { const k = facing(mm.phase()); return C(mm.phase(), Math.max(0, k))[0]; }, mm => Xof(mm.phase()), 1, 0.02, mm => { const t = mm.phase(), k = facing(t); return k >= 0 && facing(t - 0.02) === k && (C(t, k)[1] > 0) === top; });
    m.touch('no roller ever inside the frame (and no jam)', mm => { const t = mm.phase(), X = Xof(t); return Math.max(0, lowerB(t, X) - X - 1e-3, X - upperB(t, X) - 1e-3, worstJam); }, 0.02);
    m.measure('Frame stroke', () => (xmax - xmin).toFixed(1) + ' mm each way, three times a turn');
    { const xv = Math.max(W + T + 24, W + T + Lt + half + 3, g0 + 16); m.setView(-xv, -H - T - 6, xv, H + T + 6); }
    m.analysis = {
      input: { label: 'Wiper shaft (clockwise)', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Frame', unit: 'mm', fn: mm => Xof(mm.phase()) }],
      keys: ['travel', 'quickReturn', 'ratio', 'dwell', 'accel'],
      cycle: per,
      extra: [{ label: 'Double strokes per turn', unit: '', reduce: 'value', fn: () => n, digits: 0 }]
    };
  };
  S[128] = wiperFrame();
  S[128].feasible = p => {
    if (p.rho + p.rr < 15 + 1) return 'The wipers don’t reach past the frame’s projections: the frame would never move. Longer wipers or larger rollers.';
    const f = frameMotion(p.rho, p.rr, 12, 12, 15, -15, 3);
    if (f.worstJam > 0.02) return 'Two rollers would bear on the frame from opposite sides at once and jam it: shorter wipers or smaller rollers.';
    if (f.xmax - f.xmin < 0.5) return 'The rollers barely touch the frame’s projections: it would hardly move. Longer wipers or larger rollers.';
    return null;
  };
  S[128].params = [
    { key: 'rho', label: 'Reach of the wipers (shaft to roller centre)', min: 15, max: 23, step: 0.5, value: 20, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 2, max: 6, step: 0.5, value: 4, unit: 'mm' }
  ];
})();
