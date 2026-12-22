/* No. 150: expansion valve gear: a set of cams of different throw slides along its shaft so that any one of them works the valve lever. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, smooth } = K;
  const segD = (Q, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], w = Math.max(0, Math.min(1, ((Q[0] - A[0]) * dx + (Q[1] - A[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(Q[0] - A[0] - w * dx, Q[1] - A[1] - w * dy); };
  const pointIn = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

  /* Brown's figure looks along the shaft: the cams one behind another on it, and the lever with its roller over them, the valve-rod
     hanging from the lever. The cams share one base circle and differ in the height and length of their lobes; the shaft is slid
     endwise (here every two turns, while the roller is on the base circle, where all the cams are alike) to put another cam under the
     roller, so the valve opens wider and longer or less. The small side view below shows which cam is under the roller.
     The lever's angle is found from contact with the cam in use. Parameters: base radius Rb, lifts and lobe widths of the cams. */
  const expansionCams = (o = {}) => m => {
    const Rb = o.Rb ?? 10, lifts = o.lifts ?? [2, 4, 6, 8], widths = (o.widths ?? [70, 100, 130, 160]).map(d => d * PI / 180), n = lifts.length;
    const P = o.P ?? [-17, 15], Lr = o.Lr ?? 22, Le = o.Le ?? 40, rr = 2.5, lobeAt = 0; // lobes centred at angle 0 of each cam (wheel frame)
    const cams = lifts.map((h, k) => { const pts = []; for (let i = 0; i < 360; i++) { const f = i / 360 * TAU, d = Math.abs(Math.atan2(Math.sin(f - lobeAt), Math.cos(f - lobeAt))), r = Rb + (d < widths[k] / 2 ? h * Math.cos(PI * d / widths[k]) ** 2 : 0); pts.push([r * Math.cos(f), r * Math.sin(f)]); } return pts; });
    // the roller sits at about 70 degrees: at the start of each two-turn block the lobes point the other way
    const th = t => -t + 70 * PI / 180; // cam shaft angle (clockwise); at t = -PI + 4PI k the lobes point away from the roller
    const blk = t => Math.floor((t + PI) / (2 * TAU)); // the block (two turns) in use; blocks change half a turn after a whole number of double turns
    const idx = k => { const c = mod(k, 2 * n - 2); return c < n ? c : 2 * n - 2 - c; }; // 0,1,2,3,2,1,0,...
    const slide = t => { const k = blk(t), u = t + PI - k * 2 * TAU; // 0..4PI within the block; the slide takes the first 0.8 rad
      const a = idx(k - 1), b = idx(k); return u < 0.8 ? a + (b - a) * smooth(u / 0.8) : b; };
    const world = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
    const gap = (b, W) => { const q = [P[0] + Lr * Math.cos(b), P[1] + Lr * Math.sin(b)]; let d = 1e9; for (let i = 0; i < W.length; i++) d = Math.min(d, segD(q, W[i], W[(i + 1) % W.length])); return pointIn(W, q[0], q[1]) ? -d - rr : d - rr; };
    // the roller's centre runs on the cam's outline moved out by the roller's radius: the lever rests at the highest angle at which the
    // circle of radius Lr about its pivot meets that curve
    const offs = cams.map(cam => cam.map((p, i) => { const a = cam[(i + 359) % 360], b = cam[(i + 1) % 360], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return [p[0] + rr * dy / L, p[1] - rr * dx / L]; }));
    const rest = (k, a) => { const c = Math.cos(a), s = Math.sin(a), px = P[0] * c + P[1] * s, py = P[1] * c - P[0] * s, off = offs[k]; let best = -Infinity, q = off[359], dq = (q[0] - px) ** 2 + (q[1] - py) ** 2 - Lr * Lr;
      for (let i = 0; i < 360; i++) { const p = q, dp = dq; q = off[i]; dq = (q[0] - px) ** 2 + (q[1] - py) ** 2 - Lr * Lr; if (dp * dq > 0 || dp === dq) continue;
        const u = dp / (dp - dq), x = p[0] + u * (q[0] - p[0]) - px, y = p[1] + u * (q[1] - p[1]) - py; best = Math.max(best, Math.atan2(x * s + y * c, x * c - y * s)); }
      return isFinite(best) ? best : settle(world(cams[k], a)); };
    const settle = W => { let lo = 0.7; while (lo > -1.4 && gap(lo - 0.01, W) > 0) lo -= 0.01; let hi = lo; lo -= 0.01; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (gap(mid, W) > 0) hi = mid; else lo = mid; } return hi; };
    const active = t => Math.round(slide(t));
    const cache = { t: null };
    const pose = t => { if (cache.t === t) return cache; Object.assign(cache, { t, b: rest(active(t), th(t)) }); return cache; };
    const ends = cams.map((_, k) => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 180; i++) { const y = Le * Math.sin(rest(k, i / 180 * TAU)); lo = Math.min(lo, y); hi = Math.max(hi, y); } return [lo, hi]; });
    const travel = ends.map(([lo, hi]) => hi - lo), yHi = P[1] + Math.max(...ends.map(e => e[1]));
    const G = [P[0] + Le, -32], Lrod = Math.max(50, yHi - G[1] + 6); // the rod is long enough to stay in its guide at the highest lift
    m.baseSpeed = 1.2;
    const shaft = m.kin(0, 0, 0, 1); shaft.label = 'cam shaft';
    m.draw(shaft, R => { const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(2)]); for (const c of cams) R.poly(c, null, 0.6); g.restore(); });
    m.script(shaft, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(shaft, m.ground, 0, 0);
    const lever = m.kin(P[0], P[1], 0, 3); lever.label = 'lever';
    m.draw(lever, R => { R.link(Le, 3.4, 'iron', [0, Le], null, []); R.circle(0, 0, 3.4, 'iron', 1.1); R.circle(0, 0, 1.3, 'paper', 1); R.circle(Lr, 0, rr, 'steel', 1.1); R.circle(Lr, 0, 0.8, 'paper', 0.8); });
    m.script(lever, t => ({ x: P[0], y: P[1], a: pose(t).b }));
    m.addPin(lever, m.ground, P[0], P[1]);
    const rod = m.kin(0, 0, 0, 4); rod.label = 'valve-rod';
    m.draw(rod, R => { R.rect(0, -1.1, Lrod, 2.2, 'steel', 1); });
    m.script(rod, t => { const b = pose(t).b, q = [P[0] + Le * Math.cos(b), P[1] + Le * Math.sin(b)]; return { x: q[0], y: q[1], a: Math.atan2(G[1] - q[1], G[0] - q[0]) }; });
    m.drawUnder(R => { R.rect(G[0] - 3.4, G[1] - 1.5, 6.8, 3, 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), a = th(t), k = active(t), s = slide(t), g = R.g;
      g.save(); g.rotate(a); R.poly(cams[k], 'brass', 1.2); R.circle(0, 0, 4.5, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(4.5, 24), 0.9); R.circle(0, 0, 4.5, null, 1.1); g.restore();
      R.arrowArc(0, 0, Rb + lifts[n - 1] + 3, 1.25 * PI, 1.05 * PI - 0.5, 'accent'); // the shaft turns clockwise
      // side view of the shaft below: the cams edge-on, sliding along; the dashed line is the roller's plane
      const y0 = -40, w = 6, gp = 2.5, xr = -18, xs = j => xr + (j - s) * (w + gp), sliding = Math.abs(s - Math.round(s)) > 0.01 || mod(t + PI, 2 * TAU) < 0.8;
      R.rect(xs(0) - w / 2 - 3, y0 - 1.1, (n - 1) * (w + gp) + w + 6, 2.2, 'steel', 1);
      for (let j = 0; j < n; j++) { const x = xs(j), hh = Rb + lifts[j]; R.rect(x - w / 2, y0 - hh * 0.5, w, hh, j === k ? 'brass' : 'iron', j === k ? 1.4 : 1); }
      g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.line(xr, y0 - 11, xr, y0 + 11, 1); g.restore();
      if (sliding) { const dir = Math.sign(idx(blk(t)) - idx(blk(t) - 1)) || 1, ya = y0 + 12.5; R.line(xr - 9, ya, xr + 9, ya, 1.4, 'accent'); const e = xr - dir * 9; R.poly([[e, ya], [e + dir * 3, ya + 1.4], [e + dir * 3, ya - 1.4]], 'accent', 0.5); }
      R.text('side view: cam ' + (k + 1) + ' of ' + n + (sliding ? ', shaft sliding' : ' in use'), -49, -21.5, { size: 10, align: 'left' });
      R.text('lever', P[0] - 5, P[1] - 1, { size: 10, align: 'right' }); R.text('valve-rod', G[0] - 3, G[1] + 4.5, { size: 10, align: 'right' });
    });
    m.touch('the roller rests on the cam in use', mm => gap(lever.body.getAngle(), world(cams[active(mm.phase())], shaft.body.getAngle())), 0.02);
    m.touch('the shaft slides only while the roller is on the common base circle', mm => { const t = mm.phase(), s = slide(t); if (Math.abs(s - Math.round(s)) < 1e-6 && mod(t + PI, 2 * TAU) >= 0.8) return 0; const b = lever.body.getAngle(), q = [P[0] + Lr * Math.cos(b), P[1] + Lr * Math.sin(b)]; return Math.hypot(q[0], q[1]) - Rb - rr > 0.05 ? 1 : 0; }, 0.01);
    m.touch('the valve-rod never leaves its guide', () => { const q = rod.body.getPosition(); return Math.max(0, Math.hypot(q.x - G[0], q.y - G[1]) + 1.5 - Lrod); }, 1e-6);
    m.rel('the cams turn with the shaft', mm => mm.phase(), shaft, -1, 0.001);
    m.measure('Valve-rod travel, cam by cam', () => travel.map(v => v.toFixed(1)).join(', ') + ' mm');
    m.setView(-50, -52, Math.max(30, P[0] + Le + 7), Math.max(25, yHi + 4));
    m.analysis = {
      input: { label: 'Cam shaft', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Lever’s end (valve-rod)', unit: 'mm', fn: mm => Le * Math.sin(pose(mm.phase()).b) }],
      keys: ['travel', 'dwell', 'accel'], cycle: (2 * n - 2) * 2 * TAU, samples: 90 * (2 * n - 2) * 2,
      extra: travel.map((v, k) => ({ label: 'Valve travel with cam ' + (k + 1), unit: 'mm', reduce: 'value', fn: () => v, digits: 1 })),
      notes: ['The curves run over the whole demonstration: two turns of the shaft on each cam in order, up to the largest and back. In use the shaft is left on the one cam that suits the load.'] };
  };
  S[150] = m => { const { h, w, Le } = m.params; expansionCams({ lifts: [1, 2, 3, 4].map(k => k * h / 4), widths: [w - 90, w - 60, w - 30, w], Le })(m); };
  S[150].params = [
    { key: 'h', label: 'Throw of the largest cam (the others a quarter, half and three quarters of it)', min: 4, max: 10, step: 0.5, value: 8, unit: 'mm' },
    { key: 'w', label: 'Largest cam’s lobe (the others 30° less each)', min: 140, max: 200, step: 5, value: 160, unit: '°' },
    { key: 'Le', label: 'Lever, pivot to valve-rod', min: 28, max: 50, step: 1, value: 40, unit: 'mm' }
  ];
})();
