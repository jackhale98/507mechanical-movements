/* No. 25. Merged from scenes-fixes-a.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, cc } = K;
  const wrapA = a => mod(a + PI, TAU) - PI;
  /* ---------- helpers for this file ---------- */
  // F(t) = integral of a periodic f from 0 to t (period T), tabulated once; exact to O(h^3) inside a cell
  function periodicIntegral(f, T, N = 4096) {
    const h = T / N, tab = new Float64Array(N + 1); let acc = 0;
    for (let i = 0; i < N; i++) { tab[i] = acc; const t0 = i * h; acc += (f(t0) + 4 * f(t0 + h / 2) + f(t0 + h)) / 6 * h; }
    tab[N] = acc; const per = acc;
    return t => { const k = Math.floor(t / T), v = t - k * T, i = Math.min(N - 1, Math.floor(v / h)), t0 = i * h, dt = v - t0; return k * per + tab[i] + dt * f(t0 + dt / 2); };
  }
  // a strap (pawl, lever) along a polyline, its width tapering from w0 to w1
  function strap(R, pts, w0, w1, fill) {
    const n = pts.length, L = [], Rt = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rt.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
    }
    R.poly(L.concat(Rt.reverse()), fill, 1.1);
  }
  const xf = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a); return [P[0] + p[0] * c - p[1] * s, P[1] + p[0] * s + p[1] * c]; };
  const toLocal = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - P[0], dy = p[1] - P[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  function drawPawl(R, pw, P, beta, fill = 'iron', w = 2.2) { strap(R, pw.line.map(p => xf(p, P, beta)), w, 0.7, fill); }
  /* ================= 9 and 10: cone pulleys =================
     Brown 9: two equal straight cones, reversed, an open belt between them; shifting the belt along them changes the speed by degrees.
     Brown 10: the same with curved cones (the upper one hollow, the lower one swelling). For an open belt the length is
     2*sqrt(C^2 - d^2) + PI*(r1 + r2) + 2*d*asin(d/C), d = r1 - r2: it is not fixed by r1 + r2 alone, so here the lower cone's radius
     is solved from that length at every point. With a straight upper cone (9) the lower one swells by about half a unit in the middle,
     too little to see, which is why straight cones serve; in 10 the upper cone is hollowed so that the speed ratio follows a hyperbolic law,
     and the lower one then comes out swelling, as Brown draws it. Both cones turn the same way (open belt); the surface speeds at the belt are equal. */
  function openBelt(r1, r2, C) { const d = r1 - r2; return 2 * Math.sqrt(C * C - d * d) + PI * (r1 + r2) + 2 * d * Math.asin(d / C); }
  function cones(m, curved) {
    const yT = 22, yB = -22, C = yT - yB, x0 = -22, Lx = 44, bw = 3.6;
    const rT = curved ? (u => 4 + 10 * (1 - u) / (1 + 1.2 * u)) : (u => 13 - 8 * u);
    const rB0 = rT(1), L0 = openBelt(rT(0), rB0, C), NB = 400, tabB = new Float64Array(NB + 1);
    for (let i = 0; i <= NB; i++) { const rt = rT(i / NB); let lo = 0.5, hi = 40; for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (openBelt(rt, mid, C) > L0) hi = mid; else lo = mid; } tabB[i] = (lo + hi) / 2; }
    const rB = u => { const f = clamp(u, 0, 1) * NB, i = Math.min(NB - 1, Math.floor(f)), fr = f - i; return tabB[i] * (1 - fr) + tabB[i + 1] * fr; };
    const Tu = 18 * PI, uOf = ph => 0.5 - 0.42 * Math.cos(ph * TAU / Tu); // the belt is shifted slowly to and fro
    const thB = periodicIntegral(ph => rT(uOf(ph)) / rB(uOf(ph)), Tu), travel = periodicIntegral(ph => rT(uOf(ph)), Tu);
    m.baseSpeed = 1.6;
    const top = m.kin(-80, 80, 0, 0); top.label = 'upper cone'; m.script(top, ph => ({ a: ph }));
    const bot = m.kin(-80, -80, 0, 0); bot.label = 'lower cone'; m.script(bot, ph => ({ a: thB(ph) }));
    const X = u => x0 + u * Lx;
    const cone = (R, y, rf, ang) => {
      const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([X(u), y + rf(u)]); } for (let i = 40; i >= 0; i--) { const u = i / 40; pts.push([X(u), y - rf(u)]); }
      R.rect(x0 - 10, y - 1.3, 10, 2.6, 'steel', 0.9); R.rect(x0 + Lx, y - 1.3, 10, 2.6, 'steel', 0.9);
      R.poly(pts, 'iron', 1.1);
      // lines along the cone (generators) at fixed places on it: the near ones move down as it turns
      const Ng = 20;
      for (let k = 0; k < Ng; k++) { const th = ang + k * TAU / Ng, zc = Math.sin(th); if (zc < 0.03) continue;
        const gl = []; for (let i = 0; i <= 20; i++) { const u = i / 20; gl.push([X(u), y + rf(u) * Math.cos(th)]); } R.polyline(gl, 'ink', 0.3 + 0.7 * zc); }
    };
    m.drawOver(R => {
      const ph = m.phase(), u = uOf(ph), rt = rT(u), rb = rB(u), bx = X(u), g = R.g;
      cone(R, yT, rT, ph); cone(R, yB, rB, thB(ph));
      // the belt's near run, seen from the front: over the top of the upper cone, down, under the lower cone
      R.rect(bx - bw / 2, yB - rb, bw, yT + rt - (yB - rb), 'band', 1);
      const Ls = Math.hypot(C, rt - rb), s1 = rt * PI / 2, s2 = s1 + Ls, s3 = s2 + rb * PI / 2, pm = 3.2;
      g.save(); g.beginPath(); g.rect(bx - bw / 2, yB - rb, bw, yT + rt - (yB - rb)); g.clip();
      for (let s = mod(travel(ph), pm); s < s3; s += pm) { let y, vis;
        if (s < s1) { const a = s / rt; y = yT + rt * Math.cos(a); vis = Math.sin(a); } else if (s < s2) { y = yT - (s - s1) / Ls * C; vis = 1; } else { const a = PI / 2 + (s - s2) / rb; y = yB + rb * Math.cos(a); vis = Math.sin(a); }
        R.line(bx - bw / 2, y, bx + bw / 2, y, 0.4 + 0.8 * vis, 'paper'); }
      g.restore();
      // the belt shifter: a fork on a rod that slides along
      R.rect(-34, -1.1, 68, 2.2, 'steel', 0.8); R.rect(bx - bw / 2 - 1.6, -3.5, 1.6, 7, 'iron', 0.9); R.rect(bx + bw / 2, -3.5, 1.6, 7, 'iron', 0.9);
      R.text('lower shaft runs ' + (rt / rb).toFixed(2) + '× the upper', 0, -43, { size: 11 });
    });
    m.touch('belt runs at the surface speed of both cones', mm => { const ph = mm.phase(), e = 1e-3, u = uOf(ph); return (1 * rT(u) - (thB(ph + e) - thB(ph - e)) / (2 * e) * rB(u)) / rT(u); }, 0.005);
    m.touch('open belt keeps its length at every position (stays tight)', mm => openBelt(rT(uOf(mm.phase())), rB(uOf(mm.phase())), C) - L0, 0.02);
    m.rel('lower cone turns the same way as the upper (open belt)', top, bot, 1, 0.75);
    m.setView(-38, -47, 38, 40);
    m.measure('Lower shaft speed', () => (rT(uOf(m.phase())) / rB(uOf(m.phase()))).toFixed(2) + ' × the upper');
  }
  /* ================= 25: mitre gears in elevation =================
     As Brown: one gear above with its shaft standing up, the other at the left with its shaft lying to the left; the pitch cones (45 degrees)
     share their apex and one generator, along which the teeth meet at the upper-left corner. The teeth taper toward the apex. */
  function bevelDraw(R, apex, a, n, wz, z, th, fill, o) {
    const h = PI / 4, ch = Math.cos(h), sh = Math.sin(h), { Li, Lo, ad, ded, rh } = o;
    const P2 = (ax, rad) => [apex[0] + ax * a[0] + rad * n[0], apex[1] + ax * a[1] + rad * n[1]];
    const tip = L => { const t = ad * L / Lo; return [L * ch - t * sh, L * sh + t * ch]; };
    const root = L => { const t = ded * L / Lo; return [L * ch + t * sh, L * sh - t * ch]; };
    const T2 = tip(Lo), tb = ad + ded + 1.2, bb = [T2[0] + tb * sh, T2[1] - tb * ch], Ti = tip(Li);
    const side = s => [[Ti[0], s * Ti[1]], [T2[0], s * T2[1]], [bb[0], s * bb[1]], [bb[0] + 1.6, s * bb[1]], [bb[0] + 1.6, s * (rh + 1.5)], [bb[0] + 6, s * (rh + 1.5)]];
    const outline = side(1).concat(side(-1).reverse()).map(p => P2(p[0], p[1]));
    R.poly(outline, fill, 1.2);
    R.line(...P2(T2[0], T2[1]), ...P2(T2[0], -T2[1]), 0.6); R.line(...P2(bb[0], bb[1]), ...P2(bb[0], -bb[1]), 0.6);
    const g = R.g; g.save(); R.path(outline); g.clip();
    const pt = (ax, rad, thv) => P2(ax, rad * Math.cos(thv));
    for (let i = 0; i < z; i++) { const tg = th + (i + 0.5) * TAU / z, vis = wz * Math.sin(tg); if (vis < 0.03) continue; const gw = 0.45 * PI / z;
      const A1 = tip(Li), A2 = tip(Lo);
      // the gap between two teeth along the face, converging on the apex
      const q = [pt(A1[0], A1[1], tg - gw * Li / Lo * 1.0), pt(A2[0], A2[1], tg - gw), pt(A2[0], A2[1], tg + gw), pt(A1[0], A1[1], tg + gw * Li / Lo * 1.0)];
      g.save(); g.globalAlpha = 0.18 + 0.5 * vis; R.path(q); g.fillStyle = R.colors.ink; g.fill(); g.restore();
      // and its end, seen on the back cone
      const d = ad + ded, e1 = [A2[0] + d * sh, A2[1] - d * ch];
      const qb = [pt(A2[0], A2[1], tg - gw), pt(e1[0], e1[1], tg - gw * 0.7), pt(e1[0], e1[1], tg + gw * 0.7), pt(A2[0], A2[1], tg + gw)];
      g.save(); g.globalAlpha = 0.2 + 0.5 * vis; R.path(qb); g.fillStyle = R.colors.ink; g.fill(); g.restore();
    }
    g.restore();
    return { hubEnd: bb[0] + 6 };
  }
  S[25] = m => {
    const z = 28, o = { Li: 13, Lo: 26, ad: 1.3, ded: 1.6, rh: 3.2 }, apex = [0, 0];
    m.baseSpeed = 0.9;
    const A = m.kin(-90, 90, 0, 0); A.label = 'upper gear'; m.script(A, ph => ({ a: ph }));
    const B = m.kin(-90, -90, 0, 0); B.label = 'left gear'; m.script(B, ph => ({ a: -ph + PI / z }));
    m.drawUnder(R => { // shafts and their bearings
      R.rect(-1.8, 18, 3.6, 26, 'steel', 1); R.rect(-44, -1.8, 26, 3.6, 'steel', 1);
      R.rect(-5, 34, 10, 4, 'iron', 1); R.hatchRect(-5, 34, 10, 4, 1.3); R.rect(-38, -5, 4, 10, 'iron', 1); R.hatchRect(-38, -5, 4, 10, 1.3);
    });
    m.drawOver(R => { const ph = m.phase();
      bevelDraw(R, apex, [-1, 0], [0, 1], -1, z, -ph + PI / z, 'brass', o); // left gear, axis pointing left
      bevelDraw(R, apex, [0, 1], [-1, 0], 1, z, ph, 'brass', o);           // upper gear, axis pointing up
      R.dash(0, 0, -24, 24, 0.7); R.dash(0, -4, 0, 30, 0.6); R.dash(4, 0, -30, 0, 0.6);
      R.text('pitch cones share the apex and one generator', -8, -30, { size: 10 });
    });
    m.rel('equal mitre gears: equal speeds, the second turning against the first about its own axis', A, B, -1, 0.01);
    m.touch('a tooth of one meets a gap of the other on the shared generator', mm => { const ph = mm.phase(), v = z * (ph + (-ph + PI / z)) / TAU; return wrapA(TAU * (v - 0.5)); }, 1e-6);
    m.setView(-46, -34, 26, 44);
    m.measure('Shafts', () => 'at right angles; equal gears, so equal speeds');
  };
})();
