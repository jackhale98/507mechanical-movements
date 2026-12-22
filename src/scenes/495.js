/* No. 495: Entwistle's gearing: bevel A fixed, B on a stud in the shaft D rolling round it, and C, loose on the shaft, driven by B both by its turning and its going round: C makes two turns to one of D. */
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
  /* Brown's figure, a section: the shaft D in its bearings, the bevel A fast to the frame on the right, C loose on the shaft on the left
     with its drum C', and between them B, turning on the stud E that stands out of D, gearing with both. Drawn as an elevation seen a
     little from above, so B can be followed as the shaft carries it round. Each wheel is a cone of teeth with a common apex on the shaft's
     axis; B's spin on its stud is found from rolling on A without slip, and C's turning from B rolling on C, which gives C two turns for
     one of D (relative to D, A and C turn equally and oppositely). With the stud square to the shaft, A and C must be the same size to
     both gear with one B; B's own size does not alter the ratio. */
  S[495] = m => {
    const { zs, zB } = m.params, gB = Math.atan(zB / zs), gs = PI / 2 - gB, L1 = 26, L0 = 16, C3 = cam(0.32), X = [1, 0, 0], Yv = [0, 1, 0], O = [0, 0, 0];
    const phi = t => t, aB = t => [0, Math.cos(phi(t)), Math.sin(phi(t))];
    const GA = gearFrame(O, X, Yv, gs), GC = gearFrame(O, [-1, 0, 0], Yv, gs), GB = t => gearFrame(O, aB(t), X, gB);
    const kB = rollRate(GA, GB(0)) * -1, kCs = rollRate(GB(0), GC), kC = 1 + kB * kCs * -1;            // B's spin per turn of D; C's turning per turn of D
    const thC = t => kC * phi(t), rotA = 0, rotB0 = phaseFor(GA, zs, rotA, GB(0), zB), rotB = t => rotB0 + kB * phi(t), rotC0 = phaseFor(GB(0), zB, rotB0, GC, zs), rotC = t => rotC0 - (thC(t) - 0 * phi(t));
    m.baseSpeed = 0.5;
    const shaft = m.kin(0, 0, 0, 0); shaft.label = 'shaft D'; m.script(shaft, t => ({ x: 0, y: 0, a: phi(t) }));
    const cp = m.kin(0, 0, 0, 0); cp.label = 'C with its drum'; m.script(cp, t => ({ x: 0, y: 0, a: thC(t) }));
    const xA = L1 * Math.cos(gs), Rs = L1 * Math.sin(gs);
    m.drawUnder(R => { const t = m.phase();
      R.rect(-xA - 26, -Rs - 14, 2 * xA + 60, 3, "iron", 1.2); R.hatchRect(-xA - 26, -Rs - 14, 2 * xA + 60, 3, 1.6);
      R.rect(xA + 1, -Rs - 11, 5, Rs * 2 + 6, 'iron', 1.1); R.rect(-xA - 25, -Rs - 11, 4, Rs + 9, "iron", 1.1);
      R.rect(-xA - 26, -1.6, 2 * xA + 56, 3.2, "steel", 1);
      K.drumSide(R, -xA - 14, 0, 12, 2 * Rs * 0.75, -thC(t), { r: Rs * 0.75, fill: 'wood', shaft: false }); R.text("C′", -xA - 14, Rs * 0.75 + 4, { size: 10 });
      K.drumSide(R, xA + 18, 0, 8, 2 * Rs * 0.9, -phi(t), { r: Rs * 0.9, fill: 'iron', shaft: false }); R.text("to drive D", xA + 18, -Rs - 4, { size: 8 }); });
    m.drawOver(R => { const t = m.phase(), Gb = GB(t), list = [];
      const mid = G => v3.add(G.A, v3.sc(G.a, (L0 + L1) / 2 * Math.cos(G.g)))[2];   // nearer the viewer drawn later
      list.push({ d: mid(GA), f: () => drawBevel(R, C3, GA, L0, L1, zs, rotA, 'iron', 0) });
      list.push({ d: mid(GC), f: () => drawBevel(R, C3, GC, L0, L1, zs, rotC(t), 'brass', 0) });
      // B on its stud E: the part of the stud inside B and the end that stands out of its back, whichever is farther drawn first
      const hB = L1 * Math.cos(gB), at = r => C3.P(v3.sc(Gb.a, r)), bar = (r0, r1, w) => { const p = at(r0), q = at(r1); R.line(p[0], p[1], q[0], q[1], w + 1.2, 'ink'); R.line(p[0], p[1], q[0], q[1], w, 'steel'); };
      const outer = () => { bar(hB, hB + 5, 3.2); bar(hB + 3, hB + 3.8, 6); }, near = v3.dot(Gb.a, C3.v) > 0;
      list.push({ d: mid(Gb), f: () => { if (!near) outer(); bar(0, hB, 2.2); drawBevel(R, C3, Gb, L0, L1, zB, rotB(t), 'brass', 1.6); if (near) outer(); } });
      // the shaft between A and C with the stud's boss on it: at the middle, so over B when B is behind and under it when B is in front
      list.push({ d: 1e-6, f: () => { const xi = L0 * Math.cos(gs) * 0.96; R.rect(-xi, -1.6, 2 * xi, 3.2, 'steel', 1); R.rect(-3, -3.2, 6, 6.4, 'steel', 1); } });
      list.sort((a, b) => a.d - b.d).forEach(q => q.f());
      for (const [l, p] of [['A', [xA + 3.5, Rs + 2]], ['C', [-xA - 3.5, Rs + 2]], ["D", [xA + 9, -4]]]) R.text(l, p[0], p[1], { size: 10 });
      const pc = at(hB), pe = at(hB + 5), k = Math.cos(phi(t)); R.text('B', L1 * Math.sin(gB) * 0.38, pc[1], { size: 10 }); if (near || k < -0.5) R.text('E', pe[0] - 4, pe[1] + (k < 0 ? -2 : 2), { size: 10 });   // E is out of sight behind B
      R.text('D ' + (phi(t) / TAU).toFixed(2) + ' turns, C ' + (thC(t) / TAU).toFixed(2), 0, -Rs - 19, { size: 9 }); });
    // ---- what must hold
    m.rel('C makes two turns to one of the shaft D (A held)', shaft, cp, 2, 1e-6);
    m.touch('B’s teeth interleave with A’s and with C’s as it goes round', mm => { const t = mm.phase(), Gb = GB(t); return Math.max(meshErr(GA, zs, rotA, Gb, zB, rotB(t)), meshErr(Gb, zB, rotB(t), GC, zs, rotC(t))); }, 1e-6);
    m.touch('all three cones share one apex on the shaft’s axis: B’s pitch angle + A’s = 90°', () => Math.abs(gB + gs - PI / 2), 1e-12);
    m.measure('C ÷ D', () => kC.toFixed(3));
    m.setView(-xA - 28, -Rs - 22, xA + 34, Rs + 12 + L1 * 0.55);
    m.analysis = {
      input: { label: 'Shaft D', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'C (with its drum)', unit: '°', fn: mm => thC(mm.phase()) * 180 / PI }],
      keys: ['ratio'],
      extra: [{ label: 'B’s turns on its stud per turn of D', unit: '', reduce: 'value', fn: () => Math.abs(kB) }],
      notes: ['Relative to the shaft, A and C turn equally and oppositely, so C = D + (D − A): with A held, C goes twice as fast as D; driving C instead gives D at half speed.', 'Another ratio needs B made of two bevels of different sizes fixed together, or A and C of different sizes with the stud not square to the shaft; with one plain B and the stud square they must be equal, as here.']
    };
  };
  S[495].params = [
    { key: 'zs', label: 'Teeth on A and C (equal)', min: 16, max: 36, step: 1, value: 24, unit: '' },
    { key: 'zB', label: 'Teeth on B', min: 12, max: 36, step: 1, value: 24, unit: '' }
  ];
  S[495].note = 'Brown says the speed may be varied by changing the sizes of the gears; with the stud square to the shaft and a single B, A and C must be equal and the ratio is always 2. A different ratio needs a double B or an inclined stud.';
})();
