/* No. 372: White's dynamometer: a bevel differential; the hoop carrying the two planet bevels is held by a weighted band, and the weight that holds it measures the power passing from the loose bevel to the fast one. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp } = K;
  // ---- a little orthographic 3D for turning frustums (x right, y up, z toward the viewer) ----
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm3 = a => mul3(a, 1 / Math.hypot(a[0], a[1], a[2]));
  function hull(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); }
  // frustum from centre c0 (radius r0) to c1 (radius r1), turned by ang about c0->c1 (right-hand rule); o.n surface lines (teeth);
  // o.T: a rigid motion applied to everything (for parts carried round by another); o.mark: a mark on the visible end face
  function frustum(R, c0, c1, r0, r1, ang, o = {}) {
    const T = o.T || (p => p), a = nrm3(sub3(c1, c0)), t = Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = nrm3(cross3(a, t)), v = cross3(a, u), L = Math.hypot(...sub3(c1, c0));
    const ring = (c, r, b) => T(add3(c, add3(mul3(u, r * Math.cos(b)), mul3(v, r * Math.sin(b))))), dir = d => sub3(T(add3(c0, d)), T(c0)), pts = [];
    for (let i = 0; i < 40; i++) { const b = i / 40 * TAU; pts.push(ring(c0, r0, b), ring(c1, r1, b)); }
    R.poly(hull(pts.map(p => [p[0], p[1]])), o.fill || 'iron', 1.1);
    const aw = dir(a);
    for (let k = 0; k < (o.n || 0); k++) { const b = ang + k / o.n * TAU, e = add3(mul3(u, Math.cos(b)), mul3(v, Math.sin(b))), nz = dir(sub3(mul3(e, L), mul3(a, r1 - r0)))[2];
      if (nz <= 0.05 * L) continue; const p = ring(c0, r0, b), q = ring(c1, r1, b); R.line(p[0], p[1], q[0], q[1], 0.4 + 0.6 * nz / Math.hypot(L, r1 - r0)); }
    for (const [c, r, s] of [[c1, r1, 1], [c0, r0, -1]]) if (r > 0 && s * aw[2] > 0.02) { const d = []; for (let i = 0; i < 40; i++) { const p = ring(c, r, i / 40 * TAU); d.push([p[0], p[1]]); }
      R.poly(d, o.face || o.fill || 'iron', 1); if (o.mark) { const C = T(c); for (let k = 0; k < o.mark; k++) { const p = ring(c, r * 0.85, ang + k / o.mark * TAU); R.line(C[0], C[1], p[0], p[1], 1.2); } } }
  }
  /* Brown's figure: the horizontal shaft in two standards; on it the two upright bevels, the left one fast, the right one loose (and
     driven); the hoop, free on the middle of the shaft, carries the two "horizontal" bevels (the planets) gearing with both. With the
     hoop held, the loose bevel drives the fast one at the same speed the other way (theta_A + theta_B = 2 theta_hoop, all about the
     shaft line); let go, the hoop runs round at half the driving speed and the loaded shaft stands. The torque needed to hold the hoop
     is twice the torque passed through (torque on each upright bevel), so a band and weight on the hoop measure it.
     Brown draws a wide band wheel in the middle of the hoop; here it is put on the hoop's left hub, where it is clear of the gears, and
     the driving pulley on the loose bevel's sleeve to the right; the machine is driven from the shaft's left end. The gears are drawn
     in true projection: the hoop and its planets turn about the shaft line, the planets each turning on its own spindle. Cycle: hoop
     held (weight hung on), then the weight taken off so the hoop runs one turn while the machine stands. */
  S[372] = m => {
    const z = Math.round(m.params.z), rd = m.params.rd, Lo = 14, Li = 9, c45 = Math.SQRT1_2, wB = 1.6, Th = 6, rr = 1.2, F = 4 * PI / wB + rr, Tc = Th + F + 1;
    m.baseSpeed = 1;
    const SS = u => u * u * u - u * u * u * u / 2;
    const G = x => { const up = rr * SS(clamp(x, 0, rr) / rr), pl = clamp(x - rr, 0, F - 2 * rr), dx = clamp(x - (F - rr), 0, rr); return up + pl + dx - rr * SS(dx / rr); };
    const thB = t => wB * t;
    const thC = t => { const k = Math.floor(t / Tc), u = t - k * Tc; return TAU * k + wB / 2 * G(u - Th); };
    const thA = t => 2 * thC(t) - thB(t);
    const held = t => mod(t, Tc) < Th, free = t => { const u = mod(t, Tc) - Th; return u > rr && u < F - rr; };
    const Rx = c => p => [p[0], p[1] * Math.cos(c) - p[2] * Math.sin(c), p[1] * Math.sin(c) + p[2] * Math.cos(c)];
    const hoopO = [[-15, -15], [15, -15], [15, 15], [-15, 15]], hoopI = [[-12.5, -12.5], [12.5, -12.5], [12.5, 12.5], [-12.5, 12.5]];
    const round = (q, r) => { const o = []; for (let i = 0; i < 4; i++) { const c = q[i], sx = Math.sign(c[0]), sy = Math.sign(c[1]), a0 = Math.atan2(sy, sx) - PI / 4;
      for (let j = 0; j <= 5; j++) { const a = a0 + j / 5 * PI / 2; o.push([c[0] - sx * r + r * Math.cos(a), c[1] - sy * r + r * Math.sin(a)]); } } return o; };
    const hO = round(hoopO, 3), hI = round(hoopI, 1.5);
    m.drawUnder(R => { R.ground(-46, -30, 46, -30); for (const x of [-32, 30]) { R.rect(x, -30, 3, 30, 'wood', 1.1); R.rect(x - 1, -2.5, 5, 5, 'iron', 1); } });
    m.drawOver(R => {
      const t = m.phase(), a = thA(t), b = thB(t), c = thC(t), T = Rx(c), g = R.g, sig = -(b - c) + PI / z;
      // shaft (with A's left end to the machine), sleeve of B with the driving pulley, hoop's hub with the band wheel
      R.rect(-46, -1.1, 92, 2.2, 'steel', 1);
      K.drumSide(R, -40, 0, 6, 12, -a, { r: 6, fill: 'iron', shaft: false, pitch: 2.4 });
      R.rect(10, -1.8, 26, 3.6, 'brass', 1); K.drumSide(R, 23, 0, 6, 14, -b, { r: 7, fill: 'brass', shaft: false, pitch: 2.4 });
      R.rect(-28, -2.4, 13, 4.8, 'iron', 1); K.drumSide(R, -22, 0, 5, 2 * rd, -c, { r: rd, fill: 'iron', shaft: false, pitch: 3 });
      // the hoop, turned about the shaft line, seen in projection
      const pr = q => q.map(p => { const w = T([p[0], p[1], 0]); return [w[0], w[1]]; });
      g.beginPath(); for (const ring of [pr(hO), pr(hI)]) { g.moveTo(ring[0][0], ring[0][1]); for (const p of ring) g.lineTo(p[0], p[1]); g.closePath(); } R.fillStroke('iron', 1.1);
      // gears in order of depth: planets (on spindles from the hoop) and the two upright bevels
      const items = [];
      for (const s of [1, -1]) { const c1 = T([0, s * Lo * c45, 0]), sp = T([0, s * 12.5, 0]);
        items.push({ z: c1[2], draw: () => { R.line(c1[0], c1[1], sp[0], sp[1], 2.2); frustum(R, [0, s * Li * c45, 0], [0, s * Lo * c45, 0], Li * c45, Lo * c45, sig, { n: z, fill: 'brass', T }); } }); }
      items.push({ z: 0, draw: () => { frustum(R, [-Li * c45, 0, 0], [-Lo * c45, 0, 0], Li * c45, Lo * c45, -a, { n: z, fill: 'steel' }); frustum(R, [Li * c45, 0, 0], [Lo * c45, 0, 0], Li * c45, Lo * c45, b, { n: z, fill: 'brass' }); } });
      items.sort((p, q) => p.z - q.z); for (const it of items) it.draw();
      // the band and weight: hung on while the hoop is held, taken off while it runs
      const u = mod(t, Tc), on = 1 - clamp((u - Th + 0.6) / 0.6, 0, 1) + clamp((u - Tc + 0.8) / 0.8, 0, 1), yh = Math.min(-rd - 3, -17), wy = -24 + (yh + 24) * on;
      R.rope([[-22, -rd + 1], [-22, on > 0.98 ? wy : -rd - 3]], 1);
      R.rect(-25.5, wy - 6, 7, 6, 'iron', 1.1); R.hatchRect(-25.5, wy - 6, 7, 6, 1.3); R.text('W', -15.5, wy - 3, { size: 10 });
      R.text(held(t) ? 'hoop held: the loose bevel drives the shaft the other way' : 'hoop let go: it runs at half speed, the shaft stands', 0, 26, { size: 10 });
    });
    // ---- what must hold
    m.touch('differential: theta_A + theta_B = 2 theta_hoop (about the shaft line)', mm => { const t = mm.phase(); return thA(t) + thB(t) - 2 * thC(t); }, 1e-9);
    m.rel('hoop held: the fast bevel (and shaft) turns the other way at the same speed', mm => thB(mm.phase()), mm => thA(mm.phase()), -1, 1e-9, mm => held(mm.phase()));
    m.rel('hoop held: it stands', mm => thB(mm.phase()), mm => thC(mm.phase()), 0, 1e-9, mm => held(mm.phase()));
    m.rel('hoop free, shaft held by its load: the hoop runs at half the driving speed', mm => thB(mm.phase()), mm => thC(mm.phase()), 0.5, 1e-9, mm => free(mm.phase()));
    m.rel('the planets turn on their spindles as fast as B turns relative to the hoop (equal bevels)', mm => thB(mm.phase()) - thC(mm.phase()), mm => -(thB(mm.phase()) - thC(mm.phase())), -1, 1e-9);
    m.measure('Holding the hoop', () => 'W × ' + rd + ' mm = 2 × the torque passed through');
    m.analysis = { cycle: Tc, input: { label: 'Loose bevel B (driven)', unit: '°', fn: mm => thB(mm.phase()) * 180 / PI },
      force: false, // no force block: the cycle alternates the hoop held (power passes 1 : 1 to the fast bevel, reversed, and the hoop needs twice the torque to hold it) and let go (the hoop runs free and the shaft stands); a single ratio over it would mislead
      outputs: [{ label: 'Fast bevel A and the shaft', unit: '°', fn: mm => thA(mm.phase()) * 180 / PI }, { label: 'Hoop', unit: '°', fn: mm => thC(mm.phase()) * 180 / PI }],
      keys: ['ratio', 'dwell'], extra: [{ label: 'Torque passed per unit of weight on the band', unit: 'N·mm/N', reduce: 'value', fn: () => rd / 2 }],
      notes: ['Power passed = W·rd·ω/2, with ω the shaft’s speed. The gears’ own friction is counted in, which is the point of the instrument.'] };
    m.setView(-46, -32, 46, 30);
  };
  S[372].params = [
    { key: 'z', label: 'Teeth on each bevel', min: 12, max: 30, step: 1, value: 18, unit: '' },
    { key: 'rd', label: 'Band wheel radius', min: 10, max: 18, step: 0.5, value: 14, unit: 'mm' }
  ];
  S[372].note = 'Brown draws the band wheel in the middle of the hoop; it is moved here to the hoop’s hub, clear of the gears, with the driving pulley on the loose bevel’s sleeve and the machine driven from the shaft’s other end.';
})();
