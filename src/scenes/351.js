/* No. 351: stamp: a mutilated pinion on a horizontal shaft lifts the stamp rod by its rack until its teeth run out, and the rod falls. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const memo = new Map();
  /* Brown's figure: the stamp rod, guided by two fixed collars, with a rack on its upper part; beside it the pinion, toothed over
     part of its rim only, turning so that its near side goes up. Its teeth take the rack and lift the rod; when the last tooth
     leaves, the rod (still rising a little with the speed it had) falls freely and strikes. Worked out by contact: each moment the
     rod is where gravity would carry it unless that would put a pinion tooth inside a rack tooth, when it is pushed up just
     enough; it rests on the die between blows. Run over turns until the blow repeats exactly, then played back. */
  function build(z, nT, mm, m0, m1) {
    const r = mm * z / 2, ra = r + mm, rf = r - 1.25 * mm, p = TAU / z, P = PI * mm, hw = p * 0.25, tipW = hw * 0.62, rootW = hw * 1.22;
    // the pinion: teeth 0..nT-1 (centred at k p), plain root circle elsewhere; listed in increasing angle
    const pin = [];
    for (let i = 0; i < z; i++) { const c = i * p;
      if (i < nT) for (const [a, rr] of [[c - p / 2, rf], [c - rootW, rf], [c - hw, r], [c - tipW, ra], [c + tipW, ra], [c + hw, r], [c + rootW, rf]]) pin.push([rr * Math.cos(a), rr * Math.sin(a), a, rr]);
      else for (let j = 0; j < 6; j++) { const a = c - p / 2 + p * j / 6; pin.push([rf * Math.cos(a), rf * Math.sin(a), a, rf]); } }
    const rOut = th => { th = K.mod(th + p / 2, TAU) - p / 2; let lo = 0, hi = pin.length - 1; if (th <= pin[0][2] || th >= pin[hi][2]) return rf;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pin[mid][2] <= th) lo = mid; else hi = mid; } const u = (th - pin[lo][2]) / (pin[hi][2] - pin[lo][2] || 1); return pin[lo][3] + (pin[hi][3] - pin[lo][3]) * u; };
    const samp = []; for (let i = 0; i < pin.length; i++) { const a = pin[i], b = pin[(i + 1) % pin.length]; if (a[3] < r - 0.5 * mm && b[3] < r - 0.5 * mm) continue; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.08)); for (let k = 0; k < n; k++) samp.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    // the rack, teeth pointing to +x, pitch line at x = -r; tooth k centred at y0 + (k + 0.5) P. Half-width at height x from the pitch line:
    const rhw = x => x < -1.25 * mm ? Infinity : x > mm ? -1 : P * 0.25 + (P * 0.33 - P * 0.25) * Math.max(0, -x) / (1.25 * mm) - (P * 0.25 - P * 0.13) * Math.max(0, x) / mm;
    const nR = nT + 4;
    const inRack = (x, y, y0) => { const xr = x + r; if (xr > mm) return 0; const k = Math.round((y - y0) / P - 0.5); if (k < -1 || k > nR) return 0; if (xr < -1.25 * mm) return 1; return Math.abs(y - y0 - (k + 0.5) * P) < rhw(xr) ? 1 : 0; };
    // how deep any pinion point lies inside the rack (or a rack tooth's tip corner inside the pinion)
    const depth = (y0, a) => { const c = Math.cos(a), sn = Math.sin(a); let d = 0;
      for (const q of samp) { const x = q[0] * c - q[1] * sn; if (x > -r + mm + 0.05) continue; const yy = q[0] * sn + q[1] * c, xr = x + r, k = Math.round((yy - y0) / P - 0.5);
        if (k < -1 || k > nR) continue; if (xr < -1.25 * mm) { d = Math.max(d, -1.25 * mm - xr); continue; } const e = rhw(xr) - Math.abs(yy - y0 - (k + 0.5) * P); if (e > 0) d = Math.max(d, Math.min(e * 0.8, mm - xr)); }
      for (let k = -1; k <= nR; k++) for (const sg of [-1, 1]) { const X = -r + mm, Y = y0 + (k + 0.5) * P + sg * rhw(mm); if (Math.abs(Y) > ra) continue; const e = rOut(Math.atan2(Y, X) - a) - Math.hypot(X, Y); if (e > 0) d = Math.max(d, e); }
      return d; };
    // the law: at rest on the die; from psS the teeth have the rack and it rolls on the pinion's pitch circle (r per radian) until the
    // last tooth is past at psE; then it flies on with the speed it had, falls freely (g, in drawing units per radian² of the shaft)
    // and strikes the die. At psi = pi tooth 0 is at the pitch point, and a space of the rack is there with it.
    const d0 = (m0 || 1.4) * p, d1 = (m1 || 1.2) * p, psS = PI - d0, psE = PI + (nT - 1) * p + d1, Lr = r * (psE - psS);
    const yRest = -r * d0 - (nT + 1) * P, freeAng = TAU - (psE - psS), uL = 0.6 * freeAng, g = 2 * (Lr + r * uL) / (uL * uL);
    const yOf = ps => { const f = K.mod(ps - psS, TAU); if (f <= psE - psS) return yRest + r * f; const u = f - (psE - psS), y = yRest + Lr + r * u - g * u * u / 2; return Math.max(yRest, y); };
    const N = 1440, tab = new Float64Array(N + 1), pushed = new Uint8Array(N + 1); for (let i = 0; i <= N; i++) { const ps = i / N * TAU; tab[i] = yOf(ps); const f = K.mod(ps - psS, TAU); pushed[i] = f > 0.02 && f < psE - psS - 0.02 ? 1 : 0; }
    let worst = 0; for (let i = 0; i < 720; i++) { const ps = (i + 0.5) / 720 * TAU; worst = Math.max(worst, depth(yOf(ps), -ps)); }
    let lift = -1e9; for (let i = 0; i <= N; i++) lift = Math.max(lift, tab[i]); lift -= yRest;
    return { Lr, psE, r, ra, rf, p, P, mm, pin, tab, pushed, N, g, yRest, lift, worst, depth, yOf, nR, rhw, closeErr: Math.abs(tab[N] - tab[0]) };
  }
  S[351] = m => {
    const z = Math.round(m.params.z), nT = Math.round(m.params.nT), mm = m.params.mm, key = [z, nT, mm].join();
    if (!memo.has(key)) { memo.set(key, build(z, nT, mm)); if (memo.size > 12) memo.delete(memo.keys().next().value); }
    const B = memo.get(key), { r, P, N, tab } = B;
    m.baseSpeed = 0.9;
    const yAt = t => B.yOf(t);
    const pushAt = t => { const i = Math.round(K.mod(t, TAU) / TAU * N) % N; return B.pushed[i] && B.pushed[(i + 1) % N] && B.pushed[(i + N - 1) % N]; };
    const pinion = m.kin(0, 0, 0, 2); pinion.label = 'mutilated pinion';
    m.draw(pinion, R => { R.poly(B.pin.map(q => [q[0], q[1]]), 'iron', 1.1); R.circle(0, 0, 3, 'iron', 1); R.circle(0, 0, 1.2, 'paper', 1); });
    m.script(pinion, t => ({ x: 0, y: 0, a: -t }));
    m.addPin(pinion, m.ground, 0, 0);
    // the stamp rod: rack teeth on its upper part, the head at its foot
    const xr = -r, wRod = 7, rackLo = 0, rackHi = (B.nR + 1) * P, rodLo = -B.lift - 18, headH = 9, rodTop = rackHi + B.lift + 12;
    const rackPts = [[xr - 1.25 * B.mm - wRod, rackLo - 4], [xr - 1.25 * B.mm - wRod, rodTop]];
    rackPts.push([xr - 1.25 * B.mm, rodTop]);
    for (let k = B.nR; k >= 0; k--) { const yc = (k + 0.5) * P; for (const x of [-1.25 * B.mm, 0, B.mm, B.mm, 0, -1.25 * B.mm]) {}
      rackPts.push([xr - 1.25 * B.mm, yc + P * 0.5], [xr - 1.25 * B.mm, yc + B.rhw(-1.25 * B.mm)], [xr + B.mm, yc + B.rhw(B.mm)], [xr + B.mm, yc - B.rhw(B.mm)], [xr - 1.25 * B.mm, yc - B.rhw(-1.25 * B.mm)]); }
    rackPts.push([xr - 1.25 * B.mm, rackLo - 4]);
    const xc = xr - 1.25 * B.mm - wRod / 2;
    const rod = m.kin(0, 0, 0, 1); rod.label = 'stamp rod';
    m.draw(rod, R => { R.poly(rackPts, 'steel', 1.1); R.rect(xc - wRod / 2, rodLo, wRod, rackLo - 4 - rodLo, 'steel', 1.1);
      R.poly([[xc - 6, rodLo], [xc + 6, rodLo], [xc + 8, rodLo - 3], [xc + 8, rodLo - headH + 3], [xc + 6, rodLo - headH], [xc - 6, rodLo - headH], [xc - 8, rodLo - headH + 3], [xc - 8, rodLo - 3]], 'iron', 1.2); });
    m.script(rod, t => ({ x: 0, y: yAt(t), a: 0 }));
    const yDie = B.yRest + rodLo - headH;
    m.drawUnder(R => { R.rect(xc - 13, yDie - 8, 26, 8, 'iron', 1.2); R.ground(xc - 20, yDie - 8, xc + 20, yDie - 8);
      for (const yg of [B.yRest + rackHi + B.lift + 3, B.yRest - 12]) { R.rect(xc - 12, yg, 24, 5, 'wood', 1.1); R.rect(xc - wRod / 2 - 0.4, yg, wRod + 0.8, 5, 'paper', 0.6); } });
    m.drawOver(R => R.arrowArc(0, 0, B.ra + 3, 0.6 * PI, 0.25 * PI));
    // ---- what must hold
    m.touch('the teeth never cut into each other over a whole turn (greatest depth; drawn with straight flanks they may rub by up to a tenth of the module)', () => B.worst, 0.1 * mm);
    m.touch('… nor in this frame', () => B.depth(yAt(m.phase()), -m.phase()), 0.1 * mm);
    m.touch('while the teeth have it the rod is moving at the pitch circle’s speed, and when they leave it flies on at that speed', () => Math.abs((B.yOf(B.psE + 1e-6) - B.yOf(B.psE)) / 1e-6 - r), 1e-3);
    m.rel('while the teeth have it, the rod rises with the pinion’s pitch circle (r per radian)', () => m.phase(), () => rod.body.getPosition().y, r, 0.12, () => pushAt(m.phase()));
    m.touch('the rod never goes below the die', () => Math.max(0, B.yRest - rod.body.getPosition().y), 1e-9);
    m.touch('it falls clear before the teeth come round again (rests on the die first)', () => { let rest = 0; for (let i = 0; i < N; i++) if (tab[i] === B.yRest) rest++; return rest > N * 0.03 ? 0 : 1; }, 0.5);
    m.measure('Lift', () => B.lift.toFixed(1) + ' mm');
    m.setView(xc - 22, yDie - 12, B.ra + 8, B.yRest + rodTop + B.lift + 4);
    m.analysis = {
      input: { label: 'Pinion (turned)', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Stamp rod (height)', unit: 'mm', fn: () => rod.body.getPosition().y - B.yRest, driven: mm => !!pushAt(mm.phase()) }],   // driven only while the teeth have the rack
      keys: ['travel', 'dwell'],
      notes: ['Lift ' + B.lift.toFixed(1) + ' mm per turn from ' + nT + ' teeth of ' + P.toFixed(1) + ' mm pitch: more than ' + nT + ' pitches, because the first tooth takes the rack before it is level with the shaft and the last lets go after it has passed it (' + (B.Lr / P).toFixed(1) + ' pitches, ' + B.Lr.toFixed(1) + ' mm, in gear), and the rod then rises ' + (B.lift - B.Lr).toFixed(1) + ' mm more with the speed it has.',
        'While a tooth is in the rack the rod rises at the pinion’s pitch radius, ' + (mm * z / 2).toFixed(1) + ' mm: the lifting force is the torque on the shaft ÷ that radius (ideal). The force figures are for the lift alone: the rod’s fall and its rest on the die are its own weight’s doing.']
    };
  };
  S[351].params = [
    { key: 'z', label: 'Pinion, teeth to the full circle', min: 12, max: 16, step: 1, value: 16, unit: '' },
    { key: 'nT', label: 'Teeth actually cut', min: 3, max: 8, step: 1, value: 6, unit: '' },
    { key: 'mm', label: 'Module (tooth size)', min: 1.5, max: 3, step: 0.1, value: 2.2, unit: 'mm' }
  ];
  S[351].feasible = p => p.nT > p.z * 0.5 ? 'With teeth over more than half the rim there is not time for the rod to fall before they come round again.' : null;
})();
