/* No. 240: three kinds of stop (click or detent) for a ratchet wheel: a long strut above, a hooked arm at the side, and a short click pressed by a spring below. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, clamp } = K;

  /* Brown's figure (no text beyond the title): a ratchet wheel with three stops on it, each pivoted on the frame: a long straight one lying
     over the top from a pivot at the right, a curved hooked one from a pivot at the left, and below a short click C held up to the teeth by
     a bent spring fixed to the frame. All three hold the wheel against turning clockwise (the top one and C as struts, the side one as a hook)
     and let it turn anticlockwise. Shown here with the wheel turning the free way: each stop rides up the back of a tooth and falls off its
     face into the next notch. Exact: each stop's tip lies on the wheel's outline, found as the first point of the outline its tip meets as
     it turns about its pivot toward the wheel (or, falling off a tooth's face, takes a twelfth of a tooth's passage to reach it, gathering speed). */
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  // where a stop hanging from P (length L) comes to rest: turn it from beta0 in direction sgn until its tip first meets the outline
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
  const stops = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), z = q.z ?? 24, Rw = q.R ?? 20, h = q.h ?? 3.4, step = TAU / z;
    // the wheel: a steep face at each k step (root R - h just clockwise of it), the back rising clockwise to the next tip
    const wheel = []; for (let k = 0; k < z; k++) { const a = k * step; wheel.push([(Rw - h) * Math.cos(a), (Rw - h) * Math.sin(a)], [Rw * Math.cos(a), Rw * Math.sin(a)]);
      for (let j = 1; j < 6; j++) { const u = j / 6, aa = a + step * u, r = Rw - h * u; wheel.push([r * Math.cos(aa), r * Math.sin(aa)]); } }
    // the stops: pivot, and the point (angle on the wheel) where Brown shows the tip; bow of the arm and its width
    const defs = [
      { P: [39, 13.3], at: 60.5, bow: 1.4, w: 3.2, fill: 'iron', name: 'strut' },
      { P: [-23.9, -1.2], at: 129, bow: 0, hook: true, w: 2.8, fill: 'iron', name: 'hooked arm' },
      { P: [-0.5, -22.6], at: 282, bow: 0, w: 2, fill: 'steel', name: 'click C',
        shape: [[3.9, -23.2], [0.9, -25.8], [-2.7, -26], [-6, -24.9], [-7.8, -25.5], [-8.3, -28.2], [-10.5, -28.9], [-11.9, -27.3], [-11.9, -25], [-10.1, -23.4], [-4.1, -21.8], [-2, -20.9], [0, -20], [1.8, -19]] }];
    const pw = defs.map(d => { const a = d.at * PI / 180, T = [(Rw - h / 2) * Math.cos(a), (Rw - h / 2) * Math.sin(a)], L = Math.hypot(T[0] - d.P[0], T[1] - d.P[1]), be = Math.atan2(T[1] - d.P[1], T[0] - d.P[0]);
      const tipAt = b => [d.P[0] + L * Math.cos(b), d.P[1] + L * Math.sin(b)], rr = b => Math.hypot(...tipAt(b)), s = rr(be + 0.5) > rr(be - 0.5) ? 1 : -1;
      const yl = -(0 - d.P[0]) * Math.sin(be) + (0 - d.P[1]) * Math.cos(be), sy = yl > 0 ? -1 : 1; // the arm bows to the side away from the wheel's centre
      return Object.assign({}, d, { L, be, beta0: be + s * 0.5, sgn: -s, sy }); });
    m.baseSpeed = q.speed ?? 0.3;
    const W = ph => ph; // the wheel turns anticlockwise, the free way
    const wh = m.kin(0, 0, 0, 1); wh.label = 'ratchet wheel';
    m.draw(wh, R => { R.poly(wheel, 'brass', 1.1); R.circle(0, 0, 5.4, 'brass', 1); R.circle(0, 0, 2.6, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, 2.6, 0, TAU, 20), 0.9); });
    m.script(wh, ph => ({ x: 0, y: 0, a: W(ph) }));
    m.addPin(wh, m.ground, 0, 0);
    const turned = ph => wheel.map(p => rot(p, W(ph))), rest = (s, ph, poly) => restTip(s.P, s.L, s.beta0, s.sgn, poly || turned(ph)), raised = (s, r) => -s.sgn * K.wrap(r.beta - s.beta0); // raised: how far out it stands, by angle
    // where in each tooth's passage a stop lets go and falls (bisected), and from what height
    const fallT = step / 12; for (const s of pw) { const M = 60, f = u => raised(s, rest(s, u * step)); let jb = 0, big = 0; for (let i = 0; i < M; i++) { const j = f(i / M) - f((i + 1) / M); if (j > big) { big = j; jb = i; } }
      let lo = jb / M, hi = (jb + 1) / M; const mid0 = (f(lo) + f(hi)) / 2; for (let i = 0; i < 30; i++) { const c = (lo + hi) / 2; if (f(c) > mid0) lo = c; else hi = c; } s.go = lo * step; s.from = f(lo); s.fall = f(lo) - f(hi); }
    const memo = new Map(), poses = ph => { let v = memo.get(ph); if (!v) { if (memo.size > 8) memo.clear(); memo.set(ph, v = posesAt(ph)); } return v; };
    const posesAt = ph => { const poly = turned(ph); return { poly, r: pw.map(s => { const r = rest(s, ph, poly); if (!r) return r; const u = mod(ph - s.go, step); if (u >= fallT) return r;
      const up = Math.max(raised(s, r), s.from - s.fall * (u / fallT) ** 2); if (up <= raised(s, r) + 1e-9) return r; const beta = s.beta0 - s.sgn * up; return { beta, tip: [s.P[0] + s.L * Math.cos(beta), s.P[1] + s.L * Math.sin(beta)], falling: true }; }) }; };
    // each stop's outline in its own frame (x from its pivot to its tip, y away from the wheel): an arm of width w, hollowed under as much
    // as the teeth need while one passes, and a nose that stands against a tooth's face
    for (const s of pw) { const n = Math.ceil(s.L) + 4, env = new Array(n).fill(-1e9); let lean = 0.3, hookX = s.L + 0.2;
      for (let i = 0; i < 60; i++) { const P = poses(i / 60 * step), k = pw.indexOf(s), r = P.r[k]; if (!r) continue; const at = Math.atan2(r.tip[1], r.tip[0]), side = Math.sign(K.wrap(Math.atan2(s.P[1], s.P[0]) - at));
        for (const v of P.poly) { const l = rot([v[0] - s.P[0], v[1] - s.P[1]], -r.beta), x = l[0], y = l[1] * s.sy, da = K.wrap(Math.atan2(v[1], v[0]) - at) * side; if (da > 2 || da < -step / 2 || y < -h * 1.5) continue;
          if (da < (s.hook ? -0.02 : 0.3) * step) { if (!s.hook && y > h / 3) lean = Math.max(lean, (s.L - x) / y + 0.03); continue; }
          if (s.hook && da < 0.3 * step && y > 0) hookX = Math.max(hookX, x + 0.15); const j = Math.floor(x); for (const q of [j - 1, j, j + 1]) if (q >= 0 && q < n) env[q] = Math.max(env[q], y + 0.3); } }
      const { L, w } = s; { const top = env.map((_, j) => Math.max(...env.slice(Math.max(0, j - 2), j + 3))); for (let j = 0; j < n; j++) { const a = top.slice(Math.max(0, j - 2), j + 3); env[j] = a.reduce((x, y) => x + y, 0) / a.length; } } // smoothed, never less
      if (s.shape) { s.pts = [[L, 0]].concat(s.shape.map(p => { const l = rot([p[0] - s.P[0], p[1] - s.P[1]], -s.be); return [l[0], s.sy * (l[0] > 0 && l[1] * s.sy < 0.5 ? Math.max(l[1] * s.sy, env[Math.floor(l[0])]) : l[1] * s.sy)]; })); continue; }
      const lo = [], up = [], N = Math.round(L), xe = s.hook ? hookX : L - 1.2; for (let i = 1; i <= N; i++) { const t = i / N, x = 1.5 + (xe - 1.5) * t, y = Math.max(-w / 2 * (1 - t) + s.bow * Math.sin(PI * t) * 0.8, env[Math.min(n - 1, Math.floor(x))]); lo.push([x, y]); up.push([x + (s.hook ? 1.3 * t : 0), y + w * (1 - 0.35 * t)]); }
      const e = up[N - 1]; if (!s.hook) e[0] = L - e[1] * lean; const ends = []; for (let i = 0; i <= 8; i++) { const a = PI / 2 + PI * i / 8; ends.push([w / 2 * Math.cos(a), w / 2 * Math.sin(a)]); }
      s.pts = ends.concat(lo, [[L, 0]], up.reverse()).map(p => [p[0], p[1] * s.sy]); }
    const drops = ph => poses(ph).r.map(r => r ? Math.hypot(...r.tip) : 0);
    const Fs = [6, -33.4]; // the spring's fixed end (on a plate screwed to the frame, as Brown draws it)
    m.drawUnder(R => { R.g.save(); R.g.translate(Fs[0], Fs[1]); R.poly([[2.5, 2.9], [5.5, 1], [2, -0.8], [-1.4, -3], [-4.6, -3.5], [-7, -2.6], [-3.5, 0], [-1.6, 2.2]], 'steel', 1.1); R.g.restore(); R.pinAt(Fs[0], Fs[1]); });
    m.drawOver(R => { const ps = poses(m.phase()), g = R.g;
      pw.forEach((s, i) => { const r = ps.r[i]; if (!r) return; const pts = s.pts.map(p => { const v = rot(p, r.beta); return [s.P[0] + v[0], s.P[1] + v[1]]; });
        R.poly(pts, s.fill, 1.1); g.save(); g.translate(s.P[0], s.P[1]); R.pinDot(0); g.restore();
        if (i === 2) { // the spring: a bent strip from its plate out to the right and back under the click
          const v = rot(s.pts[2], r.beta), Q = [s.P[0] + v[0], s.P[1] + v[1]]; g.beginPath(); g.moveTo(Fs[0] + 2.5, Fs[1] + 2.4); g.bezierCurveTo(Fs[0] + 8, Fs[1] + 4.6, 21, -28.6, 22, -25.6); g.bezierCurveTo(22.6, -22.6, 15, -23.6, Q[0], Q[1] - 0.6);
          g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(2.8); g.stroke(); g.strokeStyle = R.colors.steel; g.lineWidth = R.lw(1.2); g.stroke(); } });
      R.text('C', -10, -20.6, { size: 10 }); });
    // checks
    pw.forEach((s, i) => m.touch('the ' + s.name + '\'s tip rests on the teeth (but for the moment it falls)', mm => { const ps = poses(mm.phase()), r = ps.r[i]; return r ? (r.falling ? 0 : distToPoly(r.tip, ps.poly)) : 9; }, 1e-6));
    m.touch('no stop cuts into the wheel', mm => { const ps = poses(mm.phase()); let w = 0; pw.forEach((s, i) => { const r = ps.r[i]; if (!r) return; const pts = s.pts.map(p => { const v = rot(p, r.beta); return [s.P[0] + v[0], s.P[1] + v[1]]; }); for (const t of ps.poly) if (K.pointIn(pts, t[0], t[1])) w = Math.max(w, distToPoly(t, pts)); }); return w; }, 0.2);
    m.touch('each stop goes through the same motion for every tooth that passes (one click per tooth)', mm => { const a = drops(mm.phase()), b = drops(mm.phase() + step); return Math.max(...a.map((v, i) => Math.abs(v - b[i]))); }, 1e-6);
    m.touch('the tips ride the backs of the teeth outward as the wheel turns the free way, but for the fall, and never go below the roots', mm => { const a = drops(mm.phase()), b = drops(mm.phase() + 1e-4), f = poses(mm.phase() + 1e-4).r; let w = 0;
      a.forEach((v, i) => { if (!f[i].falling && f[i] && mod(mm.phase() - pw[i].go, step) > fallT) w = Math.max(w, v - b[i]); if (v < Rw - h - 1e-6) w = 9; }); return w; }, 1e-9);
    m.rel('the wheel turns steadily anticlockwise (the free way)', mm => mm.phase(), wh, 1, 1e-6);
    // turned back, the wheel gives only till a tooth's face meets the stop that dropped last
    m.hold = ph => Math.max(...pw.map(s => { const u = mod(ph - s.go, step); return u < fallT ? ph : ph - u + fallT; }));
    m.measure('Wheel', () => m.held ? 'turned back: held by the stops' : 'turning the free way');
    m.measure('Clicks per turn', () => z + ' from each stop');
    m.analysis = { force: false /* no force block: a stop. The click or detent is lifted by the teeth against its spring and carries no load, so the input does no useful work on it */,
      input: { label: 'Wheel', unit: '°', fn: () => W(m.phase()) * 180 / PI },
      outputs: pw.map((s, i) => ({ label: s.name[0].toUpperCase() + s.name.slice(1), unit: '°', fn: () => { const r = poses(m.phase()).r[i]; return r ? r.beta * 180 / PI : 0; } })),
      keys: ['travel'],
      extra: [{ label: 'Rise of the tips over each tooth', unit: 'mm', reduce: 'value', fn: () => h }],
      cycle: step
    };
    m.setView(-28, -39, 43, 25);
  };
  S[240] = stops();
  S[240].params = [
    { key: 'z', label: 'Teeth on the wheel', min: 13, max: 40, step: 1, value: 24, unit: '' },
    { key: 'h', label: 'Depth of the teeth', min: 1.5, max: 5.5, step: 0.1, value: 3.4, unit: 'mm' }
  ];
})();
