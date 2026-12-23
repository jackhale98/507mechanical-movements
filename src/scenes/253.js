/* No. 253: centrifugal safety hooks. If the drum runs away, the hooks on its flange fly out and catch the studs of the fixed frame. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, clamp } = K;
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  function polyDist(p, pts) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, segDist(p, pts[j], pts[i])); return d; }
  /* Brown's face view: the fixed frame A with three studs D; the drum's flange B carries three hooks on pins. Here the drum turns
     anticlockwise. Each hook's arm points forward from its pin; a light spring (not drawn) holds it in against the flange at the
     working speed. Above a certain speed the hooks fly out (their angle here set by the speed) until they lie against their stops (or as far as they have got);
     the first stud that a hook then meets is caught by the beak at its end, and the drum is stopped dead (the shock Brown would
     soften by a spring on the drum). The stop is found by contact: the drum goes on until a hook's outline reaches a stud.
     Then the drum is backed off by hand, the hooks fall in, and it runs on at its working speed. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), RA = 30, RD = P.RD, rs = 2.2, RB = 12.5, rp = 9.5, L = P.L, hw = 0.9, beta0 = 28 * PI / 180, psiMax = P.psi * PI / 180;
    let T = o.period ?? 13, back = 0.35;
    const studs = [140, 20, 260].map(d => [RD * Math.cos(d * PI / 180), RD * Math.sin(d * PI / 180)]), n3 = TAU / 3;
    const w0 = o.w0 ?? 0.6, acc = o.acc ?? 1.2, wc = o.wc ?? 1.5, tBack = 9, tFold = 10, tRun = 10.8;
    const hook = [[0, hw], [L, hw], [L + 0.4, 0], [L + 0.2, -2.6], [L - 1.0, -2.8], [L - 1.0, -hw], [0, -hw]];   // its beak stands out on the outer side (-y)
    const hookAt = (k, phi, psi) => { const th = phi + k * n3, piv = [rp * Math.cos(th + PI / 2), rp * Math.sin(th + PI / 2)], dir = th + PI / 2 + PI / 2 + beta0 - psi;
      return { piv, dir, pts: hook.map(q => { const r = rotP(q, dir); return [piv[0] + r[0], piv[1] + r[1]]; }) }; };
    const radMax = psi => Math.max(...hookAt(0, 0, psi).pts.map(q => Math.hypot(q[0], q[1])));
    const gapAt = (phi, psi) => { if (radMax(psi) < RD - rs - 0.5) return 1; let g = 1e9; for (let k = 0; k < 3; k++) { const h = hookAt(k, phi, psi); for (const s of studs) { const d = polyDist(s, h.pts); g = Math.min(g, K.pointIn(h.pts, s[0], s[1]) ? -d - rs : d - rs); } } return g; };
    const wOf = t => t < 3 ? w0 : w0 + acc * (t - 3);
    const psiRun = t => psiMax * smooth((wOf(t) - wc) / 0.8);
    // one cycle from drum angle phi0: free running, then caught; returns the catch time and angle
    let tReach = 3; while (tReach < 9 && radMax(psiRun(tReach)) < RD - rs - 0.5) tReach += 0.01;   // before this no hook can reach a stud
    const run = phi0 => { const pf = t => phi0 + w0 * t + (t > 3 ? acc / 2 * (t - 3) ** 2 : 0);
      let lo = -1; for (let i = 0; i <= 600; i++) { const t = tReach + 6 * i / 600; if (gapAt(pf(t), psiRun(t)) < 0) { lo = t; break; } }
      if (lo < 0) return null; let a = lo - 6 / 600, b = lo; for (let i = 0; i < 26; i++) { const mid = (a + b) / 2; if (gapAt(pf(mid), psiRun(mid)) < 0) b = mid; else a = mid; }
      return { tc: a, pc: pf(a), pf }; };
    // choose the starting angle so that the cycle repeats: the angle gained in a cycle must be a whole number of thirds of a turn
    let cEnd = -back + w0 * (T - tRun); const gain = ph => { const r = run(ph); return r ? r.pc + cEnd - ph : NaN; }, wr = x => x - n3 * Math.round(x / n3);
    let phi0 = 0, R1 = null; { const N = 16, v = []; for (let i = 0; i <= N; i++) v.push(wr(gain(i / N * n3)));
      for (let i = 0; i < N && !R1; i++) { const a0 = v[i], b0 = v[i + 1]; if (!(a0 <= 0 && b0 >= 0 || a0 >= 0 && b0 <= 0) || Math.abs(a0 - b0) > n3 / 2) continue;
        let lo = i / N * n3, hi = (i + 1) / N * n3, flo = a0; for (let k = 0; k < 26; k++) { const mid = (lo + hi) / 2, fm = wr(gain(mid)); if ((fm <= 0) === (flo <= 0)) { lo = mid; flo = fm; } else hi = mid; }
        phi0 = (lo + hi) / 2; if (Math.abs(wr(gain(phi0))) < 1e-6) R1 = run(phi0); }
      // where no starting angle does it (the catch jumps from one stud to the next), the drum runs on a little longer before the next runaway
      if (!R1) { let best = 9; for (let i = 0; i < N; i++) { const short = mod(-v[i], n3); if (short < best) { best = short; phi0 = i / N * n3; } } if (best < 9) { R1 = run(phi0); T += best / w0; cEnd += best; } } }
    // backed off far enough for the hooks to fall in clear of the studs (the time run on afterwards made up to match)
    if (R1) for (let i = 0; i < 6; i++) { let clear = true; for (let j = 0; j <= 12 && clear; j++) clear = gapAt(R1.pc - back, psiRun(R1.tc) * j / 12) > 0; if (clear) break; back += 0.12; T += 0.12 / w0; }
    const ok = !!R1;
    const tc = R1 ? R1.tc : 4, pc = R1 ? R1.pc : 0, pEnd = pc + cEnd, drift = pEnd - phi0, cyc = Math.round(drift / n3), psiC = psiRun(tc);
    const phiCyc = u => { if (u <= tc) return R1 ? R1.pf(u) : 0; if (u < tBack) return pc; if (u < tRun) return pc - back * smooth((u - tBack) / (tFold - tBack)); return pc - back + w0 * (u - tRun); };
    const phi = t => { const c = Math.floor(t / T); return c * drift + phiCyc(t - c * T); };
    const psiCyc = u => u <= tc ? psiRun(u) : u < tFold ? psiC : psiC * (1 - smooth((u - tFold) / (tRun - tFold)));
    const psi = t => psiCyc(mod(t, T));
    m.baseSpeed = 1;
    const drum = m.kin(0, 0, 0, 1); drum.label = 'drum flange B';
    m.draw(drum, R => { R.circle(0, 0, RB, 'iron', 1.2); R.circle(0, 0, 5.6, 'iron', 1); R.circle(0, 0, 1.6, 'steel', 1); R.hatchPoly(window.MechKit.circlePts(1.6, 16), 0.5); R.circle(0, 0, 1.6, null, 1); });
    m.script(drum, t => ({ x: 0, y: 0, a: phi(t) }));
    const hooks = [0, 1, 2].map(k => { const h = m.kin(0, 0, 0, 2); h.label = 'hook ' + (k + 1); m.draw(h, R => { R.poly(hook, 'steel', 1.05); R.circle(0, 0, 0.9, 'paper', 1); });
      m.script(h, t => { const q = hookAt(k, phi(t), psi(t)); return { x: q.piv[0], y: q.piv[1], a: q.dir }; }); return h; });
    m.drawUnder(R => { R.circle(0, 0, RA, 'paper', 1.2); R.circle(0, 0, RA - 1.4, null, 0.5); for (const s of studs) { R.circle(s[0], s[1], rs, 'iron', 1.1); R.hatchPoly(window.MechKit.circlePts(rs, 16, s[0], s[1]), 0.7); R.circle(s[0], s[1], rs, null, 1.1); }
      R.text('A', 20, 14, { size: 12 }); R.text('D', studs[0][0] - 3.8, studs[0][1] + 1, { size: 11 }); R.text('D', studs[1][0] + 3.6, studs[1][1], { size: 11 }); R.text('D', studs[2][0] - 3.6, studs[2][1], { size: 11 }); });
    m.drawOver(R => { const t = m.phase(), a = phi(t), g = R.g;
      // the rope, on the drum's barrel: over the top, both ends hanging down; it moves with the barrel's surface
      const rb = 4.4, pts = [[-rb, -34]].concat(K.arcPts(0, 0, rb, PI, 0, 20), [[rb, -34]]); R.polyline(pts, 'ink', 4.2); R.polyline(pts, 'wood', 2.6);
      g.save(); R.path(pts, false); g.setLineDash([0.5, 2.5]); g.lineDashOffset = a * rb; g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(2.6); g.stroke(); g.restore();
      for (let k = 0; k < 3; k++) { const q = hookAt(k, a, psiMax), sp = rotP([2.2, -hw - 0.7], q.dir); R.circle(q.piv[0] + sp[0], q.piv[1] + sp[1], 0.6, 'iron', 0.8); }   // the stops
      R.text('B', 0, -8.5, { size: 11 });
      const u = mod(t, T); R.text(u < 3 ? 'working speed: the hooks lie in' : u < tc ? 'running away: the hooks fly out' : u < tBack ? 'a hook has caught a stud: the drum is stopped' : u < tRun ? 'backed off: the hooks fall in' : 'working speed again', 0, RA + 3.6, { size: 10 });
    });
    // checks
    m.touch('contact run: a hook catches a stud, and the cycle repeats (a whole number of thirds of a turn)', () => (ok && R1 ? 0 : 1) + Math.abs(drift - cyc * n3), 1e-6);
    m.touch('no hook ever passes into a stud', mm => Math.max(0, -gapAt(phi(mm.phase()), psi(mm.phase()))), 1e-3);
    m.touch('caught, a hook bears on a stud', mm => { const u = mod(mm.phase(), T); return u > tc + 0.01 && u < tBack ? Math.abs(gapAt(phi(mm.phase()), psi(mm.phase()))) : 0; }, 1e-3);
    m.touch('at working speed the hooks clear the studs', mm => { const u = mod(mm.phase(), T); return u < 3 || u > tRun ? Math.max(0, 1 - gapAt(phi(mm.phase()), psi(mm.phase()))) : 0; }, 1e-9);
    m.rel('at working speed the drum turns steadily, anticlockwise', mm => mm.phase(), drum, w0, 0.01, mm => { const u = mod(mm.phase(), T); return u < 2.9 || u > tRun + 0.1; });
    m.rel('caught, the drum stands', mm => mm.phase(), drum, 0, 0.01, mm => { const u = mod(mm.phase(), T); return u > tc + 0.02 && u < tBack - 0.02; });
    m.measure('Drum speed', () => { const u = mod(m.phase(), T); return (u <= tc ? wOf(u) : 0).toFixed(2) + ' rad/s'; });
    m.analysis = { cycle: T, input: { label: 'Time in the cycle', unit: 's', fn: mm => mod(mm.phase(), T) }, outputs: [{ label: 'Hooks flown out', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI }, { label: 'Drum', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI }], keys: ['travel', 'dwell'],
      extra: [{ label: 'Speed at the catch', unit: 'rad/s', reduce: 'value', fn: () => wOf(tc) }] };
    m.setView(...(o.view || [-RA - 3, -RA - 3, RA + 3, RA + 7]));
  };
  S[253] = fn();
  S[253].note = "The drum is stopped dead when a hook catches, then backed off by hand to begin again; the spring Brown recommends to soften the shock is not drawn. The drum's direction is chosen so the hooks take the load as struts.";
  S[253].params = [
    { key: 'RD', label: 'Studs D, radius', min: 18, max: 24, step: 0.25, value: 21, unit: 'mm' },
    { key: 'L', label: 'Hook arm length', min: 10, max: 15, step: 0.25, value: 13, unit: 'mm' },
    { key: 'psi', label: 'Hooks fly out by', min: 50, max: 85, step: 1, value: 72, unit: '°' }
  ];
  // how far out a hook's end reaches from the shaft when flown out: it must come to the studs
  S[253].feasible = p => { const b = (118 - p.psi) * PI / 180, reach = Math.max(...[[p.L, 0.9], [p.L + 0.4, 0], [p.L + 0.2, -2.6], [p.L - 1, -2.8]].map(q => { const r = rotP(q, b); return Math.hypot(9.5 + r[0], r[1]); }));
    return reach < p.RD - 2.2 + 0.2 ? 'Flown out, the hooks don’t reach the studs: lengthen them, let them fly out further or set the studs nearer in.' : null; };
})();
