/* No. 506: epicyclic train driven at both ends: one driving shaft turns the first wheel c and the last wheel f of a bevel train the opposite ways, and the train-bearing arm k l, with the shaft m n, takes up their aggregate motion: a slow one. */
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
  /* Brown's figure: a bracket carrying the upright shaft m n; on it, loose, the wheels b and c (united, below) and f and g (united,
     above); fast on it the arm k l, whose stud l carries e, next the shaft, and d, outside it (united), d gearing with c and e with f; the driving shaft A with its
     handle, its bevel gearing with b below and g above (Brown names two wheels on A, a and h; one wheel serves for both here, as his
     figure seems to show), so b and g, and with them c and f, turn equally and oppositely. All the wheels are cones on one apex, where
     the stud's axis meets the shaft's. With c and f turning −W and +W, Willis's rule for the train c–d–e–f (value v = c·e/(d·f) relative
     to the arm) gives the arm (v − 1)/(v + 1)·W: with v near 1, a slow motion. Drawn as an elevation seen a little from above. */
  S[506] = m => {
    const { zc, zd, ze, zf } = m.params, za = 30, zb = 30, ga = Math.atan(za / zb), gbg = PI / 2 - ga, gd = Math.atan(zd / zc), gc = PI / 2 - gd, ge = Math.atan(ze / zf), gf = PI / 2 - ge;
    const C3 = cam(0.3), O = [0, 0, 0], X = [1, 0, 0], Yv = [0, 1, 0], Lo = [24, 31], Le = [7.5, 12], Ld0 = Math.max(15, (Le[1] * Math.cos(ge) + 0.6) / Math.cos(gd)), Ld = [Ld0, Ld0 + 5];   // e, the small one, inside; d just clear of it
    const Ga = gearFrame(O, [-1, 0, 0], Yv, ga), Gb = gearFrame(O, [0, -1, 0], X, gbg), Gg = gearFrame(O, Yv, X, gbg), Gc = gearFrame(O, [0, -1, 0], X, gc), Gf = gearFrame(O, Yv, X, gf);
    const aS = ps => [Math.cos(ps), 0, -Math.sin(ps)], Gd = ps => gearFrame(O, aS(ps), Yv, gd), Ge = ps => gearFrame(O, aS(ps), Yv, ge);
    const rab = rollRate(Ga, Gb), rag = rollRate(Ga, Gg);                                     // spins of b and g (about their own axes) per spin of a
    const v = zc * ze / (zd * zf), kArm = (v - 1) / (v + 1);
    const th = t => t, spb = t => rab * th(t), spg = t => rag * th(t);                        // a's spin about its axis; b's (about −y), g's (about +y)
    const W = t => -spb(t), Fy = t => spg(t), arm = t => kArm * W(t);                         // c (= b) and f (= g) about +y; the arm
    const r1 = rollRate(Gc, Gd(0)), spD = t => r1 * (-(W(t) - arm(t)));                        // d's (and e's) spin on the stud, relative to the arm
    const ra0 = 0, rb0 = phaseFor(Ga, za, ra0, Gb, zb), rg0 = phaseFor(Ga, za, ra0, Gg, zb), rc0 = 0.1, rd0 = phaseFor(Gc, zc, rc0, Gd(0), zd), rf0 = 0.2, re0 = phaseFor(Gf, zf, rf0, Ge(0), ze);
    const rot = { a: t => ra0 + th(t), b: t => rb0 + spb(t), g: t => rg0 + spg(t), c: t => rc0 - W(t), f: t => rf0 + Fy(t), d: t => rd0 + spD(t), e: t => re0 + spD(t) };
    m.baseSpeed = 0.9;
    const P = [['arm k l and the shaft m n', arm], ['b and c', W], ['f and g', Fy]].map(([l, f]) => { const p = m.kin(0, 0, 0, 0); p.label = l; m.script(p, t => ({ x: 0, y: 0, a: f(t) })); return p; });
    const yT = Lo[1] * Math.cos(gbg) + 6, xa = Lo[1] * Math.cos(ga);
    m.drawUnder(R => { R.rect(-xa - 16, -yT - 10, 2 * xa + 32, 3, 'iron', 1.2); R.hatchRect(-xa - 16, -yT - 10, 2 * xa + 32, 3, 1.6);
      R.poly([[-xa - 14, -yT - 7], [-xa - 8, -yT - 7], [-xa - 8, yT + 2], [-2, yT + 2], [-2, yT + 7], [-xa - 14, yT + 7]], 'iron', 1.1);
      R.rect(-4, -yT - 7, 8, 4, 'iron', 1); R.rect(-1.5, -yT - 4, 3, 2 * yT + 9, 'steel', 1); R.text('m', 4.5, -yT - 4, { size: 10 }); R.text('n', 4.5, yT + 5, { size: 10 });
      R.rect(-xa - 26, -1.6, 22, 3.2, 'steel', 1); R.text('A', -xa - 27, 4, { size: 10 }); });
    m.drawOver(R => { const t = m.phase(), ps = arm(t), gd_ = Gd(ps), ge_ = Ge(ps), list = [], zS = aS(ps)[2];
      const crank = th(t); R.line(-xa - 24, 0, -xa - 24, 7 * Math.cos(crank), 2.2); R.circle(-xa - 24, 7 * Math.cos(crank), 1.4, 'wood', 1);
      drawBevel(R, C3, Gb, Lo[0], Lo[1], zb, rot.b(t), 'iron', 0); drawBevel(R, C3, Ga, Lo[0], Lo[1], za, rot.a(t), 'steel', 1.6);
      const stud = (r0, r1) => { const q = Ld[1] * Math.cos(gd), p0 = C3.P(v3.sc(aS(ps), r0 * q)), e = C3.P(v3.sc(aS(ps), r1 ? q + 5 : q)); R.line(p0[0], p0[1], e[0], e[1], 4.2, 'ink'); R.line(p0[0], p0[1], e[0], e[1], 3, 'steel'); };
      const studGears = near => { const D = () => drawBevel(R, C3, gd_, Ld[0], Ld[1], zd, rot.d(t), 'brass', 1.4), E = () => drawBevel(R, C3, ge_, Le[0], Le[1], ze, rot.e(t), 'brass', 0);
        if (near) { stud(0, 0); E(); D(); stud(1, 1); } else { stud(1, 1); D(); stud(0, 0); E(); }
        const lab = (l, r, y) => { const q = C3.P(v3.sc(aS(ps), r)); R.text(l, q[0], q[1] + y, { size: 10 }); }; lab('l', Ld[1] * Math.cos(gd) + 7.5, 1); if (!near || Math.abs(aS(ps)[0]) > 0.75) lab('e', (Le[0] + Le[1]) / 2 * Math.cos(ge), -Le[1] * Math.sin(ge) - 2); lab('d', Ld[1] * Math.cos(gd) - 1, -Ld[1] * Math.sin(gd) - 3.5); };
      if (zS < 0) studGears(false);
      drawBevel(R, C3, Gc, Ld[0], Ld[1], zc, rot.c(t), 'brass', 0); drawBevel(R, C3, Gf, Le[0], Le[1], zf, rot.f(t), 'brass', 0); R.rect(-2.6, -2.6, 5.2, 5.2, 'iron', 1); R.text('k', -5, 1, { size: 9 });
      if (zS >= 0) studGears(true);
      drawBevel(R, C3, Gg, Lo[0], Lo[1], zb, rot.g(t), 'iron', 0);
      { const y = C3.P([0, Lo[1] * Math.cos(gbg), 0])[1]; R.rect(-1.5, y, 3, yT + 5 - y, 'steel', 1); }   // the shaft stands up out of g's back
      for (const [l, x, y] of [['a', -xa + 2, -Lo[1] * Math.sin(ga) - 3], ['b', Lo[1] * Math.sin(gbg) + 3, -Lo[1] * Math.cos(gbg) + 2], ['g', Lo[1] * Math.sin(gbg) + 3, Lo[1] * Math.cos(gbg) + 3], ['c', -Ld[1] * Math.sin(gc) * 0.6, -(Ld[0] + Ld[1]) / 2 * Math.cos(gc) - 3], ['f', -Le[1] * Math.sin(gf) - 3, Le[1] * Math.cos(gf) + 3]]) R.text(l, x, y, { size: 10 });
      R.text('arm ' + (ps / TAU).toFixed(3).replace('-', '−') + ' turns for ' + (W(t) / TAU).toFixed(2) + ' of c', 0, -yT - 15, { size: 9 }); });
    // ---- what must hold
    m.rel('b (with c) and g (with f) turn equally and oppositely, driven from A', P[1], P[2], -1, 1e-6);
    m.rel('the arm takes the aggregate motion: (v − 1)/(v + 1) of c’s turning, v = c·e/(d·f)', P[1], P[0], kArm, 1e-6);
    m.touch('d’s and e’s spin on the stud agree: e rolling on f gives what d rolling on c does', mm => { const t = mm.phase(); return Math.abs(rollRate(Ge(0), Gf) * spD(t) - (Fy(t) - arm(t))); }, 1e-6);
    m.touch('teeth interleave at every mesh: a–b, a–g, c–d, e–f', mm => { const t = mm.phase(), ps = arm(t);
      return Math.max(meshErr(Ga, za, rot.a(t), Gb, zb, rot.b(t)), meshErr(Ga, za, rot.a(t), Gg, zb, rot.g(t)), meshErr(Gc, zc, rot.c(t), Gd(ps), zd, rot.d(t)), meshErr(Gf, zf, rot.f(t), Ge(ps), ze, rot.e(t))); }, 1e-6);
    m.touch('e and d clear each other on the stud, and d lies within the wheels b and g', () => Math.max(0, Le[1] * Math.cos(ge) + 0.5 - Ld[0] * Math.cos(gd), Ld[1] - Lo[0]), 1e-9);
    m.measure('Arm ÷ c', () => kArm.toFixed(4).replace('-', '−'));
    m.setView(-xa - 30, -yT - 20, xa + 18, yT + 10);
    // friction: with c and f turned opposite ways the relative power through the train c-d-e-f is about half the arm's torque × c's speed,
    // so with 98% a mesh (two meshes) the loss is (1 - 0.96) of that against an output of arm torque × arm speed
    const effArm = 1 / (1 + 0.04 / (2 * Math.abs(kArm)));
    m.analysis = {
      input: { label: 'Driving shaft A', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Arm k l (shaft m n)', unit: '°', eff: effArm, fn: mm => arm(mm.phase()) * 180 / PI }, { label: 'c (with b)', unit: '°', force: false /* turned with the driving shaft through b: a part of the drive, not the load */, fn: mm => W(mm.phase()) * 180 / PI }],
      keys: ['ratio'],
      extra: [{ label: 'Value of the train c–d–e–f (relative to the arm)', unit: '', reduce: 'value', fn: () => v }],
      notes: ['Friction allowed for at the arm: 98% a mesh in the train c–d–e–f; as the arm creeps, most of the power circulates through those teeth, leaving about ' + (100 * effArm).toFixed(0) + '% (the bevels a, b, g not counted).', 'With c and f turned opposite ways at equal speeds, the arm goes (v − 1)/(v + 1) as fast as c: the nearer v is to 1, the slower; v exactly 1 and it stands.', 'Brown’s variation: g fixed to the shaft m n instead of to f; then A drives the arm directly through g, and the loose wheel f takes the aggregate of the arm’s and c’s motions.']
    };
  };
  S[506].params = [
    { key: 'zc', label: 'Teeth on c', min: 16, max: 26, step: 1, value: 20, unit: '' },
    { key: 'zd', label: 'Teeth on d', min: 12, max: 20, step: 1, value: 16, unit: '' },
    { key: 'ze', label: 'Teeth on e', min: 12, max: 24, step: 1, value: 15, unit: '' },
    { key: 'zf', label: 'Teeth on f', min: 14, max: 26, step: 1, value: 20, unit: '' }
  ];
  S[506].note = 'Brown names two wheels on the driving shaft, a (to b) and h (to g); one bevel on A gearing with b below and g above does both, as his figure appears to show, and turns them equally and oppositely.';
})();
