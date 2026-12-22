/* No. 125: three spur-gears in a train, each with a crank-wrist; rods from the wrists work two beams, the lower beam's middle working the upper beam, whose middle gives a variable traverse to an upright rod. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // angle of gear b (zb) meshing with gear a (za, at angle tha) along direction ang from a to b: teeth interleave (mech.js mesh())
  const meshA = (ang, tha, za, zb) => ang + PI - (PI - za * (ang - tha)) / zb;
  const kbar = (m, L, w, fill, z = 3) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  const gcd = (a, b) => b ? gcd(b, a % b) : a, lcm = (a, b) => a / gcd(a, b) * b;
  // 2D Newton from a fixed starting guess each frame, so the pose is a function of the phase alone
  const newton2 = (f, x0) => { let x = x0.slice(); for (let it = 0; it < 30; it++) { const F = f(x), e = 1e-6, J = [0, 1].map(j => { const xx = x.slice(); xx[j] += e; const G = f(xx); return [(G[0] - F[0]) / e, (G[1] - F[1]) / e]; });
    const a = J[0][0], b = J[1][0], c = J[0][1], d = J[1][1], det = a * d - b * c; x = [x[0] - (d * F[0] - b * F[1]) / det, x[1] - (-c * F[0] + a * F[1]) / det]; if (Math.abs(F[0]) + Math.abs(F[1]) < 1e-10) break; } return x; };

  /* Brown's figure: three gears in a row, small to large, the left one driving; each carries a crank-wrist. The left wrist's rod goes
     up to the left end of the upper beam; the middle and right wrists' rods go to the two ends of the lower beam; a short link joins
     the middle of the lower beam to the right end of the upper beam, and the middle of the upper beam carries the upright rod.
     As drawn, the lower beam has one freedom too many (it can sway, the short link letting its middle go where it likes), so here the
     joint at the middle of the lower beam runs in an upright guide. Each beam then works as the link of No. 122 does: its two ends are
     pulled by rods and its middle is held to a line. The three gears have different numbers of teeth, so the wrists keep changing
     their relation and the rod's traverse differs from stroke to stroke until the whole pattern repeats.
     Layout (module 2): gear centres in a line, the left gear's centre at the origin. */
  const G = { w1a: 2.3, w2a: PI, w3a: PI, hl: 16, hu: 21.5, xM: 48, xN: 25.5 };
  function geom(p) {
    const z1 = p.z1, z2 = p.z2, z3 = p.z3, mod = 2, R1 = z1, R2 = z2, R3 = z3;
    const O1 = [0, 0], O2 = [R1 + R2, 0], O3 = [R1 + 2 * R2 + R3, 0];
    // Brown's beams keep their places above the middle and right gears whatever the sizes; rods are measured in his pose
    const xM = O2[0] + 0.55 * (O3[0] - O2[0]) - 0.5, yM0 = 46, xN = G.xN, yN0 = 75;
    const W = (O, r, a, th) => [O[0] + r * Math.cos(th + a), O[1] + r * Math.sin(th + a)];
    const th1 = t => t, th2 = t => meshA(0, th1(t), z1, z2), th3 = t => meshA(0, th2(t), z2, z3);
    const W1 = t => W(O1, p.r1, G.w1a, th1(t)), W2 = t => W(O2, p.r2, G.w2a, th2(t)), W3 = t => W(O3, p.r3, G.w3a, th3(t));
    const hl = G.hl, hu = G.hu;
    const lEnds = (y, b) => [[xM - hl * Math.cos(b), y - hl * Math.sin(b)], [xM + hl * Math.cos(b), y + hl * Math.sin(b)]];
    const uEnds = (y, c) => [[xN - hu * Math.cos(c), y - hu * Math.sin(c)], [xN + hu * Math.cos(c), y + hu * Math.sin(c)]];
    // rod lengths: Brown's pose with every wrist at its start angle, both beams level at their drawn heights
    const L0 = lEnds(yM0, 0), U0 = uEnds(yN0, 0), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const l1 = d(U0[0], W1(0)), l2 = d(L0[0], W2(0)), l3 = d(L0[1], W3(0)), lk = d(U0[1], [xM, yM0]);
    const lower = t => { const A = W2(t), B = W3(t); const s = newton2(([y, b]) => { const [E1, E2] = lEnds(y, b); return [d(E1, A) - l2, d(E2, B) - l3]; }, [yM0, 0]); return { y: s[0], b: s[1], A, B, E: lEnds(s[0], s[1]) }; };
    const pose = t => { const lo = lower(t), M = [xM, lo.y], A = W1(t); const s = newton2(([y, c]) => { const [F1, F2] = uEnds(y, c); return [d(F1, A) - l1, d(F2, M) - lk]; }, [yN0, 0]);
      return { lo, M, A, y: s[0], c: s[1], F: uEnds(s[0], s[1]) }; };
    const turns = lcm(lcm(z1, z2), z3) / z1;
    return { z1, z2, z3, mod, R1, R2, R3, O1, O2, O3, th1, th2, th3, W1, W2, W3, xM, xN, yM0, yN0, hl, hu, l1, l2, l3, lk, lower, pose, turns, d, lEnds, uEnds };
  }
  // can the rods follow the wrists all through the pattern without a beam being thrown over?
  function works(g) {
    for (let i = 0; i < 72 * g.turns; i++) { const t = i / 72 * TAU, P = g.pose(t);
      const e = Math.abs(g.d(P.lo.E[0], P.lo.A) - g.l2) + Math.abs(g.d(P.lo.E[1], P.lo.B) - g.l3) + Math.abs(g.d(P.F[0], P.A) - g.l1) + Math.abs(g.d(P.F[1], P.M) - g.lk);
      if (!(e < 1e-3) || Math.abs(P.lo.b) > 1.25 || Math.abs(P.c) > 1.25) return false; }
    return true;
  }
  S[125] = m => {
    const p = m.params, g = geom(p), { O1, O2, O3, xM, xN, hl, hu } = g;
    m.baseSpeed = 0.9;
    const mk = (O, z, fill, label) => { const q = m.gear({ x: O[0], y: O[1], z, m: g.mod, fill, kin: true, web: 'solid' }); q.label = label; m.addPin(q, m.ground, O[0], O[1]); return q; };
    const g1 = mk(O1, g.z1, 'brass', 'left gear (driver)'), g2 = mk(O2, g.z2, 'brass', 'middle gear'), g3 = mk(O3, g.z3, 'brass', 'right gear');
    m.script(g1, t => ({ x: O1[0], y: O1[1], a: g.th1(t) })); m.script(g2, t => ({ x: O2[0], y: O2[1], a: g.th2(t) })); m.script(g3, t => ({ x: O3[0], y: O3[1], a: g.th3(t) }));
    m.draw(g1, R => R.circle(p.r1 * Math.cos(G.w1a), p.r1 * Math.sin(G.w1a), 2.2, 'steel', 1));
    m.draw(g2, R => R.circle(p.r2 * Math.cos(G.w2a), p.r2 * Math.sin(G.w2a), 2.2, 'steel', 1));
    m.draw(g3, R => R.circle(p.r3 * Math.cos(G.w3a), p.r3 * Math.sin(G.w3a), 2.2, 'steel', 1));
    const memo = { t: NaN, P: null }, P = t => { if (t !== memo.t) { memo.t = t; memo.P = g.pose(t); } return memo.P; };
    const rod1 = kbar(m, g.l1, 2.2, 'steel'), rod2 = kbar(m, g.l2, 2.2, 'steel'), rod3 = kbar(m, g.l3, 2.2, 'steel'), link = kbar(m, g.lk, 2.2, 'steel');
    m.script(rod1, t => between(P(t).A, P(t).F[0])); m.script(rod2, t => between(P(t).lo.A, P(t).lo.E[0])); m.script(rod3, t => between(P(t).lo.B, P(t).lo.E[1]));
    m.script(link, t => between(P(t).M, P(t).F[1]));
    const lb = kbar(m, 2 * hl, 3.6, 'iron', 4); lb.label = 'lower beam'; m.script(lb, t => between(P(t).lo.E[0], P(t).lo.E[1]));
    const ub = kbar(m, 2 * hu, 3.6, 'iron', 4); ub.label = 'upper beam'; m.script(ub, t => between(P(t).F[0], P(t).F[1]));
    const out = m.kin(xN, g.yN0, 0, 5); out.label = 'upright rod';
    m.draw(out, R => { R.rect(-1.4, 0, 2.8, 30, 'steel', 1.1); R.rect(-2.6, 0, 5.2, 5, 'steel', 1.1); });
    m.script(out, t => ({ x: xN, y: P(t).y, a: 0 }));
    // the guides: the upright rod's, and (added) the one the lower beam's middle joint runs in
    m.drawUnder(R => { const y0 = g.yN0 + 20; for (const s of [-1, 1]) R.guide(xN + s * 1.6, y0, xN + s * 1.6, y0 + 14, -s);
      R.rect(xM - 2.2, g.yM0 - 12, 4.4, 24, 'paper', 1); R.hatchRect(xM + 2.2, g.yM0 - 12, 2.4, 24, 1.4); R.hatchRect(xM - 4.6, g.yM0 - 12, 2.4, 24, 1.4);
      R.line(xM + 4.6, g.yM0 + 11, xM + 22, g.yM0 + 16, 0.6, 'faint'); R.text('guide', xM + 23, g.yM0 + 17, { size: 9, align: 'left' }); });
    m.drawOver(R => { const Q = P(m.phase()); for (const q of [Q.A, Q.lo.A, Q.lo.B, Q.lo.E[0], Q.lo.E[1], Q.M, Q.F[0], Q.F[1], [xN, Q.y]]) R.circle(q[0], q[1], R.lw(3.4), 'paper', 1); });
    // ---- what must hold
    m.rel('the middle gear turns against the left, as z1 : z2', g1, g2, -g.z1 / g.z2, 0.01);
    m.rel('the right gear turns with the left, as z1 : z3', g1, g3, g.z1 / g.z3, 0.01);
    const wr = (part, r, a) => wp(part, r * Math.cos(a), r * Math.sin(a));
    m.touch('left rod keeps its length (wrist to upper beam)', () => g.d(wr(g1, p.r1, G.w1a), wp(ub)) - g.l1, 0.02);
    m.touch('middle rod keeps its length (wrist to lower beam)', () => g.d(wr(g2, p.r2, G.w2a), wp(lb)) - g.l2, 0.02);
    m.touch('right rod keeps its length (wrist to lower beam)', () => g.d(wr(g3, p.r3, G.w3a), wp(lb, 2 * hl, 0)) - g.l3, 0.02);
    m.touch('the link keeps its length (lower beam middle to upper beam end)', () => g.d(wp(lb, hl, 0), wp(ub, 2 * hu, 0)) - g.lk, 0.02);
    m.touch('the lower beam’s middle stays in its guide', () => wp(lb, hl, 0)[0] - xM, 0.02);
    m.touch('the upright rod is jointed to the middle of the upper beam', () => g.d(wp(ub, hu, 0), wp(out)), 0.02);
    const span = {}; m.measure('Rod traverse in this turn of the left gear', mm => { const k = Math.floor(mm.phase() / TAU);
      if (!(k in span)) { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 72; i++) { const y = g.pose((k + i / 72) * TAU).y; lo = Math.min(lo, y); hi = Math.max(hi, y); } span[k] = (hi - lo).toFixed(1) + ' mm'; } return span[k]; });
    m.setView(-g.R1 - 6, -Math.max(g.R1, g.R2, g.R3) - 6, Math.max(O3[0] + g.R3 + 6, 100), g.yN0 + 38);
    m.analysis = {
      input: { label: 'Left gear', unit: '°', fn: () => g1.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Upright rod', unit: 'mm', fn: () => out.body.getPosition().y - g.yN0 }, { label: 'Lower beam’s middle', unit: 'mm', fn: () => wp(lb, hl, 0)[1] - g.yM0, force: false /* no force block: a joint inside the linkage; the load is on the upright rod */ }],
      keys: ['travel', 'accel'], cycle: g.turns * TAU, samples: Math.min(9000, 90 * g.turns),
      extra: [{ label: 'Turns of the left gear before the motion repeats', unit: '', reduce: 'value', fn: () => g.turns, digits: 0 }],
      notes: ['The curves run over the whole pattern: ' + g.turns + ' turns of the left gear, after which all three wrists are back where they began.']
    };
  };
  S[125].note = 'As Brown draws it the lower beam has one freedom too many: nothing fixes the height of its middle, so it could sway. Here the joint at the middle of the lower beam runs in an upright guide (added), so each beam works like the link of No. 122. Brown gives no tooth numbers; the gears have 15, 20 and 24 teeth, which follows his sizes.';
  S[125].params = [
    { key: 'z1', label: 'Teeth on the left gear', min: 12, max: 24, step: 1, value: 15, unit: '' },
    { key: 'z2', label: 'Teeth on the middle gear', min: 14, max: 28, step: 1, value: 20, unit: '' },
    { key: 'z3', label: 'Teeth on the right gear', min: 16, max: 32, step: 1, value: 24, unit: '' },
    { key: 'r1', label: 'Wrist radius, left gear', min: 3, max: 12, step: 0.5, value: 8, unit: 'mm' },
    { key: 'r2', label: 'Wrist radius, middle gear', min: 3, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'r3', label: 'Wrist radius, right gear', min: 3, max: 20, step: 0.5, value: 11, unit: 'mm' }
  ];
  S[125].feasible = p => {
    if (p.r1 > p.z1 - 3 || p.r2 > p.z2 - 3 || p.r3 > p.z3 - 3) return 'Each wrist must sit on its gear’s face, inside the teeth.';
    const t = lcm(lcm(p.z1, p.z2), p.z3) / p.z1; if (t > 200) return 'With these numbers of teeth the pattern only repeats after ' + t + ' turns of the left gear, too many to show: choose numbers with larger common factors.';
    if (!works(geom(p))) return 'The rods can’t follow the wrists all the way round: a beam would be thrown over. Use smaller wrist radii.';
    return null;
  };
})();
