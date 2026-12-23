/* No. 205: a wheel driven by a pinion of two teeth: two single-lobed cams on the pinion's shaft, one before and one behind the wheel, each working its own row of teeth. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: the wheel's rim carries two series of teeth, alternately long (on the near side, standing across the rim) and short
     (on the far side); below it the pinion is two pear-shaped cams on one shaft, the near one seen, the far one (half a turn round)
     outlined behind it. Each cam, once a turn, sweeps one tooth of its own series through half the spacing of that series; the other cam
     then takes the next tooth of the other series, so the wheel moves on continuously, two teeth per turn of the pinion.
     The wheel is made to turn uniformly (2/N turn per turn of the pinion) and each cam's outline is cut from a pear shape by removing
     every point that any tooth of its own series passes through in a whole turn (cut along rays from the shaft): so a cam can never strike
     a tooth, and where the cut was made it is the envelope of the tooth it drives. The checks measure that some tooth is always bearing on
     its cam, and that neither cam enters its teeth. Near cam and near teeth solid, far cam and far teeth drawn lighter. */
  const CACHE = new Map();
  const twoToothPinion = (o = {}) => m => {
    const N = o.N ?? 24, R = o.R ?? 20, d = o.d ?? 26.5, P = [0, -d];
    const tw = o.tw ?? 1.8, front = [R - 2, R + 3.6], back = [R + 0.3, R + 2.4];
    const k = 2 / N; // wheel turns per pinion turn
    m.baseSpeed = o.speed ?? 1.2;
    const thW = ph => k * ph + (o.w0 ?? 0), psi = ph => -ph;                     // wheel anticlockwise, pinion clockwise
    const toothRect = (ang, r0, r1) => { const c = Math.cos(ang), s = Math.sin(ang), nx = -s * tw / 2, ny = c * tw / 2;
      return [[r0 * c + nx, r0 * s + ny], [r1 * c + nx, r1 * s + ny], [r1 * c - nx, r1 * s - ny], [r0 * c - nx, r0 * s - ny]]; };
    const series = (ph, which) => { const out = [], base = thW(ph) + (which ? TAU / N : 0), rr = which ? back : front; // which 0: near (long) teeth
      for (let j = 0; j < N / 2; j++) { const a = base + j * 2 * TAU / N; if (Math.abs(K.wrap(a + PI / 2)) > 1.1) continue; out.push(toothRect(a, rr[0], rr[1])); } return out; };
    // carve a cam (in the pinion's frame) from a pear: hub disc + lobe disc, along rays from the shaft
    const NR = 540, hub = o.hub ?? 3.2, lobeC = o.lobeC ?? 7, lobeR = o.lobeR ?? 6.4;
    const pear = a => { const b = lobeC * Math.cos(a), disc = b * b - (lobeC * lobeC - lobeR * lobeR); const lobe = disc >= 0 ? b + Math.sqrt(disc) : 0; return Math.max(hub, lobe); };
    const rayHit = (a, poly) => { // first distance along the ray at angle a from the origin into a convex polygon (Infinity if none)
      const dx = Math.cos(a), dy = Math.sin(a); let tin = -Infinity, tout = Infinity;
      for (let i = 0; i < poly.length; i++) { const A = poly[i], B = poly[(i + 1) % poly.length], ex = B[0] - A[0], ey = B[1] - A[1], nx = ey, ny = -ex; // outward normal
        const den = nx * dx + ny * dy, num = nx * (A[0]) + ny * (A[1]); // n.(t d - A) <= 0 inside (with consistent orientation)
        if (Math.abs(den) < 1e-12) { if (num < 0) return Infinity; continue; } const t = num / den; if (den > 0) tout = Math.min(tout, t); else tin = Math.max(tin, t); }
      return tin <= tout && tout > 0 ? Math.max(0, tin) : Infinity; };
    const orient = poly => { let s = 0; for (let i = 0; i < poly.length; i++) { const A = poly[i], B = poly[(i + 1) % poly.length]; s += A[0] * B[1] - B[0] * A[1]; } return s > 0 ? poly : poly.slice().reverse(); }; // make anticlockwise (edge normals (ey, -ex) point out)
    const carve = (which, a0) => { const rho = new Float64Array(NR); for (let i = 0; i < NR; i++) rho[i] = pear(i / NR * TAU - a0);
      const NS = 720, at = new Float64Array(NR).fill(-1), inCam = ph => { const ps = psi(ph) + (which ? PI : 0), c = Math.cos(-ps), sn = Math.sin(-ps); // the teeth near by, in the cam's frame
        return series(ph, which).map(t => orient(t.map(q => { const x = q[0] - P[0], y = q[1] - P[1]; return [x * c - y * sn, x * sn + y * c]; }))); };
      for (let s = 0; s < NS; s++) { const ph = s / NS * TAU;
        for (const loc of inCam(ph)) {
          let lo = Infinity, hi = -Infinity; const a0r = Math.atan2(loc[0][1], loc[0][0]); for (const q of loc) { const t = a0r + K.wrap(Math.atan2(q[1], q[0]) - a0r); lo = Math.min(lo, t); hi = Math.max(hi, t); }
          if (hi - lo > PI) { lo = 0; hi = TAU; }
          for (let j = Math.floor(lo / TAU * NR) - 1; j <= Math.ceil(hi / TAU * NR) + 1; j++) { const i = mod(j, NR), h = rayHit(i / NR * TAU, loc); if (h < rho[i]) { rho[i] = h; at[i] = s; } } } }
      // each ray's deepest cut, found again between the steps (else the edge would be jagged), and the clearance
      const near = Array.from({ length: 8 * NS }, () => null), fine = k => near[k = mod(k, 8 * NS)] || (near[k] = inCam(k / 8 / NS * TAU));
      for (let i = 0; i < NR; i++) { if (at[i] < 0) continue; const a = i / NR * TAU; for (let k = -8; k <= 8; k++) for (const loc of fine(at[i] * 8 + k)) rho[i] = Math.min(rho[i], rayHit(a, loc)); rho[i] = Math.max(1.6, rho[i] - 0.04); }
      const pts = []; for (let i = 0; i < NR; i++) { const a = i / NR * TAU; pts.push([rho[i] * Math.cos(a), rho[i] * Math.sin(a)]); } return pts; };
    const a0 = o.lobeAt ?? 1.8; // where the pear's lobe points in the cam's frame (tuned so the lobe meets its teeth)
    const key = JSON.stringify([N, R, d, tw, hub, lobeC, lobeR, a0]); let cams = CACHE.get(key); // the carving costs a few hundred ms: once per set of dimensions
    if (!cams) { cams = [carve(0, a0), carve(1, a0)]; CACHE.set(key, cams); }
    const [camF, camB] = cams;
    // contact measure: least gap between a cam and the teeth of its series
    const gapOf = (ph, which) => { const cam = which ? camB : camF, ps = psi(ph) + (which ? PI : 0), c = Math.cos(ps), s = Math.sin(ps); let best = Infinity, inside = 0;
      for (const t of series(ph, which)) { const loc = orient(t.map(q => { const x = q[0] - P[0], y = q[1] - P[1]; return [x * c + y * s, -x * s + y * c]; }));
        // only the rays that can meet this tooth: those within its angular span seen from the shaft
        let lo = Infinity, hi = -Infinity; const a0r = Math.atan2(loc[0][1], loc[0][0]); for (const q of loc) { const t = a0r + K.wrap(Math.atan2(q[1], q[0]) - a0r); lo = Math.min(lo, t); hi = Math.max(hi, t); }
        if (hi - lo > PI) { lo = 0; hi = TAU; }
        for (let j = Math.floor(lo / TAU * NR) - 1; j <= Math.ceil(hi / TAU * NR) + 1; j++) { const i = mod(j, NR), a = i / NR * TAU, r = Math.hypot(cam[i][0], cam[i][1]), h = rayHit(a, loc); if (h < r - 0.08) inside = Math.max(inside, r - h); if (isFinite(h)) best = Math.min(best, h - r); } }
      return { best, inside }; };
    // drawing
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'wheel';
    const drawWheel = R2 => { const g = R2.g; g.save(); g.globalAlpha = 0.5; for (let j = 0; j < N / 2; j++) { const a = (2 * j + 1) * TAU / N; R2.poly(toothRect(a, back[0] - 0.6, back[1]), 'iron', 1); } g.restore();
      R2.circle(0, 0, R, 'paper', 1.3); R2.circle(0, 0, 5.4, 'paper', 1.1); R2.circle(0, 0, 2.6, 'iron', 1); R2.hatchPoly(K.arcPts(0, 0, 2.6, 0, TAU, 20), 0.8);
      for (let j = 0; j < N / 2; j++) { const a = 2 * j * TAU / N; R2.poly(toothRect(a, front[0], front[1]), 'paper', 1.1); } };
    m.draw(wheel, drawWheel);
    m.script(wheel, ph => ({ x: 0, y: 0, a: thW(ph) }));
    m.addPin(wheel, m.ground, 0, 0);
    const cb = m.kin(P[0], P[1], 0, 2); cb.label = 'far cam';
    m.draw(cb, R2 => { const g = R2.g; g.save(); g.globalAlpha = 0.45; R2.poly(camB, 'steel', 1); g.restore(); });
    m.script(cb, ph => ({ x: P[0], y: P[1], a: psi(ph) + PI }));
    const cf = m.kin(P[0], P[1], 0, 3); cf.label = 'near cam';
    m.draw(cf, R2 => { R2.poly(camF, 'steel', 1.2); R2.circle(0, 0, 2.2, 'paper', 1); R2.circle(0, 0, 0.8, 'ink', 0.5); });
    m.script(cf, ph => ({ x: P[0], y: P[1], a: psi(ph) }));
    m.addPin(cf, m.ground, P[0], P[1]);
    // the enlarged view of the pinion and the teeth it works, at the right: the cam now driving is outlined in red
    const F = [0, -21.5], Ri = 17, M = 2, Cx = R + 6 + Ri + 2, Cy = -d + 4 + Ri;
    m.drawOver(R2 => { const ph = m.phase(), gf = gapOf(ph, 0).best, gb = gapOf(ph, 1).best, near = gf < gb, g = R2.g;
      R2.arrowArc(0, 0, 9, -0.9, 0.2, 'accent'); // the wheel: anticlockwise
      R2.arrowArc(P[0], P[1], 7.5, -PI / 2 + 0.9, -PI / 2 - 0.9, 'accent'); // the pinion: clockwise
      { const r = 7.5, q = Math.atan2(Cy - F[1], Cx - F[0]), dd = Math.hypot(Cx - F[0], Cy - F[1]), b = Math.asin((Ri - r) / dd);
        g.save(); g.setLineDash([R2.lw(4), R2.lw(3)]); g.beginPath(); g.arc(F[0], F[1], r, 0, TAU); g.strokeStyle = R2.col('ink'); g.lineWidth = R2.lw(1); g.stroke();
        for (const sg of [1, -1]) { const n = q + sg * (PI / 2 + b); R2.line(F[0] + r * Math.cos(n), F[1] + r * Math.sin(n), Cx + Ri * Math.cos(n), Cy + Ri * Math.sin(n), 0.8, 'faint'); } g.restore(); }
      g.save(); g.beginPath(); g.arc(Cx, Cy, Ri, 0, TAU); g.fillStyle = R2.col('paper'); g.fill(); g.clip();
      const px = R2.px; R2.px = px / M; g.translate(Cx, Cy); g.scale(M, M); g.translate(-F[0], -F[1]);
      g.save(); g.rotate(thW(ph)); drawWheel(R2); g.restore();
      g.save(); g.translate(P[0], P[1]); g.rotate(psi(ph) + PI); g.globalAlpha = 0.45; R2.poly(camB, 'steel', 1); g.globalAlpha = 1; if (!near) R2.polyline(camB, 'accent', 2.2, true); g.restore();
      g.save(); g.translate(P[0], P[1]); g.rotate(psi(ph)); R2.poly(camF, 'steel', 1.2); if (near) R2.polyline(camF, 'accent', 2.2, true); R2.circle(0, 0, 2.2, 'paper', 1); R2.circle(0, 0, 0.8, 'ink', 0.5); g.restore();
      R2.px = px; g.restore(); R2.circle(Cx, Cy, Ri, null, 1.6);
      R2.text('pinion and teeth, enlarged', Cx, Cy - Ri - 4, { size: 9.5 });
      R2.text(near ? 'the near cam drives' : 'the far cam drives', Cx, R + 2.5, { size: 11 }); R2.text(near ? 'a long tooth' : 'a short tooth', Cx, R - 2.5, { size: 11 });
      R2.text('far teeth and cam drawn light', Cx, Cy - Ri - 9, { size: 9 }); });

    // checks
    m.rel('the wheel turns 2/' + N + ' of a turn (two teeth) per turn of the pinion, the other way', cf, wheel, -k, 1e-6);
    m.touch('at every moment a cam bears on a tooth of its own series', mm => { const ph = mm.phase(); return Math.max(0, Math.min(gapOf(ph, 0).best, gapOf(ph, 1).best)); }, 0.12);
    m.touch('neither cam ever enters a tooth', mm => { const ph = mm.phase(); return Math.max(gapOf(ph, 0).inside, gapOf(ph, 1).inside); }, 0.05);
    m.setView(-R - 6, -d - 12, R + 6 + 2 * Ri + 4, R + 6);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => (thW(mm.phase()) - thW(0)) * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Gap between cams and teeth, greatest (0 = always one bearing)', unit: 'mm', reduce: 'max', fn: mm => Math.max(0, Math.min(gapOf(mm.phase(), 0).best, gapOf(mm.phase(), 1).best)) }]
    };
  };
  // no tunable dimensions: the cams are cut to suit Brown's proportions (other tooth counts need the pear re-aimed, and the cutting is slow)
  S[205] = twoToothPinion();
})();
