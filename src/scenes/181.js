/* No. 181: diagonal catch or hand-gear of a large pumping engine: a tappet on the piston-rod throws the steam and eduction valves' handles, a catch holding each shut in turn (piston ascending). */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Nos. 181-184 (built here). The piston-rod (left) carries a tappet. Two handles turn on rocking shafts to its right, the upper one
     working the upper steam and lower eduction valves, the lower one the lower steam and upper eduction valves; back weights pull the
     lower handle down and the upper handle up, to open their valves. Going up, the tappet strikes the lower handle's finger and raises
     it, shutting its valves; the catch then holds it, and in the same movement lets go of the upper handle, whose weight opens its
     valves: the piston comes down. Going down, the tappet strikes the upper handle and the same happens the other way.
     Layout: Brown draws each handle close to the tappet that is about to strike it; here each handle's finger crosses the tappet's path
     near the end of the stroke it ends (the lower handle's near the top, the upper handle's near the bottom), so the piston makes a
     full stroke between reversals; the two handles reach past each other in different planes.
     181/182, the diagonal catches: Brown's figure does not show how the catches hold and let go. Read here as one catch on each handle's
     boss, an arm reaching diagonally across towards the other boss and ending in a short curved catch-piece struck from its own shaft,
     working against a toe on the other handle (the principle that Nos. 183 and 184, which supersede the catches by quadrants, make plain):
     183/184, the quadrants: the same, each boss carrying a quadrant whose arc is struck from its own shaft, and a toe. While the lower handle is
     raised, its arc slides under the upper handle's toe without moving it; as the arc's end passes the toe the upper handle is free
     and its weight opens it, its toe dropping past the end, and now the upper handle's arc holds the lower handle's toe; and so back.
     Everything is worked out from contact once at build time (the tappet against the fingers) by stepping
     through one double stroke, and played back from the table. */
  const U = [24, 14], L = [24, -14], C = [24, 0], ROD = 1.6, TW = 3.8, TH = 3;
  const FE = [-16, 36], FT = 1.6;                              // the lower handle's finger (its frame): elbow, thickness; its end at FE[0] - reach
    let memo = {};
  function design(kind, reach) {
    const key = kind + reach, FX = FE[0] - reach; if (memo[key]) return memo[key];
    // the lower handle turns clockwise (k < 0) to raise its finger; the upper handle is its mirror (y -> -y, k -> -k)
    const rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
    const under = k => { const a = rot([FE[0], FE[1] - FT / 2], k), b = rot([FX, FE[1] - FT / 2], k); return [[L[0] + b[0], L[1] + b[1]], [L[0] + a[0], L[1] + a[1]]]; };   // finger underside, end to elbow
    // the shut angle: the finger's end just clear of the tappet's far side
    let kc = 0; for (let i = 0; i < 400; i++) { const k = -i / 400 * 0.4, u = under(k); if (u[0][0] > ROD + TW + 0.3) { kc = -k; break; } }
    // how far the tappet (top at y) turns the lower handle: least turn with the finger's underside on or above the tappet's top
    const clearOf = (k, y) => { const [a, b] = under(k), x0 = Math.max(ROD, a[0]), x1 = Math.min(ROD + TW, b[0]); if (x1 <= x0) return 1; const yAt = x => a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); return Math.min(yAt(x0), yAt(x1)) - y; };
    const push = y => { if (clearOf(0, y) >= 0) return 0; let lo = -kc - 0.05, hi = 0; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (clearOf(mid, y) >= 0) lo = mid; else hi = mid; } return lo; };
    // the tappet's travel: the top of the stroke a little above where the lower handle is shut
    kc = -push(1e3);                                                                        // the finger's end just past the tappet's far side
    let ylo = 0, yhi = 60; for (let i = 0; i < 50; i++) { const mid = (ylo + yhi) / 2; if (push(mid) > -kc + 1e-7) ylo = mid; else yhi = mid; } const yShut = yhi;
    const yTop = yShut + 1.2, yBotT = -yTop + TH, mid = (yTop + yBotT) / 2, A = (yTop - yBotT) / 2, T = 9;
    const yT = t => mid - A * Math.cos(TAU * t / T);
    // ---- the quadrants: arcs of radius rq on each boss; each toe meets the other's arc at 70 deg from the line of the shafts
    const rq = 11, ph = 70 * PI / 180, toeU0 = [L[0] + rq * Math.cos(ph) - U[0], L[1] + rq * Math.sin(ph) - U[1]];   // the upper toe (from U) when shut
    const toeU = k => { const r = rot(toeU0, k - kc); return [U[0] + r[0], U[1] + r[1]]; }, toeL = k => { const q = toeU(-k); return [q[0], -q[1]]; };
    // ---- step through one double stroke: up (the lower handle struck), down (the upper struck)
    const dt = T / 3000, fall = 60;
    let kL = 0, kU = kc, vL = 0, vU2 = 0; const tab = [];
    for (let rep = 0; rep < 2; rep++) for (let i = 0; i <= 3000; i++) { const t = i * dt, y = yT(t);
      const pl = push(y), pu = -push(-(y - TH));
      // holding: the catch's hook in a boss's notch, or the other's quadrant arc under its toe
      const heldU = kL > -kc + 1e-9, heldL = kU < kc - 1e-9;
      // the lower handle: pushed up by the tappet; held shut; or its weight takes it down to its stop
      if (pl < kL) { kL = pl; vL = 0; } else if (!(heldL && kL <= -kc + 1e-6)) { vL += fall * dt; kL = Math.min(0, kL + vL * dt); if (kL === 0) vL = 0; } else { kL = -kc; vL = 0; }
      if (pu > kU) { kU = pu; vU2 = 0; } else if (!(heldU && kU >= kc - 1e-6)) { vU2 += fall * dt; kU = Math.max(0, kU - vU2 * dt); if (kU === 0) vU2 = 0; } else { kU = kc; vU2 = 0; }
      if (rep === 1) tab.push([kL, kU]); }
    const at = t => { const f = mod(t, T) / dt, i = Math.min(2999, Math.floor(f)), u = f - i, a = tab[i], b = tab[i + 1]; return { kL: a[0] + (b[0] - a[0]) * u, kU: a[1] + (b[1] - a[1]) * u, y: yT(t) }; };
    memo[key] = { kc, FX, push, yT, T, at, under, rot, rq, ph, toeU, toeL, toeU0, yTop, yBotT, closes: tab[0].map((v, j) => Math.abs(v - tab[3000][j])) };
    return memo[key];
  }
  function make(kind, start) {
    return m => {
      const D = design(kind, m.params.reach), t0 = start * D.T, kc = D.kc, rot = D.rot, FX = D.FX;
      m.baseSpeed = 1;
      const st = t => D.at(t + t0);
      // ---- the piston-rod and its tappet
      const rod = m.kin(0, 0, 0, 1); rod.label = 'piston-rod';
      m.draw(rod, R => { R.rect(-ROD, -80, 2 * ROD, 160, 'steel', 1.1); R.rect(ROD, -TH, TW, TH, 'iron', 1.1); R.hatchRect(ROD, -TH, TW, TH, 1.2); });
      m.script(rod, t => ({ x: 0, y: st(t).y, a: 0 }));
      m.drawUnder(R => { for (const s of [-1, 1]) R.guide(-ROD - 0.1 + (s > 0 ? 2 * ROD + 0.2 : 0), -44, -ROD - 0.1 + (s > 0 ? 2 * ROD + 0.2 : 0), -36, s > 0 ? 1 : -1); });
      // ---- the handles: boss, arm to the elbow, finger; a short arm with the valve rod; the back weight
      const handle = (S0, sg, label) => {
        const h = m.kin(S0[0], S0[1], 0, 3); h.label = label;
        m.draw(h, R => { const g = R.g;
          g.beginPath(); g.moveTo(0, 0); g.lineTo(FE[0], sg * FE[1]); g.lineTo(FX, sg * FE[1]); g.strokeStyle = R.col('ink'); g.lineWidth = 2.6 + R.lw(2.2); g.lineJoin = 'round'; g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = 2.6; g.stroke();
          g.beginPath(); g.moveTo(0, 0); g.lineTo(11, -sg * 4); g.lineWidth = 2 + R.lw(2.2); g.strokeStyle = R.col('ink'); g.stroke(); g.lineWidth = 2; g.strokeStyle = R.col('steel'); g.stroke(); R.circle(11, -sg * 4, 0.8, 'paper', 0.8);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, -sg * 6); g.lineWidth = 1.6 + R.lw(2.2); g.strokeStyle = R.col('ink'); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = R.col('iron'); g.stroke(); R.rect(-10, -sg * 6 - 2.2, 6, 4.4, 'iron', 1); R.hatchRect(-10, -sg * 6 - 2.2, 6, 4.4, 1.2);
          const a0 = sg > 0 ? D.ph : -D.ph, ext = sg > 0 ? [a0 - 0.5, a0 + kc] : [a0 - kc, a0 + 0.5];
          if (kind === 'catch') { // the diagonal catch: a curved arm out to a short catch-piece on the arc of radius rq
            const am = (ext[0] + ext[1]) / 2, P1 = [D.rq * 0.55 * Math.cos(am - sg * 0.5), D.rq * 0.55 * Math.sin(am - sg * 0.5)];
            g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(P1[0], P1[1], (D.rq - 1) * Math.cos(am), (D.rq - 1) * Math.sin(am)); g.lineWidth = 2 + R.lw(2.2); g.strokeStyle = R.col('ink'); g.stroke(); g.lineWidth = 2; g.strokeStyle = R.col('brass'); g.stroke();
            R.poly(K.arcPts(0, 0, D.rq, ext[0], ext[1], 20).concat(K.arcPts(0, 0, D.rq - 2, ext[1], ext[0], 20)), 'brass', 1.1); R.circle(0, 0, 4, 'brass', 1);
            const tv = sg > 0 ? [D.toeU0[0], -D.toeU0[1]] : D.toeU0, tl = Math.hypot(tv[0], tv[1]), ta = Math.atan2(tv[1], tv[0]) + (sg > 0 ? kc : -kc);
            g.save(); g.rotate(ta); R.poly([[3, -1], [tl - 1.2, -0.8], [tl + 0.4, 0], [tl - 1.2, 0.8], [3, 1]], 'steel', 1); g.restore(); }
          else { const sec = [[0, 0]].concat(K.arcPts(0, 0, D.rq, ext[0], ext[1], 30));
            R.poly(sec, 'brass', 1.1); R.circle(0, 0, 4.5, 'brass', 1);
            const tv = sg > 0 ? [D.toeU0[0], -D.toeU0[1]] : D.toeU0, tl = Math.hypot(tv[0], tv[1]), ta = Math.atan2(tv[1], tv[0]) + (sg > 0 ? kc : -kc);
            g.save(); g.rotate(ta); R.poly([[3, -1], [tl - 1.2, -0.8], [tl + 0.4, 0], [tl - 1.2, 0.8], [3, 1]], 'steel', 1); g.restore(); }
          R.circle(0, 0, 2.4, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 2.4, 0, TAU, 16), 1); });
        return h; };
      const hL = handle(L, 1, 'handle on the lower shaft'), hU = handle(U, -1, 'handle on the upper shaft');
      m.script(hL, t => ({ x: L[0], y: L[1], a: st(t).kL })); m.script(hU, t => ({ x: U[0], y: U[1], a: st(t).kU }));
      // valve rods from the short arms, and labels
      m.drawOver(R => { const s = st(m.phase());
        for (const [S0, k, sg, lab] of [[L, s.kL, 1, 'lower steam, upper eduction'], [U, s.kU, -1, 'upper steam, lower eduction']]) {
          const e = rot([11, -sg * 4], k), x = S0[0] + e[0], y = S0[1] + e[1]; R.line(x, y, x, y + sg * -0 + (sg > 0 ? -22 : 22) * 1, 1.4); R.circle(x, y, R.lw(3.2), 'paper', 1);
          lab.split(', ').forEach((w, i) => R.text(w + (i ? ' valves' : ','), 38, S0[1] + (sg > 0 ? -13 : 19) - i * 6, { size: 8.5, align: 'left' })); }
        R.text(s.kL < -kc + 1e-3 ? 'handle on the lower shaft up: its valves shut' : 'handle on the lower shaft down: its valves open', 30, -44, { size: 9.5 });
        R.text(s.kU > kc - 1e-3 ? 'handle on the upper shaft down: its valves shut' : 'handle on the upper shaft up: its valves open', 30, 44, { size: 9.5 }); });
      // ---- what must hold
      const tapOver = t => { const s = st(t), u = D.under(s.kL), y = s.y; const x0 = Math.max(ROD, u[0][0]), x1 = Math.min(ROD + TW, u[1][0]); if (x1 <= x0) return 0; const yAt = x => u[0][1] + (u[1][1] - u[0][1]) * (x - u[0][0]) / (u[1][0] - u[0][0]); return Math.max(0, y - Math.min(yAt(x0), yAt(x1))); };
      const tapUnder = t => { const s = st(t), u = D.under(-s.kU), y = -(s.y - TH); const x0 = Math.max(ROD, u[0][0]), x1 = Math.min(ROD + TW, u[1][0]); if (x1 <= x0) return 0; const yAt = x => u[0][1] + (u[1][1] - u[0][1]) * (x - u[0][0]) / (u[1][0] - u[0][0]); return Math.max(0, y - Math.min(yAt(x0), yAt(x1))); };
      m.touch('the tappet never cuts into the lower handle’s finger', mm => tapOver(mm.phase()), 0.06);
      m.touch('the tappet never cuts into the upper handle’s finger', mm => tapUnder(mm.phase()), 0.06);
      m.touch('one handle is always shut (held) while the other is open or being thrown', mm => { const s = st(mm.phase()); return Math.min(Math.abs(s.kL + kc), Math.abs(s.kU - kc)); }, 2e-3);
      m.touch('the handles keep within their travel', mm => { const s = st(mm.phase()); return Math.max(0, s.kL - 1e-9, -kc - s.kL - 1e-6, -s.kU - 1e-9, s.kU - kc - 1e-6); }, 1e-6);
      m.touch('the motion repeats every double stroke', () => Math.max(...D.closes), 1e-6);
      {
        m.touch('a shut handle’s toe rests on the other’s ' + (kind === 'catch' ? 'catch-piece' : 'quadrant arc'), mm => { const s = st(mm.phase()); let d = 0;
          if (s.kU > kc - 1e-6 && s.kL > -kc + 1e-6) { const q = D.toeU(s.kU); d = Math.max(d, Math.abs(Math.hypot(q[0] - L[0], q[1] - L[1]) - D.rq)); }
          if (s.kL < -kc + 1e-6 && s.kU < kc - 1e-6) { const q = D.toeL(s.kL); d = Math.max(d, Math.abs(Math.hypot(q[0] - U[0], q[1] - U[1]) - D.rq)); } return d; }, 1e-6);
        m.touch('an open handle’s toe stands clear of the other’s ' + (kind === 'catch' ? 'catch' : 'quadrant'), mm => { const s = st(mm.phase()); let d = 0;
          if (s.kU < kc - 1e-3) { const q = D.toeU(s.kU), r = Math.hypot(q[0] - L[0], q[1] - L[1]), a = Math.atan2(q[1] - L[1], q[0] - L[0]) - s.kL; if (r < D.rq && K.wrap(a - D.ph) < kc - 1e-6 && K.wrap(a - D.ph) > -0.5) d = Math.max(d, D.rq - r); }
          if (s.kL > -kc + 1e-3) { const q = D.toeL(s.kL), r = Math.hypot(q[0] - U[0], q[1] - U[1]), a = Math.atan2(q[1] - U[1], q[0] - U[0]) - s.kU; if (r < D.rq && K.wrap(-a - D.ph) < kc - 1e-6 && K.wrap(-a - D.ph) > -0.5) d = Math.max(d, D.rq - r); } return d; }, 0.02);
      }
      m.measure('Piston', mm => { const s = st(mm.phase()), v = s.y - st(mm.phase() - 0.01).y; return v > 0 ? 'ascending' : 'descending'; });
      m.setView(-30, -48, 62, 48);
      m.analysis = {
        input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: D.T,
        outputs: [{ label: 'Tappet', unit: 'mm', fn: mm => st(mm.phase()).y }, { label: 'Handle on the lower shaft (up +)', unit: '°', fn: mm => -st(mm.phase()).kL * 180 / PI }, { label: 'Handle on the upper shaft (down +)', unit: '°', fn: mm => st(mm.phase()).kU * 180 / PI }],
        keys: ['travel', 'dwell'],
        notes: ['Each handle turns ' + (kc * 180 / PI).toFixed(1) + '° from open to shut; the valves change over at the end of each stroke, as the struck handle is caught and the other let go.']
      };
    };
  }
  S[181] = make('catch', 0);
  S[181].make = make;
  S[181].params = [{ key: 'reach', label: 'Reach of each finger across the tappet’s path', min: 6, max: 12, step: 0.5, value: 8, unit: 'mm' }];
  S[181].note = 'Brown draws each handle close to the tappet about to strike it, and does not show how the catches hold and let go. Here each handle’s finger crosses the tappet’s path near the end of the stroke it ends, and each handle’s boss carries a diagonal catch whose curved end, struck from its own shaft, holds the other handle’s toe until the struck handle is fully shut, then lets it go (the principle of Nos. 183 and 184).';
})();
