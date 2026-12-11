/* No. 122: two spur-gears in mesh, each with a crank-wrist, rods to the ends of an upright link whose middle drives a horizontal bar. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // angle of gear 2 (z2) meshing with gear 1 (z1, at angle th1) along direction ang from 1 to 2: teeth interleave (mech.js mesh())
  const meshA = (ang, th1, z1, z2) => ang + PI - (PI - z1 * (ang - th1)) / z2;
  const kbar = (m, L, w, fill, z = 3) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  // 2D Newton from a fixed starting guess each frame (so the pose is a function of the phase alone)
  const newton2 = (f, x0) => { let x = x0.slice(); for (let it = 0; it < 30; it++) { const F = f(x), e = 1e-6, J = [0, 1].map(j => { const xx = x.slice(); xx[j] += e; const G = f(xx); return [(G[0] - F[0]) / e, (G[1] - F[1]) / e]; });
    const a = J[0][0], b = J[1][0], c = J[0][1], d = J[1][1], det = a * d - b * c; x = [x[0] - (d * F[0] - b * F[1]) / det, x[1] - (-c * F[0] + a * F[1]) / det]; if (Math.abs(F[0]) + Math.abs(F[1]) < 1e-10) break; } return x; };

  /* Brown's figure: the larger gear above, the smaller below and a little to the right; a rod from each crank-wrist runs right to one end
     of an upright link, and the horizontal bar is jointed to the middle of that link and slides in a guide. The gears have different
     numbers of teeth, so the two wrists keep changing their relation and the bar's traverse changes from stroke to stroke.
     Parameters: teeth z1, z2 (module 2), wrist radii r1, r2. */
  const gearedWrists = (o = {}) => m => {
    const z1 = o.z1 ?? 30, z2 = o.z2 ?? 24, mod = 2, R1 = mod * z1 / 2, R2 = mod * z2 / 2, ang = o.ang ?? -78 * PI / 180;
    const O1 = [0, 0], O2 = [(R1 + R2) * Math.cos(ang), (R1 + R2) * Math.sin(ang)];
    const r1 = o.r1 ?? 18, r2 = o.r2 ?? 14, w1 = o.w1 ?? 1.7, w2 = o.w2 ?? 1.7; // wrist radii and their angles on the gears
    const l1 = o.l1 ?? 58, l2 = o.l2 ?? 50, h = o.h ?? 30.5, xb = o.xb ?? 56; // rod lengths, half the upright link, the bar's mean place
    m.baseSpeed = 0.9;
    const g1 = m.gear({ x: O1[0], y: O1[1], z: z1, m: mod, fill: 'brass', kin: true, web: 'solid' }); g1.label = 'upper gear';
    const g2 = m.gear({ x: O2[0], y: O2[1], z: z2, m: mod, fill: 'brass', kin: true, web: 'solid' }); g2.label = 'lower gear';
    m.addPin(g1, m.ground, O1[0], O1[1]); m.addPin(g2, m.ground, O2[0], O2[1]);
    const th1 = t => t, th2 = t => meshA(ang, th1(t), z1, z2);
    m.script(g1, t => ({ x: O1[0], y: O1[1], a: th1(t) })); m.script(g2, t => ({ x: O2[0], y: O2[1], a: th2(t) }));
    const W1 = t => [O1[0] + r1 * Math.cos(th1(t) + w1), O1[1] + r1 * Math.sin(th1(t) + w1)];
    const W2 = t => [O2[0] + r2 * Math.cos(th2(t) + w2), O2[1] + r2 * Math.sin(th2(t) + w2)];
    // the upright link: middle at (x, 0) on the bar's line, tilted by b from the vertical
    const ends = (x, b) => [[x - h * Math.sin(b), h * Math.cos(b)], [x + h * Math.sin(b), -h * Math.cos(b)]];
    const pose = t => { const A = W1(t), B = W2(t); const [x, b] = newton2(([x, b]) => { const [T, D] = ends(x, b); return [Math.hypot(T[0] - A[0], T[1] - A[1]) - l1, Math.hypot(D[0] - B[0], D[1] - B[1]) - l2]; }, [xb, 0]); return { x, b, A, B, E: ends(x, b) }; };
    const rod1 = kbar(m, l1, 3, 'steel'), rod2 = kbar(m, l2, 3, 'steel');
    m.script(rod1, t => { const P = pose(t); return between(P.A, P.E[0]); });
    m.script(rod2, t => { const P = pose(t); return between(P.B, P.E[1]); });
    const link = kbar(m, 2 * h, 3.4, 'iron', 4); link.label = 'upright link';
    m.script(link, t => { const P = pose(t); return between(P.E[0], P.E[1]); });
    const bar = m.kin(0, 0, 0, 5); bar.label = 'horizontal bar';
    m.draw(bar, R => { R.rect(0, -1.8, 40, 3.6, 'steel', 1.1); R.circle(0, 0, 3, 'steel', 1.1); });
    m.script(bar, t => ({ x: pose(t).x, y: 0, a: 0 }));
    m.draw(g1, R => R.circle(r1 * Math.cos(w1), r1 * Math.sin(w1), 2.6, 'steel', 1));
    m.draw(g2, R => R.circle(r2 * Math.cos(w2), r2 * Math.sin(w2), 2.6, 'steel', 1));
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(xb + 26, s * 2.4, xb + 44, s * 2.4, s); });
    m.drawOver(R => { const P = pose(m.phase()); for (const q of [P.A, P.B, P.E[0], P.E[1], [P.x, 0]]) R.circle(q[0], q[1], R.lw(3.4), 'paper', 1); });
    m.rel('the gears turn opposite ways, as z1 : z2', g1, g2, -z1 / z2, 0.01);
    m.touch('upper rod keeps its length', mm => { const t = mm.phase(), a = wp(g1, r1 * Math.cos(w1), r1 * Math.sin(w1)), e = wp(link); return Math.hypot(e[0] - a[0], e[1] - a[1]) - l1; }, 0.02);
    m.touch('lower rod keeps its length', mm => { const a = wp(g2, r2 * Math.cos(w2), r2 * Math.sin(w2)), e = wp(link, 2 * h, 0); return Math.hypot(e[0] - a[0], e[1] - a[1]) - l2; }, 0.02);
    m.touch('the bar is jointed to the middle of the link', mm => { const c = wp(link, h, 0), b = wp(bar); return Math.hypot(c[0] - b[0], c[1] - b[1]); }, 0.02);
    const span = {}; m.measure('Bar traverse in this turn of the upper gear', mm => { const k = Math.floor(mm.phase() / TAU);
      if (!(k in span)) { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 90; i++) { const x = pose((k + i / 90) * TAU).x; lo = Math.min(lo, x); hi = Math.max(hi, x); } span[k] = (hi - lo).toFixed(1); } return span[k]; });
    m.setView(-36, -84, 112, 40);
  };
  S[122] = gearedWrists();
})();
