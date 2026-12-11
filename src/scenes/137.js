/* No. 137: French expansion eccentric: a cam on the crank-shaft rocks a forked arm by two rollers, above and below it; the valve-rod hangs from the fork's lower end. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure: the cam (a rounded, lobed plate keyed on the crank-shaft) lies within a C-shaped fork; a roller at each end of the
     fork bears on it, one above and one below; the fork's long arm runs right to its pivot, and the valve-rod hangs from the lower end.
     A rigid fork with two rollers on one cam is over-constrained: the rollers swing on arcs about the pivot, not on a straight line,
     so no cam keeps both in contact exactly through a whole turn (cut to clear both, the idle one would run with about 0.4 mm play
     at this size). The smallest change that works: the lower roller, at the end the valve-rod hangs from, is the follower, and the
     cam is cut to its path for the valve motion wanted (a dwell at each end, a quick crossing, the second half of the turn the mirror
     of the first); the upper roller is carried on a short lever on the fork with a spring that keeps it on the cam, so it holds the
     lower roller down on the cam at every point, taking up the small mismatch by a slight movement of its lever. */
  let memo = null;
  function design(p) {
    const key = [p.s, p.dw, p.rr].join(','); if (memo && memo.key === key) return memo.D;
    const D = 49, c = 14.4, rr = p.rr, Ps = [D, 0], amp = p.s / D, dw = p.dw * PI / 180, tr = PI - dw;
    // the fork's angle: dwell, cycloidal crossing, dwell, crossing back; psi(th + 180) = -psi(th)
    const cyc = u => u - Math.sin(TAU * u) / TAU;
    const f = th => { const g = mod(th + dw / 2, TAU); if (g < dw) return 1; if (g < PI) return 1 - 2 * cyc((g - dw) / tr); if (g < PI + dw) return -1; return -1 + 2 * cyc((g - PI - dw) / tr); };
    const psi = th => amp * f(th);
    const rot = (q, a) => [Ps[0] + (q[0] - Ps[0]) * Math.cos(a) - (q[1] - Ps[1]) * Math.sin(a), Ps[1] + (q[0] - Ps[0]) * Math.sin(a) + (q[1] - Ps[1]) * Math.cos(a)];
    const rollers = th => [rot([0, c], psi(th)), rot([0, -c], psi(th))];
    // the cam's outline, in its own frame (polar, 720 rays): the nearest point at which a ray from the centre meets either roller anywhere in the turn
    const NG = 720, NT = 720, r = new Float64Array(NG).fill(1e9);
    for (let i = 0; i < NT; i++) { const th = i / NT * TAU, ct = Math.cos(-th), st = Math.sin(-th);
      for (const q of [rollers(th)[1]]) { const x = q[0] * ct - q[1] * st, y = q[0] * st + q[1] * ct, d = Math.hypot(x, y), a0 = Math.atan2(y, x), half = Math.asin(Math.min(1, rr / d));
        const j0 = Math.floor((a0 - half) / TAU * NG), j1 = Math.ceil((a0 + half) / TAU * NG);
        for (let j = j0; j <= j1; j++) { const g = j / NG * TAU, along = x * Math.cos(g) + y * Math.sin(g), perp = -x * Math.sin(g) + y * Math.cos(g); if (Math.abs(perp) >= rr || along <= 0) continue;
          const e = along - Math.sqrt(rr * rr - perp * perp), k = mod(j, NG); if (e < r[k]) r[k] = e; } } }
    const pts = []; for (let j = 0; j < NG; j++) pts.push([r[j] * Math.cos(j / NG * TAU), r[j] * Math.sin(j / NG * TAU)]);
    // gap between a roller and the cam (roller centre given in the cam's frame)
    const gap = q => { let d = 1e9; const jc = Math.round(Math.atan2(q[1], q[0]) / TAU * NG); for (let jj = jc - 70; jj <= jc + 70; jj++) { const j = mod(jj, NG), a = pts[j], b = pts[(j + 1) % NG], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy)));
      d = Math.min(d, Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy)); } return d - rr; };
    const camFrame = (q, th) => [q[0] * Math.cos(-th) - q[1] * Math.sin(-th), q[0] * Math.sin(-th) + q[1] * Math.cos(-th)];
    // the spring roller's lever: pivot on the fork behind and above the upper roller's place; its angle (from the free position)
    // such that the roller just bears on the cam
    const LP = [-D + 8, c + 4], Lr = Math.hypot(8, 4), a0 = Math.atan2(-4, -8);
    const upAt = (th, dl) => { const q = rot([Ps[0] + LP[0] + Lr * Math.cos(a0 + dl), LP[1] + Lr * Math.sin(a0 + dl)], psi(th)); return q; };
    const lever = th => { let lo = -0.35, hi = 0.35; const g = dl => gap(camFrame(upAt(th, dl), th)); const s0 = g(lo) > g(hi) ? 1 : -1;
      for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if ((g(mid) > 0) === (s0 > 0)) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const NL = 360, LT = new Float64Array(NL + 1); for (let i = 0; i <= NL; i++) LT[i] = i < NL ? lever(i / NL * TAU) : LT[0];
    const leverT = th => { const f = mod(th, TAU) / TAU * NL, i = Math.min(NL - 1, Math.floor(f)), u = f - i; return LT[i] * (1 - u) + LT[i + 1] * u; };
    let dMin = 1e9, dMax = -1e9; for (let i = 0; i < NL; i++) { dMin = Math.min(dMin, LT[i]); dMax = Math.max(dMax, LT[i]); }
    const maxClear = (dMax - dMin) * Lr;
    const rmin = Math.min(...r);
    memo = { key, D: { D, c, rr, Ps, amp, psi, rollers, pts, gap, camFrame, maxClear, rmin, LP, Lr, a0, upAt, lever: leverT, dMin, dMax } }; return memo.D;
  }
  S[137] = m => {
    const p = m.params, Dz = design(p), { D, c, rr, Ps, psi } = Dz;
    m.baseSpeed = 0.7;
    const cam = m.kin(0, 0, 0, 1); cam.label = 'expansion cam (on the crank-shaft)';
    m.draw(cam, R => { R.poly(Dz.pts, 'iron', 1.2); R.circle(0, 0, 4.2, 'steel', 1.1); R.hatchPoly(K.arcPts(0, 0, 4.2, 0, TAU, 24), 1.1); R.rect(3.4, -0.6, 1.2, 1.2, 'paper', 0.8); });
    m.script(cam, th => ({ x: 0, y: 0, a: th }));
    // the fork, in its own frame (pivot at its origin): the long arm, the C round the cam, the rollers' pins
    const fork = m.kin(Ps[0], Ps[1], 0, 3); fork.label = 'forked arm';
    const xb = -D + c + rr + 3.2;   // the back of the C, clear of the cam
    const stroke = (R, pts, w, fill) => { const g = R.g; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i + 1 < pts.length; i += 2) g.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = R.col('ink'); g.lineWidth = w + R.lw(2.4); g.stroke(); g.strokeStyle = R.col(fill); g.lineWidth = w; g.stroke(); };
    m.draw(fork, R => {
      stroke(R, [[-D, c], [-D + 3, c + 6.5], [-D + 9, c + 6], [xb, c + 5], [xb, 2], [xb, 0], [xb, -2], [xb, -c - 5], [-D + 9, -c - 6], [-D + 3, -c - 6.5], [-D, -c]], 4.2, 'steel');
      stroke(R, [[xb, 0], [-D / 2, 0], [0, 0]], 3.6, 'steel');
      R.circle(0, 0, 3.4, 'steel', 1.1); R.circle(0, 0, 1.8, 'paper', 1);
      R.circle(-D, -c, rr, 'brass', 1.1); R.circle(-D, -c, 1, 'steel', 1); R.circle(-D, -c, 0.45, 'paper', 0.8);
      R.circle(Dz.LP[0], Dz.LP[1], 1.6, 'steel', 1.1); R.rect(Dz.LP[0] + 3.2, c + 6.2, 2.4, 2.2, 'steel', 1);   // the lever's pin and the spring's lug
    });
    m.script(fork, th => ({ x: Ps[0], y: Ps[1], a: psi(th) }));
    // the spring roller on its lever, and the spring (drawn over the fork)
    const memoL = { th: NaN, v: 0 }, lev = th => { if (th !== memoL.th) { memoL.th = th; memoL.v = Dz.lever(th); } return memoL.v; };
    const lvr = m.kin(0, 0, 0, 4); lvr.label = 'spring roller lever';
    m.draw(lvr, R => { R.link(Dz.Lr, 2.4, 'steel', [], null, []); R.circle(Dz.Lr, 0, rr, 'brass', 1.1); R.circle(Dz.Lr, 0, 1, 'steel', 1); R.circle(Dz.Lr, 0, 0.45, 'paper', 0.8); R.circle(0, 0, 0.6, 'paper', 0.8); });
    m.script(lvr, th => { const a = psi(th), q = [Ps[0] + (Dz.LP[0]) * Math.cos(a) - Dz.LP[1] * Math.sin(a), Ps[1] + Dz.LP[0] * Math.sin(a) + Dz.LP[1] * Math.cos(a)]; return { x: q[0], y: q[1], a: a + Dz.a0 + lev(th) }; });
    m.drawOver(R => { const th = m.phase(), a = psi(th), dl = lev(th), w = q => [Ps[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), Ps[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a)];
      const A = w([Dz.LP[0] + 4.4, c + 6.2]), lv0 = [Dz.LP[0] + 0.55 * Dz.Lr * Math.cos(Dz.a0 + dl), Dz.LP[1] + 0.55 * Dz.Lr * Math.sin(Dz.a0 + dl)], B = w(lv0), pts = [];
      for (let i = 0; i <= 12; i++) { const u = i / 12, x = A[0] + (B[0] - A[0]) * u, y = A[1] + (B[1] - A[1]) * u, nx = -(B[1] - A[1]), ny = B[0] - A[0], L = Math.hypot(nx, ny), o = (i % 2 ? 0.8 : -0.8) * (i > 0 && i < 12 ? 1 : 0); pts.push([x + nx / L * o, y + ny / L * o]); }
      R.polyline(pts, 'ink', 1.1); R.text('spring', A[0] + 5, A[1] + 1.5, { size: 8.5 }); });
    // the pivot's bracket, and the valve-rod from the lower roller's pin down to the valve spindle's guide
    const lv = 20, yG = -c - lv;
    const lowPin = th => Dz.rollers(th)[1];
    const rod = m.kin(0, 0, 0, 4); rod.label = 'valve-rod';
    m.draw(rod, R => { R.link(lv, 2.4, 'steel', [0, lv], null, []); });
    const spAt = th => { const q = lowPin(th); return [0, q[1] - Math.sqrt(lv * lv - q[0] * q[0])]; };
    m.script(rod, th => { const q = lowPin(th), sp = spAt(th); return { x: q[0], y: q[1], a: Math.atan2(sp[1] - q[1], sp[0] - q[0]) }; });
    const spn = m.kin(0, yG, 0, 2); spn.label = 'valve spindle';
    m.draw(spn, R => { R.rect(-1.6, -2, 3.2, 4, 'steel', 1); R.rect(-0.9, -12, 1.8, 10, 'steel', 1); });
    m.script(spn, th => { const sp = spAt(th); return { x: 0, y: sp[1], a: 0 }; });
    m.drawUnder(R => { R.rect(Ps[0] - 3, Ps[1] - 3, 6, 6, 'iron', 1.1); R.rect(Ps[0] - 1.6, Ps[1] - 16, 3.2, 13, 'iron', 1.1); R.hatchRect(Ps[0] - 4, Ps[1] - 18, 8, 2, 1.3);
      for (const s of [-1, 1]) R.guide(s * 1.8, yG - 14, s * 1.8, yG - 4, -s); });
    m.drawOver(R => { const th = m.phase(), q = lowPin(th), sp = spAt(th); R.circle(sp[0], sp[1], R.lw(3.2), 'paper', 1); R.arrowArc(0, 0, 8, PI * 0.1, PI * 0.45); });
    // ---- what must hold
    m.touch('the lower roller (the follower) bears on the cam', mm => { const th = mm.phase(); return Dz.gap(Dz.camFrame(Dz.rollers(th)[1], th)); }, 0.03);
    m.touch('the spring roller bears on the cam', mm => { const th = mm.phase(); return Dz.gap(Dz.camFrame(Dz.upAt(th, lev(th)), th)); }, 0.01);
    m.touch('the spring roller’s lever moves only a little (well within its play)', mm => Math.max(0, Math.abs(lev(mm.phase())) - 0.25), 1e-9);
    m.touch('the valve-rod keeps its length', mm => { const th = mm.phase(), q = lowPin(th), sp = spn.body.getPosition(); return Math.hypot(sp.x - q[0], sp.y - q[1]) - lv; }, 1e-6);
    m.rel('the spindle stands during each dwell', cam, () => spn.body.getPosition().y, 0, 1e-6, mm => { const g = mod(mm.phase() + p.dw * PI / 360, PI); return g > 0.02 && g < p.dw * PI / 180 - 0.02; });
    m.measure('Valve spindle', () => (spn.body.getPosition().y - yG).toFixed(2) + ' mm');
    m.setView(-c - rr - 10, yG - 16, Ps[0] + 6, c + 12);
    m.analysis = {
      input: { label: 'Crank-shaft', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Valve spindle', unit: 'mm', fn: () => spn.body.getPosition().y - yG }],
      keys: ['travel', 'dwell', 'accel'],
      extra: [{ label: 'Travel of the spring roller on its lever', unit: 'mm', reduce: 'value', fn: () => Dz.maxClear, digits: 2 }],
      notes: ['The valve stands still at each end of its travel for ' + p.dw + '° of the crank, and crosses over in the remaining ' + (180 - p.dw) + '°: the quick opening and closing that gives expansion.']
    };
  };
  S[137].note = 'Two rollers fixed on a rocking fork cannot both stay on one cam through a whole turn, because they swing on arcs. Here the lower roller is the follower and the cam is cut to its path for the valve motion wanted (a dwell at each end, quick crossings); the upper roller is carried on a short spring lever on the fork (added), which keeps both rollers on the cam.';
  S[137].params = [
    { key: 's', label: 'Travel of the rollers either way', min: 1, max: 4, step: 0.1, value: 2.6, unit: 'mm' },
    { key: 'dw', label: 'Dwell at each end', min: 40, max: 130, step: 5, value: 100, unit: '°' },
    { key: 'rr', label: 'Roller radius', min: 2, max: 4.5, step: 0.1, value: 3.4, unit: 'mm' }
  ];
  S[137].feasible = p => (14.4 - p.rr - p.s) < 6 ? 'The cam would come too close to its shaft.' : null;
})();
