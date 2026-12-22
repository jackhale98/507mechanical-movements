/* No. 280: a windlass worked by a friction grip: a hand-lever lifts a short lever whose end jams the wheel's rim against the flanges of a block, and the block and wheel go round together; on the return the grip lets go and the block slides back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, cc } = K;
  const rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], len = a => Math.hypot(a[0], a[1]), ang = a => Math.atan2(a[1], a[0]);
  /* Brown's figure, in his proportions (the wheel's centre at the origin, its rim 18.5 outside and 15.5 inside): the block straddles
     the rim on the right, its two jaws' flanges bearing on the rim's inner surface; the short lever is pinned in the block, its left
     end on the rim's outer surface, its right end hung from a rod; the rod goes up to the short arm of the long hand-lever, pivoted on
     the post at the right. Read so: the lever's end at the rim lies a little above the line from its pin, so that when the rod lifts
     the lever's right end the end at the rim moves in and down and wedges the rim against the flanges (the harder the wheel resists,
     the harder it wedges); lever, block and wheel then go round together, anticlockwise. When the rod comes down the lever first turns
     back in the block, which lets the rim go, and the block slides back down the rim; the wheel is held by the ratchet and its two
     pawls (set half a tooth apart). Every pose is worked out from the rod's length: the block turns about the wheel's centre (it rides
     on the rim), the lever about its pin in the block, and the hand-lever swings to and fro. */
  const memo = new Map();
  function design(P) {
    const key = [P.bite, P.gap, P.swing].join(); if (memo.has(key)) return memo.get(key);
    const Ro = 18.5, Ri = 15.5, Le = 4.6, Lo = 15, gam = P.bite * PI / 180;
    // the lever in the block's frame (block at angle 0, on the right of the wheel): pin P0, end at the rim E0 (on the rim), rod end O0
    const dP = Le * Math.cos(gam) + Math.sqrt(Ro * Ro - (Le * Math.sin(gam)) ** 2), P0 = [dP, 0];
    const E0 = add(P0, [-Le * Math.cos(gam), Le * Math.sin(gam)]), O0 = [dP + Lo, 0.4];
    const leverAt = (q, d) => add(P0, rot(sub(q, P0), d));                          // a point of the lever turned by d about its pin
    const Eb = d => leverAt(E0, d), Ob = d => leverAt(O0, d);
    // released: the lever turned back (clockwise) until its end stands gap clear of the rim
    let lo = 0, hi = 0.8; for (let i = 0; i < 50; i++) { const md = (lo + hi) / 2; if (len(Eb(-md)) < Ro + P.gap) lo = md; else hi = md; } const dR = (lo + hi) / 2;
    // the hand-lever: pivot H on the post, short arm a, handle Lh; its short arm at psi
    const H = [48.5, 50.5], a = 10.5, Lh = 52, arms = 98 * PI / 180, psiC = (291 - 98) * PI / 180, A = P.swing * PI / 180;
    const Hs = psi => add(H, [a * Math.cos(psi), a * Math.sin(psi)]);
    const Lrod = len(sub(O0, Hs(psiC)));
    const psiAt = t => psiC + A * Math.cos(TAU * t);                                // t in [0, 1/2]: the short arm goes up (rod lifts)
    // the rod's lower end O for block angle b and lever angle d: rot(b) Ob(d); solve b for given d, or d for given b
    const solveB = (psi, d, near) => { const ob = Ob(d), r = len(ob), q = Hs(psi); const c1 = cc([0, 0], r, q, Lrod, 1), c2 = cc([0, 0], r, q, Lrod, -1);
      const b1 = ang(c1) - ang(ob), b2 = ang(c2) - ang(ob); return Math.abs(K.wrap(b1 - near)) < Math.abs(K.wrap(b2 - near)) ? near + K.wrap(b1 - near) : near + K.wrap(b2 - near); };
    const r0 = len(sub(O0, P0));
    const solveD = (psi, b, near) => { const Pw = rot(P0, b), q = Hs(psi), c1 = cc(Pw, r0, q, Lrod, 1), c2 = cc(Pw, r0, q, Lrod, -1), base = ang(sub(O0, P0)) + b;
      const d1 = ang(sub(c1, Pw)) - base, d2 = ang(sub(c2, Pw)) - base; return Math.abs(K.wrap(d1 - near)) < Math.abs(K.wrap(d2 - near)) ? near + K.wrap(d1 - near) : near + K.wrap(d2 - near); };
    // one full stroke, sampled: block angle b, lever angle d, wheel angle w, state
    const N = 720, B = new Float64Array(N + 1), Dd = new Float64Array(N + 1), Wt = new Float64Array(N + 1), St = new Int8Array(N + 1);
    let b = solveB(psiAt(0), -dR, 0), d = -dR, w = 0;
    for (let i = 0; i <= N; i++) { const t = i / N, psi = psiAt(t);
      if (t <= 0.5) { const ds = solveD(psi, b, d); if (ds < 0) { d = ds; St[i] = 1; } else { d = 0; const nb = solveB(psi, 0, b); w += nb - b; b = nb; St[i] = 2; } }   // take up, then drive
      else { const ds = solveD(psi, b, d); if (ds > -dR) { d = ds; St[i] = 3; } else { d = -dR; b = solveB(psi, -dR, b); St[i] = 4; } }                           // let go, then slide back
      B[i] = b; Dd[i] = d; Wt[i] = w; }
    const perr = Math.abs(B[N] - B[0]) + Math.abs(Dd[N] - Dd[0]), adv = Wt[N];
    // the bite: the angle between the lever's arm (pin to end) and the rim's inward normal at the end; the grip holds while tan of it < friction
    const biteAng = Math.abs(K.wrap(ang(sub(E0, P0)) - ang(E0) - PI));
    const D = { Ro, Ri, Le, Lo, P0, E0, O0, Eb, Ob, dR, H, a, Lh, arms, Hs, Lrod, psiAt, N, B, Dd, Wt, St, perr, adv, biteAng, leverAt };
    memo.set(key, D); return D;
  }
  // the ratchet (on the wheel's arbor; Brown has it behind the wheel, here drawn in front so that the pawls can be seen)
  const zr = 22, Rr = 11, hr = 1.4, st = TAU / zr;
  const rR = t => Rr - hr * (mod(t, st) / st);                                    // the faces look clockwise: the wheel may turn only anticlockwise
  S[280] = m => {
    const P = m.params, D = m._D = design(P), { N, B, Dd, Wt, St, Ro, Ri } = D;
    m.baseSpeed = 1 / 2.6;
    const look = (A, t) => { const k = Math.floor(t), f = (t - k) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return A[i] * (1 - u) + A[i + 1] * u; };
    const bAt = t => look(B, t), dAt = t => look(Dd, t), wAt = t => look(Wt, t) + Math.floor(t) * D.adv;
    const stAt = t => St[Math.round(mod(t, 1) * N)];
    // pawls: pivots on the frame (Brown's two pins), tips half a tooth apart
    const pawls = [[20.5, 21.5, 66], [20.5, 15, 66 - 1.5 * 360 / 22]].map(([x, y, deg]) => { const Q = [x, y], T = [(Rr - hr / 2) * Math.cos(deg * PI / 180), (Rr - hr / 2) * Math.sin(deg * PI / 180)];
      return { Q, L: len(sub(T, Q)), f0: ang(sub(T, Q)) }; });
    const inR = (q, w) => len(q) < rR(ang(q) - w);
    const pawlAng = (pw, w) => { const tip = f => add(pw.Q, [pw.L * Math.cos(f), pw.L * Math.sin(f)]);
      // come in from outside (the side where the tip is farther from the wheel's centre) to the first touch
      const s = len(tip(pw.f0 + 0.05)) > len(tip(pw.f0 - 0.05)) ? 1 : -1; let f = pw.f0 + s * 0.3, k = 0; while (!inR(tip(f - s * 0.004), w) && k++ < 200) f -= s * 0.004;
      let lo = f, hi = f - s * 0.004; for (let i = 0; i < 30; i++) { const md = (lo + hi) / 2; if (inR(tip(md), w)) hi = md; else lo = md; } return lo; };
    // ---- parts
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'windlass wheel';
    const ratchetPts = []; for (let k = 0; k < zr; k++) { for (let j = 0; j <= 6; j++) { const t = k * st + st * j / 6 * 0.999; ratchetPts.push([rR(t) * Math.cos(t), rR(t) * Math.sin(t)]); } }
    m.draw(wheel, R => { R.circle(0, 0, Ro, 'iron', 1.2); R.circle(0, 0, Ri, 'iron', 0.9); R.poly(ratchetPts, 'brass', 1); R.circle(0, 0, 6.5, 'brass', 0.8);
      R.circle(0, 0, 2.2, 'steel', 1); R.circle(0, 0, 0.9, 'paper', 0.9); R.line(2.2, 0, 6.5, 0, 1.6); });
    m.script(wheel, t => ({ x: 0, y: 0, a: wAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const blk = m.kin(0, 0, 0, 3); blk.label = 'block';
    const jaw = [[Ri - 1.8, -4.6], [D.P0[0] + 2.2, -4.6], [D.P0[0] + 2.2, -2.2], [D.P0[0] - 2.6, -2.2], [D.P0[0] - 2.6, 2.4], [Ri + 6.2, 5.2], [Ri + 2.2, 5.2], [Ri - 1.8, 2.8]];
    m.draw(blk, R => { R.poly(jaw, 'iron', 1.1); const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); g.arc(0, 0, Ri - 1.2, -0.27, 0.2); g.stroke(); g.restore(); });
    m.script(blk, t => ({ x: 0, y: 0, a: bAt(t) }));
    const lev = m.kin(0, 0, 0, 4); lev.label = 'short lever';
    m.draw(lev, R => { const { P0, E0, O0 } = D, g = R.g; g.save(); g.translate(P0[0], P0[1]);
      R.poly([sub(E0, P0), [0, 1.5], [O0[0] - P0[0], O0[1] + 1.3], [O0[0] - P0[0] + 1.3, O0[1]], [O0[0] - P0[0], O0[1] - 1.3], [0, -1.5], [E0[0] - P0[0] + 0.2, E0[1] - 0.9]], 'steel', 1.05);
      g.restore(); R.circle(P0[0], P0[1], 0.8, 'paper', 1); R.circle(O0[0], O0[1], 0.7, 'paper', 1); });
    m.script(lev, t => { const b = bAt(t), d = dAt(t), org = add(rot(D.P0, b), rot([-D.P0[0], -D.P0[1]], b + d)); return { x: org[0], y: org[1], a: b + d }; });
    // ---- frame, hand-lever, rod, pawls
    m.drawUnder(R => { const H = D.H;
      R.rect(3, -26, 12, 51.5, 'wood', 1); R.rect(18, -26, 17, 52, 'wood', 1); R.poly([[3, 25.5], [41.5, 54.5], [41.5, 58.5], [3, 29.5]], 'wood', 1);
      R.rect(41.5, -26, 8, 84.5, 'wood', 1.1); R.circle(H[0], H[1], 1.1, 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), psi = D.psiAt(mod(t, 1)), H = D.H, hs = D.Hs(psi), o = rot(D.Ob(dAt(t)), bAt(t)), w = wAt(t);
      for (const pw of pawls) { const f = pawlAng(pw, w), T = add(pw.Q, [pw.L * Math.cos(f), pw.L * Math.sin(f)]); const g = R.g; g.save(); g.translate(pw.Q[0], pw.Q[1]); g.rotate(f); R.link(pw.L, 1.5, 'steel', [0], null, []); g.restore(); R.pinAt(pw.Q[0], pw.Q[1]); void T; }
      R.line(o[0], o[1], hs[0], hs[1], 1.9);
      const hd = [H[0] + D.Lh * Math.cos(psi + D.arms), H[1] + D.Lh * Math.sin(psi + D.arms)], g = R.g;
      R.line(hs[0], hs[1], H[0], H[1], 2.6); R.line(H[0], H[1], hd[0], hd[1], 2.2); g.save(); g.translate(hd[0], hd[1]); g.rotate(psi + D.arms); R.poly([[-1, -0.9], [7, -1.4], [8.4, 0], [7, 1.4], [-1, 0.9]], 'wood', 1); g.restore();
      R.circle(H[0], H[1], 2.4, 'iron', 1.1); R.circle(H[0], H[1], 1, 'paper', 1); R.circle(hs[0], hs[1], 0.8, 'paper', 1); R.circle(o[0], o[1], 0.7, 'paper', 1);
      const s = stAt(t); R.text(s === 2 ? 'gripped: block and wheel go round together' : s === 1 ? 'the lever turns in the block and grips the rim' : s === 3 ? 'the lever lets the rim go' : 'released: the block slides back, the pawls hold the wheel', 22, -30, { size: 10.5 });
      if (s === 2) R.arrowArc(0, 0, Ro + 2, -0.5, 0.5); });
    // ---- what must hold
    const Ew = t => rot(D.Eb(dAt(t)), bAt(t));
    m.touch('gripping: the lever’s end bears on the rim’s outer surface; let go: it stands clear of it (never inside)', mm => { const t = mm.phase(), r = len(Ew(t)) - Ro; return stAt(t) === 2 ? r : Math.min(0, r); }, 1e-6);
    m.touch('the rod keeps its length', mm => { const t = mm.phase(), o = rot(D.Ob(dAt(t)), bAt(t)), hs = D.Hs(D.psiAt(mod(t, 1))); return len(sub(o, hs)) - D.Lrod; }, 0.01);
    m.touch('the stroke repeats: block and lever back where they began after each stroke', () => D.perr, 1e-6);
    m.rel('while gripped the wheel goes round with the block (anticlockwise)', mm => bAt(mm.phase()), wheel, 1, 0.01, mm => stAt(mm.phase()) === 2);
    m.touch('while the block slides back the wheel stands (held by the pawls)', mm => { const t = mm.phase(); const t0 = t - 1 / N; return stAt(t) === 2 || stAt(t0) === 2 ? 0 : wAt(t) - wAt(t0); }, 1e-9);
    m.touch('the pawls’ points rest on the ratchet', mm => { const w = wAt(mm.phase()); let e = 0; for (const pw of pawls) { const f = pawlAng(pw, w), T = add(pw.Q, [pw.L * Math.cos(f), pw.L * Math.sin(f)]); const r = len(T), th = ang(T) - w, fa = mod(th + st / 2, st) - st / 2; e = Math.max(e, Math.min(Math.abs(r - rR(th)), r > Rr - hr && r < Rr ? r * Math.abs(fa) : 1e9)); } return e; }, 0.02);
    m.touch('the lever’s arm points into the rim, at a small angle to its normal (a wedge, not a prop falling away)', () => Math.max(0, D.biteAng - PI / 4), 1e-9);
    m.measure('Wheel per stroke', () => (D.adv * 180 / PI).toFixed(1) + '°');
    m.analysis = {
      input: { label: 'Hand-lever', unit: '°', fn: mm => D.psiAt(mod(mm.phase(), 1)) * 180 / PI, effort: { force: 200, radius: D.Lh, label: 'Hand on the lever' } },
      outputs: [{ label: 'Wheel (anticlockwise)', unit: '°', fn: mm => wAt(mm.phase()) * 180 / PI }, { force: false /* no force block: the block only carries the grip round with the wheel */, label: 'Block', unit: '°', fn: mm => bAt(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell'], cycle: 1,
      extra: [{ label: 'Bite angle of the lever', unit: '°', reduce: 'value', fn: () => D.biteAng * 180 / PI, warn: v => Math.tan(v * PI / 180) > 0.3 ? 'With the lever’s end so far above its pin the grip slips unless the friction coefficient is above ' + Math.tan(v * PI / 180).toFixed(2) + ' (iron on iron, dry, is about 0.2).' : null }],
      notes: ['The grip is a wedge: it holds without slipping while the tangent of the bite angle (between the lever’s arm and the rim’s normal at its end) is less than the coefficient of friction, so here friction of at least ' + Math.tan(D.biteAng).toFixed(2) + ' is needed (iron on iron, dry, gives about 0.2). The lost motion at the start of each stroke is the lever turning in the block to take up the clearance.']
    };
    m.setView(-22, -34, 86, 62);
  };
  S[280].params = [
    { key: 'swing', label: 'Swing of the hand-lever (each way)', min: 12, max: 24, step: 0.5, value: 19, unit: '°' },
    { key: 'bite', label: 'Lever’s end above the line of its pin', min: 3, max: 20, step: 0.5, value: 9, unit: '°' },
    { key: 'gap', label: 'Clearance when let go', min: 0.05, max: 0.5, step: 0.05, value: 0.2, unit: 'mm' }
  ];
  S[280].feasible = p => { const D = design(p); return D.adv < 0.01 ? 'The rod’s whole travel is taken up by the clearance: the grip never closes and the wheel is not turned.' : null; };
  S[280].note = 'Brown does not say which way the lever must lean to grip. Here its end lies a little above the line from its pin, so that lifting the rod wedges it against the rim (the wheel turns anticlockwise) and lowering it lets go; the ratchet, behind the wheel in his figure, is drawn in front of it so that its two pawls can be seen.';
})();
