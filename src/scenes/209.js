/* No. 209: rolling contact of two equal ellipses turning on their foci, toothed over the half of the turn where plain rolling would fail. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: two equal ellipses, each turning on a pin at one focus, the pins twice the semi-major axis apart; at the moment shown
     the far end of the left one touches the near end of the right one. Two equal ellipses so placed roll on each other exactly: the
     radius of one at the contact plus the radius of the other is always 2a, and the second ellipse is the mirror image of the first in
     the common tangent (its turning focus is the image of the first one's other focus, its other focus the image of the first one's pin).
     That reflection gives the follower's angle in closed form. Brown: "the teeth are for making the motion continuous, or it would cease
     at the point of contact shown"; so the half of each ellipse that rolls after that point is toothed (teeth spaced along the curve,
     those of the second laid off from the points that meet the spaces of the first), and the rest is plain. Brown's forked catch, which
     guides the first teeth into contact, is left out: its shape is not clear enough in the figure to be cut so that it never strikes.
     The left ellipse turns at constant speed (clockwise). */
  const ellipses = (o = {}) => m => {
    const a = o.a ?? 14, e = o.e ?? 0.72, b = a * Math.sqrt(1 - e * e), c = a * e, F1 = [0, 0], F2 = [2 * a, 0], nT = o.teeth ?? 22;
    m.baseSpeed = o.speed ?? 0.7;
    const rad = f => a * (1 - e * e) / (1 + e * Math.cos(f)); // from the pin focus, angle from the near vertex (+x, local)
    const rot = (q, t) => [q[0] * Math.cos(t) - q[1] * Math.sin(t), q[0] * Math.sin(t) + q[1] * Math.cos(t)];
    const th1 = ph => PI - ph; // Brown's moment at phase 0: the far vertex (local -x) toward the right pin
    const pose = ph => { const t1 = th1(ph), f1 = -t1, r1 = rad(f1), P = [F1[0] + r1, F1[1]], Fo = rot([-2 * c, 0], t1); // other focus of the left ellipse
      const u1 = [(P[0] - F1[0]) / r1, (P[1] - F1[1]) / r1], d2 = Math.hypot(P[0] - Fo[0], P[1] - Fo[1]), u2 = [(P[0] - Fo[0]) / d2, (P[1] - Fo[1]) / d2];
      const nx = u1[0] + u2[0], ny = u1[1] + u2[1], nl = Math.hypot(nx, ny), n = [nx / nl, ny / nl]; // outward normal at P
      const refl = Q => { const d = (Q[0] - P[0]) * n[0] + (Q[1] - P[1]) * n[1]; return [Q[0] - 2 * d * n[0], Q[1] - 2 * d * n[1]]; };
      const G2 = refl(F1); // the right ellipse's other focus
      return { t1, t2: Math.atan2(G2[1] - F2[1], G2[0] - F2[0]) - PI, P, r1, r2: 2 * a - r1 }; };
    let memo = null; const Q = ph => { if (!memo || memo.ph !== ph) memo = { ph, v: pose(ph) }; return memo.v; };
    // the curve by arc length (local, pin focus at origin): centre-parameter table
    const NN = 4000, pts = [], sArr = [0], nrm = [];
    for (let i = 0; i <= NN; i++) { const t = i / NN * TAU; pts.push([-c + a * Math.cos(t), b * Math.sin(t)]); const nn = [b * Math.cos(t), a * Math.sin(t)], l = Math.hypot(nn[0], nn[1]); nrm.push([nn[0] / l, nn[1] / l]); if (i) sArr.push(sArr[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
    const Ltot = sArr[NN], sOfT = t => { const f = mod(t, TAU) / TAU * NN, i = Math.min(NN - 1, Math.floor(f)); return sArr[i] + (sArr[i + 1] - sArr[i]) * (f - i); };
    const tOf = q => Math.atan2(q[1] / b, (q[0] + c) / a);
    // which arcs meet: left ellipse toothed on the half that rolls after the moment shown (contact local angle from -pi to 0, i.e. t in (pi, 2 pi))
    const p = (Ltot / 2) / nT, mo = p / PI * 0.8;
    // contact arc on each, sampled through the toothed half: s2 as a function of s1 (equal arcs roll off: linear)
    const s1At = ph => sOfT(tOf(rot(Q(ph).P, -Q(ph).t1))), s2At = ph => { const v = Q(ph), l = rot([v.P[0] - F2[0], v.P[1] - F2[1]], -v.t2); return sOfT(tOf(l)); };
    const sA = s1At(0.001), sB = s2At(0.001), sg = Math.sign(K.wrap((s2At(0.2) - sB) / Ltot * TAU)) || -1;
    const map12 = s1 => sB + sg * (s1 - sA);
    // the outlines with teeth: left ellipse teeth centred at sA + (j + 1/2) p, j = 0..nT-1; right one's spaces there
    const toothH = (s, s0, n0) => { const u = (s - s0) / p; if (u < -0.02 || u > n0 + 0.02) return null; const uu = mod(u, 1) - 0.5, au = Math.abs(uu) * 4;
      return au < 0.62 ? mo : au < 1 ? mo * (1 - au) / 0.38 : au < 1.22 ? -1.25 * mo * (au - 1) / 0.22 : -1.25 * mo; };
    const outline = (fn) => { const o2 = []; for (let i = 0; i < NN; i += 2) { const h = fn(sArr[i]) ?? 0; o2.push([pts[i][0] + h * nrm[i][0], pts[i][1] + h * nrm[i][1]]); } return o2; };
    const out1 = outline(s => toothH(mod(s - sA, Ltot), 0, nT));
    const out2 = outline(s => { const s1 = sA + sg * (s - sB); const h = toothH(mod(s1 - sA, Ltot), 0, nT); return h == null ? null : -h; });
    const e1 = m.kin(F1[0], F1[1], 0, 1); e1.label = 'left ellipse';
    m.draw(e1, R => { R.poly(out1, 'brass', 1.1); R.circle(0, 0, 1.9, 'brass', 1); R.circle(0, 0, 0.9, 'paper', 1); });
    m.script(e1, ph => ({ x: F1[0], y: F1[1], a: Q(ph).t1 }));
    const e2 = m.kin(F2[0], F2[1], 0, 2); e2.label = 'right ellipse';
    m.draw(e2, R => { R.poly(out2, 'steel', 1.1); R.circle(0, 0, 1.9, 'steel', 1); R.circle(0, 0, 0.9, 'paper', 1); });
    m.script(e2, ph => ({ x: F2[0], y: F2[1], a: Q(ph).t2 }));
    m.addPin(e1, m.ground, F1[0], F1[1]); m.addPin(e2, m.ground, F2[0], F2[1]);
    m.drawOver(R => { const f = mod(m.phase(), TAU); R.text(f < PI ? 'the toothed halves in gear' : 'the plain halves roll by contact', -c, a + 0.5, { size: 11, align: 'left' }); });

    // checks
    m.touch('the contact lies on both ellipses: radii from the two pins add up to 2a', mm => { const v = Q(mm.phase()), l2 = rot([v.P[0] - F2[0], v.P[1] - F2[1]], -v.t2), r2 = Math.hypot(l2[0], l2[1]);
      const f2 = Math.atan2(l2[1], l2[0]); return Math.abs(r2 - rad(f2)) + Math.abs(v.r1 + r2 - 2 * a); }, 1e-6);
    m.rel('pure rolling: equal arcs pass the contact on both', mm => s1At(mm.phase()), mm => sg * s2At(mm.phase()), 1, 1e-3, mm => { const f = mod(mm.phase(), TAU); return f > 0.05 && f < TAU - 0.05 && Math.abs(f - PI) > 0.05; });
    for (const [nm, ph] of [['at the moment shown (far end on near end)', 0.0], ['half a turn later', PI]]) { const v = pose(ph), k = -v.r1 / v.r2;
      m.rel(nm + ': the right ellipse turns r1/r2 = ' + (-k).toFixed(2) + ' times as fast, the other way', e1, e2, k, 0.02, mm => Math.abs(K.wrap(mm.phase() - ph)) < 0.02); }
    m.measure('Speed ratio', () => { const v = Q(m.phase()); return (v.r1 / v.r2).toFixed(2) + ' (from ' + ((1 - e) / (1 + e)).toFixed(2) + ' to ' + ((1 + e) / (1 - e)).toFixed(2) + ')'; });
    m.setView(-a * 1.05 - c, -a - 3, 2 * a + a + c + 1, a + 2.5);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Left ellipse', unit: '°', fn: mm => -th1(mm.phase()) * deg },
      outputs: [{ label: 'Right ellipse', unit: '°', fn: mm => { const v = Q(mm.phase()); return v.t2 * deg; } }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Speed ratio', unit: '', reduce: 'range', fn: mm => { const v = Q(mm.phase()); return v.r1 / v.r2; } }]
    };
  };
  S[209] = m => ellipses(m.params)(m);
  S[209].params = [
    { key: 'a', label: 'Semi-major axis', min: 8, max: 20, step: 0.5, value: 14, unit: 'mm' },
    { key: 'e', label: 'Eccentricity', min: 0.2, max: 0.85, step: 0.01, value: 0.72, unit: '' },
    { key: 'teeth', label: 'Teeth on the toothed half', min: 10, max: 40, step: 1, value: 22, unit: '' }
  ];
})();
