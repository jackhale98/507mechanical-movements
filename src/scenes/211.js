/* No. 211: intermittent gear with lock: a toothed segment on a large wheel turns a pinion once per revolution; between drives the pinion's
   teeth next to the wheel, cut to the curve of the wheel's plain rim, lock it, and a pin on the wheel starts it by striking its guide-piece. */
(function () {
  'use strict';
  const { S, PI, TAU, mod, wrap } = window.SceneKit;
  const deg = 180 / PI;
  // Layout: pitch point at the origin, wheel centre W = (R1, 0) to the right, pinion centre P = (-R2, 0) to the left (Brown's view).
  // Wheel angle phi (anticlockwise), pinion angle th (clockwise, so negative). A wheel-frame angle u is measured from the pitch point
  // (wheel frame angle PI + u); a pinion-frame angle al from the line of centres when the pinion is locked.
  // Teeth: gearOutline's profile (half width p/4 at the pitch circle, no backlash). With th = -(z1/z2) phi the teeth are conjugate; pinion
  // tooth i (frame i p2) sits in wheel space u = -i p1, and wheel tooth k (u = -(k - 1/2) p1) drives pinion tooth k - 1.
  // The segment carries wheel teeth k = 2 .. z2 (tooth 1 would drive the cut-down tooth 0); its leading side is relieved to the root circle,
  // and after the last tooth the plain rim runs on at the tip radius Rr = R1 + m. The pinion's teeth -1, 0, +1 are cut to the arc of radius Rr
  // about W (in the locked pose): that is the locking piece. A pin on the wheel face at radius rp strikes the guide-piece (an arm on the
  // pinion along its locked line of centres, in front of the wheel) and turns the pinion until it is in step with the teeth.
  let memo = null;
  function design(p) {
    const key = [p.z1, p.z2, p.mod, p.pin].join(',');
    if (memo && memo.key === key) return memo.D;
    const z1 = p.z1, z2 = p.z2, mm = p.mod, R1 = mm * z1 / 2, R2 = mm * z2 / 2, d = R1 + R2, Rr = R1 + mm, rf1 = R1 - 1.25 * mm;
    const p1 = TAU / z1, p2 = TAU / z2, k12 = z1 / z2, phiE = TAU / k12;           // one turn of the pinion: phi from 0 to phiE in step
    const W = [R1, 0], P = [-R2, 0];
    // the locking arc on the pinion: along frame angle al, distance from P to the circle Rr about W (locked pose)
    const rLock = al => { al = wrap(al); const s = d * Math.sin(al), q = Rr * Rr - s * s; if (q < 0 || Math.abs(al) > PI / 2) return Infinity; const r = d * Math.cos(al) - Math.sqrt(q); return r > 0 ? r : Infinity; };
    // pinion outline: gearOutline, densely resampled, every point beyond the locking arc brought onto it (teeth -1, 0, +1 cut)
    const raw = window.MechKit.gearOutline(z2, R2, mm, false), pin = [], cut = [];
    for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i + 1) % raw.length], n = 8;
      for (let j = 0; j < n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n, al = Math.atan2(y, x), r = Math.hypot(x, y), rl = rLock(al);
        if (r > rl) { pin.push([rl * Math.cos(al), rl * Math.sin(al)]); cut.push(pin.length - 1); } else pin.push([x, y]); } }
    // the pin and the guide-piece: the arm's upper face is a straight line at hA above its centre line, which runs from P along the
    // pinion's frame angle 0; the pin (radius rpin) bears on it with its centre e = hA + rpin above the centre line.
    const rpin = 0.55 * mm + 0.3, hA = 0.9 * mm, e = hA + rpin, rp = p.pin / 100 * R1;
    const pinAt = (phi, wp) => { const a = wp + phi; return [W[0] + rp * Math.cos(a), W[1] + rp * Math.sin(a)]; };
    const thPin = (phi, wp) => { const q = pinAt(phi, wp), qx = q[0] - P[0], qy = q[1] - P[1], L = Math.hypot(qx, qy); return Math.atan2(qy, qx) - Math.asin(Math.min(1, e / L)); };
    // the hand-over: the pin brings the pinion into step at phiS, a third of a wheel pitch after the line of centres, before the first
    // tooth (k = 2) can touch it; it starts at phiA, where its push begins (th = 0)
    const phiS = p1 * 0.35, thS = -k12 * phiS;
    let lo = PI - 1.5, hi = PI + 0.5; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (thPin(phiS, mid) > thS) lo = mid; else hi = mid; }
    const wp = (lo + hi) / 2;
    let a0 = phiS - 1.5, a1 = phiS; for (let i = 0; i < 60; i++) { const mid = (a0 + a1) / 2; if (thPin(mid, wp) > 0) a0 = mid; else a1 = mid; }
    const phiA = (a0 + a1) / 2;
    function relief() { // the plain rim ends where no point of the pinion, turned by the pin and then the teeth, comes inside the rim's circle
      let u = -1.5 * p1 + 1.3 * 0.25 * p1; for (let i = 0; i <= 160; i++) { const phi = phiA + (phiS + 4 * p1 - phiA) * i / 160, th = thOf(phi), c = Math.cos(th), s = Math.sin(th);
        for (const q of pin) { const x = P[0] + q[0] * c - q[1] * s - W[0], y = P[1] + q[0] * s + q[1] * c; if (x * x + y * y < (Rr - 0.02 * mm) ** 2) u = Math.max(u, wrap(Math.atan2(y, x) - phi - PI)); } }
      return u + 0.004; }
    const L = Math.max(...[0, 1, 2, 3, 4, 5, 6].map(i => { const q = pinAt(phiA + (phiS - phiA) * i / 6, wp); return Math.hypot(q[0] - P[0], q[1] - P[1]); })) + rpin + 0.8 * mm;
    // the pinion's angle through one turn of the wheel (f measured from the strike, phiA)
    const thOf = phi => { const k = Math.floor((phi - phiA) / TAU), f = phi - k * TAU;
      const t = f < phiS ? thPin(f, wp) : f < phiE ? -k12 * f : -TAU; return -k * TAU + t; };
    const stage = phi => { const f = mod(phi - phiA, TAU) + phiA; return f < phiS ? 'pin' : f < phiE ? 'teeth' : 'lock'; };
    // wheel outline in polar form about W, as (u, r) vertices with u increasing; teeth k = 2 .. z2 from gearOutline's profile
    const hw = p1 * 0.25, tipW = hw * 0.62, rootW = hw * 1.22, ra = R1 + mm;
    const wv = [];
    const uLast = -(z2 - 0.5) * p1;                                                   // the last tooth's centre: the plain rim runs on from here
    wv.push([-PI, Rr], [uLast, Rr]);
    for (let k = z2; k >= 2; k--) { const c = -(k - 0.5) * p1;
      const seq = k === z2 ? [[c + tipW, ra], [c + hw, R1], [c + rootW, rf1]] : [[c - rootW, rf1], [c - hw, R1], [c - tipW, ra], [c + tipW, ra], [c + hw, R1], [c + rootW, rf1]];
      for (const q of seq) wv.push(q); }
    // relief at the root circle on the leading side, up to uA, where the plain rim (trailing end) begins
    const uA = relief();
    wv.push([uA, rf1], [uA, Rr], [PI, Rr]);
    // resample in polar form (radius linear in angle between vertices), so straight chords never cut inside the root circle or the rim
    const wr = []; for (let i = 0; i < wv.length; i++) { const [u, r] = wv[i]; if (i && u - wv[i - 1][0] > 0.02) { const [u0, r0] = wv[i - 1], n = Math.ceil((u - u0) / 0.02);
        for (let j = 1; j < n; j++) wr.push([u0 + (u - u0) * j / n, r0 + (r - r0) * j / n]); } wr.push([u, r]); }
    const wpts = wr.map(([u, r]) => [r * Math.cos(PI + u), r * Math.sin(PI + u)]);
    // the wheel's radius along a ray (wheel frame, angle w): the outline is star-shaped about W with u increasing along it
    const wu = wr.map(v => v[0]);
    const rWheel = w => { const u = wrap(w - PI); let lo = 0, hi = wr.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (wu[mid] <= u) lo = mid; else hi = mid; }
      const [u0, r0] = wr[lo], [u1, r1] = wr[hi]; if (u1 - u0 < 1e-9) return Math.max(r0, r1);
      const A = [r0 * Math.cos(u0), r0 * Math.sin(u0)], B = [r1 * Math.cos(u1), r1 * Math.sin(u1)], dx = Math.cos(u), dy = Math.sin(u), ex = B[0] - A[0], ey = B[1] - A[1];
      const den = dx * ey - dy * ex; return Math.abs(den) < 1e-12 ? r0 : (A[0] * ey - A[1] * ex) / den; };
    const pu = pin.map(q => Math.atan2(q[1], q[0])), pinR = pin.map(q => Math.hypot(q[0], q[1]));
    const ord = pu.map((a, i) => i).sort((a, b) => pu[a] - pu[b]), pus = ord.map(i => pu[i]), prs = ord.map(i => pinR[i]);
    const rPinion = al => { al = wrap(al); let lo = 0, hi = pus.length - 1; if (al <= pus[0] || al >= pus[hi]) { lo = hi; hi = 0; }
      else while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pus[mid] <= al) lo = mid; else hi = mid; }
      const u0 = pus[lo], u1 = pus[hi], r0 = prs[lo], r1 = prs[hi], A = [r0 * Math.cos(u0), r0 * Math.sin(u0)], B = [r1 * Math.cos(u1), r1 * Math.sin(u1)], dx = Math.cos(al), dy = Math.sin(al), ex = B[0] - A[0], ey = B[1] - A[1];
      const den = dx * ey - dy * ex; return Math.abs(den) < 1e-12 ? r0 : (A[0] * ey - A[1] * ex) / den; };
    // the stub of tooth 0 (the middle of the locking piece) must still lie on the rim when the pin strikes: the rim's trailing end uA must
    // not have reached its lowest point (wheel frame) by then
    let stubU = Infinity; for (let i = 0; i <= 10; i++) { const al = -0.45 * p2 + 0.9 * p2 * i / 10, r = rLock(al); if (!(r < R2 + mm) || rPinion(al) < r - 1e-6) continue;
      const x = P[0] + r * Math.cos(al) - W[0], y = P[1] + r * Math.sin(al); stubU = Math.min(stubU, wrap(Math.atan2(y, x) - PI) - phiA); }
    const D = { stubU, z1, z2, mm, R1, R2, d, Rr, rf1, p1, p2, k12, phiE, W, P, rLock, pin, cut, wpts, rWheel, rPinion, rpin, hA, e, rp, wp, phiA, phiS, L, thOf, stage, pinAt, thPin, uA, uLast };
    memo = { key, D }; return D;
  }
  S[211] = m => {
    const D = design(m.params), { R1, R2, d, Rr, W, P, wp, rpin, hA, e, L, mm } = D;
    const drv = m.body(W[0], W[1], 0); m.hitCircle(drv, R1); m.pivot(drv, W[0], W[1]); drv.label = 'wheel';
    m.draw(drv, R => { R.poly(D.wpts, 'brass', 1.1); R.circle(0, 0, 0.34 * R1, null, 0.8); R.circle(0, 0, 0.16 * R1, 'iron', 1); R.circle(0, 0, 0.07 * R1, 'paper', 1);
      const c = [D.rp * Math.cos(wp), D.rp * Math.sin(wp)]; R.circle(c[0], c[1], rpin, 'steel', 1); R.circle(c[0], c[1], rpin * 0.35, 'ink', 0.4); });
    const pin = m.kin(P[0], P[1], 0, 2); pin.label = 'pinion';
    // the locking piece: the pinion's three teeth next to the wheel, cut to the plain rim's curve; shaded so it reads as the lock
    const lockPts = (() => { const al0 = -1.5 * D.p2, al1 = 1.5 * D.p2, o = [];
      for (let i = 0; i <= 40; i++) { const al = al0 + (al1 - al0) * i / 40, r = Math.min(D.rPinion(al), D.rLock(al)); o.push([r * Math.cos(al), r * Math.sin(al)]); }
      const rb = R2 - 1.25 * mm; for (let i = 40; i >= 0; i--) { const al = al0 + (al1 - al0) * i / 40; o.push([rb * Math.cos(al), rb * Math.sin(al)]); } return o; })();
    m.draw(pin, R => { R.poly(D.pin, 'steel', 1.1); R.poly(lockPts, 'iron', 0.7); });
    // the guide-piece, in front of the wheel: a curved arm whose upper (working) face is straight
    const arm = m.kin(P[0], P[1], 0, 4); arm.label = 'guide-piece';
    const armPts = (() => { const o = [], r0 = 0.32 * R2, sag = 0.9 * mm; o.push([r0 * 0.3, hA]); o.push([L, hA]);
      for (let i = 1; i < 12; i++) { const a = PI / 2 - PI * i / 12; o.push([L + hA * Math.cos(a) * 0.9, -sag * 0.25 + (hA + sag * 0.25) * Math.sin(a)]); }
      for (let i = 0; i <= 10; i++) { const x = L - (L - r0 * 0.3) * i / 10, s = x / L; o.push([x, -hA - sag * Math.sin(PI * s) * 0.9]); } return o; })();
    m.draw(arm, R => { R.circle(0, 0, 0.36 * R2, 'iron', 1.1); R.poly(armPts, 'iron', 1.1); R.circle(0, 0, 0.17 * R2, 'steel', 1); R.circle(0, 0, 0.07 * R2, 'paper', 1); });
    m.addPin(pin, m.ground, P[0], P[1]); m.mount(P[0], P[1]);
    m.script(pin, phi => ({ x: P[0], y: P[1], a: D.thOf(phi) }));
    m.script(arm, phi => ({ x: P[0], y: P[1], a: D.thOf(phi) }));
    m.drive(drv, 0.9);
    // checks
    const st = mm2 => D.stage(mm2.phase());
    m.rel('pinion turns z1/z2 times the wheel, the other way, while the teeth drive', drv, pin, -D.k12, 0.02, mm2 => st(mm2) === 'teeth');
    m.rel('pinion locked while the plain rim passes', drv, pin, 0, 0.02, mm2 => st(mm2) === 'lock');
    // the locking arc is concentric with the wheel and bears on its plain rim whenever the pinion stands: the cut top of tooth 0 (the
    // middle of the locking piece, which stops it either way) lies on the circle Rr about W, and the wheel there is its plain rim
    const lockSamples = []; for (let i = 0; i <= 12; i++) lockSamples.push(-0.45 * D.p2 + 0.9 * D.p2 * i / 12);
    const toWorld = (al, r, th) => [P[0] + r * Math.cos(al + th), P[1] + r * Math.sin(al + th)];
    m.touch('locking arc concentric with the wheel and on its plain rim while the pinion stands', mm2 => { if (st(mm2) !== 'lock') return 0; const th = pin.body.getAngle(), phi = drv.body.getAngle(); let worst = 0;
      for (const al of lockSamples) { const r = Math.min(D.rPinion(al), D.rLock(al)); if (Math.abs(r - D.rLock(al)) > 1e-6) continue; const q = toWorld(al, r, th), dx = q[0] - W[0], dy = q[1] - W[1], dist = Math.hypot(dx, dy), w = Math.atan2(dy, dx) - phi;
        worst = Math.max(worst, Math.abs(dist - Rr), Math.abs(D.rWheel(w) - Rr)); } return worst; }, 0.01);
    // overlap of the two outlines: a point of one inside the other (tested along its ray), measured as its distance to the other's outline.
    // The drawn tooth profile is a straight-sided stand-in for an involute with no backlash, so even a full pair overlaps by about 0.08 module.
    const segD = (x, y, a, b) => { const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey + 1e-12))); return Math.hypot(x - a[0] - t * ex, y - a[1] - t * ey); };
    const wN = D.wpts.length, pN = D.pin.length, wAng = D.wpts.map(q => Math.atan2(q[1], q[0])), pAng = D.pin.map(q => Math.atan2(q[1], q[0]));
    const pinPen = (idx, th, phi) => { let worst = 0; const c = Math.cos(th - phi), s = Math.sin(th - phi), cw = Math.cos(phi), sw = Math.sin(phi);
      for (const i of idx) { const q = D.pin[i], gx = P[0] + q[0] * Math.cos(th) - q[1] * Math.sin(th) - W[0], gy = P[1] + q[0] * Math.sin(th) + q[1] * Math.cos(th);
        const x = gx * cw + gy * sw, y = -gx * sw + gy * cw, dist = Math.hypot(x, y); if (dist > Rr + 0.01) continue; const a = Math.atan2(y, x); if (D.rWheel(a) <= dist) continue;
        let best = 1e9; for (let j = 0; j < wN; j++) { if (Math.abs(wrap(wAng[j] - a)) > 0.12) continue; best = Math.min(best, segD(x, y, D.wpts[j], D.wpts[(j + 1) % wN])); }
        worst = Math.max(worst, best === 1e9 ? 0 : best); } return worst; };
    const allPin = D.pin.map((q, i) => i);
    const wheelPen = (th, phi) => { let worst = 0; const cw = Math.cos(phi), sw = Math.sin(phi), c = Math.cos(th), s = Math.sin(th);
      for (const q of D.wpts) { const gx = W[0] + q[0] * cw - q[1] * sw - P[0], gy = W[1] + q[0] * sw + q[1] * cw, x = gx * c + gy * s, y = -gx * s + gy * c, dist = Math.hypot(x, y);
        if (dist > R2 + mm + 0.01) continue; const a = Math.atan2(y, x); if (D.rPinion(a) <= dist) continue;
        let best = 1e9; for (let j = 0; j < pN; j++) { if (Math.abs(wrap(pAng[j] - a)) > 0.3) continue; best = Math.min(best, segD(x, y, D.pin[j], D.pin[(j + 1) % pN])); }
        worst = Math.max(worst, best === 1e9 ? 0 : best); } return worst; };
    const tol = 0.12 * mm;
    m.touch('locking piece never cuts into the wheel', () => Math.max(0, pinPen(D.cut, pin.body.getAngle(), drv.body.getAngle()) - tol), 0.001);
    m.touch('teeth interleave while driving: no tooth inside another', mm2 => st(mm2) === 'lock' ? 0 : Math.max(0, Math.max(pinPen(allPin, pin.body.getAngle(), drv.body.getAngle()), wheelPen(pin.body.getAngle(), drv.body.getAngle())) - tol), 0.001);
    // the pin and the guide-piece: while the pin drives, its centre is e above the arm's centre line (on the working face); otherwise it
    // never comes inside the arm
    const pinRel = () => { const phi = drv.body.getAngle(), th = pin.body.getAngle(), q = D.pinAt(phi, wp), qx = q[0] - P[0], qy = q[1] - P[1];
      return [qx * Math.cos(th) + qy * Math.sin(th), -qx * Math.sin(th) + qy * Math.cos(th)]; };
    m.touch('the pin bears on the guide-piece from the strike until the teeth take over', mm2 => { if (st(mm2) !== 'pin') return 0; const [x, y] = pinRel(); return Math.abs(y - e) + Math.max(0, x - L + rpin); }, 0.01);
    m.touch('the pin never cuts into the guide-piece', () => { const [x, y] = pinRel(); if (x < 0 || x > L + rpin) return 0; return Math.max(0, e - Math.abs(y) - 0.02); }, 0.001);
    const lockedAt = mm2 => st(mm2) === 'lock';
    m.measure('Pinion', () => lockedAt(m) ? 'locked by the plain rim' : st(m) === 'pin' ? 'started by the pin' : 'driven by the teeth');
    // view: Brown's (z1 40, z2 16, module 1.5) grown to fit
    const ext = (r1, r2, m2, l) => [-r2 - Math.max(r2 + m2, l + 2 * m2) - 3, -(r1 + m2 + 3), 2 * r1 + m2 + 3, r1 + m2 + 3];
    const v0 = ext(30, 12, 1.5, 19.7), v1 = ext(R1, R2, mm, L);
    m.setView(Math.min(v0[0], v1[0]), Math.min(v0[1], v1[1]), Math.max(v0[2], v1[2]), Math.max(v0[3], v1[3]));
    m.analysis = {
      input: { label: 'Wheel', unit: '°', fn: () => drv.body.getAngle() * deg },
      outputs: [{ label: 'Pinion', unit: '°', fn: () => pin.body.getAngle() * deg }],
      keys: ['dwell', 'ratio', 'accel'],
      extra: [
        { label: 'Pinion turns per turn of the wheel', unit: '', reduce: 'value', fn: () => 1, digits: 0 },
        { label: 'Wheel turn spent driving (pin + teeth)', unit: '°', reduce: 'value', fn: () => (D.phiE - D.phiA) * deg, digits: 1 },
        { label: 'Of which the pin', unit: '°', reduce: 'value', fn: () => (D.phiS - D.phiA) * deg, digits: 1 },
        { label: 'Teeth on the segment', unit: '', reduce: 'value', fn: () => D.z2 - 1, digits: 0 },
        { label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => d }
      ]
    };
  };
  S[211].params = [
    { key: 'z1', label: 'Wheel teeth (full circle)', min: 24, max: 72, step: 1, value: 40, unit: '' },
    { key: 'z2', label: 'Pinion teeth', min: 12, max: 24, step: 1, value: 16, unit: '' },
    { key: 'mod', label: 'Module (tooth size)', min: 1, max: 2.5, step: 0.1, value: 1.5, unit: 'mm' },
    { key: 'pin', label: 'Pin radius, % of the wheel’s pitch radius', min: 50, max: 92, step: 1, value: 83, unit: '%' }
  ];
  S[211].feasible = p => {
    const R1 = p.mod * p.z1 / 2, rp = p.pin / 100 * R1;
    if (p.z1 < 2 * p.z2) return 'The segment needs a wheel at least twice the pinion: with fewer teeth on the wheel the pinion’s one turn takes more than half the wheel’s, and the lock has no rim left to ride on.';
    if (rp > R1 - 1.25 * p.mod - 0.6 * p.mod) return 'The pin must stand inside the roots of the wheel’s teeth, or it would strike the pinion’s teeth.';
    const D = design(p);
    if (D.uA > D.stubU + 0.008) return 'With the pin this far out it reaches the guide-piece too late: the plain rim has already passed the locking piece, so the pinion would stand unlocked before the pin starts it. Bring the pin nearer the wheel’s centre.';
    if (D.L > D.d - 0.3 * D.R1) return 'With the pin this near the wheel’s centre the guide-piece would have to reach most of the way across the wheel to meet it.';
    return null;
  };
  S[211].note = 'Brown’s figure shows a pinion of about sixteen teeth and a wheel of about forty; the drawing uses those, with the segment carrying one tooth fewer than the pinion so that the pinion makes exactly one turn. The locking piece is the three pinion teeth next to the wheel, cut down to the curve of the plain rim; the pin brings the pinion into step just before the first tooth of the segment reaches it.';
})();
