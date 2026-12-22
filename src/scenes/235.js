/* No. 235: a tappet on a rocking arm turns a star wheel a point at a time; a small spring lets the tappet fold back past the points on the return. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  const D = PI / 180, hyp = Math.hypot;
  const rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
  function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function edgeDist(pts, x, y) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0] - ax, by = pts[i][1] - ay;
    const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, hyp(x - ax - u * bx, y - ay - u * by)); } return d; }
  const dens = (pts, h) => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / h)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  /* Brown's figure (units: a thirtieth of his figure's width... the star's centre at the origin): a seven-pointed star wheel; the
     tappet-arm, pivoted far to the right, rocks so that its left end rises and falls along the dotted arc past the star's right side;
     the tappet is pinned to the arm's end, its nose hooked up towards the star, and a small spring under it holds it against a
     shoulder on the arm. Rising, the nose meets a point from below and turns the star anticlockwise; falling, it meets the next point
     and the tappet folds back (clockwise about its pin, against the spring) and springs out again below it. At the top left a click
     hangs against the star (the curved piece in Brown's figure). The nose can carry a point only about two thirds of the way to the
     next: the click, pressed by its own spring, finishes the step, snapping the star on into its next rest as soon as a point has
     passed under the click's end. Both springs are drawn. The star's angle while the nose pushes, the tappet's fold coming down and the
     click's lift are all worked out by contact. */
  const P = (x, y) => [(x - 255) / 30, -(y - 440) / 30];
  const Q = P(808, 637), PIN = P(548, 628), C0 = P(238, 283);
  // the tappet (relative to its pin, Brown's pose): a hooked nose to the left
  const TAP = [[-7.87, 2.1], [-6.6, 0.95], [-5.2, 0.9], [-4.2, 1.55], [-1.6, 1.4], [0.9, 1.05], [1.6, 0], [0.9, -1.05], [-3, -1.15], [-6, -0.7], [-7.3, 0.55]];
  const memo = new Map();
  function design(p) {
    const key = [p.swing, p.Rt].join(); if (memo.has(key)) return memo.get(key);
    const z = 7, pitch = TAU / z, Rt = p.Rt, rv = Rt * 0.5, a0 = 64.5 * D;
    const star = []; for (let k = 0; k < z; k++) star.push(rot([Rt, 0], a0 + k * pitch), rot([rv, 0], a0 + (k + 0.5) * pitch));
    const starD = dens(star, 0.06), tapD = dens(TAP, 0.06);
    const sw = p.swing * D;
    const armAng = t => { const u = mod(t, 1); return -sw * (1 - Math.cos(TAU * u)) / 2; };              // 0 at the bottom (Brown's pose), clockwise to rise
    const tapPose = (al, be) => { const pw = rot([PIN[0] - Q[0], PIN[1] - Q[1]], al); return { x: Q[0] + pw[0], y: Q[1] + pw[1], a: al + be }; };
    const tapWorld = (al, be) => { const ps = tapPose(al, be); return q => { const r = rot(q, ps.a); return [ps.x + r[0], ps.y + r[1]]; }; };
    // overlap of the tappet (arm angle al, fold be) with the star (angle s)
    const over = (al, be, s) => { const f = tapWorld(al, be), ts = tapD.map(f), tp = TAP.map(f), sp = star.map(q => rot(q, s));
      for (const q of ts) if (hyp(q[0], q[1]) < Rt && inPoly(sp, q[0], q[1])) return true;
      for (const q0 of starD) { const q = rot(q0, s); if (inPoly(tp, q[0], q[1])) return true; } return false; };
    const depth = (al, be, s) => { const f = tapWorld(al, be), ts = tapD.map(f), tp = TAP.map(f), sp = star.map(q => rot(q, s)); let w = 0;
      for (const q of ts) if (hyp(q[0], q[1]) < Rt && inPoly(sp, q[0], q[1])) w = Math.max(w, edgeDist(sp, q[0], q[1]));
      for (const q0 of starD) { const q = rot(q0, s); if (inPoly(tp, q[0], q[1])) w = Math.max(w, edgeDist(tp, q[0], q[1])); } return w; };
    // the click: an arm from C0 whose rounded end (radius rc) is pressed anticlockwise against the star
    const Lc = hyp(P(180, 440)[0] - C0[0], P(180, 440)[1] - C0[1]), rc = 0.3, phi0 = Math.atan2(P(180, 440)[1] - C0[1], P(180, 440)[0] - C0[0]);
    const clickTip = f => [C0[0] + Lc * Math.cos(f), C0[1] + Lc * Math.sin(f)];
    const clickGap = (f, s) => { const q = rot(clickTip(f), -s); const d = edgeDist(star, q[0], q[1]); return inPoly(star, q[0], q[1]) ? -d - rc : d - rc; };
    const clickAng = s => { let lo = phi0 - 0.6, hi = phi0 + 0.6; if (clickGap(hi, s) > 0) return hi; for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (clickGap(md, s) > 0) lo = md; else hi = md; } return lo; };
    // over one pitch: the click's lift; its deepest place is the star's rest, its highest the crest
    const NC = 240, CT = new Float64Array(NC + 1); let rest = 0, crest = 0, best = -1e9, worst = 1e9;
    for (let i = 0; i <= NC; i++) { const s = pitch * i / NC; CT[i] = clickAng(s); if (CT[i] > best) { best = CT[i]; rest = s; } if (CT[i] < worst) { worst = CT[i]; crest = s; } }
    if (crest < rest) crest += pitch;
    // the rise: the star at rest is pushed on by the nose (anticlockwise, as little as clears it) until past the crest; then it snaps on
    const N = 300, SR = new Float64Array(N + 1); let s = rest, tc = -1, bad = 0;
    for (let i = 0; i <= N; i++) { const t = 0.5 * i / N, al = armAng(t);
      if (tc < 0) { if (over(al, 0, s)) { let lo = 0, hi = 0.004; while (over(al, 0, s + hi)) { lo = hi; hi += 0.004; if (hi > pitch) { bad = 1; break; } } for (let k = 0; k < 20; k++) { const md = (lo + hi) / 2; if (over(al, 0, s + md)) lo = md; else hi = md; } s += hi; }
        if (s > crest) tc = t; }
      SR[i] = s; }
    const sPush = s, snapT = 0.05;
    let s2 = rest; for (let i = 0; i <= N; i++) { const al = armAng(0.5 * i / N); if (over(al, 0, s2)) { let hi = 0.004; while (over(al, 0, s2 + hi) && hi < pitch) hi += 0.004; s2 += hi; } }
    const carry = s2 - rest;
    // the fall: the star stands at its next rest; the tappet folds back (clockwise) as little as clears it
    const sN = rest + pitch, FB = new Float64Array(N + 1); let maxFold = 0;
    for (let i = 0; i <= N; i++) { const t = 0.5 + 0.5 * i / N, al = armAng(t); let be = 0;
      if (over(al, 0, sN)) { let lo = 0, hi = 0.005; while (over(al, -hi, sN)) { lo = hi; hi += 0.005; if (hi > 1.2) { bad = 1; break; } } for (let k = 0; k < 20; k++) { const md = (lo + hi) / 2; if (over(al, -md, sN)) lo = md; else hi = md; } be = -hi; }
      FB[i] = be; maxFold = Math.max(maxFold, -be); }
    const R = { depth, carry, z, pitch, Rt, rv, star, armAng, tapPose, tapWorld, over, clickAng, clickTip, Lc, rc, CT, NC, rest, crest, SR, FB, N, tc, snapT, sPush, sN, bad, maxFold };
    memo.set(key, R); if (memo.size > 12) memo.delete(memo.keys().next().value); return R;
  }
  S[235] = m => {
    const p = m.params, G = m._G = design(p), { N, pitch, rest } = G, T = 3.0;
    m.baseSpeed = 1 / T;
    const look = (A, u) => { const f = u * N, i = Math.min(N - 1, Math.floor(f)), v = f - i; return A[i] * (1 - v) + A[i + 1] * v; };
    // the star's angle (anticlockwise): pushed by the nose, then snapped on by the click, then standing
    const starAng = t => { const k = Math.floor(t), u = t - k, base = k * pitch;
      if (u >= 0.5) return base + G.sN; if (G.tc < 0 || u < G.tc) return base + look(G.SR, u / 0.5);
      const v = Math.min(1, (u - G.tc) / G.snapT), sc = look(G.SR, G.tc / 0.5); return base + sc + (G.sN - sc) * (1 - (1 - v) * (1 - v)); };
    const fold = t => { const u = mod(t, 1); if (u < 0.5) return 0; const f = (u - 0.5) / 0.5 * N, i = Math.min(N - 1, Math.floor(f)), v = f - i, a = G.FB[i], b = G.FB[i + 1];
      return Math.abs(a - b) > 0.05 ? Math.min(a, b) : a * (1 - v) + b * v; };   // where the tappet springs back out past a point, hold it folded to the sample
    const pushing = t => { const u = mod(t, 1); return u < 0.5 && (G.tc < 0 || u < G.tc) && look(G.SR, u / 0.5) > rest + 1e-6; };
    const star = m.kin(0, 0, 0, 1); star.label = 'star wheel';
    m.draw(star, R => { R.poly(G.star, 'brass', 1.2); R.circle(0, 0, 0.55, 'paper', 1); });
    m.script(star, t => ({ x: 0, y: 0, a: starAng(t) }));
    m.addPin(star, m.ground, 0, 0);
    const arm = m.kin(Q[0], Q[1], 0, 2); arm.label = 'tappet-arm';
    const pinL = [PIN[0] - Q[0], PIN[1] - Q[1]];
    m.draw(arm, R => { R.poly([[pinL[0] - 2.2, -1.1], [pinL[0] - 2.2, 1.15], [0.6, 1.1], [1.4, 0], [0.6, -1.1]], 'steel', 1.1); R.circle(0, 0, 0.45, 'paper', 1);
      R.rect(pinL[0] - 2.6, 1.1, 0.7, 0.7, 'iron', 0.8); });                                                // the shoulder the tappet rests against
    m.script(arm, t => ({ x: Q[0], y: Q[1], a: G.armAng(t) }));
    m.addPin(arm, m.ground, Q[0], Q[1]);
    const tap = m.kin(PIN[0], PIN[1], 0, 3); tap.label = 'tappet';
    m.draw(tap, R => { R.poly(TAP, 'iron', 1.1); R.circle(0, 0, 0.4, 'paper', 1); });
    m.script(tap, t => G.tapPose(G.armAng(t), fold(t)));
    m.drawOver(R => { const t = m.phase(), al = G.armAng(t), be = fold(t), ps = G.tapPose(al, be), g = R.g;
      // the tappet's spring: fixed to the arm, bearing up under the tappet's tail
      const A = q => { const r = rot(q, al); return [Q[0] + r[0], Q[1] + r[1]]; }, Tq = q => { const r = rot(q, ps.a); return [ps.x + r[0], ps.y + r[1]]; };
      const s0 = A([pinL[0] + 7, -1.1]), s1 = A([pinL[0] + 3, -1.9]), s2 = Tq([-1.2, -1.15]);
      R.polyline([s0, s1, [s1[0] - 2.2, s1[1] + 0.2], s2], 'ink', 0.9); const c = A([pinL[0] + 0.6, -2.3]); R.polyline([s1, [c[0], c[1]], [c[0] - 0.4, c[1] - 0.6], [c[0] - 0.1, c[1] - 0.9]], 'ink', 0.7);
      // the click and its spring
      const f = G.clickAng(starAng(t)), tip = G.clickTip(f), mid = [(C0[0] + tip[0]) / 2 - 0.9, (C0[1] + tip[1]) / 2];
      R.polyline([C0, mid, tip], 'ink', 3.2); R.polyline([C0, mid, tip], 'steel', 2.2); R.circle(tip[0], tip[1], G.rc, 'steel', 0.8); R.pinAt(C0[0], C0[1]);
      const sp = [C0[0] - 3.2, C0[1] + 0.6]; R.polyline([sp, [sp[0] + 0.4, sp[1] - 2.2], [mid[0] - 0.15, mid[1] + 0.6]], 'ink', 0.8); R.circle(sp[0], sp[1], 0.3, 'iron', 0.8);
      R.text(pushing(t) ? 'the tappet turns the star' : mod(t, 1) < 0.5 ? (G.tc >= 0 && mod(t, 1) >= G.tc && mod(t, 1) < G.tc + G.snapT ? 'the click snaps it on a point' : 'the arm rises') : fold(t) < -1e-4 ? 'coming down: the tappet folds past a point' : 'the arm falls', 5, -9.2, { size: 10.5 });
      g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); const rn = hyp(-7.87 + PIN[0] - Q[0], 2.1 + PIN[1] - Q[1]); g.arc(Q[0], Q[1], rn, PI - 0.08, PI - 0.6, true); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(0.7); g.stroke(); g.restore(); });
    // ---- what must hold
    m.touch('the design works: the nose carries a point past the click’s crest, and the tappet folds past the next point within its spring’s reach', () => (G.tc < 0 ? 1 : 0) + G.bad, 1e-9);
    m.touch('the tappet never cuts into the star, rising or falling (overlap)', mm => { const t = mm.phase(); return G.depth(G.armAng(t), fold(t), starAng(t)); }, 0.02);
    m.touch('while it pushes, the nose touches the point it drives', mm => { const t = mm.phase(); if (!pushing(t)) return 0; return G.over(G.armAng(t), 0, starAng(t) - 0.01) ? 0 : 1; }, 1e-9);
    m.touch('the click’s end bears on the star', mm => { const s = starAng(mm.phase()), f = G.clickAng(s), q = rot(G.clickTip(f), -s); return Math.abs((K.pointIn(G.star, q[0], q[1]) ? -1 : 1) * edgeDist(G.star, q[0], q[1]) - G.rc); }, 1e-3);
    m.touch('one point (' + (360 / G.z).toFixed(1) + '°) per stroke, anticlockwise', mm => { const k = Math.floor(mm.phase()); return starAng(k + 0.99) - starAng(k) - pitch; }, 1e-9);
    m.measure('Star per stroke', () => (360 / G.z).toFixed(1) + '°: ' + ((G.crest - rest) / D).toFixed(0) + '° by the tappet, ' + ((G.sN - G.crest) / D).toFixed(0) + '° by the click');
    m.analysis = { input: { label: 'Arm (up)', unit: '°', fn: mm => -G.armAng(mm.phase()) / D },
      outputs: [{ label: 'Star wheel', unit: '°', fn: mm => starAng(mm.phase()) / D, driven: mm => pushing(mm.phase()) /* not while the click snaps it on */ }, { force: false /* no force block: the tappet folds against its spring on the return: not a drive */, label: 'Tappet folded', unit: '°', fn: mm => -fold(mm.phase()) / D }], keys: ['travel', 'dwell'], cycle: T,
      extra: [{ label: 'Largest fold of the tappet', unit: '°', reduce: 'value', fn: () => G.maxFold / D }],
      notes: ['The nose turns the star only while the point it drives lies across its path; the click’s spring must then carry the star on into its next rest, or the wheel would stand short of a full point.'] };
    m.setView(-7, -11, 21, 9);
  };
  S[235].params = [
    { key: 'swing', label: 'Swing of the arm', min: 8, max: 13, step: 0.5, value: 11, unit: '°' },
    { key: 'Rt', label: 'Radius of the points', min: 3.5, max: 4.3, step: 0.05, value: 3.9, unit: 'mm' }
  ];
  S[235].note = 'Brown’s tappet, given a swing small enough that it does not catch the same point again on its way up, carries the star only about 12° of each 51° step. The curved click at the top of his figure is therefore taken as a spring detent: once a point has passed under its end it snaps the star on into its next rest. Its spring, not shown by Brown, is drawn.';
})();
