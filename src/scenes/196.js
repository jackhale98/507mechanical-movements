/* No. 196: a pinion on a fixed axis turns an irregular wheel carried on a swinging arm; the wheel's changing radius rocks the arm irregularly. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: the pinion B on a fixed axis below; the irregular wheel A (a large lobe with a smaller one) turns on a pin at the end
     of an arm pivoted on a standard at the right; A rests on B by its weight. As B turns it walks round A's pitch curve, and the distance
     from A's centre to B changes, so the arm swings up and down irregularly.
     Exact: B's centre lies on the curve parallel to A's pitch curve at B's pitch radius (in A's frame, at arc s). For each s, A's angle
     follows in closed form from the arm's length (A's centre on the arm's circle); B's own angle is A's angle + (distance B's centre has
     travelled round A) / rB (a circle rolling on a curve). That is monotonic in s and is inverted once into a table, so a pinion turning at
     constant speed fixes A and the arm. A's pitch curve is made a whole number of B's pitches long and the teeth are laid off from a point
     where a tooth of A meets a space of B, so they stay interleaved. */
  const swingWheel = (o = {}) => m => {
    const zB = o.zB ?? 10, p = PI, rB = zB * p / TAU, mo = p / PI, zA = o.zA ?? 27, lobe = o.lobe ?? 3.2;
    const shape = o.shape ?? (u => 11 + 2.5 * Math.cos(u - 0.5) + lobe * Math.cos(2 * (u - 0.5))); // a big lobe and a smaller one
    const B = [0, 0], La = o.La ?? 30;
    m.baseSpeed = o.speed ?? 1.4;
    // A's pitch curve, scaled to zA pitches
    const NN = 3000; let C = []; for (let i = 0; i < NN; i++) { const u = i / NN * TAU, r = shape(u); C.push([r * Math.cos(u), r * Math.sin(u)]); }
    const perim = P => { let l = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; l += Math.hypot(b[0] - a[0], b[1] - a[1]); } return l; };
    const f = zA * p / perim(C); C = C.map(q => [q[0] * f, q[1] * f]);
    const n = C.length, sc = [0]; for (let i = 1; i < n; i++) sc.push(sc[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
    const Lc = sc[n - 1] + Math.hypot(C[0][0] - C[n - 1][0], C[0][1] - C[n - 1][1]);
    const Nn = C.map((q, i) => { const a = C[(i + n - 1) % n], b = C[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }); // outward
    const Pc = C.map((q, i) => [q[0] + rB * Nn[i][0], q[1] + rB * Nn[i][1]]); // B's centre, in A's frame
    const sp = [0]; for (let i = 1; i < n; i++) sp.push(sp[i - 1] + Math.hypot(Pc[i][0] - Pc[i - 1][0], Pc[i][1] - Pc[i - 1][1]));
    const Lp = sp[n - 1] + Math.hypot(Pc[0][0] - Pc[n - 1][0], Pc[0][1] - Pc[n - 1][1]);
    // the arm's pivot: A's centre sits at height h0 above B when B is under A's smallest radius... take the mean distance
    let dm = 0; for (const q of Pc) dm += Math.hypot(q[0], q[1]) / n;
    const O = o.O ?? [La, dm], D = [B[0] - O[0], B[1] - O[1]], Dl = Math.hypot(D[0], D[1]), Da = Math.atan2(D[1], D[0]);
    // per sample: A's angle (closed form, the branch with A above the line B-O), A's centre, B's angle
    const solve = (P, near) => { const Pl = Math.hypot(P[0], P[1]), Pa = Math.atan2(P[1], P[0]), Kk = (Dl * Dl + Pl * Pl - La * La) / 2, c = Math.acos(Math.max(-1, Math.min(1, Kk / (Dl * Pl))));
      let best = null; for (const sg of [1, -1]) { const th = Da - Pa + sg * c, rp_ = [P[0] * Math.cos(th) - P[1] * Math.sin(th), P[0] * Math.sin(th) + P[1] * Math.cos(th)], q = [B[0] - rp_[0], B[1] - rp_[1]];
        if ((O[0] - B[0]) * (q[1] - B[1]) - (O[1] - B[1]) * (q[0] - B[0]) > 0) best = { th, q }; }
      if (near != null) best.th = near + K.wrap(best.th - near); return best; };
    const thA = [], Q = [], psi = []; let prev = null;
    for (let i = 0; i < n; i++) { const b = solve(Pc[i], prev); prev = b.th; thA.push(b.th); Q.push(b.q); }
    const dTh = thA[n - 1] + K.wrap(thA[0] - thA[n - 1]) - thA[0]; // A's turn per circuit of B round it (-2 pi)
    // start: a space of B faces the contact (the contact is at -rB along A's outward normal, seen from B's centre)
    const nw0 = (() => { const t = thA[0], v = Nn[0]; return Math.atan2(v[0] * Math.sin(t) + v[1] * Math.cos(t), v[0] * Math.cos(t) - v[1] * Math.sin(t)); })();
    const rel0 = nw0 + PI - PI / zB - thA[0];
    for (let i = 0; i < n; i++) psi.push(thA[i] + rel0 + sp[i] / rB);
    const psiEnd = thA[0] + dTh + rel0 + Lp / rB, dPsi = psiEnd - psi[0], dirn = Math.sign(dPsi);
    // cubic between table points (Catmull-Rom), so that speeds run on smoothly from one step to the next
    const cub = (a, b, c, d, f) => b + f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) / 2;
    const at = ph => { const per = Math.abs(dPsi), k = Math.floor(ph / per), u = ph - k * per;
      let lo = 0, hi = n; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (dirn * (psi[md] - psi[0]) <= u) lo = md; else hi = md; }
      const i = lo, j = (i + 1) % n, pi_ = psi[i], pj = j === 0 ? psiEnd : psi[j], h = (i + n - 1) % n, l = (j + 1) % n, ti = thA[i];
      const sh = i ? sp[h] : sp[h] - Lp, sj = j ? sp[j] : Lp, sl = l > i ? sp[l] : sp[l] + Lp;
      // the fraction of the step, by secants: exact for the interpolated point of B's path
      let fr = (u - dirn * (pi_ - psi[0])) / (dirn * (pj - pi_)), b;
      for (let it = 0; it < 4; it++) { b = solve([0, 1].map(q => cub(Pc[h][q], Pc[i][q], Pc[j][q], Pc[l][q], fr)), ti);
        const e = u - dirn * (b.th + rel0 + cub(sh, sp[i], sj, sl, fr) / rB - psi[0]); if (Math.abs(e) < 1e-13) break; fr += e / (dirn * (pj - pi_)); }
      return { i, fr, k, th: b.th + k * dTh, q: b.q, psi: psi[0] + dirn * ph }; };
    let memo = null; const A = ph => { if (!memo || memo.ph !== ph) memo = { ph, v: at(ph) }; return memo.v; };
    // A's toothed outline: teeth outward, centred at multiples of the pitch from the start point
    const outl = C.map((q, i) => { const uu = mod(sc[i] / p + 0.5, 1) - 0.5, au = Math.abs(uu) * 4; let h;
      if (au < 0.62) h = mo; else if (au < 1) h = mo * (1 - au) / 0.38; else if (au < 1.22) h = -1.25 * mo * (au - 1) / 0.22; else h = -1.25 * mo;
      return [q[0] + h * Nn[i][0], q[1] + h * Nn[i][1]]; });

    m.drawUnder(R => { const g = R.g; g.beginPath(); g.moveTo(O[0] - 4.5, O[1] - 13); g.lineTo(O[0] + 4.5, O[1] - 13); g.bezierCurveTo(O[0] + 3, O[1] - 8, O[0] + 2.2, O[1] - 4, O[0] + 2.6, O[1]); g.arc(O[0], O[1], 2.6, 0, PI); g.bezierCurveTo(O[0] - 2.2, O[1] - 4, O[0] - 3, O[1] - 8, O[0] - 4.5, O[1] - 13); R.fillStroke('iron', 1.2);
      R.rect(O[0] - 5.5, O[1] - 15, 11, 2, 'iron', 1.1); R.rect(O[0] - 12, O[1] - 26, 26, 11, 'paper', 0); R.hatchRect(O[0] - 12, O[1] - 26, 26, 11, 1.6); R.line(O[0] - 12, O[1] - 15, O[0] + 14, O[1] - 15, 1.3); });
    const wA = m.kin(0, 0, 0, 2); wA.label = 'wheel A';
    m.draw(wA, R => { R.poly(outl, 'brass', 1.1); R.circle(0, 0, 2.2, 'brass', 1); R.circle(0, 0, 1, 'paper', 1); });
    m.script(wA, ph => { const v = A(ph); return { x: v.q[0], y: v.q[1], a: v.th }; });
    const arm = m.kin(O[0], O[1], 0, 3); arm.label = 'arm';
    m.draw(arm, R => { R.link(La, 2.6, 'steel', [0, La], null, []); R.circle(0, 0, 2.3, 'steel', 1.1); });
    m.script(arm, ph => { const v = A(ph); return { x: O[0], y: O[1], a: Math.atan2(v.q[1] - O[1], v.q[0] - O[0]) }; });
    m.addPin(arm, m.ground, O[0], O[1]); arm.pinsLocal = [[La, 0]];
    const pin = m.kin(B[0], B[1], 0, 1); pin.label = 'pinion B';
    const po = window.MechKit.gearOutline(zB, rB, mo, false);
    m.draw(pin, R => { R.gearBody(po, rB, mo, 'steel', 'solid', 1.1); });
    m.script(pin, ph => ({ x: B[0], y: B[1], a: A(ph).psi }));
    m.addPin(pin, m.ground, B[0], B[1]);
    m.trail(arm, La, 0, { max: 400 });
    m.drawOver(R => { const v = A(m.phase()); R.text('A', v.q[0] - 3.2, v.q[1] + 0.2, { size: 12 }); R.text('B', B[0] - rB - 3.5, B[1], { size: 12 }); });

    // checks
    m.touch('A\'s centre stays on the arm\'s circle (the arm is rigid)', mm => { const v = A(mm.phase()); return Math.hypot(v.q[0] - O[0], v.q[1] - O[1]) - La; }, 1e-6);
    m.touch('B\'s pitch circle touches A\'s pitch curve (never cuts it)', mm => { const v = A(mm.phase()), c = Math.cos(-v.th), s = Math.sin(-v.th), bx = B[0] - v.q[0], by = B[1] - v.q[1], l = [bx * c - by * s, bx * s + by * c];
      let best = 1e9; for (let i = 0; i < n; i += 2) best = Math.min(best, Math.hypot(C[i][0] - l[0], C[i][1] - l[1])); return best - rB; }, 0.02);
    m.rel('A turns ' + zB + '/' + zA + ' of a turn, the other way, for each turn of B (taken over whole turns of A)', mm => A(mm.phase()).psi, mm => A(mm.phase()).th, -zB / zA, 0.25);
    let lo = 1e9, hi = -1e9; for (const q of Q) { const a = Math.atan2(O[1] - q[1], O[0] - q[0]); /* from the leftward line: the arm lies about 180° */ lo = Math.min(lo, a); hi = Math.max(hi, a); }
    m.measure('Arm swing', () => ((hi - lo) * 180 / PI).toFixed(1) + '°, ' + zB + ' : ' + zA + ' (one swing pattern per turn of A)');
    let ext = 0; for (const q of C) ext = Math.max(ext, Math.hypot(q[0], q[1]));
    m.setView(-Math.max(22, ext + 6), -12 - rB + 5, O[0] + 15, O[1] + Math.max(26, ext + 8));
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Pinion B', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Arm', unit: '°', fn: mm => { const v = A(mm.phase()); return Math.atan2(v.q[1] - O[1], v.q[0] - O[0]) * deg; } }, { force: false /* no force block: A's own turning is a by-product: the arm is the output */, label: 'Wheel A', unit: '°', fn: mm => A(mm.phase()).th * deg }],
      keys: ['travel', 'ratio', 'accel'],
      cycle: Math.abs(dPsi), samples: 1080, notes: ['One cycle: B walks once round A (A makes one turn).']
    };
  };
  S[196] = m => swingWheel(m.params)(m);
  S[196].params = [
    { key: 'zA', label: 'Teeth of the irregular wheel A', min: 18, max: 44, step: 1, value: 27, unit: '' },
    { key: 'zB', label: 'Teeth of the pinion B', min: 7, max: 16, step: 1, value: 10, unit: '' },
    { key: 'lobe', label: 'Second lobe of A (waist)', min: 0, max: 3.6, step: 0.1, value: 3.2, unit: 'mm' },
    { key: 'La', label: 'Arm length', min: 22, max: 45, step: 0.5, value: 30, unit: 'mm' }
  ];
  // B must be able to roll in A's waist: the hollow there must be wider (radius of curvature) than B's pitch circle
  S[196].feasible = p => { const r = u => 11 + 2.5 * Math.cos(u) + p.lobe * Math.cos(2 * u); let len = 0, worst = Infinity; const N = 720;
    for (let i = 0; i < N; i++) { const u = i / N * 2 * Math.PI, R = r(u), R1 = (r(u + 1e-4) - r(u - 1e-4)) / 2e-4, R2 = (r(u + 1e-4) - 2 * R + r(u - 1e-4)) / 1e-8; len += Math.hypot(R, R1) * 2 * Math.PI / N;
      const k = (R * R + 2 * R1 * R1 - R * R2) / Math.pow(R * R + R1 * R1, 1.5); if (k < 0) worst = Math.min(worst, -1 / k); }
    const f = p.zA * Math.PI / len, rB = p.zB / 2; return worst * f < rB + 1.2 ? 'The waist of wheel A is too hollow for pinion B to roll in it.' : null; };
})();
