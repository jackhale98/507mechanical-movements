/* No. 269: mutilated racks and spur gear: a frame with racks toothed in alternate stretches above and below a spur gear turns it first one way, then the other, as the frame goes along. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  const hyp = Math.hypot, inv = a => Math.tan(a) - a;
  /* Brown's figure: a frame, open at its left end and carried by a rod at its right, with racks along the inside of its top and bottom
     bars, each toothed only in stretches, a top stretch facing a plain part below and the other way about; the gear between them is
     turned one way by a top stretch and the other way by a bottom one. As he draws it the stretches follow straight on from one another
     (and at the right overlap), so the last tooth of one stretch is still in the gear while the first of the other comes in: the two
     racks then push the gear opposite ways and it jams. The smallest change that works: the end tooth of each stretch is left off, so
     that a plain gap lies between stretches, long enough that one rack has left the gear before the other reaches it. In the gap the gear
     stands.
     Built by contact, not by a formula: the gear (true 20 degree involute teeth) and the racks (straight-sided, the involute's own rack,
     with a little backlash) are shapes; the frame goes along its travel and back, and at each step whichever rack has come into the gear
     turns it, the way that rack pushes, just far enough to clear. Run until a full travel and return repeats itself. */
  const memo = new Map();
  function design(P) {
    const key = [P.z, P.m, P.gap, P.n].join();
    if (memo.has(key)) return memo.get(key);
    const z = 2 * Math.round(P.z / 2), m = P.m, n = Math.round(P.n), rg = m * z / 2, p = PI * m, pa = TAU / z;
    const al0 = 20 * PI / 180, rb = rg * Math.cos(al0), ra = rg + m, rf = rg - 1.25 * m, add = m, ded = 1.25 * m, tn = Math.tan(al0);
    // the gear: half the tooth's angular thickness at radius r (tooth centred on angle 0); radial below the base circle
    const psi = r => r <= rb ? PI / (2 * z) + inv(al0) : PI / (2 * z) + inv(al0) - inv(Math.acos(rb / r));
    const NR = 60, rs = [], ps = []; for (let i = 0; i <= NR; i++) { const r = Math.max(rb, rf) + (ra - Math.max(rb, rf)) * i / NR; rs.push(r); ps.push(psi(r)); }
    const psiB = ps[0], psiA = ps[NR];
    // radius of the gear along a ray at local angle th (a table over half a pitch)
    const NU = 600, RU = new Float64Array(NU + 1);
    for (let k = 0; k <= NU; k++) { const u = pa / 2 * k / NU; let r; if (u <= psiA) r = ra; else if (u > psiB) r = rf; else { let i = 0; while (i < NR && ps[i + 1] > u) i++; const f = (ps[i] - u) / (ps[i] - ps[i + 1] || 1); r = rs[i] + (rs[i + 1] - rs[i]) * f; } RU[k] = r; }
    const Rg = th => { const u = Math.abs(mod(th + pa / 2, pa) - pa / 2) / (pa / 2) * NU, i = Math.min(NU - 1, Math.floor(u)), v = u - i; return RU[i] * (1 - v) + RU[i + 1] * v; };
    // gear outline for drawing and for the gear-into-rack test
    const gOut = []; for (let k = 0; k < z; k++) { const c = k * pa, side = [];   // one flank from the root up to the tip, then the other from the tip down (so the outline never crosses itself)
      if (rf < rb) side.push([rf, psiB]); for (let i = 0; i <= NR; i++) side.push([rs[i], ps[i]]);
      for (const [r, a] of side) gOut.push([r * Math.cos(c - a), r * Math.sin(c - a)]);
      for (let i = side.length - 1; i >= 0; i--) { const [r, a] = side[i]; gOut.push([r * Math.cos(c + a), r * Math.sin(c + a)]); }
      for (let j = 1; j < 4; j++) { const a = c + psiB + (pa - 2 * psiB) * j / 4; gOut.push([rf * Math.cos(a), rf * Math.sin(a)]); } }
    let crossed = 0; for (let i = 0, k = gOut.length / z; i < k; i++) { const a = gOut[i], b = gOut[i + 1]; if (a[0] * b[1] - a[1] * b[0] < -1e-9) crossed++; }   // the outline must go steadily round the centre
    const gS = []; for (let i = 0; i < gOut.length; i++) { const a = gOut[i], b = gOut[(i + 1) % gOut.length], L = hyp(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / (0.16 * m)));
      for (let j = 0; j < k; j++) { const q = [a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]; if (hyp(q[0], q[1]) > rg - add - 0.05) gS.push(q); } }
    // the gear's points sorted into buckets by angle, so only those near the top or bottom are tried
    const NBK = 180, bk = [...Array(NBK)].map(() => []); for (const q of gS) bk[Math.floor(mod(Math.atan2(q[1], q[0]), TAU) / TAU * NBK) % NBK].push(q);
    // the racks: a tooth centred at frame coordinate f; half width at the pitch line hw (backlash taken off), flanks at 20 degrees
    const ds = 0.16 * m, bl = 0.04 * p, hw = p / 4 - bl / 2;
    const toothPts = (top) => { const s = top ? 1 : -1; return [[-(hw + ded * tn), s * (rg + ded)], [-(hw - add * tn), s * (rg - add)], [hw - add * tn, s * (rg - add)], [hw + ded * tn, s * (rg + ded)]]; };
    const tS = top => { const q = toothPts(top), o = []; for (let i = 0; i < 3; i++) { const a = q[i], b = q[i + 1], k = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / ds); for (let j = 0; j <= k; j++) o.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); } return o; };
    const samp = { true: tS(true), false: tS(false) };
    // stretches along the frame: top, bottom, top ..., the first tooth of each a whole pitch plus the gap after the last of the one before
    const groups = []; let f0 = 0; for (let i = 0; i < 3; i++) { const fs = []; for (let k = 0; k < n; k++) fs.push(f0 + k * p); groups.push({ top: i % 2 === 0, fs }); f0 += (n - 1) * p + (1 + P.gap) * p; }
    const teeth = []; for (const g of groups) for (const f of g.fs) teeth.push({ f, top: g.top });
    const fLo = groups[0].fs[0], fHi = groups[2].fs[n - 1];
    // depth of overlap between the gear (angle a) and the rack teeth of one side, the frame at X (a tooth at f is at x = f + X)
    const near = 1.6 * p + hw + ded, win = Math.ceil(0.8 / TAU * NBK);
    function depth(X, a, top, deep) { let w = 0; const c = Math.cos(a), s = Math.sin(a), sy = top ? 1 : -1, b0 = Math.floor(mod((top ? PI / 2 : -PI / 2) - a, TAU) / TAU * NBK);
      for (const t of teeth) { if (t.top !== top) continue; const cx = t.f + X; if (Math.abs(cx) > near) continue;
        for (const q of samp[top]) { const x = q[0] + cx, y = q[1], r = hyp(x, y); if (r >= ra) continue; const th = Math.atan2(y * c - x * s, x * c + y * s), R0 = Rg(th);
          if (r < R0) { if (!deep) return 1; w = Math.max(w, R0 - r); } }
        for (let j = -win; j <= win; j++) for (const q of bk[(b0 + j + NBK) % NBK]) { const x = q[0] * c - q[1] * s - cx, y = sy * (q[0] * s + q[1] * c);
          if (y <= rg - add) continue; const e = hw + (y - rg) * tn - Math.abs(x); if (e > 0) { if (!deep) return 1; w = Math.max(w, Math.min(e * Math.cos(al0), y - (rg - add))); } } }
      return w; }
    // the contact run over one travel and return of the frame
    const Xa = -fHi - 2 * p - 0.5, Xb = -fLo + 2 * p + 0.5, NS = 360, Xi = i => Xa + (Xb - Xa) * i / NS;
    let jam = 0, jamAt = null; const eps = pa / 60;
    let last = eps; // (the last step's turn is the first guess at this one's)
    const push = (X, a, top, dir) => { if (!depth(X, a, top, false)) return a; let lo = 0, hi = last * 1.02; while (depth(X, a + dir * hi, top, false)) { lo = hi; hi += lo > last * 1.5 ? eps : last * 0.04 + 1e-5; if (hi > pa) { if (!jam) jamAt = [X, a, top, dir]; jam = 1; return a; } }
      if (!lo && !depth(X, a + dir * hi * 0.94, top, false)) hi *= 0.94; else if (!lo) lo = hi * 0.94;
      while (hi - lo > 2e-6) { const md = (lo + hi) / 2; if (depth(X, a + dir * md, top, false)) lo = md; else hi = md; } last = Math.max(hi, 1e-4); return a + dir * hi; };
    const step = (X, sg, a, D, i) => { const b0 = a; a = push(X, a, true, -sg); const b1 = a; a = push(X, a, false, sg); if (a !== b1 && depth(X, a, true, false)) { if (!jam) jamAt = ['both', X, a]; jam = 1; }
      if (D) D[i] = b1 !== b0 ? 1 : a !== b1 ? -1 : 0; return a; };
    const run = a0 => { const F = new Float64Array(NS + 1), B = new Float64Array(NS + 1), dF = new Int8Array(NS + 1), dB = new Int8Array(NS + 1); let a = a0;
      for (let i = 0; i <= NS; i++) { a = step(Xi(i), 1, a, dF, i); F[i] = a; }
      for (let i = NS; i >= 0; i--) { a = step(Xi(i), -1, a, dB, i); B[i] = a; }
      return { F, B, dF, dB, end: a }; };
    // how the gear stands at the start is settled by the last stretch to turn it on the way back: run that first, then the whole
    let a00 = 0; for (const s0 of [0.37, 0.12, 0.62, 0.87]) { jam = 0; a00 = s0 * pa; for (let i = Math.round(NS * 0.36); i >= 0 && !jam; i--) a00 = step(Xi(i), -1, a00); if (!jam) break; } jam = 0; jamAt = null;
    let R = run(a00), runs = 1; while (runs < 5 && Math.abs(R.end - R.F[0]) > 1e-5) { R = run(R.end); runs++; }
    const perr = Math.abs(R.end - R.F[0]);
    let worst = 0; for (let i = 0; i <= NS; i += 7) for (const T of [R.F, R.B]) worst = Math.max(worst, depth(Xi(i), T[i], true, true), depth(Xi(i), T[i], false, true));
    const D = { jamAt: () => jamAt, runs, z, m, n, rg, p, pa, ra, rf, add, ded, hw, tn, gOut, groups, teeth, toothPts, depth, Xa, Xb, NS, R, jam, perr, worst, crossed, fLo, fHi };
    memo.set(key, D); if (memo.size > 12) memo.delete(memo.keys().next().value);
    return D;
  }
  S[269] = m => {
    const P = m.params, D = m._D = design(P), { rg, p, Xa, Xb, NS, R, ded, groups } = D, T = 12;
    m.baseSpeed = 1;
    // the frame goes along and back in T seconds; s < 1/2 going right
    const sOf = t => mod(t, T) / T, Xof = t => Xa + (Xb - Xa) * (1 - Math.cos(TAU * sOf(t))) / 2;
    const look = (t, which) => { const s = sOf(t), u = (Xof(t) - Xa) / (Xb - Xa) * NS, i = Math.max(0, Math.min(NS - 1, Math.floor(u))), v = u - i, A = s < 0.5 ? R.F : R.B, Dd = s < 0.5 ? R.dF : R.dB;
      if (which === 'd') return Dd; return A[i] * (1 - v) + A[i + 1] * v; };
    const gearAng = t => look(t, 'a');
    // who is driving at this instant (with a margin of a few steps at each end of a drive)
    const driving = (t, code) => { const s = sOf(t), u = (Xof(t) - Xa) / (Xb - Xa) * NS, i = Math.round(u), Dd = s < 0.5 ? R.dF : R.dB;
      for (let j = i - 3; j <= i + 3; j++) if (j < 0 || j > NS || Dd[j] !== code) return false; return true; };
    const yIn = rg + ded, bar = 2.2, fL = D.fLo - 2.2 * p, fR = D.fHi + 2.2 * p;
    // the rod's guide, fixed, at the right of the frame's farthest travel; the rod long enough to stay in it all the way
    const gx = fR + Xb + bar + 6, rodL = gx + 6 - (fR + Xa + bar + 0.6);
    const frame = m.kin(0, 0, 0, 1); frame.label = 'frame';
    const rackShape = top => { const s = top ? 1 : -1, pts = [[fL, s * (yIn + bar)], [fL, s * yIn]];
      for (const t of D.teeth.filter(t => t.top === top).sort((a, b) => a.f - b.f)) for (const q of D.toothPts(top)) pts.push([q[0] + t.f, q[1]]);
      pts.push([fR, s * yIn], [fR, s * (yIn + bar)]); return pts; };
    const topR = rackShape(true), botR = rackShape(false);
    m.draw(frame, R2 => { R2.poly(topR, 'iron', 1.1); R2.poly(botR, 'iron', 1.1); R2.rect(fR, -yIn - bar, bar + 0.6, 2 * (yIn + bar), 'iron', 1.1);
      R2.rect(fR + bar + 0.6, -1.4, rodL, 2.8, 'steel', 1); });
    m.script(frame, t => ({ x: Xof(t), y: 0, a: 0 }));
    const gear = m.kin(0, 0, 0, 2); gear.label = 'spur gear';
    m.draw(gear, R2 => { R2.gearBody(D.gOut, rg, D.m, 'brass', 'spokes', Math.max(0.5, rg * 0.09)); });
    m.script(gear, t => ({ x: 0, y: 0, a: gearAng(t) }));
    m.addPin(gear, m.ground, 0, 0);
    m.drawUnder(R2 => { R2.rect(gx, -3.2, 2.2, 6.4, 'iron', 1); R2.hatchRect(gx + 2.2, -3.2, 1.4, 6.4, 1.1); });
    m.drawOver(R2 => { const t = m.phase(), right = sOf(t) < 0.5, st = driving(t, 1) ? 'top rack drives: the gear turns ' + (right ? 'clockwise' : 'anticlockwise') :
        driving(t, -1) ? 'bottom rack drives: the gear turns ' + (right ? 'anticlockwise' : 'clockwise') : 'plain gap: the gear stands';
      R2.text(st, 0, -yIn - bar - 3.6, { size: 10 }); const w = gearAng(t + 0.02) - gearAng(t); if (Math.abs(w) > 1e-4) R2.arrowArc(0, 0, rg * 0.62, w > 0 ? -2.2 : -0.9, w > 0 ? -0.9 : -2.2); });
    // ---- what must hold
    m.touch('contact run: no jam (the two racks never push the gear at once), and the gear back where it began after a travel and return', () => D.jam + D.perr, 1e-4);
    m.touch('no tooth ever cuts into another, all along the travel (worst overlap)', () => D.worst, 0.03);
    m.touch('the gear’s outline goes steadily round without crossing itself', () => D.crossed, 0);
    m.touch('the teeth do not cut into each other in this frame', mm => { const t = mm.phase(); return Math.max(D.depth(Xof(t), gearAng(t), true, true), D.depth(Xof(t), gearAng(t), false, true)); }, 0.03);
    const inside = (t, top) => { const f = -Xof(t); return groups.some(g => g.top === top && f > g.fs[0] && f < g.fs[g.fs.length - 1]); };
    m.rel('driven by a top stretch, the gear turns clockwise as the frame goes right, its pitch circle rolling on the rack (within a few % as the teeth hand over)', mm => Xof(mm.phase()), gear, -1 / rg, 0.03, mm => sOf(mm.phase()) < 0.5 && inside(mm.phase(), true));
    m.rel('driven by a bottom stretch, it turns anticlockwise as the frame goes right', mm => Xof(mm.phase()), gear, 1 / rg, 0.03, mm => sOf(mm.phase()) < 0.5 && inside(mm.phase(), false));
    m.measure('Gear per stretch of ' + D.n + ' teeth', () => ((Math.max(...R.F) - Math.min(...R.F)) * 180 / PI).toFixed(0) + '° (largest swing)');
    m.analysis = { cycle: T, input: { label: 'Frame (to the right)', unit: 'mm', fn: mm => Xof(mm.phase()) - Xa },
      outputs: [{ label: 'Gear (anticlockwise)', unit: '°', fn: mm => gearAng(mm.phase()) * 180 / PI }], keys: ['travel', 'dwell'],
      notes: ['While a stretch drives, the gear’s pitch circle rolls on the rack: ' + (180 / PI / rg).toFixed(1) + '° of gear for each mm of frame. In the plain gaps the gear stands, but nothing holds it there: in a working machine a light spring or friction brake would keep it from being knocked out of step.'] };
    // the view: the gear and the racks about it, large; the frame's ends and the rod's guide pass out of it at the ends of the travel
    // (the whole travel is several times the gear's size: shown entire, the mechanism would be too small to read)
    const vy0 = -yIn - bar - 6, vy1 = yIn + bar + 2.5, vw = 2.1 * (vy1 - vy0);
    m.setView(-0.42 * vw, vy0, 0.58 * vw, vy1);
  };
  S[269].params = [
    { key: 'z', label: 'Teeth on the gear (even)', min: 18, max: 26, step: 2, value: 18, unit: '' },
    { key: 'm', label: 'Module (tooth size)', min: 0.5, max: 1.2, step: 0.05, value: 0.8, unit: 'mm' },
    { key: 'n', label: 'Teeth in each stretch', min: 2, max: 6, step: 1, value: 4, unit: '' },
    { key: 'gap', label: 'Plain gap between stretches', min: 3.5, max: 6, step: 0.25, value: 3.5, unit: 'pitches' }
  ];
  S[269].feasible = p => design(p).jam ? 'With this gap a tooth of one rack meets the gear out of step and it jams: make the plain gap longer (four and a half pitches always works).' : null;
  S[269].note = 'As Brown draws it the stretches of teeth follow straight on from one another (at the right they even overlap), so a tooth of one rack is still among the gear’s teeth when the first tooth of the other rack arrives, and the two push the gear opposite ways: it jams. Here a plain gap of three and a half pitches is left between stretches, so that each rack is clear of the gear’s tips before the other touches it; in the gap the gear stands, held by nothing.';
})();
