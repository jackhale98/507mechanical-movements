/* No. 10: curved cone pulleys (Parametric: radii, hollowing, shaft distance, length). Merged from scenes-fixes-a.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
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
  const xf = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a); return [P[0] + p[0] * c - p[1] * s, P[1] + p[0] * s + p[1] * c]; };
  const toLocal = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - P[0], dy = p[1] - P[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  /* ================= 9 and 10: cone pulleys =================
     Brown 9: two equal straight cones, reversed, an open belt between them; shifting the belt along them changes the speed by degrees.
     Brown 10: the same with curved cones (the upper one hollow, the lower one swelling). For an open belt the length is
     2*sqrt(C^2 - d^2) + PI*(r1 + r2) + 2*d*asin(d/C), d = r1 - r2: it is not fixed by r1 + r2 alone, so here the lower cone's radius
     is solved from that length at every point. With a straight upper cone (9) the lower one swells by about half a unit in the middle,
     too little to see, which is why straight cones serve; in 10 the upper cone is hollowed so that the speed ratio follows a hyperbolic law,
     and the lower one then comes out swelling, as Brown draws it. Both cones turn the same way (open belt); the surface speeds at the belt are equal. */
  function openBelt(r1, r2, C) { const d = r1 - r2; return 2 * Math.sqrt(C * C - d * d) + PI * (r1 + r2) + 2 * d * Math.asin(d / C); }
  function cones(m, curved) {
    const { rl, rs, C, Lx } = m.params, k = m.params.k ?? 0, yT = C / 2, yB = -C / 2, x0 = -Lx / 2, bw = 3.6;
    const rT = curved ? (u => rs + (rl - rs) * (1 - u) / (1 + k * u)) : (u => rl - (rl - rs) * u);
    const rB0 = rT(1), L0 = openBelt(rT(0), rB0, C), NB = 400, tabB = new Float64Array(NB + 1);
    for (let i = 0; i <= NB; i++) { const rt = rT(i / NB); let lo = 0.5, hi = 40; for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (openBelt(rt, mid, C) > L0) hi = mid; else lo = mid; } tabB[i] = (lo + hi) / 2; }
    const rB = u => { const f = clamp(u, 0, 1) * NB, i = Math.min(NB - 1, Math.floor(f)), fr = f - i; return tabB[i] * (1 - fr) + tabB[i + 1] * fr; };
    const Tu = 18 * PI, uOf = ph => 0.5 - 0.42 * Math.cos(ph * TAU / Tu); // the belt is shifted slowly to and fro
    const thB = periodicIntegral(ph => rT(uOf(ph)) / rB(uOf(ph)), Tu), travel = periodicIntegral(ph => rT(uOf(ph)), Tu);
    m.baseSpeed = 1.6;
    const top = m.kin(-80, 80, 0, 0); top.label = 'upper cone'; m.script(top, ph => ({ a: ph }));
    const bot = m.kin(-80, -80, 0, 0); bot.label = 'lower cone'; m.script(bot, ph => ({ a: thB(ph) }));
    const X = u => x0 + u * Lx;
    const cone = (R, y, rf, ang) => {
      const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([X(u), y + rf(u)]); } for (let i = 40; i >= 0; i--) { const u = i / 40; pts.push([X(u), y - rf(u)]); }
      R.rect(x0 - 10, y - 1.3, 10, 2.6, 'steel', 0.9); R.rect(x0 + Lx, y - 1.3, 10, 2.6, 'steel', 0.9);
      R.poly(pts, 'iron', 1.1);
      // lines along the cone (generators) at fixed places on it: the near ones move down as it turns
      const Ng = 20;
      for (let k = 0; k < Ng; k++) { const th = ang + k * TAU / Ng, zc = Math.sin(th); if (zc < 0.03) continue;
        const gl = []; for (let i = 0; i <= 20; i++) { const u = i / 20; gl.push([X(u), y + rf(u) * Math.cos(th)]); } R.polyline(gl, 'ink', 0.3 + 0.7 * zc); }
    };
    m.drawOver(R => {
      const ph = m.phase(), u = uOf(ph), rt = rT(u), rb = rB(u), bx = X(u), g = R.g;
      cone(R, yT, rT, ph); cone(R, yB, rB, thB(ph));
      // the belt's near run, seen from the front: over the top of the upper cone, down, under the lower cone
      R.rect(bx - bw / 2, yB - rb, bw, yT + rt - (yB - rb), 'band', 1);
      const Ls = Math.hypot(C, rt - rb), s1 = rt * PI / 2, s2 = s1 + Ls, s3 = s2 + rb * PI / 2, pm = 3.2;
      g.save(); g.beginPath(); g.rect(bx - bw / 2, yB - rb, bw, yT + rt - (yB - rb)); g.clip();
      for (let s = mod(travel(ph), pm); s < s3; s += pm) { let y, vis;
        if (s < s1) { const a = s / rt; y = yT + rt * Math.cos(a); vis = Math.sin(a); } else if (s < s2) { y = yT - (s - s1) / Ls * C; vis = 1; } else { const a = PI / 2 + (s - s2) / rb; y = yB + rb * Math.cos(a); vis = Math.sin(a); }
        R.line(bx - bw / 2, y, bx + bw / 2, y, 0.4 + 0.8 * vis, 'paper'); }
      g.restore();
      // the belt shifter: a fork on a rod that slides along
      R.rect(x0 - 12, -1.1, Lx + 24, 2.2, 'steel', 0.8); R.rect(bx - bw / 2 - 1.6, -3.5, 1.6, 7, 'iron', 0.9); R.rect(bx + bw / 2, -3.5, 1.6, 7, 'iron', 0.9);
      R.text('lower shaft runs ' + (rt / rb).toFixed(2) + '× the upper', 0, Math.min(-43, yB - rbMax - 4), { size: 11 });
    });
    m.touch('belt runs at the surface speed of both cones', mm => { const ph = mm.phase(), e = 1e-3, u = uOf(ph); return (1 * rT(u) - (thB(ph + e) - thB(ph - e)) / (2 * e) * rB(u)) / rT(u); }, 0.005);
    m.touch('open belt keeps its length at every position (stays tight)', mm => openBelt(rT(uOf(mm.phase())), rB(uOf(mm.phase())), C) - L0, 0.02);
    m.touch('lower cone turns the same way as the upper (open belt)', mm => Math.max(0, thB(mm.phase()) - thB(mm.phase() + 1e-3)), 1e-9);
    const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
    let rbMax = 0; for (let i = 0; i <= NB; i++) rbMax = Math.max(rbMax, tabB[i]);
    m.setView(...grow([-38, -47, 38, 40], [x0 - 12, yB - rbMax - 8, x0 + Lx + 12, yT + rl + 4]));
    const deg = 180 / PI; let vmin = Infinity, vmax = 0; for (let i = 0; i <= 40; i++) { const r = rT(i / 40) / rB(i / 40); vmin = Math.min(vmin, r); vmax = Math.max(vmax, r); }
    m.analysis = {
      input: { label: 'Upper cone', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Lower cone', unit: '°', fn: mm => thB(mm.phase()) * deg }, { label: 'Belt position along the cones', unit: 'mm', fn: mm => uOf(mm.phase()) * Lx, force: false /* no force block: the belt is shifted along the cones to choose a speed, not driven by the cone */ }],
      keys: ['ratio'], cycle: Tu,
      extra: [{ label: 'Slowest, with the belt at the very end of the cones', unit: '× the upper', reduce: 'value', fn: () => vmin, digits: 2 }, { label: 'Fastest, at the other end', unit: '× the upper', reduce: 'value', fn: () => vmax, digits: 2 },
        { label: 'Lower cone’s swelling beyond a straight cone, most', unit: 'mm', reduce: 'value', fn: () => { let w = 0; for (let i = 0; i <= 40; i++) { const u = i / 40; w = Math.max(w, rB(u) - (rB(0) + (rB(1) - rB(0)) * u)); } return w; } }]
    };
    m.measure('Lower shaft speed', () => (rT(uOf(m.phase())) / rB(uOf(m.phase()))).toFixed(2) + ' × the upper');
  }
  S[10] = m => cones(m, true);
  S[10].params = [
    { key: 'rl', label: 'Upper cone, large end radius', min: 8, max: 18, step: 0.5, value: 14, unit: 'mm' },
    { key: 'rs', label: 'Upper cone, small end radius', min: 2, max: 8, step: 0.5, value: 4, unit: 'mm' },
    { key: 'k', label: 'Hollowing of the upper cone', min: 0, max: 4, step: 0.1, value: 1.2, unit: '' },
    { key: 'C', label: 'Distance between the shafts', min: 30, max: 70, step: 1, value: 44, unit: 'mm' },
    { key: 'Lx', label: 'Length of the cones', min: 24, max: 70, step: 1, value: 44, unit: 'mm' }
  ];
  S[10].feasible = p => p.rs >= p.rl ? 'The large end must be larger than the small end.' : 2 * p.rl + 2 > p.C ? 'The two cones would touch between the shafts: set them further apart or make the cones smaller.' : null;
})();
