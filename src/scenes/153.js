/* No. 153: studs on a turning disk push a bar one way by a projection under it; the next stud lifts an elbow lever that strikes a stud on the bar and returns it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* Brown's view, face on: the bar runs on two rollers above the disk; a short projection hangs from its under side; the elbow lever is
     pivoted at the left of the disk, its long arm reaching up to the stud on the front of the bar and its short arm lying across the disk.
     The disk turns clockwise. A stud passing over the top catches the projection and carries the bar to the right until it drops below it.
     Half a turn on, the other stud comes up the left side under the short arm and lifts it: the long arm swings left, meets the bar's stud
     and drives the bar back. When the stud slides off the arm's end the lever falls back on its stop (a small pin added here; Brown does
     not show what the lever rests on). Contacts are computed: the stud against the projection's face and corner, the stud under the arm
     (flank or rounded end), the arm's flank against the bar's stud. The bar's position and the lever's angle over one stud period are found
     once by sweeping these contacts (the bar stays where it was left until something pushes it) and then looked up from the phase. */
  const studLever = (o = {}) => m => {
    const n = o.n ?? 2, Rd = o.Rd ?? 29, rs = o.rs ?? 26, rp = o.rp ?? 2, a0 = o.a0 ?? 100 * PI / 180;
    const yu = o.yu ?? 37, bh = o.bh ?? 9, yb = o.yb ?? 22, pw = o.pw ?? 8;           // bar under side, its depth, projection bottom and width
    const P = o.P ?? [-56, 2], Ll = o.Ll ?? 30, Lu = o.Lu ?? 41, hw = o.hw ?? 2, del = o.del ?? 86 * PI / 180, bRest = o.bRest ?? -26 * PI / 180;
    const ys = o.ys ?? 40.5, sOff = o.sOff ?? -62.2, rr = o.rr ?? 5, rollers = o.rollers ?? [-60, 48], bar = o.bar ?? [-82, 66];
    const c = rp + hw, per = TAU / n;
    m.baseSpeed = o.speed ?? 0.9;
    const studs = ph => { const o2 = []; for (let k = 0; k < n; k++) { const a = a0 + k * per - ph; o2.push([rs * Math.cos(a), rs * Math.sin(a)]); } return o2; };
    // the lever angle (of its short arm) at which the arm, a capsule of half-width hw from P out to Ll, just bears on a stud at S from below
    const armOn = Sx => { const dx = Sx[0] - P[0], dy = Sx[1] - P[1], d = Math.hypot(dx, dy), base = Math.atan2(dy, dx);
      if (d <= c) return -Infinity; const along = Math.sqrt(d * d - c * c);
      if (along <= Ll) return base + Math.asin(c / d);
      if (d > Ll + c) return -Infinity; return base + Math.acos((Ll * Ll + d * d - c * c) / (2 * Ll * d)); };
    // where the bar's stud is when the long arm's flank (at angle g) bears on it from the right
    const xsAt = g => P[0] + ((ys - P[1]) * Math.cos(g) - c) / Math.sin(g);
    // how far right a stud forces the projection's left face (corner contact as the stud passes under)
    const faceDemand = Sx => { if (Sx[1] + rp <= yb) return -Infinity; const dx = Sx[1] >= yb ? rp : Math.sqrt(rp * rp - (yb - Sx[1]) ** 2); return Sx[0] + dx; };
    // sweep one stud period (repeated until it repeats)
    const N = 3000, tabB = new Float64Array(N + 1), tabX = new Float64Array(N + 1), tabPush = new Uint8Array(N + 1), tabLift = new Uint8Array(N + 1);
    let beta = bRest, om = 0, X = o.X0 ?? -2; const acc = o.fall ?? 9; // the lever falls back with this angular acceleration (per phase²)
    for (let rep = 0; rep < 4; rep++) for (let i = 0; i <= N; i++) {
      const ph = i / N * per, st = studs(ph), dph = per / N;
      let dem = -Infinity; for (const q of st) dem = Math.max(dem, armOn(q));
      if (dem >= beta - 1e-9) { beta = dem; om = 0; } else { om += acc * dph; beta = Math.max(bRest, dem, beta - om * dph); if (beta === bRest) om = 0; }
      let fd = -Infinity; for (const q of st) if (q[0] < X + pw) fd = Math.max(fd, faceDemand(q));
      const pushed = fd >= X; if (pushed) X = fd;
      const xl = xsAt(beta + del) - sOff, lifted = xl <= X; if (lifted) X = xl;
      if (rep === 3) { tabB[i] = beta; tabX[i] = X; tabPush[i] = pushed && fd > -Infinity ? 1 : 0; tabLift[i] = lifted ? 1 : 0; }
    }
    const look = (tab, ph) => { const f = mod(ph, per) / per * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tab[i] * (1 - u) + tab[i + 1] * u; };
    const flag = (tab, ph) => tab[Math.round(mod(ph, per) / per * N)] === 1;
    const B = ph => look(tabB, ph), Xb = ph => look(tabX, ph);

    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'iron', 1.3); R.circle(0, 0, 4, 'iron', 1); for (let k = 0; k < n; k++) { const q = rot([rs, 0], a0 + k * per); R.circle(q[0], q[1], rp, 'steel', 1); } });
    m.script(disk, ph => ({ x: 0, y: 0, a: -ph }));
    const barP = m.kin(0, 0, 0, 2); barP.label = 'bar';
    m.draw(barP, R => { R.rect(bar[0], yu, bar[1] - bar[0], bh, 'wood', 1.2); R.rect(0, yb, pw, yu - yb + 0.6, 'wood', 1.1); R.circle(sOff, ys, rp, 'steel', 1); R.circle(sOff, ys, 0.6, 'ink', 0); });
    m.script(barP, ph => ({ x: Xb(ph), y: 0, a: 0 }));
    const lever = m.kin(P[0], P[1], bRest, 4); lever.label = 'elbow lever';
    m.draw(lever, R => { R.link(Ll, 2 * hw, 'steel', [], null, []); const g = R.g; g.save(); g.rotate(del); R.link(Lu, 2 * hw, 'steel', [], null, []); g.restore(); R.circle(0, 0, 3.6, 'steel', 1.1); });
    m.script(lever, ph => ({ x: P[0], y: P[1], a: B(ph) }));
    m.addPin(lever, m.ground, P[0], P[1]); m.addPin(disk, m.ground, 0, 0);
    const stop = [P[0] + 10 * Math.cos(bRest) + (hw + 1.5) * Math.sin(bRest), P[1] + 10 * Math.sin(bRest) - (hw + 1.5) * Math.cos(bRest)];
    m.drawUnder(R => { const X = Xb(m.phase());
      for (const x of rollers) { const g = R.g; g.save(); g.translate(x, yu - rr); g.rotate(-X / rr); R.circle(0, 0, rr, 'iron', 1.2); R.circle(0, 0, rr - 1.4, null, 0.6); R.line(0, 1.6, 0, rr - 1.4, 1.2); g.restore(); R.pinAt(x, yu - rr); }
      R.circle(stop[0], stop[1], 1.5, 'iron', 1); });
    m.drawOver(R => { const ph = m.phase(); R.text(flag(tabPush, ph) ? 'a stud carries the bar to the right' : flag(tabLift, ph) ? 'the next stud lifts the lever: it drives the bar back' : '', -8, -Rd - 6, { size: 11 }); });

    // checks
    const pen = ph => { const X = Xb(ph), b = B(ph); let w = 0;
      for (const q of studs(ph)) { // studs against the projection (inside its outline) and under the short arm
        const dx = Math.max(X - q[0], 0, q[0] - X - pw), dy = Math.max(yb - q[1], 0, q[1] - yu); w = Math.max(w, dx === 0 && dy === 0 ? 99 : rp - Math.hypot(dx, dy));
        const u = [Math.cos(b), Math.sin(b)], d = [q[0] - P[0], q[1] - P[1]], t = Math.max(0, Math.min(Ll, d[0] * u[0] + d[1] * u[1])); w = Math.max(w, c - Math.hypot(d[0] - t * u[0], d[1] - t * u[1])); }
      const g = b + del, s = [X + sOff - P[0], ys - P[1]]; w = Math.max(w, c - (s[1] * Math.cos(g) - s[0] * Math.sin(g))); // bar stud right of the long arm's flank
      return w; };
    m.touch('no stud ever cuts into the projection or the lever, nor the bar’s stud into the lever', mm => Math.max(0, pen(mm.phase())), 0.02);
    const top = ph => studs(ph).filter(q => q[1] > 0).sort((a, b) => b[1] - a[1])[0], studX = ph => top(ph)[0];
    m.rel('while a stud pushes, the bar moves right with the stud', mm => studX(mm.phase()), mm => Xb(mm.phase()), 1, 0.05, mm => { const ph = mm.phase(); return flag(tabPush, ph) && flag(tabPush, ph - 0.03) && top(ph)[1] > yb + 0.2; });
    m.touch('in the return the long arm bears on the bar’s stud', mm => { const ph = mm.phase(); if (!flag(tabLift, ph)) return 0; return xsAt(B(ph) + del) - sOff - Xb(ph); }, 0.05);
    m.touch('in the return the bar only goes left', mm => { const ph = mm.phase(); return flag(tabLift, ph) ? Math.max(0, Xb(ph + 0.01) - Xb(ph)) : 0; }, 1e-6);
    let lo = Infinity, hi = -Infinity; for (let i = 0; i <= N; i++) { lo = Math.min(lo, tabX[i]); hi = Math.max(hi, tabX[i]); }
    m.measure('Bar stroke', () => (hi - lo).toFixed(1) + ' mm, ' + n + ' strokes each way per turn');
    m.analysis = { input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Bar', unit: 'mm', fn: mm => Xb(mm.phase()) }, { label: 'Elbow lever', unit: '°', fn: mm => B(mm.phase()) * 180 / PI, force: false /* no force block: the lever passes the next stud’s push on to the bar; the load is on the bar */ }], keys: ['travel', 'dwell', 'accel'], cycle: per,
      notes: ['One stud period: the bar goes over and back once for each stud.', 'The least force given is for the steady push. For an instant as a stud or the lever takes hold the bar is moved faster, and the curve dips a little below that figure.'] };
    m.setView(bar[0] + lo - 2, -Rd - 10, bar[1] + hi + 2, yu + bh + 4);
  };
  S[153] = m => studLever(m.params)(m);
  S[153].params = [
    { key: 'rs', label: 'Radius of the studs on the disk', min: 23, max: 28, step: 0.5, value: 26, unit: 'mm' },
    { key: 'yb', label: 'Height of the projection’s foot above the centre', min: 18, max: 24, step: 0.5, value: 22, unit: 'mm' },
    { key: 'Ll', label: 'Short arm of the elbow lever', min: 26, max: 34, step: 0.5, value: 30, unit: 'mm' }
  ];
})();
