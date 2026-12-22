/* No. 122: two spur-gears in mesh, each with a crank-wrist, rods to the ends of an upright link whose middle drives a horizontal bar. Parametric (Tune panel): teeth on each gear, the two wrist radii. */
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
    const P0 = m.params, z1 = P0.z1 ?? o.z1 ?? 30, z2 = P0.z2 ?? o.z2 ?? 24, mod = 2, R1 = mod * z1 / 2, R2 = mod * z2 / 2, ang = o.ang ?? -78 * PI / 180;
    const O1 = [0, 0], O2 = [(R1 + R2) * Math.cos(ang), (R1 + R2) * Math.sin(ang)];
    const r1 = P0.r1 ?? o.r1 ?? 18, r2 = P0.r2 ?? o.r2 ?? 14, w1 = o.w1 ?? 1.7, w2 = o.w2 ?? 1.7; // wrist radii and their angles on the gears
    const h = o.h ?? 30.5, xb = o.xb ?? 56, l1 = o.l1 ?? 58, l2 = lowerRod(o.l2 ?? 50, O2, xb, h); // rod lengths, half the upright link, the bar's mean place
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
    // the bar runs in a guide just beyond the link's furthest reach, and is long enough never to leave it
    const gcd = (a, b) => b ? gcd(b, a % b) : a, turns = z2 / gcd(z1, z2); // turns of the upper gear before the pattern repeats
    let xLo = 1e9, xHi = -1e9; for (let i = 0; i < 60 * turns; i++) { const x = pose(i / 60 * TAU).x; if (x < xLo) xLo = x; if (x > xHi) xHi = x; }
    const gx = xHi + 6, Lbar = gx + 18 - xLo;
    const rod1 = kbar(m, l1, 3, 'steel'), rod2 = kbar(m, l2, 3, 'steel');
    m.script(rod1, t => { const P = pose(t); return between(P.A, P.E[0]); });
    m.script(rod2, t => { const P = pose(t); return between(P.B, P.E[1]); });
    const link = kbar(m, 2 * h, 3.4, 'iron', 4); link.label = 'upright link';
    m.script(link, t => { const P = pose(t); return between(P.E[0], P.E[1]); });
    const bar = m.kin(0, 0, 0, 5); bar.label = 'horizontal bar';
    m.draw(bar, R => { R.rect(0, -1.8, Lbar, 3.6, 'steel', 1.1); R.circle(0, 0, 3, 'steel', 1.1); });
    m.script(bar, t => ({ x: pose(t).x, y: 0, a: 0 }));
    m.draw(g1, R => R.circle(r1 * Math.cos(w1), r1 * Math.sin(w1), 2.6, 'steel', 1));
    m.draw(g2, R => R.circle(r2 * Math.cos(w2), r2 * Math.sin(w2), 2.6, 'steel', 1));
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(gx, s * 2.4, gx + 16, s * 2.4, -s); });
    m.touch('the bar never leaves its guide', mm => Math.max(0, gx + 16 - (pose(mm.phase()).x + Lbar)), 0.05);
    m.drawOver(R => { const P = pose(m.phase()); for (const q of [P.A, P.B, P.E[0], P.E[1], [P.x, 0]]) R.circle(q[0], q[1], R.lw(3.4), 'paper', 1); });
    m.rel('the gears turn opposite ways, as z1 : z2', g1, g2, -z1 / z2, 0.01);
    m.touch('upper rod keeps its length', mm => { const t = mm.phase(), a = wp(g1, r1 * Math.cos(w1), r1 * Math.sin(w1)), e = wp(link); return Math.hypot(e[0] - a[0], e[1] - a[1]) - l1; }, 0.02);
    m.touch('lower rod keeps its length', mm => { const a = wp(g2, r2 * Math.cos(w2), r2 * Math.sin(w2)), e = wp(link, 2 * h, 0); return Math.hypot(e[0] - a[0], e[1] - a[1]) - l2; }, 0.02);
    m.touch('the bar is jointed to the middle of the link', mm => { const c = wp(link, h, 0), b = wp(bar); return Math.hypot(c[0] - b[0], c[1] - b[1]); }, 0.02);
    const span = {}; m.measure('Bar traverse in this turn of the upper gear', mm => { const k = Math.floor(mm.phase() / TAU);
      if (!(k in span)) { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 90; i++) { const x = pose((k + i / 90) * TAU).x; lo = Math.min(lo, x); hi = Math.max(hi, x); } span[k] = (hi - lo).toFixed(1) + ' mm'; } return span[k]; });
    m.setView(Math.min(-36, -R1 - 4, O2[0] - R2 - 4), Math.min(-84, O2[1] - R2 - 4), xHi + Lbar + 4, Math.max(40, R1 + 4));
    m.analysis = {
      input: { label: 'Upper gear', unit: '°', fn: () => g1.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Horizontal bar', unit: 'mm', fn: () => bar.body.getPosition().x - xb }, { label: 'Lower gear', unit: '°', fn: () => g2.body.getAngle() * 180 / PI, force: false /* no force block: the lower gear is in the train, carrying the drive to its wrist; the load is on the bar */ }],
      keys: ['travel', 'ratio', 'accel'],
      cycle: turns * TAU, samples: 120 * turns,
      extra: [{ label: 'Turns of the upper gear before the motion repeats', unit: '', reduce: 'value', fn: () => turns, digits: 0 }],
      notes: ['The curves run over the whole pattern: ' + turns + ' turn' + (turns > 1 ? 's' : '') + ' of the upper gear, after which both wrists are back where they began.']
    };
  };
  S[122] = gearedWrists();
  // the lower rod: Brown's 50, lengthened or shortened by as much as other gears move the lower shaft from the link's lower end
  function lowerRod(l2, O2, xb, h) { const ang = -78 * PI / 180, O20 = [54 * Math.cos(ang), 54 * Math.sin(ang)]; return l2 + Math.hypot(O2[0] - xb, O2[1] + h) - Math.hypot(O20[0] - xb, O20[1] + h); }
  // can the rods reach the link all through the pattern? (the same solution as the build's, sampled)
  function reaches(p) {
    const ang = -78 * PI / 180, R1 = p.z1, R2 = p.z2, O2 = [(R1 + R2) * Math.cos(ang), (R1 + R2) * Math.sin(ang)], h = 30.5, xb = 56, l1 = 58, l2 = lowerRod(50, O2, xb, h);
    const gcd = (a, b) => b ? gcd(b, a % b) : a, turns = p.z2 / gcd(p.z1, p.z2);
    for (let i = 0; i < 90 * turns; i++) { const t = i / 90 * TAU, t2 = meshA(ang, t, p.z1, p.z2), A = [p.r1 * Math.cos(t + 1.7), p.r1 * Math.sin(t + 1.7)], B = [O2[0] + p.r2 * Math.cos(t2 + 1.7), O2[1] + p.r2 * Math.sin(t2 + 1.7)];
      const f = ([x, b]) => [Math.hypot(x - h * Math.sin(b) - A[0], h * Math.cos(b) - A[1]) - l1, Math.hypot(x + h * Math.sin(b) - B[0], -h * Math.cos(b) - B[1]) - l2];
      const s = newton2(f, [xb, 0]), F = f(s); if (!(Math.abs(F[0]) + Math.abs(F[1]) < 0.01) || Math.abs(s[1]) > 1.2) return false; }
    return true;
  }
  S[122].params = [
    { key: 'z1', label: 'Teeth on the upper gear', min: 20, max: 36, step: 1, value: 30, unit: '' },
    { key: 'z2', label: 'Teeth on the lower gear', min: 17, max: 28, step: 1, value: 24, unit: '' },
    { key: 'r1', label: 'Wrist radius on the upper gear', min: 4, max: 24, step: 0.5, value: 18, unit: 'mm' },
    { key: 'r2', label: 'Wrist radius on the lower gear', min: 4, max: 18, step: 0.5, value: 14, unit: 'mm' }
  ];
  S[122].feasible = p => {
    if (p.r1 > p.z1 - 3) return 'The upper wrist must sit on the gear’s face, inside its teeth.';
    if (p.r2 > p.z2 - 3) return 'The lower wrist must sit on the gear’s face, inside its teeth.';
    if (!reaches(p)) return 'The rods can’t follow the wrists all the way round: at some point a rod and its wrist fall into line and the link would be thrown over. Use smaller wrist radii.';
    return null;
  };
})();
