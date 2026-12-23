/* No. 171: valve motion and reversing gear of an oscillating marine engine: two eccentrics and a slotted link work a curved slide over the trunnion, and through a pin in its slot a rock-shaft arm on the cylinder moves the valve. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, clamp, cc } = K;
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* Brown's view, end on to the shafts: the crank-shaft at the top with its two eccentrics; their rods come down to the ends of the curved,
     slotted link; the block in the link's slot is on an upright rod, guided above, whose foot carries the curved slide; the slide moves up
     and down on two guide rods over the trunnion, and in its curved slot is the pin of an arm on a rock-shaft carried by the cylinder (the arm
     comes in from the left). The cylinder (not drawn by Brown; only its axis is shown here, dashed) rocks on the trunnion as the crank turns.
     The link is shifted sideways by the reversing rod at its left: with the block near the end of the first eccentric's rod the valve follows
     that eccentric and the engine runs one way; shifted over to the other end, the other eccentric works the valve and the engine runs the other
     way (the engine is shown slowing, being reversed, and running back). The slide's slot is an arc struck from the trunnion, so the
     cylinder's rocking carries the pin round the slot without moving the valve; only the slide's rising and falling turns the rock-shaft.
     Solved exactly each frame: the link from its two rods (Newton, from a fixed start), the block where the slot crosses the upright, the pin
     where the arm's circle meets the slot. Parameters: crank radius rc, eccentric throw e and angles, rod length Le, link half-length h. */
  const linkMotion = (o = {}) => m => {
    const T = [0, 0], C = o.C ?? [0, 212], rc = o.rc ?? 20, e = o.e ?? 6, aE = o.aE ?? PI / 2 + 0.35, Le = o.Le ?? 112, h = o.h ?? 24, hp = o.hp ?? 9, s0 = o.s0 ?? 19;
    const Rs = o.Rs ?? 40, q0 = o.q0 ?? [-62, 22], xg = o.xg ?? 46, Lv = o.Lv ?? 12;
    // the engine: forward for a while, slowing, the link thrown over, running back (crank angle and link shift as functions of time)
    const Tc = o.Tc ?? 44, turns = o.turns ?? 5;
    const crank = t => turns * TAU * Math.sin(TAU * t / Tc) / 2;
    const shift = t => s0 * clamp(2.2 * Math.cos(TAU * t / Tc), -1, 1); // +: forward gear
    const E = (c, k) => { const a = c + (k ? -aE : aE); return [C[0] + e * Math.cos(a), C[1] + e * Math.sin(a)]; };
    const slotY = x => Le - Math.sqrt(Le * Le - x * x); // the link's slot, struck from about the crank-shaft (concave up), local frame
    const toW = (s, y, b, p) => { const q = rot(p, b); return [s + q[0], y + q[1]]; };
    const link = t => { const c = crank(t), s = shift(t), E1 = E(c, 0), E2 = E(c, 1); let y = C[1] - Le - hp, b = 0;
      const F = (y2, b2) => { const p1 = toW(s, y2, b2, [-h, hp + slotY(h)]), p2 = toW(s, y2, b2, [h, hp + slotY(h)]); return [Math.hypot(p1[0] - E1[0], p1[1] - E1[1]) - Le, Math.hypot(p2[0] - E2[0], p2[1] - E2[1]) - Le]; };
      for (let it = 0; it < 8; it++) { const f = F(y, b), d = 1e-5, fy = F(y + d, b), fb = F(y, b + d); const J = [[(fy[0] - f[0]) / d, (fb[0] - f[0]) / d], [(fy[1] - f[1]) / d, (fb[1] - f[1]) / d]], det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
        y -= (f[0] * J[1][1] - f[1] * J[0][1]) / det; b -= (J[0][0] * f[1] - J[1][0] * f[0]) / det; }
      // the block: where the slot crosses x = 0
      let xl = -s; for (let it = 0; it < 6; it++) { const w = toW(s, y, b, [xl, slotY(xl)]); xl -= w[0] / Math.cos(b); }
      const blk = toW(s, y, b, [xl, slotY(xl)]); return { c, s, y, b, E1, E2, blk, xl }; };
    const yB0 = link(Tc / 4).blk[1]; // the block's height in mid gear (engine stopped)... used as the slide's reference
    const slideDy = t => link(t).blk[1] - yB0;
    const cyl = c => { const k = [C[0] + rc * Math.cos(c + PI / 2), C[1] + rc * Math.sin(c + PI / 2)]; return Math.atan2(k[0] - T[0], k[1] - T[1]); }; // cylinder's lean (clockwise +)
    const pinAt = (psi, dy) => { const Q = toW(T[0], T[1], -psi, q0), La = Math.hypot(q0[0], q0[1] - Rs - 2); return { Q, P: cc(Q, La, [0, dy], Rs, 1), La }; };
    const valve = (psi, dy) => { const { Q, P } = pinAt(psi, dy), g = Math.atan2(P[1] - Q[1], P[0] - Q[0]) + psi; return g; }; // the rock-shaft's angle on the cylinder
    const g0 = valve(0, 0);
    m.baseSpeed = 1;
    const drawAll = (R, t) => { const L = link(t), dy = slideDy(t), psi = cyl(L.c), pp = pinAt(psi, dy), gg = R.g;
      // cylinder axis, dashed, and the crank
      const kp = [C[0] + rc * Math.cos(L.c + PI / 2), C[1] + rc * Math.sin(L.c + PI / 2)];
      gg.save(); gg.setLineDash([R.lw(6), R.lw(3), R.lw(1.5), R.lw(3)]); R.line(T[0], T[1], kp[0], kp[1], 0.8, 'faint'); gg.restore();
      gg.save(); gg.translate(C[0], C[1]); gg.rotate(L.c + PI / 2); R.arm(rc, 5, 'iron'); gg.restore();
      // eccentrics and their straps, the rods
      for (const [Ei, k] of [[L.E2, 1], [L.E1, 0]]) { R.circle(Ei[0], Ei[1], 11, k ? 'paper' : 'steel', 1.2); R.circle(Ei[0], Ei[1], 13, null, 1.1); }
      shaftSection(R, C[0], C[1], 4.2);
      const p1 = toW(L.s, L.y, L.b, [-h, hp + slotY(h)]), p2 = toW(L.s, L.y, L.b, [h, hp + slotY(h)]);
      for (const [Ei, p] of [[L.E1, p1], [L.E2, p2]]) { const d = [p[0] - Ei[0], p[1] - Ei[1]], n = Math.hypot(d[0], d[1]), s13 = [Ei[0] + d[0] / n * 13, Ei[1] + d[1] / n * 13]; R.line(s13[0], s13[1], p[0], p[1], 3.4); R.line(s13[0], s13[1], p[0], p[1], 1.8, 'steel'); }
      // the link: a curved bar with its slot, pins for the rods above its ends, and the reversing rod at its left
      gg.save(); gg.translate(L.s, L.y); gg.rotate(L.b);
      const top = [], bot = [], sl = [], sl2 = []; for (let i = 0; i <= 40; i++) { const x = -h - 6 + (2 * h + 12) * i / 40; top.push([x, slotY(x) + 4.6]); bot.push([x, slotY(x) - 4.6]); } for (let i = 0; i <= 40; i++) { const x = -h + 2 + (2 * h - 4) * i / 40; sl.push([x, slotY(x) + 1.6]); sl2.push([x, slotY(x) - 1.6]); }
      R.poly(top.concat(bot.reverse()), 'iron', 1.2); R.poly(sl.concat(sl2.reverse()), 'paper', 1);
      for (const x of [-h, h]) { R.rect(x - 1.6, slotY(x) + 3, 3.2, hp - 3, 'iron', 1); R.circle(x, hp + slotY(x), 3, 'iron', 1.1); R.circle(x, hp + slotY(x), 1.2, 'paper', 1); }
      R.rect(-h - 34, slotY(h) - 1.2, 28, 2.4, 'steel', 1);
      gg.restore();
      // the upright rod with its block in the link and its guide above; the slide at its foot
      const yb = L.blk[1]; R.rect(-1.3, 40 + dy, 2.6, yb - 40 - dy + 70, 'steel', 1); R.rect(-2.6, yb - 1.8, 5.2, 3.6, 'brass', 1); R.rect(-3.4, 152, 6.8, 8, 'paper', 1); R.hatchRect(-3.4, 152, 6.8, 8, 1.2);
      for (const s of [-1, 1]) R.rect(s * xg - 1.6, -40, 3.2, 100, 'steel', 1);
      { const outer = [], inner = [], a0 = 0.95; for (let i = 0; i <= 40; i++) { const a = -a0 + 2 * a0 * i / 40; outer.push([(Rs + 5) * Math.sin(a), dy + (Rs + 5) * Math.cos(a)]); inner.push([(Rs - 5) * Math.sin(a), dy + (Rs - 5) * Math.cos(a)]); }
        R.poly([[-xg - 4, dy + 12], [-xg + 4, dy + 12]].concat(outer.slice(4, 37)).concat([[xg - 4, dy + 12], [xg + 4, dy + 12], [xg + 4, dy - 8], [xg - 4, dy - 8]]).concat(inner.slice(4, 37).reverse()).concat([[-xg + 4, dy - 8], [-xg - 4, dy - 8]]), 'iron', 1.2);
        const s1 = [], s2 = []; for (let i = 0; i <= 30; i++) { const a = -0.8 + 1.6 * i / 30; s1.push([(Rs + 1.4) * Math.sin(a), dy + (Rs + 1.4) * Math.cos(a)]); s2.push([(Rs - 1.4) * Math.sin(a), dy + (Rs - 1.4) * Math.cos(a)]); } R.poly(s1.concat(s2.reverse()), 'paper', 1);
        R.circle(0, dy + Rs + 9, 3.2, 'iron', 1.1); R.circle(0, dy + Rs + 9, 1.3, 'paper', 1); R.text('TRUNNION', 0, 18, { size: 8, italic: false }); }
      shaftSection(R, T[0], T[1], 8); R.circle(T[0], T[1], 10.5, null, 1.1);
      // the rock-shaft on the cylinder, its arm to the pin in the slot, and a short arm to the valve
      const Q = pp.Q, P = pp.P, ga = Math.atan2(P[1] - Q[1], P[0] - Q[0]); R.line(Q[0], Q[1], P[0], P[1], 3); R.line(Q[0], Q[1], P[0], P[1], 1.5, 'steel'); R.circle(P[0], P[1], 1.4, 'brass', 1);
      const va = [Q[0] + Lv * Math.cos(ga - PI / 2), Q[1] + Lv * Math.sin(ga - PI / 2)]; R.line(Q[0], Q[1], va[0], va[1], 3); R.line(Q[0], Q[1], va[0], va[1], 1.5, 'steel'); R.circle(Q[0], Q[1], 2.6, 'iron', 1); R.circle(Q[0], Q[1], 1, 'paper', 1);
    };
    /* For legibility the engine is drawn whole at the left (it is tall and narrow) and two parts are repeated enlarged at the right:
       the link with the block in its slot, and the curved slide with the rock-shaft arm's pin in its slot. */
    const X1 = 62, Ri = 54, Cx = X1 + 12 + Ri, ins = [{ F: [0, 97], M: 1.8, C: [Cx, C[1] - 58], r: 19, name: 'link and block, enlarged' },
      { F: [-12, 34], M: 1.75, C: [Cx, 26], r: 19, name: 'slide over the trunnion, enlarged' }];
    m.drawOver(R => { const t = m.phase(), gg = R.g, c = crank(t), v = crank(t + 0.02) - c, s = shift(t), ahead = v > 0, geared = Math.abs(s) >= s0 - 1e-6;
      drawAll(R, t);
      if (Math.abs(v) > 1e-3) R.arrowArc(C[0], C[1], rc + 6, PI + (ahead ? -0.6 : 0.6), PI + (ahead ? 0.6 : -0.6), 'accent'); // the crank-shaft's way of turning
      for (const I of ins) { const { F, M } = I, [cx, cy] = I.C, q = Math.atan2(cy - F[1], cx - F[0]), dd = Math.hypot(cx - F[0], cy - F[1]), b = Math.asin((Ri - I.r) / dd);
        gg.save(); gg.setLineDash([R.lw(4), R.lw(3)]); gg.beginPath(); gg.arc(F[0], F[1], I.r, 0, TAU); gg.strokeStyle = R.col('ink'); gg.lineWidth = R.lw(1); gg.stroke();
        for (const sg of [1, -1]) { const n = q + sg * (PI / 2 + b); R.line(F[0] + I.r * Math.cos(n), F[1] + I.r * Math.sin(n), cx + Ri * Math.cos(n), cy + Ri * Math.sin(n), 0.8, 'faint'); } gg.restore();
        gg.save(); gg.beginPath(); gg.arc(cx, cy, Ri, 0, TAU); gg.fillStyle = R.col('paper'); gg.fill(); gg.clip();
        const px = R.px; R.px = px / M; gg.translate(cx, cy); gg.scale(M, M); gg.translate(-F[0], -F[1]); drawAll(R, t); R.px = px; gg.restore();
        R.circle(cx, cy, Ri, null, 1.6); R.text(I.name, cx, cy + Ri + 6, { size: 9.5 }); }
      R.text(geared ? (ahead ? 'link over to the first eccentric:' : 'link over to the second eccentric:') : 'the link is being', Cx, 26 - Ri - 9, { size: 11 });
      R.text(geared ? (ahead ? 'running ahead' : 'running astern') : 'thrown over', Cx, 26 - Ri - 20, { size: 11 });
      R.text('eccentric rods', -16, 150, { size: 9.5, align: 'right' }); R.text('link', -48, 86, { size: 9.5 }); R.text('curved slide', -30, 66, { size: 9.5 });
    });
    // checks
    m.touch('the eccentric rods keep their length', mm => { const L = link(mm.phase()), p1 = toW(L.s, L.y, L.b, [-h, hp + slotY(h)]), p2 = toW(L.s, L.y, L.b, [h, hp + slotY(h)]); return Math.max(Math.abs(Math.hypot(p1[0] - L.E1[0], p1[1] - L.E1[1]) - Le), Math.abs(Math.hypot(p2[0] - L.E2[0], p2[1] - L.E2[1]) - Le)); }, 1e-4);
    m.touch('the block stays on the upright rod, in the link’s slot', mm => Math.abs(link(mm.phase()).blk[0]), 1e-4);
    m.touch('the pin stays in the slide’s slot', mm => { const t = mm.phase(), L = link(t), dy = slideDy(t), P = pinAt(cyl(L.c), dy).P; return Math.hypot(P[0], P[1] - dy) - Rs; }, 1e-4);
    m.touch('with the slide still, the cylinder’s rocking does not move the valve (slot struck from the trunnion)', () => { let w = 0; for (const p of [-0.1, -0.05, 0.05, 0.1]) w = Math.max(w, Math.abs(valve(p, 0) - g0)); return w; }, 1e-9);
    m.measure('Valve arm swing (this stroke)', () => { const t = m.phase(); let lo = Infinity, hi = -Infinity; for (let i = 0; i < 24; i++) { const tt = t - i * 0.08, L = link(tt), v = valve(cyl(L.c), slideDy(tt)); lo = Math.min(lo, v); hi = Math.max(hi, v); } return ((hi - lo) * 180 / PI).toFixed(1) + '°'; });
    m.analysis = { input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, outputs: [{ label: 'Rock-shaft (valve)', unit: '°', fn: mm => { const t = mm.phase(), L = link(t); return (valve(cyl(L.c), slideDy(t)) - g0) * 180 / PI; } }, { label: 'Crank', unit: '°', fn: mm => crank(mm.phase()) * 180 / PI }], keys: ['travel'], cycle: Tc };
    m.setView(-70, 26 - Ri - 26, Cx + Ri + 4, C[1] + 22);
  };
  S[171] = m => linkMotion(m.params)(m);
  S[171].params = [
    { key: 'e', label: 'Eccentricity', min: 3, max: 9, step: 0.5, value: 6, unit: 'mm' },
    { key: 'Le', label: 'Eccentric rods', min: 96, max: 124, step: 1, value: 112, unit: 'mm' },
    { key: 'rc', label: 'Crank radius', min: 12, max: 28, step: 1, value: 20, unit: 'mm' }
  ];
})();
