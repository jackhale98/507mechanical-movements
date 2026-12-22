/* No. 441: Persian wheel: driven by the stream on its curved floats, it lifts water up the floats into its hollow shaft, and in buckets hung at the floats' ends that a fixed pin tips out at the top. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const area = pts => { let A = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) A += (pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]); return Math.abs(A) / 2; };
  const clipBelow = (pts, y0) => { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ia = a[1] <= y0, ib = b[1] <= y0; if (ia) out.push(a); if (ia !== ib) { const u = (y0 - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * u, y0]); } } return out; };
  function pointIn(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  /* Brown's figure: the wheel with six curved floats from a hollow shaft, partly in the stream; buckets hung at the floats' ends;
     his arrow shows it turning anticlockwise, so the stream runs to the right under it and presses on the floats' convex backs.
     Each float, rising on the right, holds water on its hollow face; the float's end being higher than its root, the water runs
     down it into the hollow shaft and out at the side. Each bucket hangs upright from its pin, fills where it dips into the
     stream, is carried up, and at the top its side meets a fixed pin: held back below while carried on above, it tips and
     pours into a trough. Its tilt is found from that contact, and what it keeps is what lies below its lower lip. */
  S[441] = m => {
    const { Rw, imm, pinX } = m.params, n = 6, rh = Rw * 0.2, yWl = -Rw + imm, wbk = 5.4, hbk = 6.4, dB = 2.2, bed = -Rw - dB - hbk - 1.6;   // the bed, clear of the lowest bucket
    const th = (t, k) => 0.3 + t + k * TAU / n;                          // a float's end (anticlockwise)
    const tipP = (t, k) => [Rw * Math.cos(th(t, k)), Rw * Math.sin(th(t, k))];
    const sweep = 0.95;                                                  // the end leads the root by this angle
    const floatPts = (() => { const a = [], b = []; for (let i = 0; i <= 24; i++) { const u = i / 24, r = rh + (Rw - rh) * u, ang = -sweep * (1 - u) * (1 - 0.35 * u), w = 0.8 * (1 - u) + 0.45; a.push(rot([r, 0], ang)); }
      for (let i = 24; i >= 0; i--) { const u = i / 24, r = rh + (Rw - rh) * u - 0.9, ang = -sweep * (1 - u) * (1 - 0.35 * u) - 0.05 * (1 - u); b.push(rot([Math.max(rh, r), 0], ang)); } return a.concat(b); })();
    const outlineL = [[-wbk / 2, -dB], [wbk / 2, -dB], [wbk / 2 - 0.5, -dB - hbk], [-wbk / 2 + 0.5, -dB - hbk]];
    const inner = [[-wbk / 2 + 0.5, -dB - 0.2], [wbk / 2 - 0.5, -dB - 0.2], [wbk / 2 - 0.9, -dB - hbk + 0.5], [-wbk / 2 + 0.9, -dB - hbk + 0.5]], capFull = area(inner);
    const Q = [pinX, Rw - dB - hbk * 0.62];                              // the fixed pin
    const place = (pts, P, psi) => pts.map(p => { const q = rot(p, psi); return [P[0] + q[0], P[1] + q[1]]; });
    // the bucket's tilt over a turn: it hangs upright unless the pin holds it; once tipped it is pushed round as far as the pin requires,
    // and when the pin slips off it swings back down (no faster than a free swing allows) - worked out once, stepping round
    const N = 1440, pinIn = (P, psi) => pointIn(place(outlineL, P, psi), Q[0], Q[1]);
    const psiTab = (() => { const tab = new Float64Array(N + 1), fall = 0.07; let psi = 0;
      for (let rep = 0; rep < 2; rep++) for (let i = 0; i <= N; i++) { const P = tipP(i / N * TAU, 0); let c = Math.max(0, psi - fall);
        if (pinIn(P, c)) { let a = c; while (a < psi + 0.6 && pinIn(P, a)) a += 0.004; if (!pinIn(P, a)) c = a; else { let b = c; while (b > 0 && pinIn(P, b)) b -= 0.004; c = Math.max(0, b); } }
        psi = c; if (rep === 1) tab[i] = psi; } return tab; })();
    const tiltAt = (t, k) => { const f = K.mod(t + k * TAU / n, TAU) / TAU * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return psiTab[i] * (1 - u) + psiTab[i + 1] * u; };
    const keep = (P, psi) => { const ip = place(inner, P, psi), lips = [ip[0], ip[1]], y0 = Math.min(lips[0][1], lips[1][1]); const c = clipBelow(ip, y0); return c.length > 2 ? area(c) : 0; };
    // each bucket's water over a turn, worked out once by stepping round (it fills under water, in 12° of the wheel's turn, keeps what lies below its lip)
    const fillTab = (() => { const tab = new Float64Array(N + 1); let w = 0; for (let rep = 0; rep < 2; rep++) for (let i = 0; i <= N; i++) { const t = i / N * TAU, P = tipP(t, 0), psi = psiTab[i];
      const mouthY = place(outlineL, P, psi)[0][1]; if (mouthY < yWl) w = Math.min(capFull, w + capFull / (N / 30)); else w = Math.min(w, keep(P, psi)); if (rep === 1) tab[i] = w; } return tab; })();
    const water = (t, k) => { const f = K.mod(t + k * TAU / n, TAU) / TAU * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return fillTab[i] * (1 - u) + fillTab[i + 1] * u; };
    const trX = [Q[0] - 7, Q[0] + 2.6], trY = Q[1] - 10;                  // the trough at the top on the left, under where the buckets pour (beside the wheel)
    m.baseSpeed = 0.45;
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'wheel';
    m.draw(wheel, R => { const g = R.g; R.circle(0, 0, Rw, null, 0.9);
      for (let k = 0; k < n; k++) { g.save(); g.rotate(k * TAU / n); R.poly(floatPts, 'wood', 1); g.restore(); }
      R.circle(0, 0, rh + 0.8, 'iron', 1.2); R.circle(0, 0, rh - 1.2, 'paper', 1); for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * TAU / 12); R.rect(rh - 1.2, -0.4, 2, 0.8, 'ink', 0.2); g.restore(); } });
    m.script(wheel, t => ({ x: 0, y: 0, a: th(t, 0) }));
    m.addPin(wheel, m.ground, 0, 0);
    const buckets = []; for (let k = 0; k < n; k++) { const b = m.kin(0, 0, 0, 3); b.label = 'bucket'; buckets.push(b);
      m.draw(b, R => { R.line(0, 0, -wbk / 2 + 0.3, -dB, 0.9); R.line(0, 0, wbk / 2 - 0.3, -dB, 0.9); R.poly(outlineL, 'wood', 1.1); R.rect(-wbk / 2 + 0.1, -dB - 1.5, wbk - 0.2, 0.7, 'iron', 0.5); R.circle(0, 0, 0.6, 'iron', 0.6); });
      m.script(b, t => { const P = tipP(t, k); return { x: P[0], y: P[1], a: tiltAt(t, k) }; }); }
    m.drawUnder(R => { const t = m.phase(), g = R.g;
      // the stream, running to the right
      fillA(R, [[-Rw - 10, bed], [Rw + 10, bed], [Rw + 10, yWl], [-Rw - 10, yWl]], 'water', 0.45); R.ground(-Rw - 10, bed, Rw + 10, bed);
      g.save(); g.strokeStyle = R.col('paper'); g.lineWidth = R.lw(0.8); for (let i = 0; i < 9; i++) { const x = -Rw - 10 + K.mod(i * 9 + t * 6, 2 * Rw + 20), y = yWl - 1.5 - (i % 3) * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y); g.stroke(); } g.restore();
      // the trough at the top, and the post that carries the pin
      R.poly([[trX[0], trY + 3], [trX[0], trY], [trX[1], trY], [trX[1], trY + 3], [trX[1] - 0.6, trY + 3], [trX[1] - 0.6, trY + 0.6], [trX[0] + 0.6, trY + 0.6], [trX[0] + 0.6, trY + 3]], 'wood', 1);
      R.line(Q[0], Q[1], Q[0] + 3, Q[1] + 14, 1.4); R.rect(Q[0] + 1.5, Q[1] + 13, 6, 2, 'wood', 0.9); });
    m.drawOver(R => { const t = m.phase(), g = R.g;
      R.circle(Q[0], Q[1], 0.7, 'iron', 0.9);
      // water in each bucket, level, below its lip
      for (let k = 0; k < n; k++) { const w = water(t, k); if (w < 0.05) continue; const P = tipP(t, k), psi = tiltAt(t, k), ip = place(inner, P, psi);
        let lo = Math.min(...ip.map(p => p[1])), hi = Math.max(...ip.map(p => p[1])); for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2, c = clipBelow(ip, mid); if ((c.length > 2 ? area(c) : 0) < w) lo = mid; else hi = mid; }
        const c = clipBelow(ip, hi); if (c.length > 2) fillA(R, c, 'water', 0.95);
        // pouring: while it is losing water, a stream from its lower lip down to the trough
        const w2 = water(t + 0.02, k); if (w2 < w - 1e-3) { const lip = ip[0][1] < ip[1][1] ? ip[0] : ip[1]; g.save(); g.strokeStyle = R.col('water'); g.lineWidth = R.lw(2); g.beginPath(); g.moveTo(lip[0], lip[1]); g.lineTo(lip[0] - 1, trY + 0.8); g.stroke(); g.restore(); } }
      // water on the rising floats, running down them into the hollow shaft
      g.save(); g.fillStyle = R.col('water'); for (let k = 0; k < n; k++) { const a = K.wrap(th(t, k)); if (a < -1.5 || a > 1.0) continue; const f = (a + 1.5) / 2.5;
        for (let j = 0; j < 3; j++) { const u = K.clamp(1 - f * 1.15 - j * 0.07, 0, 1), r = rh + (Rw - rh) * u, ang = th(t, k) - sweep * (1 - u) * (1 - 0.35 * u) + 0.06; if (u <= 0) continue; g.beginPath(); g.arc(r * Math.cos(ang), r * Math.sin(ang), 0.7, 0, TAU); g.fill(); } }
      g.restore();
      R.arrowArc(0, 0, Rw + 3.5, 0.75 * PI, 1.15 * PI);
      R.text('the floats’ water runs down into the hollow shaft', 0, bed - 4, { size: 8.5 }); });
    // ---- what must hold
    m.rel('the wheel turns anticlockwise: its foot goes with the stream', mm => mm.phase(), wheel, 1, 1e-6);
    m.touch('the pin never goes into a bucket (depth; the slip off its corner is sampled)', mm => { const t = mm.phase(); let d = 0; for (let k = 0; k < n; k++) { const P = tipP(t, k), psi = tiltAt(t, k); if (pinIn(P, psi)) { const o = place(outlineL, P, psi); let e = 1e9; for (let i = 0; i < 4; i++) { const a = o[i], b = o[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((Q[0] - a[0]) * dx + (Q[1] - a[1]) * dy) / (dx * dx + dy * dy))); e = Math.min(e, Math.hypot(Q[0] - a[0] - u * dx, Q[1] - a[1] - u * dy)); } d = Math.max(d, e); } } return d; }, 0.12);
    m.touch('a bucket hangs upright except at the pin (and swinging back from it)', mm => { const t = mm.phase(); for (let k = 0; k < n; k++) { const P = tipP(t, k), psi = tiltAt(t, k); if (psi > 1e-6 && Math.hypot(P[0] - Q[0], P[1] - Q[1]) > Math.hypot(wbk / 2, dB + hbk) + 8) return 1; } return 0; }, 0.5);
    let emptied = 1e9, pours = [], fillsDry = 0; for (let i = 1; i <= N; i++) { const t = i / N * TAU, P = tipP(t, 0), psi = psiTab[i], w0 = fillTab[i - 1], w1 = fillTab[i];
      if (w1 < w0 - 1e-6) { const ip = place(inner, P, psi), lip = ip[0][1] < ip[1][1] ? ip[0] : ip[1]; pours.push(lip[0]); }
      if (w1 > w0 + 1e-6 && place(outlineL, P, psi)[0][1] >= yWl) fillsDry = 1; if (P[1] > 0 && P[0] < Q[0] - 3) emptied = Math.min(emptied, w1); }
    m.touch('a bucket fills only where its mouth is under the stream', () => fillsDry, 0.5);
    m.touch('every bucket pours out over the trough', () => pours.length && pours.every(x => x > trX[0] - 1 && x < trX[1] + 1) ? 0 : 1, 0.5);
    m.touch('the lowest bucket clears the bed', mm => { let y = 1e9; for (let k = 0; k < n; k++) for (const p of place(outlineL, tipP(mm.phase(), k), tiltAt(mm.phase(), k))) y = Math.min(y, p[1]); return Math.max(0, bed - y); }, 1e-6);
    m.touch('the buckets clear the trough', mm => { const t = mm.phase(); for (let k = 0; k < n; k++) { const o = place(outlineL, tipP(t, k), tiltAt(t, k)); for (const p of o) if (p[0] > trX[0] && p[0] < trX[1] && p[1] > trY - 0.2 && p[1] < trY + 3) return 1; } return 0; }, 0.5);
    m.touch('the pin tips each bucket nearly empty (less than a sixth left)', () => Math.max(0, emptied - capFull / 6), 1e-9);
    m.measure('Lift (stream to trough)', () => (trY - yWl).toFixed(0) + ' mm, ' + n + ' bucketfuls a turn');
    m.setView(-Rw - 10, bed - 6, Rw + 10, Rw + 12);
    m.analysis = {
      input: { label: 'Wheel', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Water in one bucket (÷ full)', unit: '', fn: mm => water(mm.phase(), 0) / capFull }],
      keys: ['dwell'],
      notes: ['The stream both drives the wheel and supplies the water it raises: the floats lift a little water to the height of the shaft, the buckets a larger quantity nearly to the top of the wheel.']
    };
  };
  S[441].params = [
    { key: 'Rw', label: 'Wheel radius', min: 22, max: 34, step: 1, value: 28, unit: 'mm' },
    { key: 'imm', label: 'Depth of the wheel in the stream', min: 6, max: 14, step: 0.5, value: 9, unit: 'mm' },
    { key: 'pinX', label: 'Pin, left of the top', min: -6, max: -2, step: 0.25, value: -4, unit: 'mm' }
  ];
  S[441].note = 'Brown shows no trough; one is drawn beside the wheel at the top where the tipped buckets pour. A bucket tipped by the pin swings back to hang upright as the pin slips off it.';
})();
