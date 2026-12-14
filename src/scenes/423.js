/* No. 423: Root's double-quadrant engine: two single-acting vane pistons, each in its own quadrant, both working one crank; each is driven for about two-thirds of the turn, so there is no dead point. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  /* Brown's figure: the casing with two quadrant-shaped spaces, a vane-piston B swinging on a pivot in each, both linked by rods to
     the one crank D, the induction valve a at the top; the outer side of each vane takes steam, the space between them (where
     the crank is) is the exhaust. His text: steam acts on each piston for about two-thirds of the crank's turn.
     Built so that it does exactly that: each vane, its rod and the crank form a crank-and-rocker whose two strokes take 240° and
     120° of the crank (the crank's centre sees the arm-pin's two extreme places 60° apart, at distances b - a and b + a). The slow
     stroke is the working one: the valve gives that vane's outer side steam for those 240° and lets it exhaust (into the middle)
     on the quick return. The second vane is the first turned half round about the crank's centre, on the same crank-pin, so its
     working stroke comes half a turn later: the two overlap by 60° at each change, and steam always acts on one or both. */
  S[423] = m => {
    const { a, b, c, Rv } = m.params, rh = 3, tv = 2.2, del = 0.12, Lay = PI / 2;
    const r1 = b - a, r2 = b + a, C1 = [r1, 0], C2 = [r2 * Math.cos(PI / 3), r2 * Math.sin(PI / 3)];
    const M = [(C1[0] + C2[0]) / 2, (C1[1] + C2[1]) / 2], dC = Math.hypot(C2[0] - C1[0], C2[1] - C1[1]), h = Math.sqrt(Math.max(0, c * c - dC * dC / 4));
    const nn = [-(C2[1] - C1[1]) / dC, (C2[0] - C1[0]) / dC];
    let P0 = [M[0] + h * nn[0], M[1] + h * nn[1]]; { const Q = [M[0] - h * nn[0], M[1] - h * nn[1]]; if (Math.hypot(...Q) < Math.hypot(...P0)) P0 = Q; }
    // lay the whole out turned by Lay about the crank's centre (so the first vane stands on the left, as Brown has it)
    const P1 = rot(P0, Lay), P2 = [-P1[0], -P1[1]];
    const psi1 = Math.atan2(C1[1] - P0[1], C1[0] - P0[0]) + Lay, psi2 = Math.atan2(C2[1] - P0[1], C2[0] - P0[0]) + Lay;   // the vane's extreme directions
    const phF = PI + Lay;                                               // crank angle at the first vane's fold (start of its working stroke)
    const vane1 = ph => K.fourBar([0, 0], P1, a, b, c, ph, -1);
    const pose = (ph, k) => { if (k === 0) return vane1(ph); const f = vane1(ph - PI); return { B: [-f.B[0], -f.B[1]], C: [-f.C[0], -f.C[1]], psi: f.psi + PI }; };
    const working = (ph, k) => K.mod(ph - phF - k * PI, TAU) < 4 * PI / 3;                           // valve open to vane k's outer side
    const dpsi = (ph, k) => (pose(ph + 1e-4, k).psi - pose(ph - 1e-4, k).psi) / 2e-4;
    const Pk = k => k ? P2 : P1, sgnK = 1;                                                           // the working stroke turns each vane anticlockwise
    const wall = k => psi1 + k * PI - del;                                                           // the outer end wall of each quadrant
    const far = k => psi2 + k * PI + del + tv / Rv;
    m.baseSpeed = 0.8;
    const crank = m.kin(0, 0, 0, 5); crank.label = 'crank D';
    m.draw(crank, R => { R.arm(a, 3.6, 'iron'); R.circle(a, 0, 1.4, 'steel', 1); });
    m.script(crank, t => ({ x: 0, y: 0, a: t + phF }));
    m.addPin(crank, m.ground, 0, 0);
    const vanes = [0, 1].map(k => { const v = m.kin(Pk(k)[0], Pk(k)[1], 0, 3); v.label = 'vane-piston B (' + (k ? 'right' : 'left') + ')';
      m.draw(v, R => { R.rect(0, -tv / 2, Rv - 0.3, tv, 'iron', 1.1); R.hatchRect(rh, -tv / 2, Rv - 0.3 - rh, tv, 1.1); R.rect(0, -tv / 2, Rv - 0.3, tv, null, 1.1);
        R.circle(0, 0, rh, 'steel', 1.1); R.circle(0, 0, 1, 'paper', 0.8); R.circle(c, 0, 1.1, 'paper', 0.8); });
      m.script(v, t => ({ x: Pk(k)[0], y: Pk(k)[1], a: pose(t + phF, k).psi })); m.addPin(v, m.ground, Pk(k)[0], Pk(k)[1]); return v; });
    const rods = [0, 1].map(k => { const r = m.kin(0, 0, 0, 4); r.label = 'rod'; m.draw(r, R => R.link(b, 2, 'steel', [0, b], null, []));
      m.script(r, t => { const f = pose(t + phF, k); return { x: f.B[0], y: f.B[1], a: Math.atan2(f.C[1] - f.B[1], f.C[0] - f.B[0]) }; }); return r; });
    // the casing: a hull round both quadrants and the crank, the quadrants' outer walls, the valve
    const quad = k => [Pk(k)].concat(K.arcPts(Pk(k)[0], Pk(k)[1], Rv, wall(k), far(k), 30));
    const hull = (() => { const pts = []; for (const k of [0, 1]) for (const q of quad(k)) pts.push(q); for (let i = 0; i < 24; i++) pts.push([(a + 7) * Math.cos(i / 24 * TAU), (a + 7) * Math.sin(i / 24 * TAU)]);
      pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), lo = [], up = [];
      for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (const p of pts.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      return lo.slice(0, -1).concat(up.slice(0, -1)); })();
    const grow = (pts, d) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return pts.map(p => { const l = Math.hypot(p[0] - cx, p[1] - cy); return [p[0] + (p[0] - cx) / l * d, p[1] + (p[1] - cy) / l * d]; }); };
    const V = [0, 6 + Math.max(...hull.map(p => p[1]))], rv = 3.4;
    const portW = k => [Pk(k)[0] + (Rv - 1.5) * Math.cos(wall(k) + 0.08), Pk(k)[1] + (Rv - 1.5) * Math.sin(wall(k) + 0.08)];
    const ring = grow(hull, 7.5), near = q => { let bi = 0, bd = 1e9; ring.forEach((p, i) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; bi = i; } }); return bi; };
    const passage = k => { const q = [V[0] + (k ? -1 : 1) * rv, V[1]], i0 = near([q[0], q[1] - 3]), i1 = near(portW(k)), n = ring.length, step = k ? 1 : -1, out = [q];
      // the right-hand port goes the short way, the left-hand one round the far side
      let i = i0, guard = 0; const fwd = j0 => { let a = 0, j = j0; while (j !== near(portW(0)) && a < n) { j = (j + 1) % n; a++; } return a <= n / 2 ? 1 : -1; }, d0 = fwd(near([V[0] + rv, V[1] - 3])), dir = k ? -d0 : d0;
      out.push(ring[i]); while (i !== i1 && guard++ < n) { i = (i + dir + n) % n; out.push(ring[i]); } out.push(portW(k)); return out; };
    m.drawUnder(R => { const t = m.phase() + phF;
      R.poly(grow(hull, 4.5), 'iron', 1.2); R.poly(hull, 'paper', 1);
      fillA(R, hull, 'faint', 0.28);                                   // the middle: exhaust
      for (const k of [0, 1]) { const P = Pk(k), ps = pose(t, k).psi, ch = [P].concat(K.arcPts(P[0], P[1], Rv, wall(k), ps - tv / 2 / Rv, 24));
        fillA(R, quad(k), 'paper', 1); fillA(R, quad(k), 'faint', 0.28);
        R.g.save(); R.path(ch); R.g.fillStyle = R.col('paper'); R.g.fill(); R.g.restore();
        fillA(R, ch, working(t, k) ? 'accent' : 'faint', working(t, k) ? 0.45 : 0.28);
        // the outer end wall, hatched, from the pivot's boss to the arc
        const w0 = wall(k), e = [[P[0] + rh * Math.cos(w0), P[1] + rh * Math.sin(w0)], [P[0] + (Rv + 4.5) * Math.cos(w0), P[1] + (Rv + 4.5) * Math.sin(w0)]], nx = -Math.sin(w0) * 2.6, ny = Math.cos(w0) * 2.6;
        const wp = [e[0], e[1], [e[1][0] - nx, e[1][1] - ny], [e[0][0] - nx, e[0][1] - ny]]; R.poly(wp, 'iron', 1); R.hatchPoly(wp, 1.3); }
      // the passages from the valve round the outside of the casing to the two outer sides
      for (const k of [0, 1]) { const pts = passage(k); R.polyline(pts, 'ink', 3.4); R.polyline(pts, 'paper', 2.2); R.polyline(pts, working(t, k) ? 'accent' : 'faint', 2.2, false, 0.55); }
      // the valve a: a plug turned with the crank, its window open to one port or both
      R.rect(V[0] - rv - 2, V[1] - rv - 1.5, 2 * rv + 4, 2 * rv + 5, 'iron', 1.1); R.rect(V[0] - 1.6, V[1] + rv + 3.5, 3.2, 4, 'iron', 1); R.circle(V[0], V[1], rv + 0.2, 'paper', 0.9);
      R.text('steam', V[0] + 3, V[1] + rv + 6, { size: 8, align: 'left' });
      R.g.save(); R.g.translate(V[0], V[1]); R.g.rotate(t); R.circle(0, 0, rv, 'brass', 1); R.poly([[0, 0]].concat(K.arcPts(0, 0, rv - 0.6, PI - phF - 4 * PI / 3, PI - phF, 20)), 'accent', 0.6); R.g.restore();
      R.rect(-2, Math.min(...hull.map(p => p[1])) - 9, 4, 5, 'paper', 0.9); fillA(R, [[-2, Math.min(...hull.map(p => p[1])) - 9], [2, Math.min(...hull.map(p => p[1])) - 9], [2, Math.min(...hull.map(p => p[1])) - 4], [-2, Math.min(...hull.map(p => p[1])) - 4]], 'faint', 0.6);
      R.text('exhaust', 3.5, Math.min(...hull.map(p => p[1])) - 7, { size: 8, align: 'left' });
    });
    m.drawOver(R => { const t = m.phase() + phF; R.centre(0, 0, a + 5); R.text('D', 2.5, -a - 3.5, { size: 11 }); R.text('a', V[0] + rv + 3, V[1] + 2, { size: 11 });
      for (const k of [0, 1]) { const P = Pk(k), ps = pose(t, k).psi; R.text('B', P[0] + (Rv * 0.75) * Math.cos(ps) + 3 * Math.cos(ps + PI / 2), P[1] + (Rv * 0.75) * Math.sin(ps) + 3 * Math.sin(ps + PI / 2), { size: 11 }); }
      R.arrowArc(0, 0, a + 3, 0.1 * PI, 0.45 * PI);
      const w = [0, 1].filter(k => working(t, k)); R.text(w.length === 2 ? 'steam on both pistons' : 'steam on the ' + (w[0] ? 'right' : 'left') + ' piston', 0, Math.min(...hull.map(p => p[1])) - 13, { size: 10 }); });
    // ---- what must hold
    m.touch('each rod keeps its length (crank-pin to the vane’s pin)', mm => Math.max(...[0, 1].map(k => { const f = pose(mm.phase() + phF, k); return Math.abs(Math.hypot(f.C[0] - f.B[0], f.C[1] - f.B[1]) - b); })), 1e-9);
    m.touch('both rods on the one crank-pin', mm => { const f0 = pose(mm.phase() + phF, 0), f1 = pose(mm.phase() + phF, 1); return Math.hypot(f0.B[0] - f1.B[0], f0.B[1] - f1.B[1]); }, 1e-9);
    m.touch('each vane keeps inside its quadrant', mm => Math.max(...[0, 1].map(k => { const r = K.mod(pose(mm.phase() + phF, k).psi - k * PI - (psi1 - del), TAU); return Math.max(0, tv / 2 / Rv - r, r - (psi2 - psi1 + 2 * del)); })), 1e-6);
    m.touch('a vane takes steam only while its outer side grows (its working stroke)', mm => Math.max(...[0, 1].map(k => working(mm.phase() + phF, k) && dpsi(mm.phase() + phF, k) * sgnK < -1e-6 ? 1 : 0)), 0.5);
    m.touch('the working stroke is 240° of the crank, the return 120°', () => { const s = pose(phF, 0).psi, e = pose(phF + 4 * PI / 3, 0).psi; return Math.abs(K.wrap(s - psi1)) + Math.abs(K.wrap(e - psi2)); }, 1e-6);
    const drive = ph => [0, 1].reduce((s, k) => s + (working(ph, k) ? Math.max(0, dpsi(ph, k)) : 0), 0);
    let least = 1e9; for (let i = 0; i < 720; i++) least = Math.min(least, drive(i / 720 * TAU));
    m.touch('no dead point: at every crank angle steam acts on a piston that is turning the crank', () => least > 0.05 ? 0 : 1, 0.5);
    m.measure('Least turning effort (one piston at its best = 1)', () => (least / Math.max(...Array.from({ length: 180 }, (_, i) => dpsi(i / 180 * TAU, 0)))).toFixed(2));
    const ys = hull.map(p => p[1]), xs = hull.map(p => p[0]);
    m.setView(Math.min(...xs) - 10, Math.min(...ys) - 17, Math.max(...xs) + 10, V[1] + rv + 10);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [0, 1].map(k => ({ label: k ? 'Right vane' : 'Left vane', unit: '°', fn: mm => pose(mm.phase() + phF, k).psi * 180 / PI,
        reverse: true, effort: { value: 10, label: 'Steam’s turning moment on the ' + (k ? 'right' : 'left') + ' vane' }, driven: mm => working(mm.phase() + phF, k) })),
      keys: ['travel', 'quickReturn'],
      extra: [{ label: 'Turning effort from the steam, least ÷ greatest', unit: '', reduce: 'min', fn: mm => drive(mm.phase() + phF) / Math.max(1e-9, ...Array.from({ length: 90 }, (_, i) => drive(i / 90 * TAU))) }],
      notes: ['Each vane is single-acting: the steam drives it on its slow (working) stroke only, and the crank brings it back on the quick return. So each vane’s force block counts its working stroke alone: it takes the steam’s turning moment on that vane and gives the torque on the crank. The working stroke ends at a dead point of that vane, but the other vane is then well into its own stroke, so the engine has none.', 'Each vane and its rod make a quick-return crank-and-rocker: the working stroke takes 240° of the crank, the return 120°. The second vane works half a turn behind the first, so for 60° at each change both take steam.']
    };
  };
  S[423].params = [
    { key: 'a', label: 'Crank radius', min: 4, max: 8, step: 0.5, value: 6, unit: 'mm' },
    { key: 'b', label: 'Rod length', min: 16, max: 26, step: 0.5, value: 20, unit: 'mm' },
    { key: 'c', label: 'Vane’s pin from its pivot', min: 14, max: 22, step: 0.5, value: 18, unit: 'mm' },
    { key: 'Rv', label: 'Vane’s length (radius of the quadrant)', min: 20, max: 32, step: 0.5, value: 26, unit: 'mm' }
  ];
  S[423].feasible = p => { const r1 = p.b - p.a, r2 = p.b + p.a, d = Math.sqrt(r1 * r1 + r2 * r2 - r1 * r2); if (d > 2 * p.c - 1) return 'The vane’s pin is too near its pivot for that stroke.'; if (p.Rv < p.c + 3) return 'The vane must reach beyond its pin.'; return null; };
  S[423].note = 'Laid out from the stated working (each piston driven for two-thirds of the turn): the pivots are placed by a quick-return construction and the second quadrant is the first turned half round about the crank, so the arrangement differs from Brown’s figure in detail. The valve is shown as a plug turned with the crank.';
})();
