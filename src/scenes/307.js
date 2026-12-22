/* No. 307: three-legged pendulum escapement with long stopping legs: the legs lock on the stops D and E at the ends of the bob's opening, and cams on the hub give impulse to the pallets A and B. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, TAU = Math.PI * 2, PI = Math.PI, D = PI / 180;
  const hyp = Math.hypot;
  /* contact run (as in No. 306): at each of N samples of one period the wheel goes forward as far as the other parts allow; if a part
     has moved into it, it is driven back. Periods are run until one repeats the one before; the table is then made exactly periodic. */
  function contactRun(hit, o) {
    const N = o.N || 480, eps = o.eps, pitch = o.pitch; let trouble = 0;
    const bis = (lo, hi, t) => { while (hi - lo > 1e-9) { const mid = (lo + hi) / 2; if (hit(mid, t)) hi = mid; else lo = mid; } return lo; };
    const settle = (W, t) => {
      if (hit(W, t)) { let n = 1; while (n < 800 && hit(W - n * eps, t)) { if (!hit(W + n * eps, t)) { trouble++; return bis(W + n * eps, W + (n - 1) * eps, t); } n++; } if (n >= 800) { trouble++; return W; } return bis(W - n * eps, W - (n - 1) * eps, t); }
      let lo = W, n = 0; const mx = o.maxRun || Math.ceil(2 * pitch / eps); while (n < mx && !hit(lo + eps, t)) { lo += eps; n++; } if (n >= mx) trouble++;
      return bis(lo, lo + eps, t);
    };
    let W = o.W0; const tabs = []; let repErr = 1;
    for (let rep = 0; rep < (o.reps || 6); rep++) {
      trouble = 0;   // only the last round counts: the first may begin with a part inside another
      const tab = new Float64Array(N + 1); for (let i = 0; i <= N; i++) { if (trouble < 9) W = settle(W, i / N); tab[i] = W; } tabs.push(tab);
      if (tabs.length > 1) { const pr = tabs[tabs.length - 2]; repErr = 0; for (let i = 0; i <= N; i++) repErr = Math.max(repErr, Math.abs(tab[i] - pr[i] - pitch)); if (repErr < 1e-7) break; }
    }
    const tab = tabs[tabs.length - 1], adv = tab[N] - tab[0], tabP = Float64Array.from(tab, (v, i) => v - tab[0] - (adv - pitch) * i / N);
    const at = t => { const k = Math.floor(t), f = (t - k) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i; return tab[0] + k * pitch + tabP[i] * (1 - v) + tabP[i + 1] * v; };
    let recoil = 0, hi = -1e9; for (let i = 0; i <= N; i++) { hi = Math.max(hi, tab[i]); recoil = Math.max(recoil, hi - tab[i]); }
    return { tab, at, adv, repErr, trouble, recoil, N };
  }
  // signed distance from (x, v) to the box [x0, x1] x [v0, v1] (negative inside)
  function sdBox(x, v, x0, x1, v0, v1) { const dx = Math.max(x0 - x, 0, x - x1), dv = Math.max(v0 - v, 0, v - v1);
    return dx > 0 || dv > 0 ? hyp(dx, dv) : -Math.min(x - x0, x1 - x, v - v0, v1 - v); }

  /* ---------------- 307 ----------------
     Brown: "A modification of the above [No. 306] with long stopping teeth, D and E. A and B are the pallets." His figure: the pendulum's
     bob, with a long oval opening; a three-legged wheel whose long legs reach past the ends of the opening, where two small plates D and
     E are screwed on; two small blocks A (on the opening's upper edge) and B (on its lower edge) close by the wheel's hub, which carries
     three short curved cams, one at the root of each leg.
     Read so: the long legs lock, the cams give impulse. The legs work in front of the bob, where the stops D and E stand out from its
     face; the cams work in the opening, on A and B. The wheel turns clockwise. A leg's tip comes up under D (or down on E) and is held:
     D's under face and E's upper face are arcs struck from the point of suspension, so the bob slides under the resting tip without
     moving the wheel (a dead lock). D lets its leg go when the bob has swung a little way to the left of the middle (E on the way back,
     to the right); the wheel then turns, a cam rises into the opening above the centre and catches A's left face (below the centre,
     B's right face) and drives the bob on the way it is going (the impulse), until the cam's point slips under the block; the wheel
     runs on until the next leg comes to rest on the other stop. Each beat is a sixth of a turn; one leg per full swing.
     The cams are kept low between impulses (each waits below the blocks' level), so the blocks pass over them on the return swing.
     Worked out exactly at build time: round tips (legs and cams) against the stops and blocks, the bob swinging on its pendulum. */
  const cache = {};
  function build(p) {
    const key = JSON.stringify(p); if (cache[key]) return cache[key];
    const { RL, Rh, sA, u, sw, Lp } = p, rt = 0.22, yA = Rh + rt - p.ov;   // the blocks stand so that a cam's round point laps ov over them
    const rtL = 0.3, yD = 0.7, hD = 0.9, wD = sw + u + 1.6, wA = 1.2, pitch = TAU / 3, wait = 5 * D;
    const A = Math.asin(sw / Lp), Pv = [0, Lp], thAt = t => A * Math.sin(TAU * t);
    const dl = Math.asin((yD - rtL) / RL), RLx = RL * Math.cos(dl), xi = RLx - u;
    const al = Math.asin(Math.min(1, (yA - rt) / Rh)), phH = PI / 3 - al + wait + dl;   // the cam that will act waits just below the blocks' level
    const toPlate = (q, th) => { const c = Math.cos(-th), s = Math.sin(-th), x = q[0] - Pv[0], y = q[1] - Pv[1]; return [x * c - y * s, x * s + y * c + Lp]; };
    const legAng = (W, k) => -dl - W + k * pitch;
    const sdD = q => sdBox(q[0], (Lp - yD) - hyp(q[0] - Pv[0], q[1] - Pv[1]), -xi - wD, -xi, 0, hD);
    const sdE = q => sdBox(q[0], hyp(q[0] - Pv[0], q[1] - Pv[1]) - (Lp + yD), xi, xi + wD, 0, hD);
    const sdA = q => sdBox(q[0], q[1], sA, sA + wA, yA, yA + 4);
    const sdB = q => sdBox(q[0], q[1], -sA - wA, -sA, -yA - 4, -yA);
    function parts(W, t) { const th = thAt(t), o = { lock: -1e9, imp: -1e9 };
      for (let k = 0; k < 3; k++) { const a = legAng(W, k), b = a + phH;
        const q = toPlate([RL * Math.cos(a), RL * Math.sin(a)], th), h = toPlate([Rh * Math.cos(b), Rh * Math.sin(b)], th);
        o.lock = Math.max(o.lock, rtL - sdD(q), rtL - sdE(q)); o.imp = Math.max(o.imp, rt - sdA(h), rt - sdB(h)); }
      return o; }
    const contact = (W, t) => { const o = parts(W, t); return Math.max(o.lock, o.imp); };
    const run = contactRun((W, t) => contact(W, t) > 0, { pitch, eps: 0.006, W0: -0.03, N: 480 });
    let pen = 0; for (let i = 0; i < run.N; i++) { const t = (i + 0.5) / run.N; pen = Math.max(pen, contact(run.at(t), t)); }
    // what each part of the swing does: at rest (locked), turning against a block (impulse) or running free (drop)
    const N = run.N, imp = [0, 0], still = [], dir = t => Math.sign(Math.cos(TAU * t));
    let drop = 0;
    for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, dW = run.at(t1) - run.at(t0); still.push(dW < 1e-7);
      if (dW < 1e-7) continue; const o = parts(run.at(t1), t1);
      if (o.imp > -2e-3) imp[dir(t0) > 0 ? 0 : 1] += dW; else drop = Math.max(drop, dW); }
    let rests = 0; for (let i = 0; i < N; i++) if (still[i] && !still[(i + N - 1) % N]) rests++;
    // the legs must stay clear of D and E but for their tips; the cams inside the opening
    const leg = legShape(RL, rtL), ax = xi - 0.5, ay = Rh + rt + 0.9;
    let legClash = 0, out = 0;
    for (let i = 0; i < N; i += 2) { const t = i / N, W = run.at(t), th = thAt(t);
      for (let k = 0; k < 3; k++) { const a = legAng(W, k), c = Math.cos(a), s = Math.sin(a);
        for (const [x, y] of leg) { if (x > RL - 1.2) continue; const q = toPlate([x * c - y * s, x * s + y * c], th); legClash = Math.max(legClash, -Math.min(0, sdD(q)), -Math.min(0, sdE(q))); }
        const h = toPlate([(Rh + rt) * Math.cos(a + phH), (Rh + rt) * Math.sin(a + phH)], th); out = Math.max(out, Math.pow(Math.abs(h[0] / ax), 2 / 0.55) + Math.pow(Math.abs(h[1] / ay), 2 / 0.9) - 1); } }
    return (cache[key] = { RL, Rh, yA, sA, u, sw, Lp, rtL, rt, yD, hD, wD, wA, xi, dl, al, phH, pitch, A, Pv, thAt, legAng, contact, parts, run, pen, imp, drop, rests, leg, legClash, out, ax, ay });
  }
  function legShape(R, rt) {    // a tapering leg from the hub to its round tip at (R, 0)
    const o = [], b = [], n = 12;
    for (let i = 0; i <= n; i++) { const f = i / n, x = 0.8 + (R - 0.8) * f, hw = 0.55 * (1 - f) + rt * 0.55 * f; o.push([x, hw]); b.push([x, -hw]); }
    return o.concat(b.reverse());
  }
  function camShape(Rh, rt, phH) {   // the cam at the root of a leg: a hooked lobe ending in a round point at radius Rh, angle phH
    const o = [], n = 10, a0 = phH - 0.9, r0 = 0.9;
    for (let i = 0; i <= n; i++) { const f = i / n, a = a0 + (phH - a0) * f, r = r0 + (Rh - r0) * f * f; o.push([r * Math.cos(a), r * Math.sin(a)]); }
    for (let i = 0; i <= 8; i++) { const a = phH - PI / 2 + PI * i / 8; o.push([Rh * Math.cos(phH) + rt * Math.cos(a), Rh * Math.sin(phH) + rt * Math.sin(a)]); }
    for (let i = n; i >= 0; i--) { const f = i / n, a = a0 + 0.35 + (phH + 0.12 - a0 - 0.35) * f, r = r0 + (Rh - 0.15 - r0) * f; o.push([r * Math.cos(a), r * Math.sin(a)]); }
    return o;
  }
  S[307] = m => {
    const p = m.params, E = build(p), { RL, Rh, rt, Lp, Pv, thAt, run, pitch, xi, wD, yD, hD, yA, sA, wA, ax, ay } = E;
    m.baseSpeed = 1 / 2.6;
    const W = t => run.at(t);
    // ---- the bob (frame: origin at the wheel's centre at mid-swing), with its opening, the blocks A and B and the stops D and E
    const bob = m.kin(Pv[0], Pv[1], 0, 2); bob.label = 'pendulum bob';
    const half = []; const bw = xi + wD + 2.2, bb = ay + 6.5;
    for (let i = 0; i <= 40; i++) { const a = -PI / 2 + PI / 2 * i / 40; half.push([bw * Math.cos(a), -1 + (bb - 1) * Math.sin(a)]); }
    for (let i = 1; i <= 24; i++) { const f = i / 24, y = -1 + (ay + 22) * f, s = (1 - Math.cos(PI * Math.min(1, f * 1.6))) / 2; half.push([bw + (3.2 - bw) * s, y]); }
    const outline = half.concat(half.slice().reverse().map(q => [-q[0], q[1]]));
    const hole = []; for (let i = 0; i < 120; i++) { const a = TAU * i / 120, c = Math.cos(a), s = Math.sin(a);   // a long oval with round ends
      hole.push([ax * Math.sign(c) * Math.pow(Math.abs(c), 0.55), ay * Math.sign(s) * Math.pow(Math.abs(s), 0.9)]); }
    const loc = q => [q[0], q[1] - Lp];
    const arcBox = (x0, x1, r0, r1) => { const o = []; for (let i = 0; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8; o.push([x, Lp - Math.sqrt(r0 * r0 - x * x)]); }
      for (let i = 8; i >= 0; i--) { const x = x0 + (x1 - x0) * i / 8; o.push([x, Lp - Math.sqrt(r1 * r1 - x * x)]); } return o.map(loc); };
    const Dp = arcBox(-xi - wD, -xi, Lp - yD, Lp - yD - hD), Ep = arcBox(xi, xi + wD, Lp + yD, Lp + yD + hD);
    const Ap = [[sA, yA], [sA + wA, yA], [sA + wA, ay + 0.6], [sA, ay + 0.6]].map(loc), Bp = Ap.map(q => [-q[0], -q[1] - 2 * Lp]);
    m.draw(bob, R2 => { const g = R2.g;
      g.beginPath(); for (const poly of [outline.map(loc), hole.map(loc)]) { g.moveTo(poly[0][0], poly[0][1]); for (const q of poly) g.lineTo(q[0], q[1]); g.closePath(); } R2.fillStroke('brass', 1.15);
      for (const P of [Ap, Bp]) R2.poly(P, 'ink', 0.9);
      for (const P of [Dp, Ep]) { R2.poly(P, 'steel', 1); const c0 = P[0], c1 = P[8]; for (const f of [0.25, 0.75]) R2.circle(c0[0] + (c1[0] - c0[0]) * f, (P[4][1] + P[13][1]) / 2, 0.22, 'ink', 0.4); }
    });
    m.script(bob, t => ({ x: Pv[0], y: Pv[1], a: thAt(t) }));
    // ---- the wheel: three long legs (in front, locking on D and E) and three cams at the hub (in the opening, on A and B)
    const wheel = m.kin(0, 0, 0, 3); wheel.label = 'three-legged wheel';
    const cam = camShape(Rh, rt, E.phH);
    m.draw(wheel, R2 => { const g = R2.g;
      for (let k = 0; k < 3; k++) { g.save(); g.rotate(-E.dl + k * pitch); R2.poly(E.leg, 'steel', 1); R2.circle(RL, 0, E.rtL, 'steel', 0.8); g.restore(); }
      for (let k = 0; k < 3; k++) { g.save(); g.rotate(-E.dl + k * pitch); R2.poly(cam, 'iron', 0.9); g.restore(); }   // the cams lie behind the legs, in the opening: drawn over them so they show
      R2.circle(0, 0, 1.15, 'steel', 1); R2.circle(0, 0, 0.45, 'paper', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -W(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    m.drawOver(R2 => { const th = thAt(m.phase()), c = Math.cos(th), s = Math.sin(th), w = q => { const x = q[0], y = q[1] - Lp; return [Pv[0] + x * c - y * s, Pv[1] + x * s + y * c]; };
      const lab = (t, q) => { const r = w(q); R2.text(t, r[0], r[1], { size: 10 }); };
      lab('A', [sA + wA + 0.8, yA + 0.2]); lab('B', [-sA - wA - 0.8, -yA - 0.2]); lab('D', [-xi - wD / 2, yD + hD + 1.1]); lab('E', [xi + wD / 2, -yD - hD - 1.1]); });
    m.drawUnder(R2 => { const y = -E.ay - 7.6; R2.line(-4, y, 4, y, 1.2, 'accent'); for (const s of [-1, 1]) { R2.line(4 * s, y, 2.8 * s, y + 0.7, 1.2, 'accent'); R2.line(4 * s, y, 2.8 * s, y - 0.7, 1.2, 'accent'); } });
    // ---- what must hold
    m.touch('contact run: the wheel goes on one leg (a third of a turn) per full swing, clockwise, the same every swing', () => Math.abs(run.adv / pitch - 1) + run.repErr + run.trouble, 1e-6);
    m.touch('no tip or cam ever inside a stop or block over a swing (worst overlap)', () => E.pen, 0.03);
    m.touch('no tip or cam inside a stop or block in this frame', mm => Math.max(0, E.contact(-wheel.body.getAngle(), mm.phase())), 0.08);
    m.touch('two beats per full swing: the wheel comes to rest twice (once on D, once on E), and is never driven back (dead locks)', () => Math.abs(E.rests - 2) + (run.recoil > 1e-6 ? 1 : 0), 1e-9);
    m.touch('impulse on both beats: a cam drives A to the right and B to the left (at least 10° of the wheel each)', () => (E.imp[0] > 10 * D ? 0 : 1) + (E.imp[1] > 10 * D ? 0 : 1), 0.5);
    m.touch('only the tips of the legs touch D and E; the cams stay inside the opening', () => E.legClash + Math.max(0, E.out), 1e-6);
    m.measure('Wheel driving A / B (impulse)', () => (E.imp[0] / D).toFixed(1) + '° / ' + (E.imp[1] / D).toFixed(1) + '° of the 60° or so of each beat');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Pendulum angle', unit: '°', fn: mm => thAt(mm.phase()) / D },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => W(mm.phase()) / D }],
      keys: ['travel', 'dwell'], cycle: 1,
      extra: [{ label: 'Impulse on A (wheel)', unit: '°', reduce: 'value', fn: () => E.imp[0] / D }, { label: 'Impulse on B (wheel)', unit: '°', reduce: 'value', fn: () => E.imp[1] / D }],
      notes: ['The pendulum’s swing is given; the wheel goes on only as the stops and blocks let it. The stops are struck from the point of suspension, so while a leg rests on one the wheel does not move (a dead-beat).']
    };
    const vx = bw + E.sw + 0.6; m.setView(-vx, -bb - 3.2, vx, ay + 13);
  };
  S[307].params = [
    { key: 'RL', label: 'Length of a long leg (centre to tip)', min: 8, max: 14, step: 0.1, value: 10, unit: 'mm' },
    { key: 'Rh', label: 'Reach of the hub cams', min: 2, max: 3.5, step: 0.05, value: 2.4, unit: 'mm' },
    { key: 'ov', label: 'Hold of a cam’s point on its block A or B', min: 0.1, max: 0.26, step: 0.02, value: 0.22, unit: 'mm' },
    { key: 'sA', label: 'A’s working face from the centre line (B the same on the other side)', min: -1.6, max: 0, step: 0.05, value: -1.4, unit: 'mm' },
    { key: 'u', label: 'Lock of a leg on its stop (at mid-swing)', min: 0.2, max: 1, step: 0.05, value: 0.45, unit: 'mm' },
    { key: 'sw', label: 'Swing of the bob (each way)', min: 2.5, max: 6, step: 0.1, value: 3.4, unit: 'mm' },
    { key: 'Lp', label: 'Pendulum length', min: 100, max: 1000, step: 10, value: 400, unit: 'mm' }
  ];
  S[307].feasible = p => { const E = build(p);
    if (E.run.trouble || Math.abs(E.run.adv / E.pitch - 1) > 1e-6) return 'The wheel does not go on exactly one leg per swing with these proportions.';
    if (E.pen > 0.03) return 'A tip or cam runs into a stop or block.';
    if (E.rests !== 2 || E.run.recoil > 1e-6) return 'The legs do not lock once on each stop in each swing.';
    if (E.imp[0] < 10 * D || E.imp[1] < 10 * D) return 'The cams give too little impulse (or none) to the blocks.';
    if (E.legClash > 1e-6 || E.out > 0) return 'A leg strikes a stop with its side, or a cam leaves the opening.';
    return null; };
  S[307].note = 'Brown does not say which parts lock and which give impulse. Here the long legs lock on D and E, whose faces are struck from the point of suspension so the lock is dead, and the three small cams at the hub give the impulse on A and B; D and E are made longer than he draws them so that the leg stays on its stop through the whole outer part of the swing.';
})();
