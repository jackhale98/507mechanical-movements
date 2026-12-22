/* No. 357: Anderson's gyroscope governor: a heavy wheel spun by a pinion running round a fixed toothed circle is carried round by the revolving frame; the faster it goes, the more the gyroscopic moment tilts its axle against a spring, and the axle works the valve rod. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown's figure: the frame H turns about the upright axis, driven by the bevel gearing below; the wheel A is on the piece B
     of its axle, which is hinged to H at its middle; a universal joint joins B to B¹, whose pinion I runs round the fixed toothed
     circle G, so as H goes round, A spins fast. The gyroscopic moment of a wheel carried round while it spins (I w Omega, both
     rates proportional to H's speed, so it grows as the speed squared) tilts B, its outer end rising against the spring L
     (through the levers N and rod P); the outer end works the valve rod through the rods C, D.
     Drawn in the frame H (the view turns with it, so H stands still and the fixed circle G is seen going round); the engine's
     speed is made to rise and fall slowly, and the tilt shown is the balance of the gyroscopic moment against the spring at
     each speed (the wheel's own swing about its hinge being taken as quick to settle). */
  S[357] = m => {
    const { RG, rI, gain } = m.params, b1 = 13, b2 = 20, wA = 9, dA = 30, Lc = 34, Np = [-24, 40], n1 = 12, n2 = 14, Lp = 18, xI = -RG + 2;
    const O0 = 1, eps = 0.3, Tm = 9;                                                     // engine speed: Omega0 (1 ± 0.3), slowly
    m.baseSpeed = 1;
    const Om = t => O0 * (1 + eps * Math.sin(t / Tm)), psiH = t => O0 * (t + eps * Tm * (1 - Math.cos(t / Tm)));
    const ph0 = -0.12;                                                                   // the axle's tilt with no speed (spring at rest)
    const tilt = t => { const w = Om(t) / O0, f = x => gain * w * w * Math.cos(x) - (x - ph0); let lo = ph0, hi = 1.2; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const spin = t => psiH(t) * RG / rI;
    const pose = t => { const ph = tilt(t), u = [Math.cos(ph), Math.sin(ph)], E = [b2 * u[0], b2 * u[1]], J = [-b1 * u[0], -b1 * u[1]], D = [0, E[1] + Math.sqrt(Lc * Lc - E[0] * E[0])];
      let lo = -1.2, hi = 1.4; const nr = a => [Np[0] + n1 * Math.cos(a), Np[1] + n1 * Math.sin(a)]; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (dist(nr(mid), D) > Lp) lo = mid; else hi = mid; }
      const nu = (lo + hi) / 2; return { ph, u, E, J, D, nu, Nr: nr(nu), Nl: [Np[0] - n2 * Math.cos(nu), Np[1] - n2 * Math.sin(nu)] }; };
    const Lanchor = [-RG - 4, 30];
    m.drawUnder(R => { const g = R.g;
      // the frame H: a broad loop from the top bearing round to the spindle below
      const outer = [], inner = []; for (let i = 0; i <= 40; i++) { const a = -PI / 2 + i / 40 * TAU, rx = RG + 6, ry = 30; outer.push([rx * Math.cos(a) * (a > 0 && a < PI ? 1 : 0.85), 22 + ry * Math.sin(a) * (a > 0 && a < PI ? 1.25 : 1.5)]); }
      for (let i = 40; i >= 0; i--) { const p = outer[i]; inner.push([p[0] * 0.9, 22 + (p[1] - 22) * 0.9]); }
      R.poly(outer.concat(inner), 'iron', 1.2);
      R.rect(-3, -38, 6, 16, 'iron', 1.1); R.rect(-1.4, 58, 2.8, 8, 'steel', 1);
      R.rect(-14, -48, 28, 4, 'iron', 1); R.ground(-30, -48, 30, -48); R.rect(-12, -44, 4, 10, 'iron', 1); R.rect(8, -44, 4, 10, 'iron', 1);
      R.rect(xI - 5, -3.4, 6, 3, 'iron', 0.9);
      // the fixed toothed circle G, seen edgewise: its front teeth go by as H turns
      const ps = psiH(m.phase());
      R.rect(-RG - 4, -7, 2 * RG + 8, 3.4, 'brass', 1); for (let k = 0; k < 48; k++) { const lam = k / 48 * TAU - ps; if (Math.cos(lam) < 0) continue; const x = (RG + 2) * Math.sin(lam); R.line(x, -7, x, -3.6, 0.6); }
    });
    m.drawOver(R => { const t = m.phase(), q = pose(t), g = R.g, sp = spin(t), ps = psiH(t);
      // B¹ with the pinion I at its end, on the fixed circle; the universal joint
      const Ib = [xI, -2.5]; bar(R, Ib, q.J, 2, 'steel');
      g.save(); g.translate(Ib[0], Ib[1]); g.rotate(Math.atan2(q.J[1] - Ib[1], q.J[0] - Ib[0]) - PI / 2); K.drumSide(R, 0, 0, 4, 7, sp, { r: rI, fill: 'brass', teeth: true, pitch: 1.4, shaft: false }); g.restore();
      R.circle(q.J[0], q.J[1], 2.2, 'paper', 1); R.line(q.J[0] - 1.6, q.J[1] - 1.6, q.J[0] + 1.6, q.J[1] + 1.6, 0.8); R.line(q.J[0] - 1.6, q.J[1] + 1.6, q.J[0] + 1.6, q.J[1] - 1.6, 0.8);
      // B and the wheel A on it, seen edgewise, its face running with its spin
      bar(R, q.J, q.E, 2.4, 'steel');
      g.save(); g.rotate(q.ph); K.drumSide(R, 0, 0, wA, dA, -sp, { r: dA / 2, fill: 'iron', shaft: false, pitch: 2.4 }); g.restore();
      R.circle(0, 0, 1.6, 'paper', 1);
      // rods C and the valve rod D; levers N, rod P and the spring L
      bar(R, q.E, q.D, 1.6, 'steel'); R.rect(-1, q.D[1], 2, 66 - q.D[1], 'steel', 0.9); R.circle(q.D[0], q.D[1], 1.3, 'paper', 1);
      bar(R, q.Nr, q.D, 1.4, 'steel'); bar(R, q.Nl, q.Nr, 2, 'iron'); R.pinAt(Np[0], Np[1]);
      const sx = Lanchor[0], sy = Lanchor[1], dx = q.Nl[0] - sx, dy = q.Nl[1] - sy, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, zz = [[sx, sy]];
      for (let i = 1; i < 14; i++) { const f = i / 14, s2 = (i % 2 ? 1 : -1) * 1.6; zz.push([sx + dx * f + nx * s2, sy + dy * f + ny * s2]); } zz.push([q.Nl[0], q.Nl[1]]); R.polyline(zz, 'ink', 1);
      R.text('A', -(dA / 2 + 4) * q.u[1], (dA / 2 + 4) * q.u[0], { size: 11 }); R.text('B', q.J[0] * 0.68, q.J[1] * 0.68 + 4.5, { size: 11 }); R.text('B¹', (Ib[0] + q.J[0]) / 2, (Ib[1] + q.J[1]) / 2 + 4, { size: 11 }); R.text('C', (q.E[0] + q.D[0]) / 2 + 3.5, (q.E[1] + q.D[1]) / 2, { size: 11 }); R.text('D', 3.5, q.D[1] + 2, { size: 11 });
      R.text('G', RG + 1, -12, { size: 11 }); R.text('H', RG - 2, 30, { size: 11 }); R.text('I', xI - 3, 4, { size: 11 }); R.text('L', sx - 4, sy + 5, { size: 11 }); R.text('N', Np[0] + 1, Np[1] + 5, { size: 11 }); R.text('P', (q.Nr[0] + q.D[0]) / 2 - 2, (q.Nr[1] + q.D[1]) / 2 + 3.5, { size: 11 });
      R.text('speed ' + (Om(t) / O0 * 100).toFixed(0) + '% · valve rod ' + (q.D[1] - pose(0).D[1] >= 0 ? '+' : '−') + Math.abs(q.D[1] - pose(0).D[1]).toFixed(1), 0, -54, { size: 10 }); });
    // ---- what must hold
    const t = () => m.phase();
    m.rel('the wheel spins RG/rI times as fast as the frame goes round (pinion I rolling on the fixed circle G)', () => psiH(t()), () => spin(t()), RG / rI, 1e-9);
    m.touch('the tilt balances the gyroscopic moment (∝ speed² × cos tilt) against the spring', () => { const ph = tilt(t()), w = Om(t()) / O0; return gain * w * w * Math.cos(ph) - (ph - ph0); }, 1e-9);
    m.touch('faster, the more the axle tilts (and the valve rod rises)', () => { const a = t(), h = 0.05, dO = Om(a + h) - Om(a), dP = pose(a + h).D[1] - pose(a).D[1]; return dO * dP < -1e-12 ? 1 : 0; }, 0.5);
    m.touch('the rods C and P and the levers keep their lengths; the valve rod keeps to the axis', () => { const q = pose(t()); return Math.abs(dist(q.E, q.D) - Lc) + Math.abs(dist(q.Nr, q.D) - Lp) + Math.abs(q.D[0]); }, 1e-6);
    m.setView(-RG - 12, -58, RG + 10, 68);
    m.analysis = {
      force: false, // no force block: a governor: the engine's steam does the work and the gyroscope only regulates the valve; the input is time, not an effort
      input: { label: 'Time', unit: '°', fn: () => t() * 180 / PI }, cycle: TAU * Tm,
      outputs: [{ label: 'Valve rod (rise)', unit: 'mm', fn: () => pose(t()).D[1] - pose(0).D[1] }, { label: 'Axle B (tilt)', unit: '°', fn: () => tilt(t()) * 180 / PI }, { label: 'Speed (of the mean)', unit: '%', fn: () => Om(t()) / O0 * 100 }],
      keys: ['travel'],
      notes: ['The wheel’s spin is ' + (RG / rI).toFixed(1) + ' times the frame’s turning; the gyroscopic moment I w Omega therefore grows as the square of the engine’s speed, like the centrifugal force on a ball governor.']
    };
  };
  S[357].params = [
    { key: 'RG', label: 'Toothed circle G, radius', min: 30, max: 44, step: 1, value: 38, unit: 'mm' },
    { key: 'rI', label: 'Pinion I, radius', min: 2.5, max: 6, step: 0.25, value: 3.5, unit: 'mm' },
    { key: 'gain', label: 'Gyroscopic moment ÷ spring, at mean speed', min: 0.28, max: 0.6, step: 0.02, value: 0.3, unit: 'rad' }
  ];
  S[357].note = 'Shown in the revolving frame, so that the frame stands still and the fixed toothed circle is seen going round; the tilt at each speed is the steady balance of the gyroscopic moment against the spring. Brown’s figure is simplified: one lever N, one rod P.';
})();
