/* No. 419: self-rocking cradle: the wheel A, turning, rocks the larger wheel B through a rod; bands C and D from B to the cradle's posts rock the cradle on its rocker E. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the cradle's rocker E on the floor, its two posts, and between them the wheel B with A below it, a rod from
     A's crank pin to a pin on B; the bands C and D from the tops of the posts to B. A and B are taken to stand on a fixed frame
     (drawn behind) - were they on the cradle, the bands could not move it. A turns steadily; A, the rod and B make a crank and
     rocker, so B swings to and fro. Band C, from the left post, is wound on B when B turns clockwise and D is let off, and the
     other way about: the cradle rolls on E to follow. The cradle's tilt is found from the bands: each band's length (straight
     run to its post plus what lies on B) is fixed; the two bands give almost the same tilt, the small difference being the slack. */
  S[419] = m => {
    const { a, b, Rk } = m.params, OA = [0, -9], OB = [0, 14], rB = 12, rA = 6.5, l = 24.5, yF = -26, W = 30, H = 22;
    const fb = t => K.fourBar(OA, OB, a, l, b, t, -1);
    let pMin = 1e9, pMax = -1e9; for (let i = 0; i < 360; i++) { const v = fb(i / 360 * TAU).psi; pMin = Math.min(pMin, v); pMax = Math.max(pMax, v); }
    const pMid = (pMin + pMax) / 2, beta = t => fb(t).psi - pMid;            // B's turn from mid-swing
    const aC = -0.7, aD = PI + 0.7;                              // where the bands are made fast on B (at mid-swing)
    const ang = (p, c) => Math.atan2(p[1] - c[1], p[0] - c[0]);
    const pose = e => { const c = [-Rk * e, yF + Rk]; return p => [c[0] + p[0] * Math.cos(e) - (p[1] - Rk) * Math.sin(e), c[1] + p[0] * Math.sin(e) + (p[1] - Rk) * Math.cos(e)]; };
    const postL = [-W, H + 26], postR = [W, H + 26];                          // tops of the posts (cradle frame: bottom of the rocker at the origin)
    const lenC = (e, be) => { const P = pose(e)(postL), [, T] = K.tangentLine(P, 0, OB, -rB); return Math.hypot(T[0] - P[0], T[1] - P[1]) + rB * K.mod(ang(T, OB) - (aC + be), TAU); };
    const lenD = (e, be) => { const P = pose(e)(postR), [, T] = K.tangentLine(P, 0, OB, rB); return Math.hypot(T[0] - P[0], T[1] - P[1]) + rB * K.mod((aD + be) - ang(T, OB), TAU); };
    const LC = lenC(0, 0), LD = lenD(0, 0);
    const solve = (f, L, be) => { let lo = -0.6, hi = 0.6; const s = Math.sign(f(hi, be) - f(lo, be)); for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if ((f(mid, be) - L) * s > 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const memo = { t: NaN };
    const eps = t => { if (memo.t === t) return memo.v; const be = beta(t), e1 = solve(lenC, LC, be), e2 = solve(lenD, LD, be), lo = Math.min(e1, e2), hi = Math.max(e1, e2);
      memo.t = t; memo.v = Math.max(lo, Math.min(hi, 0)); memo.d = hi - lo; return memo.v; };
    m.baseSpeed = 1.0;
    const wA = m.kin(OA[0], OA[1], 0, 2); wA.label = 'wheel A';
    m.draw(wA, R => { R.circle(0, 0, rA, 'iron', 1.1); R.circle(0, 0, rA - 1.2, null, 0.5); R.arm(a, 2.6, 'steel'); R.circle(a, 0, 1.2, 'steel', 1); });
    m.script(wA, t => ({ x: OA[0], y: OA[1], a: t }));
    const wB = m.kin(OB[0], OB[1], 0, 1); wB.label = 'wheel B';
    m.draw(wB, R => { R.circle(0, 0, rB, 'brass', 1.2); R.circle(0, 0, rB - 1.3, null, 0.5); R.circle(0, 0, 1.6, 'paper', 1); });
    m.script(wB, t => ({ x: OB[0], y: OB[1], a: beta(t) }));
    m.addPin(wA, m.ground, OA[0], OA[1]); m.addPin(wB, m.ground, OB[0], OB[1]);
    const rod = m.kin(0, 0, 0, 3); rod.label = 'rod';
    m.draw(rod, R => R.link(l, 2.4, 'steel', [0, l], null, []));
    m.script(rod, t => { const q = fb(t); return { x: q.B[0], y: q.B[1], a: Math.atan2(q.C[1] - q.B[1], q.C[0] - q.B[0]) }; });
    const cr = m.kin(0, 0, 0, 0); cr.label = 'cradle';
    const rock = K.arcPts(0, Rk, Rk, -PI / 2 - (W + 6) / Rk, -PI / 2 + (W + 6) / Rk, 30), rockIn = K.arcPts(0, Rk, Rk - 3, -PI / 2 + (W + 6) / Rk, -PI / 2 - (W + 6) / Rk, 30);
    m.draw(cr, R => { R.poly(rock.concat(rockIn), 'wood', 1.2); for (const s of [-1, 1]) { const x0 = s * W, yb = Rk - Math.sqrt(Rk * Rk - x0 * x0) + 2; R.rect(x0 - 1.2, yb, 2.4, H + 26 - yb, 'wood', 1.1); R.rect(x0 - 1.8, H + 25, 3.6, 2, 'wood', 1); } });
    m.script(cr, t => { const e = eps(t); return { x: -Rk * e + Rk * Math.sin(e), y: yF + Rk - Rk * Math.cos(e), a: e }; });
    m.drawUnder(R => { R.ground(-W - 14, yF, W + 14, yF); R.poly([[-3, OA[1]], [3, OA[1]], [6, yF], [-6, yF]], 'iron', 0.8); R.rect(-1, OA[1], 2, OB[1] - OA[1], 'iron', 0.8); });
    m.drawOver(R => { const t = m.phase(), e = eps(t), be = beta(t), P1 = pose(e)(postL), P2 = pose(e)(postR);
      const [, T1] = K.tangentLine(P1, 0, OB, -rB), [, T2] = K.tangentLine(P2, 0, OB, rB);
      const arc1 = K.arcPts(OB[0], OB[1], rB + 0.4, ang(T1, OB), ang(T1, OB) - K.mod(ang(T1, OB) - (aC + be), TAU), 12), arc2 = K.arcPts(OB[0], OB[1], rB + 0.9, ang(T2, OB), ang(T2, OB) + K.mod(aD + be - ang(T2, OB), TAU), 12);
      R.polyline([P1].concat(arc1), 'ink', 1.4); R.polyline([P2].concat(arc2), 'ink', 1.4);
      R.text('C', P1[0] + 3, P1[1] + 3, { size: 11 }); R.text('D', P2[0] - 3, P2[1] + 3, { size: 11 }); R.text('A', OA[0] + 8, OA[1] - 4, { size: 11 }); R.text('B', OB[0] - 6, OB[1] + 2, { size: 11 }); R.text('E', W * 0.55, yF + 6, { size: 11 });
      R.arrowArc(OA[0], OA[1], rA + 2.5, -0.4, 0.5); });
    // ---- what must hold
    m.touch('neither band is stretched, and one is always taut', mm => { const t = mm.phase(), e = eps(t), be = beta(t); return Math.max(0, lenC(e, be) - LC, lenD(e, be) - LD) + Math.max(0, Math.min(LC - lenC(e, be), LD - lenD(e, be))); }, 1e-6);
    m.touch('the slack band is never more than 0.4 mm slack', mm => { const t = mm.phase(), e = eps(t), be = beta(t); return Math.max(LC - lenC(e, be), LD - lenD(e, be)); }, 0.4);
    m.touch('the rod keeps its length (A’s crank pin to B’s pin)', mm => { const q = fb(mm.phase()); return Math.hypot(q.C[0] - q.B[0], q.C[1] - q.B[1]) - l; }, 1e-9);
    m.rel('the cradle rolls on its rocker without slipping (the rocker’s centre moves Rk × tilt)', cr, () => cr.body.getPosition().x - Rk * Math.sin(cr.body.getAngle()), -Rk, 1e-6, mm => eps(mm.phase() + 0.01) > eps(mm.phase() - 0.01) + 1e-6);
    let eLo = 0, eHi = 0; for (let i = 0; i < 120; i++) { const e = eps(i / 120 * TAU); eLo = Math.min(eLo, e); eHi = Math.max(eHi, e); }
    m.measure('Cradle rocks', () => (-eLo * 180 / PI).toFixed(1) + '° one way, ' + (eHi * 180 / PI).toFixed(1) + '° the other');
    m.setView(-W - 14, yF - 4, W + 14, H + 34);
    m.analysis = {
      input: { label: 'Wheel A', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Cradle’s tilt', unit: '°', fn: mm => eps(mm.phase()) * 180 / PI }, { label: 'Wheel B', force: false /* an intermediate part: the load is the cradle */, unit: '°', fn: mm => beta(mm.phase()) * 180 / PI }],
      keys: ['travel', 'quickReturn'],
      notes: ['One rock of the cradle each turn of A. The swing of B (set by A’s crank and B’s pin radius) is passed to the posts by the bands; a larger rocker radius gives the same swing of the posts with less tilt.']
    };
  };
  S[419].params = [
    { key: 'a', label: 'Crank radius on A', min: 2.5, max: 6, step: 0.25, value: 4.5, unit: 'mm' },
    { key: 'b', label: 'Pin radius on B', min: 7, max: 11, step: 0.5, value: 9, unit: 'mm' },
    { key: 'Rk', label: 'Rocker E, radius', min: 40, max: 120, step: 5, value: 70, unit: 'mm' }
  ];
  S[419].feasible = p => { const d = 23; return p.a + d > 24.5 + p.b || p.a + 24.5 > d + p.b ? 'A cannot turn right round: not a crank and rocker.' : null; };
  S[419].note = 'A and B are taken to stand on a fixed frame behind the cradle (Brown draws them within its outline); the bands must pull on the cradle from something that does not rock with it.';
})();
