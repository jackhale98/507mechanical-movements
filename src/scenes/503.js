/* No. 503: the simplest bevel epicyclic train (a differential): the arm F G, fast on the shaft A, carries B, which gears with the two loose bevels C and D; turning C and D turns the arm with their mean motion. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  // ---- bevel gears in 3D, drawn in an orthographic view tilted by tau about the x axis (y up, z towards the viewer)
  const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sc: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: a => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; } };
  const cam = tau => { const c = Math.cos(tau), s = Math.sin(tau); return { P: p => [p[0], p[1] * c - p[2] * s], D: p => p[1] * s + p[2] * c, v: [0, s, c] }; };
  // a gear: apex A, unit axis a (apex → gear), basis reference ref (an axis the gear's carrier turns about, or any other), pitch angle g, teeth z
  const gearFrame = (A, a, ref, g) => { const e1 = v3.norm(v3.cross(ref, a)), e2 = v3.cross(a, e1); return { A, a, e1, e2, g }; };
  const conePt = (G, L, th, lift = 0) => { const r = L * Math.sin(G.g) + lift * Math.cos(G.g), h = L * Math.cos(G.g) - lift * Math.sin(G.g);
    return v3.add(G.A, v3.add(v3.sc(G.a, h), v3.add(v3.sc(G.e1, r * Math.cos(th)), v3.sc(G.e2, r * Math.sin(th))))); };
  const hull = pts => { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); };
  // draw: the toothed frustum (L0..L1), tooth lines on the side facing the viewer, the back face when it faces the viewer, a hub
  const drawBevel = (R, C, G, L0, L1, z, rot, fill, hub = 0) => { const add = L1 * 0.05, n = 40, rim = (L, lf) => { const o = []; for (let i = 0; i < n; i++) o.push(C.P(conePt(G, L, i / n * TAU, lf))); return o; };
    const outer = rim(L1, add), inner = rim(L0, add * L0 / L1); R.poly(hull(outer.concat(inner)), fill, 1.1);
    for (let k = 0; k < z; k++) { const th = rot + k * TAU / z, nrm = v3.add(v3.sc(G.a, -Math.sin(G.g)), v3.add(v3.sc(G.e1, Math.cos(G.g) * Math.cos(th)), v3.sc(G.e2, Math.cos(G.g) * Math.sin(th)))), f = v3.dot(nrm, C.v);
      if (f > 0.02) { const p0 = C.P(conePt(G, L0, th, add * L0 / L1)), p1 = C.P(conePt(G, L1, th, add)); R.line(p0[0], p0[1], p1[0], p1[1], 0.4 + 0.8 * f); } }
    if (v3.dot(G.a, C.v) > 0.01) { const back = []; for (let i = 0; i < n; i++) back.push(C.P(conePt(G, L1, i / n * TAU, -add * 0.6))); R.poly(back, fill, 1.1);
      if (hub) { const hb = []; const ctr = v3.add(G.A, v3.sc(G.a, L1 * Math.cos(G.g))); for (let i = 0; i < 24; i++) { const th = i / 24 * TAU; hb.push(C.P(v3.add(ctr, v3.add(v3.sc(G.e1, hub * Math.cos(th)), v3.sc(G.e2, hub * Math.sin(th)))))); } R.poly(hb, 'steel', 0.9); }
      const m0 = C.P(conePt(G, L1, rot, -add * 0.6)), c0 = C.P(v3.add(G.A, v3.sc(G.a, L1 * Math.cos(G.g)))); R.line(c0[0] + (m0[0] - c0[0]) * 0.35, c0[1] + (m0[1] - c0[1]) * 0.35, c0[0] + (m0[0] - c0[0]) * 0.8, c0[1] + (m0[1] - c0[1]) * 0.8, 1.6); } };
  // two bevels with a common apex: (1) the spin of g2 per unit spin of g1 that rolls them together without slip, (2) how far their teeth are from interleaving (in pitches)
  const contact = (G1, G2, Lm) => { const u = v3.norm(v3.add(G2.a, v3.sc(G1.a, -v3.dot(G1.a, G2.a)))), c = v3.add(v3.sc(G1.a, Math.cos(G1.g)), v3.sc(u, Math.sin(G1.g))); return v3.sc(c, Lm); };
  const rollRate = (G1, G2) => { const r = contact(G1, G2, 1), w1 = v3.cross(G1.a, r), w2 = v3.cross(G2.a, r); return v3.dot(w1, w2) / v3.dot(w2, w2); };
  const toothOff = (G, z, rot, r, t) => { const th = Math.atan2(v3.dot(r, G.e2), v3.dot(r, G.e1)), p = TAU / z, d = K.mod(th - rot + p / 2, p) - p / 2, rad = Math.hypot(v3.dot(r, G.e1), v3.dot(r, G.e2)), et = v3.add(v3.sc(G.e1, -Math.sin(th)), v3.sc(G.e2, Math.cos(th)));
    return -d * rad * Math.sign(v3.dot(et, t)); };
  const meshErr = (G1, z1, rot1, G2, z2, rot2) => { const r = contact(G1, G2, 1), t = v3.norm(v3.cross(G1.a, G2.a)), p = TAU * Math.hypot(v3.dot(r, G1.e1), v3.dot(r, G1.e2)) / z1;
    const e = K.mod(toothOff(G1, z1, rot1, r, t) - toothOff(G2, z2, rot2, r, t), p) / p; return Math.abs(e - 0.5); };
  const phaseFor = (G1, z1, rot1, G2, z2) => { let best = 0, be = 9; for (let i = 0; i < 400; i++) { const r2 = i / 400 * TAU / z2, e = meshErr(G1, z1, rot1, G2, z2, r2); if (e < be) { be = e; best = r2; } }
    let lo = best - TAU / z2 / 400, hi = best + TAU / z2 / 400; for (let k = 0; k < 40; k++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (meshErr(G1, z1, rot1, G2, z2, a) < meshErr(G1, z1, rot1, G2, z2, b)) hi = b; else lo = a; } return (lo + hi) / 2; };
  /* Brown's figure: the upright shaft A; the two bevel wheels D (above) and C (below) loose on it, facing each other; the arm F G fast
     on the shaft, its axle carrying B between them, gearing with both. Drawn as an elevation seen a little from above, so B is followed
     round. Relative to the arm, C and D turn equally and oppositely (both gear with B), so the arm turns with the mean of their motions:
     arm = (C + D)/2. Shown in three spells: D held and C turned (the arm goes at half C's speed); C and D turned equally opposite ways
     (the arm stands, B spins on its axle); C and D turned together (everything goes round as one, B not turning on its axle). B's spin
     is found from rolling on C without slip, and the arm's turning from B rolling on D as well. */
  S[503] = m => {
    const { zs, zB } = m.params, gB = Math.atan(zB / zs), gs = PI / 2 - gB, L1 = 26, L0 = 16, C3 = cam(0.36), Yv = [0, 1, 0], X = [1, 0, 0], O = [0, 0, 0];
    const Dn = [5, 5, 5], wC = [1, 1, 1], wD = [0, -1, 1];
    const GC = gearFrame(O, [0, -1, 0], X, gs), GD = gearFrame(O, Yv, X, gs), aB = ps => [Math.cos(ps), 0, -Math.sin(ps)], GB = ps => gearFrame(O, aB(ps), Yv, gB);
    const rC = rollRate(GC, GB(0)), rD = rollRate(GD, GB(0));                                                   // B's spin per unit spin of C (or D) about its own axis, relative to the arm
    // relative to the arm: rC·(−1)(C − arm) = rD·(+1)(D − arm), so arm = (rC·C + rD·D)/(rC + rD)
    const wA = wC.map((c, i) => (rC * c + rD * wD[i]) / (rC + rD)), wBs = wC.map((c, i) => -rC * (c - wA[i]));
    const ang = (t, w) => K.piecewise(t, Dn, w), thC = t => ang(t, wC), thD = t => ang(t, wD), thA = t => ang(t, wA), spB = t => ang(t, wBs);
    const stage = t => { const c = K.mod(t, 15); return c < 5 ? 0 : c < 10 ? 1 : 2; };
    const rotC0 = 0, rotB0 = phaseFor(GC, zs, rotC0, GB(0), zB), rotD0 = phaseFor(GB(0), zB, rotB0, GD, zs);
    const rotC = t => rotC0 - thC(t), rotD = t => rotD0 + thD(t), rotB = t => rotB0 + spB(t);
    m.baseSpeed = 0.7;
    const parts = [['shaft A and arm F G', thA], ['C', thC], ['D', thD]].map(([l, f]) => { const p = m.kin(0, 0, 0, 0); p.label = l; m.script(p, t => ({ x: 0, y: 0, a: f(t) })); return p; });
    const yC = L1 * Math.cos(gs), Rs = L1 * Math.sin(gs), xB = L1 * Math.cos(gB);
    m.drawUnder(R => { R.rect(-1.8, -yC - 16, 3.6, 2 * yC + 32, 'steel', 1); R.text('A', 4, yC + 13, { size: 10 }); R.text('A', 4, -yC - 13, { size: 10 }); });
    m.drawOver(R => { const t = m.phase(), ps = thA(t), Gb = GB(ps), list = [];
      const mid = G => v3.add(G.A, v3.sc(G.a, (L0 + L1) / 2 * Math.cos(G.g)))[2];   // nearer the viewer drawn later
      list.push({ d: mid(GC), f: () => drawBevel(R, C3, GC, L0, L1, zs, rotC(t), 'brass', 0) });
      list.push({ d: mid(GD), f: () => { drawBevel(R, C3, GD, L0, L1, zs, rotD(t), 'brass', 0); const y = C3.P([0, yC, 0])[1]; R.rect(-1.8, y, 3.6, yC + 16 - y, 'steel', 1); } });   // the shaft stands up out of D's back
      // the arm: inside B, and its end G that stands out of B's back with a collar, whichever is farther drawn first
      const at = r => C3.P(v3.sc(Gb.a, r)), bar = (r0, r1, w) => { const p = at(r0), q = at(r1); R.line(p[0], p[1], q[0], q[1], w + 1.2, 'ink'); R.line(p[0], p[1], q[0], q[1], w, 'steel'); }, near = v3.dot(Gb.a, C3.v) > -1e-9;
      const outer = () => { bar(xB, xB + 8, 4); bar(xB + 1.2, xB + 2.4, 8); const e = at(xB + 8); R.circle(e[0], e[1], 0.9, 'steel', 0.9); };
      list.push({ d: mid(Gb), f: () => { if (!near) outer(); bar(0, xB, 3); drawBevel(R, C3, Gb, L0, L1, zB, rotB(t), 'iron', 1.6); if (near) outer(); } });
      // the arm's boss F on the shaft: at the middle, so over B when B is behind and under it when B is in front
      list.push({ d: 1e-6, f: () => { const y0 = C3.P([0, -L0 * Math.cos(gs), 0])[1], y1 = Math.max(3.5, C3.P([0, L0 * Math.cos(gs), 0])[1] - L0 * Math.sin(gs) * Math.sin(0.36) - 1.4); R.rect(-1.8, y0, 3.6, y1 - y0, 'steel', 1); R.rect(-3.5, -3.5, 7, 7, 'iron', 1.1); } });
      list.sort((a, b) => a.d - b.d).forEach(q => q.f());
      const pc = at(xB * 0.86), pg = at(xB + 8), side = pc[0] < 0 ? 1 : -1; // letters left out while what they name is hidden
      if (!near || Math.abs(6 * side - pc[0]) > L1 * Math.sin(gB) * Math.abs(Gb.a[2]) + 3) R.text('F', 6 * side, 0, { size: 9 });
      if (Gb.a[2] > -0.3) R.text('B', pc[0], pc[1] + L1 * Math.sin(gB) * 0.5, { size: 9 }); else R.text('B', pc[0] - side * L1 * Math.sin(gB) * 0.55, 1, { size: 9 });
      if (near || Math.abs(Gb.a[0]) > 0.9) R.text('G', pg[0] - 3.5 * side, pg[1] + 2.5, { size: 9 });
      R.text('D', -Rs - 5, yC + 2, { size: 10 }); R.text('C', -Rs - 5, -yC - 2, { size: 10 });
      R.text(['D held, C turned: the arm goes at half C’s speed', 'C and D turned opposite ways: the arm stands', 'C and D turned together: all goes round as one'][stage(t)], 0, -yC - 24, { size: 9 }); });
    // ---- what must hold
    m.rel('D held: the arm turns half as fast as C', parts[1], parts[0], 0.5, 1e-6, mm => stage(mm.phase()) === 0 && K.mod(mm.phase(), 5) > 0.05);
    m.rel('C and D equal and opposite: the arm stands', parts[1], parts[0], 0, 1e-6, mm => stage(mm.phase()) === 1 && K.mod(mm.phase(), 5) > 0.05);
    m.rel('C and D together: the arm goes with them', parts[1], parts[0], 1, 1e-6, mm => stage(mm.phase()) === 2 && K.mod(mm.phase(), 5) > 0.05);
    m.touch('B’s teeth interleave with C’s and with D’s as it goes round', mm => { const t = mm.phase(), Gb = GB(thA(t)); return Math.max(meshErr(GC, zs, rotC(t), Gb, zB, rotB(t)), meshErr(Gb, zB, rotB(t), GD, zs, rotD(t))); }, 1e-6);
    m.measure('Arm', () => '(C + D) / 2');
    m.setView(-Rs - 14, -yC - 30, xB + 14, yC + 18);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: 15,
      outputs: [{ label: 'Arm (and shaft A)', unit: '°', fn: mm => thA(mm.phase()) * 180 / PI }, { label: 'C', unit: '°', fn: mm => thC(mm.phase()) * 180 / PI }, { label: 'D', unit: '°', fn: mm => thD(mm.phase()) * 180 / PI }],
      keys: ['travel'],
      notes: ['The arm always turns with the mean of C’s and D’s motions, whatever B’s size; this is the differential of a carriage axle or a lathe’s compensating gear.', 'Turned the other way about, with the arm and one wheel driven, the other wheel turns at twice the arm’s speed less the first wheel’s.']
    };
  };
  S[503].params = [
    { key: 'zs', label: 'Teeth on C and D (equal)', min: 16, max: 40, step: 1, value: 28, unit: '' },
    { key: 'zB', label: 'Teeth on B', min: 12, max: 36, step: 1, value: 20, unit: '' }
  ];
})();
