/* No. 201: an irregular gear on a fixed shaft turns a pinion on a swinging arm; the arm (with its horizontal arm) vibrates irregularly and works the rod A, while a belt carries the pinion's rotation down to a pulley on the arm's pivot. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: at the top left an egg-shaped gear on a fixed shaft near its narrow end; the pinion it drives turns, with a small
     pulley, on the top of an upright arm pivoted on the axis of a large pulley below; a belt joins the two pulleys. A horizontal arm,
     rigid with the upright one, ends in a slot holding the pin of the upright rod A.
     As the irregular gear turns, its radius at the pinion changes, so the upright arm (which keeps the pinion in mesh) swings to and fro,
     the horizontal arm vibrates with it and the slot drives rod A up and down with a variable motion. The belt runs between the pinion's
     pulley and a pulley centred on the arm's own pivot, so its length never changes while the arm swings: the large pulley gets the
     pinion's continual rotation (corrected for the arm's swing).
     Exact: the pinion's centre lies on the curve parallel to the gear's pitch curve at the pinion's pitch radius; for each point of that
     curve the gear's angle follows in closed form from the arm's length; the pinion turns by the gear's angle + (distance its centre has
     travelled round the gear) / rp; the large pulley by the arm's angle + (rq / RL) (pinion - arm), the belt drive seen from the arm.
     All tabulated once against the gear's angle (the driver) and looked up. */
  const irregularArm = (o = {}) => m => {
    const zp = o.zp ?? 9, rp = o.rp ?? 3.5, p = TAU * rp / zp, mo = p / PI, zD = o.zD ?? 30;
    const egg = o.egg ?? 4.5, shape = o.shape ?? (u => 10 + egg * Math.cos(u - 3.9) + 2.2 * Math.cos(2 * (u - 3.9)));
    const O = [0, 0], L = o.L ?? 40.5, Cd = [-9.8, L + 0.7], rq = o.rq ?? 5.6, RL = o.RL ?? 14, La = o.La ?? 26, xA = -La;
    m.baseSpeed = o.speed ?? 0.7;
    const NN = 3000; let C = []; for (let i = 0; i < NN; i++) { const u = i / NN * TAU, r = shape(u); C.push([r * Math.cos(u), r * Math.sin(u)]); }
    const perim = P => { let l = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; l += Math.hypot(b[0] - a[0], b[1] - a[1]); } return l; };
    const f = zD * p / perim(C); C = C.map(q => [q[0] * f, q[1] * f]);
    const n = C.length, sc = [0]; for (let i = 1; i < n; i++) sc.push(sc[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]));
    const Nn = C.map((q, i) => { const a = C[(i + n - 1) % n], b = C[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const Pc = C.map((q, i) => [q[0] + rp * Nn[i][0], q[1] + rp * Nn[i][1]]);
    const sp = [0]; for (let i = 1; i < n; i++) sp.push(sp[i - 1] + Math.hypot(Pc[i][0] - Pc[i - 1][0], Pc[i][1] - Pc[i - 1][1]));
    const Lp = sp[n - 1] + Math.hypot(Pc[0][0] - Pc[n - 1][0], Pc[0][1] - Pc[n - 1][1]);
    const D = [Cd[0] - O[0], Cd[1] - O[1]], Dl = Math.hypot(D[0], D[1]), Da = Math.atan2(D[1], D[0]);
    const rot = (q, t) => [q[0] * Math.cos(t) - q[1] * Math.sin(t), q[0] * Math.sin(t) + q[1] * Math.cos(t)];
    // gear angle for pinion-centre point P (gear frame): Cd + Rot(t) P on the arm's circle; the branch with the pinion right of the gear
    const solve = (P, near) => { const Pl = Math.hypot(P[0], P[1]), Pa = Math.atan2(P[1], P[0]), c = (L * L - Dl * Dl - Pl * Pl) / (2 * Dl * Pl), ac = Math.acos(Math.max(-1, Math.min(1, c)));
      let best = null; for (const sg of [1, -1]) { const t = Da - Pa + sg * ac, q = rot(P, t), w = [Cd[0] + q[0], Cd[1] + q[1]]; if (w[0] > Cd[0] - 0.5 * 0 && (!best || w[0] > best.w[0])) best = { t, w }; }
      if (near != null) best.t = near + K.wrap(best.t - near); return best; };
    const th = [], Wc = []; let prev = null; for (let i = 0; i < n; i++) { const b = solve(Pc[i], prev); prev = b.t; th.push(b.t); Wc.push(b.w); }
    const dTh = th[n - 1] + K.wrap(th[0] - th[n - 1]) - th[0], dirn = Math.sign(dTh); // the gear's turn per circuit of the pinion round it (-2 pi)
    let mono = true; for (let i = 1; i < n; i++) if (dirn * (th[i] - th[i - 1]) <= 0) mono = false;
    if (!mono) throw new Error('201: the gear cannot drive the pinion all round with these dimensions');
    const nw0 = (() => { const v = rot(Nn[0], th[0]); return Math.atan2(v[1], v[0]); })(), rel0 = nw0 + PI - PI / zp - th[0];
    // cubic between table points (Catmull-Rom), so that speeds run on smoothly from one step to the next
    const cub = (a, b, c, d, f) => b + f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) / 2;
    // phase = the gear's angle turned (clockwise): find the sample
    const at = ph => { const per = Math.abs(dTh), k = Math.floor(ph / per), u = ph - k * per;
      let lo = 0, hi = n; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (dirn * (th[md] - th[0]) <= u) lo = md; else hi = md; }
      const i = lo, j = (i + 1) % n, ti = th[i], tj = j === 0 ? th[0] + dTh : th[j], h = (i + n - 1) % n, l = (j + 1) % n;
      let fr = (u - dirn * (ti - th[0])) / (dirn * (tj - ti)), b; // the fraction of the step, by secants
      for (let it = 0; it < 4; it++) { b = solve([0, 1].map(q => cub(Pc[h][q], Pc[i][q], Pc[j][q], Pc[l][q], fr)), ti);
        const e = u - dirn * (b.t - th[0]); if (Math.abs(e) < 1e-13) break; fr += e / (dirn * (tj - ti)); }
      const s = cub(i ? sp[h] : sp[h] - Lp, sp[i], j ? sp[j] : Lp, l > i ? sp[l] : sp[l] + Lp, fr) + k * Lp, gth = b.t + k * dTh, psi = gth + rel0 + s / rp, al = Math.atan2(b.w[1] - O[1], b.w[0] - O[0]);
      return { gth, w: b.w, psi, al, Phi: al + (rq / RL) * (psi - al) }; };
    let memo = null; const A = ph => { if (!memo || memo.ph !== ph) memo = { ph, v: at(ph) }; return memo.v; };
    const al0 = A(0).al;
    const yA = ph => { const a = A(ph).al - al0 + PI; return O[1] + (xA - O[0]) * Math.tan(a); }; // the horizontal arm's slot line at x = xA

    // gear teeth (outward), laid off from the starting contact
    const outl = C.map((q, i) => { const uu = mod(sc[i] / p + 0.5, 1) - 0.5, au = Math.abs(uu) * 4; let h;
      if (au < 0.62) h = mo; else if (au < 1) h = mo * (1 - au) / 0.38; else if (au < 1.22) h = -1.25 * mo * (au - 1) / 0.22; else h = -1.25 * mo;
      return [q[0] + h * Nn[i][0], q[1] + h * Nn[i][1]]; });
    // large pulley on the arm's pivot, turning freely
    const big = m.kin(O[0], O[1], 0, 1); big.label = 'large pulley';
    m.draw(big, R => { R.pulley(RL, 'iron', 0); R.circle(0, 0, RL - 2.6, null, 0.7); R.rect(-0.5, RL * 0.55, 1, RL * 0.3, 'ink', 0.3); });
    m.script(big, ph => ({ x: O[0], y: O[1], a: A(ph).Phi }));
    // belt
    m.drawUnder(R => { const ph = m.phase(), v = A(ph), pts = beltPts(ph); K.band(R, pts.pts, (rq + 0.5) * (v.psi - v.al), 0.9); });
    const beltPts = ph => { const v = A(ph); return K.loopPath([{ c: v.w, r: rq + 0.5, s: 1 }, { c: O, r: RL + 0.5, s: 1 }]); };
    // the bell-crank arm (upright to the pinion, horizontal to the slot)
    const arm = m.kin(O[0], O[1], 0, 3); arm.label = 'arm';
    m.draw(arm, R => { const g = R.g; g.beginPath(); g.moveTo(0, -3.4); g.lineTo(L, -1.8); g.arc(L, 0, 1.8, -PI / 2, PI / 2); g.lineTo(0, 3.4); g.arc(0, 0, 3.4, PI / 2, 3 * PI / 2); R.fillStroke('steel', 1.2);
      g.save(); g.rotate(-al0 + PI); g.beginPath(); g.moveTo(0, -2.6); g.lineTo(La - 4.5, -1.6); g.lineTo(La - 4.5, 1.6); g.lineTo(0, 2.6); g.closePath(); R.fillStroke('steel', 1.2);
      g.beginPath(); g.moveTo(La - 5.5, -2.6); g.lineTo(La + 3.4, -2.6); g.arc(La + 3.4, 0, 2.6, -PI / 2, PI / 2); g.lineTo(La - 5.5, 2.6); g.arc(La - 5.5, 0, 2.6, PI / 2, 3 * PI / 2); R.fillStroke('steel', 1.2);
      g.beginPath(); g.moveTo(La - 5.5, -1.1); g.lineTo(La + 3.4, -1.1); g.arc(La + 3.4, 0, 1.1, -PI / 2, PI / 2); g.lineTo(La - 5.5, 1.1); g.arc(La - 5.5, 0, 1.1, PI / 2, 3 * PI / 2); R.fillStroke('paper', 1); g.restore();
      R.circle(0, 0, 1.8, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, 1.8, 0, TAU, 16), 0.8); });
    m.script(arm, ph => ({ x: O[0], y: O[1], a: A(ph).al }));
    // irregular gear on its fixed shaft
    const gear = m.kin(Cd[0], Cd[1], 0, 4); gear.label = 'irregular gear';
    m.draw(gear, R => { R.poly(outl, 'brass', 1.1); R.circle(0, 0, 2.6, 'brass', 1); R.circle(0, 0, 1.6, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, 1.6, 0, TAU, 16), 0.8); });
    m.script(gear, ph => ({ x: Cd[0], y: Cd[1], a: A(ph).gth }));
    // the pinion with its pulley behind it
    const pin = m.kin(0, L, 0, 5); pin.label = 'pinion';
    const po = window.MechKit.gearOutline(zp, rp, mo, false);
    m.draw(pin, R => { R.circle(0, 0, rq, 'iron', 1.1); R.gearBody(po, rp, mo, 'steel', 'solid', 0.7); });
    m.script(pin, ph => { const v = A(ph); return { x: v.w[0], y: v.w[1], a: v.psi }; });
    pin.pinsLocal = [[0, 0]];
    // rod A: upright, in a guide, its pin in the slot
    const rod = m.kin(xA, 0, 0, 6); rod.label = 'rod A';
    m.draw(rod, R => { R.rect(-0.9, -26, 1.8, 26, 'steel', 1); R.rect(-1.9, -4.6, 3.8, 2.8, 'steel', 1); R.circle(0, 0, 1.6, 'steel', 1); R.circle(0, 0, 0.7, 'paper', 0.8); });
    m.script(rod, ph => ({ x: xA, y: yA(ph), a: 0 }));
    m.drawUnder(R => { R.rect(xA - 3, -26, 1.2, 8, 'iron', 1); R.rect(xA + 1.8, -26, 1.2, 8, 'iron', 1); R.hatchRect(xA - 5.5, -28, 11, 2, 1.3); R.line(xA - 5.5, -26, xA + 5.5, -26, 1.1); });
    m.drawOver(R => R.text('A', xA - 5.5, -14, { size: 13 }));

    // checks
    m.touch('the pinion\'s pitch circle touches the gear\'s pitch curve (never cuts it)', mm => { const v = A(mm.phase()), l = rot([v.w[0] - Cd[0], v.w[1] - Cd[1]], -v.gth);
      let best = 1e9; for (let i = 0; i < n; i += 2) best = Math.min(best, Math.hypot(C[i][0] - l[0], C[i][1] - l[1])); return best - rp; }, 0.02);
    m.touch('the arm holds the pinion at its length from the pivot (the belt\'s centre distance never changes)', mm => { const v = A(mm.phase()); return Math.hypot(v.w[0] - O[0], v.w[1] - O[1]) - L; }, 1e-6);
    m.touch('rod A\'s pin stays in the slot of the horizontal arm', mm => { const P = rod.body.getPosition(), a = arm.body.getAngle() - al0 + PI; return -(P.x - O[0]) * Math.sin(a) + (P.y - O[1]) * Math.cos(a); }, 1e-6);
    m.rel('belt: the large pulley turns rq/RL = ' + (rq / RL).toFixed(3) + ' times the pinion, relative to the arm', mm => A(mm.phase()).psi - A(mm.phase()).al, mm => A(mm.phase()).Phi - A(mm.phase()).al, rq / RL, 1e-6);
    m.rel('the pinion turns the opposite way to the gear, ' + zD + '/' + zp + ' turns per turn of the gear (over whole turns)', gear, pin, -zD / zp, 0.25);
    let lo = 1e9, hi = -1e9; for (let i = 0; i < 400; i++) { const y = yA(i / 400 * TAU); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    m.measure('Rod A', () => 'stroke ' + (hi - lo).toFixed(1) + ' per turn of the gear, at varying speed');
    let ext = 0; for (const q of C) ext = Math.max(ext, Math.hypot(q[0], q[1]));
    m.setView(Math.min(-40, -La - 12, Cd[0] - ext - 4), -30, Math.max(26, RL + 10), Math.max(58, L + ext + 6));
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Irregular gear', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Rod A', unit: 'mm', fn: mm => yA(mm.phase()) }, { label: 'Arm', unit: '°', fn: mm => A(mm.phase()).al * deg }, { label: 'Pinion', unit: '°', fn: mm => A(mm.phase()).psi * deg }],
      keys: ['travel', 'ratio', 'accel'],
      cycle: Math.abs(dTh), samples: 1440
    };
  };
  S[201] = m => irregularArm(m.params)(m);
  S[201].params = [
    { key: 'zD', label: 'Teeth of the irregular gear', min: 20, max: 42, step: 1, value: 30, unit: '' },
    { key: 'egg', label: 'Eccentricity of its shaft', min: 0, max: 5.2, step: 0.1, value: 4.5, unit: 'mm' },
    { key: 'L', label: 'Upright arm', min: 28, max: 60, step: 0.5, value: 40.5, unit: 'mm' },
    { key: 'La', label: 'Horizontal arm, to rod A', min: 14, max: 40, step: 0.5, value: 26, unit: 'mm' },
    { key: 'RL', label: 'Large pulley radius', min: 7, max: 22, step: 0.5, value: 14, unit: 'mm' }
  ];
  S[201].feasible = p => p.RL >= p.L - 8 ? 'The large pulley would reach the pinion.' : null;
})();
