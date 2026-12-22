/* No. 27: "multiple gearing": a three-armed wheel drives a larger grooved wheel by friction-rollers working in its radial grooves. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure: a large wheel whose face is divided by six radial grooves between raised sectors, and in front of it a smaller
     triangular wheel on its own shaft, below the large wheel's centre, with a friction-roller at each corner lying in a groove.
     The large wheel's shaft is behind it, so the rollers pass freely across its middle. With six grooves the shafts stand exactly the
     rollers' radius a apart: a point of the small wheel's circle, rolling round at twice the large wheel's speed, then runs along a
     straight line through the large wheel's centre (Cardan's circles), so all three rollers stay in their grooves all the time, each
     crossing from one groove to the one opposite, and the large wheel turns at exactly half the small wheel's speed.
     With any other number of grooves (N) only one roller can drive at a time: through a third of a turn on the side away from the large
     wheel's centre, sliding out and back in its groove and leaving it at its open inner end just as the next enters the next groove. The
     hand-over needs the shaft offset e = a (sin(180/n) / tan(180/N) - cos(180/n)) for n rollers, which for N = 6 is a. Both wheels turn
     the same way; the large wheel goes on one groove for each third of a turn, so its mean speed is n / N of the small wheel's.
     The driving roller's centre is on its groove's centre line: the large wheel's angle is the roller's bearing from its centre. */
  const NR = 3;
  let memo = null;
  function design(p) {
    const key = [p.ng, p.a, p.rr].join(','); if (memo && memo.key === key) return memo.D;
    const ng = Math.round(p.ng), a = p.a, rr = p.rr, st = PI / NR, e = a * (Math.sin(st) / Math.tan(PI / ng) - Math.cos(st));
    const w = rr + 0.15;                                         // half-width of a groove
    const rhoH = Math.hypot(a * Math.sin(st), e + a * Math.cos(st)), Rin = e + a + rr + 1.2, Rw = Rin + 2.4;
    const phase = f => { const n = Math.floor((f + st) / (2 * st)), u = f - n * 2 * st; return { n, u }; };
    const theta = f => { const { n, u } = phase(f); return Math.atan2(a * Math.sin(u), e + a * Math.cos(u)) + n * TAU / ng; };
    const roller = (f, k) => { const b = f - PI / 2 + k * 2 * st; return [a * Math.cos(b), -e + a * Math.sin(b)]; };
    const driving = f => mod(-phase(f).n, NR);
    // how deep a roller (not driving) would cut into a sector, with the sectors' inner ends at radius ri
    const depth = (f, k, ri) => { const th = theta(f), P = roller(f, k); let d = 0;
      for (let i = 0; i < 24; i++) { const s = i / 24 * TAU, x = P[0] + rr * Math.cos(s), y = P[1] + rr * Math.sin(s), c = Math.cos(-th), sn = Math.sin(-th), X = x * c - y * sn, Y = x * sn + y * c, rho = Math.hypot(X, Y);
        if (rho <= ri || rho >= Rin) continue; let g = 1e9; for (let j = 0; j < ng; j++) { const ga = -PI / 2 + j * TAU / ng, along = X * Math.cos(ga) + Y * Math.sin(ga), perp = Math.abs(-X * Math.sin(ga) + Y * Math.cos(ga)); if (along > 0) g = Math.min(g, perp - w); }
        if (g > 0) d = Math.max(d, Math.min(g, rho - ri)); }
      return d; };
    const clash = ri => { for (let i = 0; i < 360; i++) { const f = i / 360 * 2 * st, dk = driving(f); for (let k = 0; k < NR; k++) if (k !== dk && depth(f, k, ri) > 1e-3) return true; } return false; };
    // the sectors reach in as far as they can without touching a roller that is not driving: with six grooves, to a point
    let lo = w / Math.sin(PI / ng) + 0.02, hi = rhoH + 0.01, ok = !clash(hi);
    if (ok) { if (!clash(lo)) hi = lo; else for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (clash(mid)) lo = mid; else hi = mid; } }
    const ri = hi + 0.02;
    memo = { key, D: { ng, a, rr, e, w, rhoH, Rin, Rw, theta, roller, driving, depth, ri, ok: ok && ri <= rhoH, st } }; return memo.D;
  }
  S[27] = m => {
    const D = design(m.params), { ng, a, rr, e, w, Rin, Rw, ri } = D;
    m.baseSpeed = 0.6;
    // the large wheel: rim, and sectors between the grooves (each a frame, as Brown draws them)
    const sector = j => { const g0 = -PI / 2 + j * TAU / ng, g1 = g0 + TAU / ng, pts = [];
      const off = (g, s, rho) => { const al = Math.sqrt(Math.max(0, rho * rho - w * w)); return [al * Math.cos(g) - s * w * Math.sin(g), al * Math.sin(g) + s * w * Math.cos(g)]; };
      for (let i = 0; i <= 8; i++) pts.push(off(g0, 1, ri + (Rin - ri) * i / 8));
      const b0 = Math.atan2(pts[8][1], pts[8][0]), q = off(g1, -1, Rin), b1 = Math.atan2(q[1], q[0]); let db = mod(b1 - b0, TAU);
      for (let i = 1; i < 16; i++) pts.push([Rin * Math.cos(b0 + db * i / 16), Rin * Math.sin(b0 + db * i / 16)]);
      for (let i = 8; i >= 0; i--) pts.push(off(g1, -1, ri + (Rin - ri) * i / 8));
      return pts; };
    const sectors = []; for (let j = 0; j < ng; j++) sectors.push(sector(j));
    const hole = pts => { const c = pts.reduce((s, q) => [s[0] + q[0] / pts.length, s[1] + q[1] / pts.length], [0, 0]); return pts.map(q => [c[0] + (q[0] - c[0]) * 0.45, c[1] + (q[1] - c[1]) * 0.45]); };
    const big = m.kin(0, 0, 0, 1); big.label = 'large wheel';
    m.draw(big, R => { R.circle(0, 0, Rw, 'iron', 1.2); R.circle(0, 0, Rin, 'paper', 0.9); for (const s of sectors) { R.poly(s, 'iron', 1.1); R.poly(hole(s), 'paper', 0.9); } R.circle(0, 0, 1.6, 'iron', 1); });
    m.script(big, f => ({ x: 0, y: 0, a: D.theta(f) }));
    // the small wheel: a three-armed plate with a roller at each corner
    const sp = m.kin(0, -e, 0, 3); sp.label = 'triangular wheel';
    const tri = []; for (let k = 0; k < NR; k++) { const b = -PI / 2 + k * TAU / NR; for (let i = -6; i <= 6; i++) { const t = b + i / 6 * 0.2; tri.push([(a + 0.2) * Math.cos(t) * (i === -6 || i === 6 ? 0.85 : 1), (a + 0.2) * Math.sin(t) * (i === -6 || i === 6 ? 0.85 : 1)]); }
      const mid = b + PI / NR; tri.push([0.34 * a * Math.cos(mid), 0.34 * a * Math.sin(mid)]); }
    m.draw(sp, R => { R.poly(tri, 'steel', 1.2); R.circle(0, 0, 3, 'steel', 1.1); R.circle(0, 0, 1.4, 'paper', 1);
      for (let k = 0; k < NR; k++) { const b = -PI / 2 + k * TAU / NR, x = a * Math.cos(b), y = a * Math.sin(b); R.circle(x, y, rr, 'brass', 1.1); R.circle(x, y, 0.8, 'paper', 0.9); } });
    m.script(sp, f => ({ x: 0, y: -e, a: f }));
    m.drawOver(R => { R.arrowArc(0, -e, a + rr + 2, -PI * 0.15, PI * 0.15); R.arrowArc(0, 0, Rw + 2.5, PI * 0.55, PI * 0.8); });
    // ---- what must hold
    const rollerW = k => { const q = sp.body.getWorldPoint({ x: a * Math.cos(-PI / 2 + k * TAU / NR), y: a * Math.sin(-PI / 2 + k * TAU / NR) }); return [q.x, q.y]; };
    m.touch('the driving roller lies on its groove’s centre line', mm => { const f = mm.phase(), k = D.driving(f), P = rollerW(k), th = big.body.getAngle(); let best = 1e9;
      for (let j = 0; j < ng; j++) { const g = th - PI / 2 + j * TAU / ng, along = P[0] * Math.cos(g) + P[1] * Math.sin(g); if (along > 0) best = Math.min(best, Math.abs(-P[0] * Math.sin(g) + P[1] * Math.cos(g))); } return best; }, 1e-6);
    m.touch('the driving roller is within its groove (between the sectors’ inner ends and the rim)', mm => { const P = rollerW(D.driving(mm.phase())), r = Math.hypot(P[0], P[1]); return Math.max(0, ri - r - 1e-6, r + rr - Rin); }, 1e-6);
    m.touch('the other rollers never touch a sector', mm => { const f = mm.phase(), dk = D.driving(f); let d = 0; for (let k = 0; k < NR; k++) if (k !== dk) d = Math.max(d, D.depth(f, k, ri)); return d; }, 0.02);
    if (ng === 6) m.touch('with six grooves all three rollers stay in grooves', () => { const th = big.body.getAngle(); let d = 0;
      for (let k = 0; k < NR; k++) { const P = rollerW(k); let best = 1e9; for (let j = 0; j < 3; j++) { const g = th - PI / 2 + j * PI / 3; best = Math.min(best, Math.abs(-P[0] * Math.sin(g) + P[1] * Math.cos(g))); } d = Math.max(d, best); } return d; }, 1e-6);
    m.touch('one groove per third of a turn: the large wheel goes on ' + (360 / ng).toFixed(0) + '°, the same way', mm => D.theta(mm.phase() + 2 * D.st) - D.theta(mm.phase()) - TAU / ng, 1e-9);
    m.measure('Large wheel', mm => ((D.theta(mm.phase() + 0.01) - D.theta(mm.phase() - 0.01)) / 0.02).toFixed(2) + ' × the small wheel’s speed');
    m.setView(-Rw - 5, -Rw - 5, Rw + 5, Rw + 5);
    m.analysis = {
      input: { label: 'Triangular wheel', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Large wheel', unit: '°', fn: mm => D.theta(mm.phase()) * 180 / PI }],
      keys: ng === 6 ? ['ratio'] : ['ratio', 'accel'], cycle: TAU,
      extra: [{ label: 'Offset of the shafts', unit: 'mm', reduce: 'value', fn: () => e }, { label: 'Mean speed of the large wheel', unit: '× small', reduce: 'value', fn: () => NR / ng, digits: 2 }],
      notes: ng === 6 ? ['With six grooves and three rollers the shafts stand as far apart as the rollers are from their own shaft. Each roller then runs straight across the large wheel, all three drive together, and the speed is steady: exactly half.']
        : ['Only one roller drives at a time, each for a third of a turn; the large wheel’s speed rises and falls a little as the roller slides out and back in its groove, from ' + ((D.theta(0.005) - D.theta(-0.005)) / 0.01).toFixed(2) + ' to ' + ((D.theta(D.st - 0.006) - D.theta(D.st - 0.016)) / 0.01).toFixed(2) + ' of the small wheel’s.']
    };
  };
  S[27].params = [
    { key: 'ng', label: 'Grooves in the large wheel', min: 4, max: 8, step: 1, value: 6, unit: '' },
    { key: 'a', label: 'Rollers’ radius on the small wheel', min: 10, max: 20, step: 0.5, value: 15, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 1.2, max: 4, step: 0.1, value: 2.4, unit: 'mm' }
  ];
  S[27].feasible = p => { const D = design(p); if (D.e < D.rr + 2) return 'With so few grooves the shafts would have to be almost in line: use more grooves.'; return D.ok ? null : 'The rollers that are not driving would strike the sectors: use smaller rollers or more grooves.'; };
})();
