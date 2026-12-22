/* No. 71. Merged from scenes-061.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, wrap, cc, drumSide, band, arcPts } = K;
  const MK = window.MechKit;
  /* ---------- small 3D helpers: orthographic front view (x right, y up, z towards the viewer) ---------- */
  const v3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sc: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  };
  function hull(pts) { // Andrew's monotone chain
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  /* A bevel gear in orthographic projection. Its apex is at ap (2D, z = 0); a = unit axis from the apex towards the gear;
     u = unit vector across the axis marking the gear's zero angle (v = a x u, so turning by +rot is right-handed about a).
     half: pitch-cone half angle; Li, Lo: slant distances of the toothed band; teeth(i) false leaves tooth i cut away. */
  function bevel3(R, ap, a, u, half, Li, Lo, z, rot, fill, opt = {}) {
    const v = v3.cross(a, u), ch = Math.cos(half), sh = Math.sin(half), tip = opt.tip ?? Lo * 0.07, bk = opt.back ?? 2.6 * tip;
    const P = (L, th, off) => { const c = Math.cos(th), s = Math.sin(th), rad = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
      const n = [-sh * a[0] + ch * rad[0], -sh * a[1] + ch * rad[1], -sh * a[2] + ch * rad[2]];
      return { p: [ap[0] + L * (ch * a[0] + sh * rad[0]) + off * n[0], ap[1] + L * (ch * a[1] + sh * rad[1]) + off * n[1]], nz: n[2] }; };
    const N = 48, pts = [], inner = [], backF = [];
    for (let i = 0; i < N; i++) { const th = i / N * TAU; pts.push(P(Li, th, tip * Li / Lo).p, P(Lo, th, tip).p); const b = P(Lo, th, -bk).p; pts.push(b); backF.push(b); inner.push(P(Li, th, tip * Li / Lo).p); }
    const sil = hull(pts); R.poly(sil, fill, 1.15);
    const g = R.g; g.save(); R.path(sil); g.clip();
    if (a[2] < -0.05) R.poly(inner, fill, 0.8); // the small end faces us
    for (let i = 0; i < z; i++) { if (opt.teeth && !opt.teeth(i)) continue; const th = (i + 0.5) / z * TAU + rot, A = P(Li, th, tip * Li / Lo), B = P(Lo, th, tip);
      if (B.nz < 0.03) continue; R.line(A.p[0], A.p[1], B.p[0], B.p[1], 0.45 + 0.8 * B.nz); }
    g.restore();
    if (a[2] > 0.05) { R.poly(backF, fill, 1); const c0 = [ap[0] + (Lo * ch + bk * sh) * a[0], ap[1] + (Lo * ch + bk * sh) * a[1]], e = P(Lo, rot, -bk - (Lo * sh - bk * ch) * 0.25).p; R.line(c0[0], c0[1], e[0], e[1], 1.4); }
    return { back: [ap[0] + (Lo * ch + bk * sh) * a[0], ap[1] + (Lo * ch + bk * sh) * a[1]], depth: (Lo * ch) * a[2] };
  }
  const outlines = new Map();
  const gearPts = (z, r, mm, internal) => { const k = z + ':' + r + ':' + mm + ':' + !!internal; if (!outlines.has(k)) outlines.set(k, MK.gearOutline(z, r, mm, internal)); return outlines.get(k); };
  // a spur gear drawn at (x, y), turned to angle a
  function gearAt(R, z, mm, x, y, a, fill = 'brass', web) { const r = mm * z / 2, g = R.g; g.save(); g.translate(x, y); g.rotate(a); R.gearBody(gearPts(z, r, mm), r, mm, fill, web ?? (r > 9 ? 'holes' : 'solid'), Math.max(1.2, r * 0.12)); g.restore(); }
  function polyAt(R, pts, x, y, a, fill, w) { const g = R.g; g.save(); g.translate(x, y); g.rotate(a); R.poly(pts, fill, w); g.restore(); }
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  // a band seen edge on running between two pulleys one above the other; marks travel down its near run. twist: crossed band
  function bandV(R, x, y0, y1, w, travel, crossed) {
    if (!crossed) { R.rect(x - w / 2, y0, w, y1 - y0, 'band', 1); const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(7)]); g.lineDashOffset = -travel * R.scale; R.line(x, y1, x, y0, 0.8, 'paper'); g.restore(); return; }
    const n = 24, L = [], Rr = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, hw = w / 2 * Math.abs(Math.cos(PI * i / n)); L.push([x - hw, y]); Rr.push([x + hw, y]); }
    R.poly(L.concat(Rr.reverse()), 'band', 1);
  }
  /* ================= 61, 62: differential speeds ================= */
  // the bevels inside the hollow right-hand pulley (the carrier): sun1 on the left is fast on the shaft, sun2 on the right is loose,
  // the planet spins on a stud fixed radially in the carrier. Angles are about the shaft line (+x), right-handed.
  function diffBox(R, xc, y, rp, wC, s1, s2, c, opt = {}) {
    const Li = opt.Li ?? 3.6, Lo = opt.Lo ?? 7.2, z = 16, ap = [xc, y], h = PI / 4;
    // the carrier: end webs edge on, and its rim drawn open so the bevels inside can be seen
    const g = R.g;
    g.save(); g.globalAlpha = 0.35; drumSide(R, xc, y, wC, 2 * rp, -c, { r: rp, fill: 'iron', shaft: false }); g.restore();
    R.rect(xc - wC / 2, y - rp, wC, 2 * rp, null, 1.1);
    const planetA = [0, Math.cos(c), Math.sin(c)];
    const drawPlanet = () => { // stud from the rim to the planet's hub, then the planet
      const p0 = [xc + 0, y + (Lo * 0.75) * planetA[1]], p1 = [xc, y + rp * planetA[1]]; R.line(p0[0], p0[1], p1[0], p1[1], 2.4); R.line(p0[0], p0[1], p1[0], p1[1], 1.2, 'steel');
      bevel3(R, ap, planetA, [1, 0, 0], h, Li, Lo, z, s1 - c, 'steel'); };
    if (planetA[2] < 0) drawPlanet();
    bevel3(R, ap, [-1, 0, 0], [0, 1, 0], h, Li, Lo, z, -s1 + PI / z, 'brass');
    bevel3(R, ap, [1, 0, 0], [0, 1, 0], h, Li, Lo, z, s2 + PI / z, opt.fill2 || 'brass');
    if (planetA[2] >= 0) drawPlanet();
    for (const s of [-1, 1]) R.rect(xc + s * wC / 2 - (s > 0 ? 1.4 : 0), y - rp, 1.4, 2 * rp, 'iron', 1);
  }
  function diffTwoSpeed(m, o = {}) {
    const rD = o.rD ?? 7, rp = o.rp ?? 9, w0 = o.w0 ?? 1.1, yU = 26, y = -12, v = w0 * rD, wB = v / rp;
    const xL = -27, xM = -18, xc = -1, wC = 16, xH = 13;
    // stages: band on the loose pulley, on the middle (fast) pulley, on the right-hand pulley (the carrier)
    const st = (k, label) => { const w = { up: w0 };
      if (k === 0) w.loose = wB; else if (k === 1) { w.shaft = wB; w.carrier = wB / 2; } else { w.carrier = wB; w.shaft = 2 * wB; }
      return { w, band: [xL, xM, xc - 3][k], label }; };
    K.shiftScene(m, { view: [-40, -44, 38, 40], labelY: -40,
      stages: [st(0, 'band on the loose pulley: the shaft stands'), st(1, 'band on the middle pulley: shaft at the band’s speed'), st(2, 'band on the right pulley: the shaft turns twice as fast')],
      checks: [['middle pulley: shaft turns with the band', 'up', 'shaft', rD / rp, s => s === 1], ['right pulley: shaft turns twice the pulley', 'carrier', 'shaft', 2, s => s === 2],
        ['middle pulley: the loose carrier runs at half speed', 'shaft', 'carrier', 0.5, s => s === 1]],
      draw: (R, t, A, st2, pv, f) => {
        const s1 = A('shaft'), c = A('carrier');
        R.rect(-38, y - 1.1, 66, 2.2, 'steel', 0.9); R.rect(-38, yU - 1.1, 72, 2.2, 'steel', 0.9);
        drumSide(R, xL, y, 7.6, 2 * rp, -A('loose'), { r: rp, shaft: false, fill: 'steel' });
        drumSide(R, xM, y, 7.6, 2 * rp, -s1, { r: rp, shaft: false });
        R.rect(xM + 3.8, y - 2.2, xc - wC / 2 - xM - 3.8, 4.4, 'iron', 0.9); // the middle pulley's hub, carrying the small bevel into the right pulley
        diffBox(R, xc, y, rp, wC, s1, 0, c);
        // the third bevel's hub and the weighted friction band that holds it
        R.rect(xc + wC / 2, y - 2.4, xH + 3 - xc - wC / 2, 4.8, 'brass', 1); drumSide(R, xH, y, 5, 9, 0, { r: 4.5, fill: 'brass', shaft: false });
        R.rect(xH - 2.8, y - 5.2, 5.6, 10.4, null, 1.6); R.line(xH - 2.8, y - 5.2, xH - 2.8, -27, 1.6); R.line(xH + 2.8, y - 5.2, xH + 2.8, -27, 1.6); R.weight(xH, -27, 9, 7);
        drumSide(R, -6, yU, 46, 2 * rD, -A('up'), { r: rD, shaft: false });
        const bx = pv.band + (st2.band - pv.band) * f; bandV(R, bx, y + rp, yU - rD, 6, A('up') * rD);
        R.text('loose', xL, y - rp - 3, { size: 9 }); R.text('fast', xM, y - rp - 3, { size: 9 }); R.text('loose', xc, y - rp - 3, { size: 9 });
        R.text('friction band', xH + 6, -30, { size: 9, align: 'left' }); R.text('and weight', xH + 6, -34, { size: 9, align: 'left' });
      } });
    m.measure('Shaft speed', () => ['0', '1×', '2×'][K.stages(m.phase(), [3.6, 3.6, 3.6])[0]] + ' the band pulley speed');
  }
  // the carrier pulley is driven from the large drum; the third bevel is fast on a fourth pulley driven from the small pulley above,
  // by an open band (same way: its turning is taken from the double speed) or a crossed band (added to it)
  function diffVariable(m, o = {}) {
    const rD = o.rD ?? 8, rS = o.rS ?? 4.5, rp = o.rp ?? 9, w0 = o.w0 ?? 0.9, yU = 26, y = -12;
    const xc = -6, wC = 16, x4 = 14, xO = -30;
    const wc = w0 * rD / rp, w4 = w0 * rS / rp;
    const st = (crossed, label) => ({ w: { up: w0, carrier: wc, p4: crossed ? -w4 : w4, shaft: 2 * wc - (crossed ? -w4 : w4) }, crossed, band: 0, label });
    K.shiftScene(m, { view: [-40, -34, 38, 40], labelY: -30, stageLen: 6,
      stages: [st(false, 'right band open: the fourth pulley’s turning is taken off'), st(true, 'right band crossed: its turning is added')],
      checks: [['open band: shaft = 2 × carrier − fourth pulley', 'up', 'shaft', (2 * rD - rS) / rp, s => s === 0],
        ['crossed band: shaft = 2 × carrier + fourth pulley', 'up', 'shaft', (2 * rD + rS) / rp, s => s === 1]],
      draw: (R, t, A, st2) => {
        const s1 = A('shaft'), c = A('carrier'), s2 = A('p4');
        R.rect(-38, y - 1.1, 66, 2.2, 'steel', 0.9); R.rect(-24, yU - 1.1, 54, 2.2, 'steel', 0.9);
        drumSide(R, xO, y, 4, 7, -s1, { r: 3.5, shaft: false, fill: 'steel' }); R.text('shaft', xO, y - 7, { size: 9 });
        diffBox(R, xc, y, rp, wC, s1, s2, c);
        R.rect(xc + wC / 2, y - 2.4, x4 - 4 - xc - wC / 2, 4.8, 'brass', 1); // the third bevel's hub, carrying the fourth pulley
        drumSide(R, x4, y, 8, 2 * rp, -s2, { r: rp, shaft: false, fill: 'brass' });
        drumSide(R, xc, yU, 18, 2 * rD, -A('up'), { r: rD, shaft: false }); drumSide(R, x4, yU, 8, 2 * rS, -A('up'), { r: rS, shaft: false });
        bandV(R, xc - 3, y + rp, yU - rD, 6, A('up') * rD); bandV(R, x4, y + rp, yU - rS, 5, A('up') * rS, st2.crossed);
        R.text('carrier', xc, y - rp - 3, { size: 9 }); R.text('fourth pulley', x4, y - rp - 3, { size: 9 });
      } });
    m.measure('Shaft turns', () => { const k = K.stages(m.phase(), [6, 6])[0]; return ((2 * rD + (k ? rS : -rS)) / rp).toFixed(2) + ' per turn of the upper shaft'; });
  }
  /* ---------- 2D contact geometry ---------- */
  const xf = (pts, o, a, c = [0, 0]) => pts.map(q => { const r = rotP([q[0] - c[0], q[1] - c[1]], a); return [o[0] + r[0], o[1] + r[1]]; });
  function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
  function polyDist(p, pts) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, segDist(p, pts[j], pts[i])); return d; }
  // signed distance from a point to a polygon's outline: negative inside
  const sdist = (p, pts) => (K.pointIn(pts, p[0], p[1]) ? -1 : 1) * polyDist(p, pts);
  // smallest x in [lo, hi] for which ok(x) holds, given ok(hi) holds and ok is monotone near the answer
  function bis(ok, lo, hi, n = 30) { if (ok(lo)) return lo; for (let i = 0; i < n; i++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; } return hi; }
  // tabulate a periodic simulation: step(state, phase, dphase) advances the state; record(state) returns numbers. Runs `warm` periods first.
  function tabulate(T, N, init, step, record, warm = 3) {
    let s = init; const h = T / N, tab = [];
    for (let rep = 0; rep <= warm; rep++) for (let i = 0; i <= N; i++) { if (i > 0 || rep > 0) s = step(s, i * h, h); if (rep === warm) tab.push(record(s)); }
    return tab;
  }
  // value of column k at phase t, given a table over one period T; drift[k] is added per period (e.g. one tooth)
  function lookup(tab, T, t, k, drift = 0) { const N = tab.length - 1, c = Math.floor(t / T), f = (t - c * T) / T * N, i = Math.min(N - 1, Math.floor(f)), u = f - i;
    return c * drift + tab[i][k] * (1 - u) + tab[i + 1][k] * u; }
  /* The drop turns on the screw P; a leaf spring at the left presses its tail up, so its tongue down onto the pins of the disk.
     The pawl hangs from a joint Q on the drop and rests by its weight against a pin of the drop, its tip in a space of the star.
     A pin of the disk, rising, swings the pawl's foot (tip out) and lifts the drop's tongue (Q up by about a tooth). It escapes
     the pawl first: the pawl swings back and its tip falls into the next space. Then it escapes the tongue: the spring throws the
     drop down, and the pawl, held against the drop's pin, drives the star round one point. Worked out by contact, tabulated over
     one pin's period (exactly periodic). */
  function jumpCounter(m, o = {}) {
    // Q moves square to the line PQ, along the star's rim at the tip; the pawl's own swing about Q moves the tip straight out from the star
    const P = [-10.48, 6.99], Q = [5.59, -12.16], Dc = [24.4, -16], RD = 12, rr = 9, rpin = 1.2, nP = o.pins ?? 3;
    const Sc = [-9, -15], nS = o.points ?? 12, Ro = 10, Ri = 6.2, pS = TAU / nS, T = TAU / nP;
    const star = []; for (let i = 0; i < nS; i++) { const a = i * pS; star.push([Ro * Math.cos(a), Ro * Math.sin(a)], [Ri * Math.cos(a + pS / 2), Ri * Math.sin(a + pS / 2)]); }
    const drop = [[-16.7, 11.0], [-13.3, 13.8], [-8.8, 8.4], [5.5, -8.0], [16.4, -7.8], [19.4, -6], [23.4, -9], [23.2, -12.5], [15.9, -12.5], [14.4, -11.6], [7.4, -11.6], [6.8, -13.4], [4.4, -13.4], [3.9, -10.8], [-12.2, 5.6]];
    const pawl = [[4.6, -8.4], [6.6, -8.4], [6.8, -12.2], [19.9, -12.4], [19.9, -14.4], [7.4, -14.6], [-3.92, -21.06], [-4.37, -20.52], [-3.6, -19.5], [4.95, -11.4]];
    const tipPts = [[-4.37, -20.52]], dropPin = [7.8, -8.66], rdp = 1.2; // the pawl's tail rests against this pin of the drop
    const pinAt = (ph, j) => { const a = -ph + j * T + PI; return [Dc[0] + rr * Math.cos(a), Dc[1] + rr * Math.sin(a)]; };
    const starAt = s => xf(star, Sc, s);
    const dropAt = d => xf(drop, P, d, P), Qat = d => xf([Q], P, d, P)[0];
    const pawlAt = (d, b, pts = pawl) => { const q = Qat(d); return xf(pts, q, d + b, Q); };
    const liftBy = (ph, floor, polyOf, hi) => { let best = floor; for (let j = 0; j < nP; j++) { const c = pinAt(ph, j), clear = a => sdist(c, polyOf(a)) >= rpin; if (!clear(floor)) best = Math.max(best, bis(clear, floor, floor + hi)); } return best; };
    const gD = o.gDrop ?? 80, gP = o.gPawl ?? 30;
    const sub = (st, ph, h) => {
      let { d, b, vd, vb, s } = st;
      const d0 = Math.max(0, d - vd * h - 0.5 * gD * h * h);
      const d2 = liftBy(ph, d0, a => dropAt(a), 0.8);         // the spring pulls the drop down; a pin may hold it up
      const falling = d2 < d - 1e-9;
      const out = (dd, bb, ss) => { const st = starAt(ss); return pawlAt(dd, bb, tipPts).every(c => !K.pointIn(st, c[0], c[1])); };
      let b2 = Math.max(0, b - vb * h - 0.5 * gP * h * h);     // the pawl swings in by its weight, down to the drop's pin
      b2 = liftBy(ph, b2, a => pawlAt(d2, a), 1.2);            // a pin under the foot swings it out
      let s2 = s;
      if (!out(d2, b2, s)) {
        if (falling) s2 = s - bis(x => out(d2, b2, s - x), 0, pS * 0.25); // held against the drop's pin, the pawl drives the star
        else b2 = bis(a => out(d2, a, s), b2, b2 + 1);                    // rising, the flank pushes the tip out
      }
      return { d: d2, b: b2, vd: falling ? (d - d2) / h : 0, vb: b2 < b - 1e-9 ? (b - b2) / h : 0, s: s2 };
    };
    const tab = tabulate(T, 900, { d: 0, b: 0, vd: 0, vb: 0, s: pS / 2 }, (st, ph, h) => { for (let i = 1; i <= 6; i++) st = sub(st, ph - h + h * i / 6, h / 6); return st; }, st => [st.d, st.b, st.s]);
    const drift = tab[tab.length - 1][2] - tab[0][2];
    const q = ph => ({ d: lookup(tab, T, ph, 0), b: lookup(tab, T, ph, 1), s: lookup(tab, T, ph, 2, drift) });
    m.baseSpeed = 0.7;
    m.drawOver(R => { const ph = m.phase(), k = q(ph), g = R.g;
      g.save(); g.translate(Dc[0], Dc[1]); g.rotate(-ph); R.circle(0, 0, RD, 'iron', 1.2); R.circle(0, 0, 3, 'steel', 1); R.line(3, 0, 7, 0, 1.4); g.restore();
      for (let j = 0; j < nP; j++) { const c = pinAt(ph, j); R.circle(c[0], c[1], rpin, 'steel', 1); }
      polyAt(R, star, Sc[0], Sc[1], k.s, 'brass', 1.1); R.circle(Sc[0], Sc[1], 2.4, 'steel', 1);
      R.poly(dropAt(k.d), 'iron', 1.15);
      R.poly(pawlAt(k.d, k.b), 'steel', 1.1);
      const dp = xf([dropPin], P, k.d, P)[0]; R.circle(dp[0], dp[1], rdp, 'steel', 1);
      const qq = Qat(k.d); R.circle(qq[0], qq[1], 1, 'paper', 1);
      R.circle(P[0], P[1], 2.6, 'steel', 1); R.line(P[0] - 1.6, P[1] - 1.2, P[0] + 1.6, P[1] + 1.2, 0.9);
      const tl = xf([[-15.2, 11.2]], P, k.d, P)[0]; g.beginPath(); g.moveTo(-26, 3); g.quadraticCurveTo(-18, 3.5, tl[0], tl[1]); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(2.6); g.stroke();
      R.rect(-28, 0.5, 4, 5, 'iron', 1); R.hatchRect(-28, 0.5, 4, 5, 1.2);
    });
    // checks: the star moves only while the drop falls; the pawl never cuts into the star; a lifted drop rests on a pin
    let i0 = -1, i1 = -1; tab.forEach((r, i) => { if (i && Math.abs(r[2] - tab[i - 1][2]) > 1e-9) { if (i0 < 0) i0 = i; i1 = i; } });
    const inPush = ph => { const f = mod(ph, T) / T * (tab.length - 1); return f > i0 - 3 && f < i1 + 3; };
    m.rel('the star stands except while the drop falls', mm => mm.phase(), mm => q(mm.phase()).s, 0, 0.02, mm => !inPush(mm.phase()));
    m.touch('the pawl never cuts into the star', mm => { const k = q(mm.phase()), st = starAt(k.s); return Math.min(0, ...pawlAt(k.d, k.b, tipPts).map(c => sdist(c, st))); }, 0.08);
    m.touch('a lifted drop rests on a pin', mm => { const ph = mm.phase(), k = q(ph); if (k.d < 0.003 || q(ph - 0.01).d > k.d + 1e-5) return 0; /* resting, or falling */ const dp = dropAt(k.d); let g = 1e9; for (let j = 0; j < nP; j++) g = Math.min(g, sdist(pinAt(ph, j), dp) - rpin); return g; }, 0.08);
    m.touch('one point of the star per pin', () => drift + pS, 1e-6);
    m.measure('Star wheel', () => 'one point per pin of the disk');
    m.setView(-30, -32, 38, 16);
    m.drawUnder(R => { if (o.debug) R.circle(Dc[0], Dc[1], rr, null, 0.4); });
  }
  /* ================= 64, 66, 67: worm-driven jumps ================= */
  // the worm (seen from the side, its thread in section is a rack) under its wheel; shift = how far the thread has moved to the right
  function wormBelow(R, x0, x1, wy, pitch, shift, mm, Rw) {
    const g = R.g, add = mm, ded = 1.25 * mm, up = [];
    for (let k = -30; k <= 30; k++) { const c = mod(shift, pitch) + k * pitch, hw = pitch * 0.25, tw = hw * 0.62, rw = hw * 1.22; for (const [dx, dy] of [[-rw, -ded], [-hw, 0], [-tw, add], [tw, add], [hw, 0], [rw, -ded]]) up.push([c + dx, wy + dy]); }
    const low = up.map(([x, y]) => [x + pitch / 2, 2 * (wy - Rw) - y]).reverse();
    g.save(); g.beginPath(); g.rect(x0, wy - 2 * Rw - 4, x1 - x0, 2 * Rw + 8); g.clip();
    R.poly(up.concat(low), 'steel', 1.1);
    for (let k = -30; k <= 30; k++) { const c = mod(shift, pitch) + k * pitch; R.line(c, wy + add, c + pitch / 2, wy - 2 * Rw - add, 0.7); }
    g.restore();
    R.rect(x0 - 9, wy - Rw - 1.6, 9, 3.2, 'steel', 1); R.rect(x1, wy - Rw - 1.6, 9, 3.2, 'steel', 1);
  }
  /* Angle of the follower on the hollow shaft, against the wheel's angle b. The pin in the wheel's shaft pushes the face of the
     half-cut hollow shaft for half a turn and a little more (th from 0 to PI + eps, th = 0 being the follower's resting position);
     past the dead point the spring, weight or tumbler throws it forward until the other face of the cut meets the pin (it may run
     on with the pin to its resting place), and it rests there until the pin comes round to the first face again. */
  function jumpAngle(b, opt) {
    const eps = opt.eps, D = opt.D, tau = opt.tau, k = Math.floor(b / TAU), v = b - k * TAU, vr = PI + eps;
    let th;
    if (v <= vr) th = v;
    else { const x = v - vr, A = (D - eps) / (tau * tau); th = Math.min(TAU, v + D, vr + A * x * x); }
    return k * TAU + th;
  }
  function wormJump(m, kind, o = {}) {
    const z = o.z ?? 24, mm = o.m ?? 1, r = mm * z / 2, pitch = PI * mm, Rw = 3.2, W = [0, 0];
    const rh = 3.4, rt = 4.6, rpin = 0.8, rho = (rh + rt) / 2, dp = Math.asin((rpin + 0.05) / rho), D = PI - 2 * dp;
    const opt = { eps: deg(o.over ?? 6), D, tau: o.tau ?? 0.05 };
    m.baseSpeed = o.speed ?? 3;
    const beta = ph => ph / z;                              // the wheel: one tooth per turn of the worm, anticlockwise
    const th = ph => jumpAngle(beta(ph), opt);              // the follower above its resting place
    const gam = ph => -PI / 2 + th(ph);                     // the follower's own angle
    const pinA = ph => -PI / 2 + beta(ph) - dp;             // the pin rides just behind the follower's pushing face
    const cam = []; const r0 = o.r0 ?? 6.5, h = o.h ?? 4.5; for (let i = 0; i < 120; i++) { const ps = i / 120 * TAU; cam.push([(r0 + h * (1 + Math.cos(ps)) / 2) * Math.cos(ps), (r0 + h * (1 + Math.cos(ps)) / 2) * Math.sin(ps)]); }
    const Lp = [-34, 17], rr = 1.6; // the spring lever's fulcrum (64) and its roller
    const leverAng = ph => { const g = gam(ph), pts = xf(cam, W, g), C = a => [Lp[0] + 34 * Math.cos(a), Lp[1] + 34 * Math.sin(a)]; return bis(a => polyDist(C(a), pts) >= rr && !K.pointIn(pts, ...C(a)), -0.5, 0.3, 36); };
    m.drawOver(R => { const ph = m.phase(), b = beta(ph), g = gam(ph), G = R.g;
      if (kind === 'spring') { // the fixed flat spring presses the lever down on the cam
        const la = leverAng(ph), E = [Lp[0] + 34 * Math.cos(la), Lp[1] + 34 * Math.sin(la)], S0 = [Lp[0] + 18 * Math.cos(la), Lp[1] + 18 * Math.sin(la)];
        R.rect(-40, 25, 10, 3.6, 'iron', 1); R.hatchRect(-40, 25, 10, 3.6, 1.2);
        G.beginPath(); G.moveTo(-30, 26.8); G.bezierCurveTo(-22, 27, -20, 25, S0[0] - 1.5, S0[1] + 1.4); G.strokeStyle = R.colors.ink; G.lineWidth = R.lw(2.6); G.stroke();
        G.save(); G.translate(Lp[0], Lp[1]); G.rotate(la); R.link(34, 2.2, 'steel', [0], null, []); G.restore(); R.pinAt(Lp[0], Lp[1]);
        m._lever = [E, la];
      }
      gearAt(R, z, mm, W[0], W[1], -PI / 2 + b, 'brass', 'solid');
      wormBelow(R, -16, 16, W[1] - r, pitch, ph / TAU * pitch + pitch / 2, mm, Rw);
      if (kind === 'weight') { G.save(); G.translate(W[0], W[1]); G.rotate(g); R.rect(0, -1, 22, 2, 'steel', 1); R.circle(27, 0, 6.5, 'iron', 1.2); G.restore(); R.text('D', W[0] + 27 * Math.cos(g), W[1] + 27 * Math.sin(g), { size: 11 }); }
      if (kind === 'tumbler') { G.save(); G.translate(W[0], W[1]); G.rotate(g); const out = arcPts(0, 0, 17, -PI * 0.62, PI * 0.62, 40), inn = arcPts(4.5, 0, 9, PI * 0.5, -PI * 0.5, 30); R.poly(out.concat(inn), 'iron', 1.2); G.restore();
        const lp = [W[0] + 12 * Math.cos(g), W[1] + 12 * Math.sin(g)]; R.text('E', lp[0], lp[1], { size: 11 }); }
      if (kind === 'spring') { polyAt(R, cam, W[0], W[1], g, 'iron', 1.2); const E = m._lever[0]; R.circle(E[0], E[1], rr, 'steel', 1); R.circle(E[0], E[1], 0.5, 'ink', 0.4); R.text('A', W[0] - 7 * Math.cos(g), W[1] - 7 * Math.sin(g), { size: 11 }); }
      // the hollow shaft, half cut away, and the pin in the wheel's shaft which drives it
      const ring = arcPts(0, 0, rt, g, g + PI, 20).concat(arcPts(0, 0, rh, g + PI, g, 20)); polyAt(R, ring, W[0], W[1], 0, 'steel', 1);
      R.circle(W[0], W[1], rh - 0.4, 'brass', 1); const pa = pinA(ph); R.circle(W[0] + rho * Math.cos(pa), W[1] + rho * Math.sin(pa), rpin, 'iron', 1);
      R.circle(W[0], W[1], 1, 'paper', 0.9);
      R.text('B', W[0] - r - 3, W[1] - r + 2, { size: 11 }); R.text('C', W[0] + (rho + 2.2) * Math.cos(pa), W[1] + (rho + 2.2) * Math.sin(pa), { size: 9 });
    });
    m.rel('the wheel turns one tooth per turn of the worm', mm2 => mm2.phase(), mm2 => beta(mm2.phase()), 1 / z);
    m.rel('pushed by the pin, the hollow shaft keeps pace with the wheel', mm2 => beta(mm2.phase()), mm2 => gam(mm2.phase()), 1, 0.02, mm2 => mod(beta(mm2.phase()), TAU) < PI + opt.eps - 0.01);
    m.touch('the pin stays within the cut of the hollow shaft', mm2 => { const ph = mm2.phase(), u = gam(ph) - pinA(ph); return u < dp - 1e-6 ? u - dp : u > PI - dp + 1e-6 ? u - (PI - dp) : 0; }, 0.01);
    if (kind === 'spring') m.touch('the roller stays on the cam', mm2 => { const ph = mm2.phase(), la = leverAng(ph), E = [Lp[0] + 34 * Math.cos(la), Lp[1] + 34 * Math.sin(la)]; return polyDist(E, xf(cam, W, gam(ph))) - rr; }, 0.03);
    m.setView(-42, -22, 36, 32);
    m.measure('Hollow shaft', () => mod(beta(m.phase()), TAU) < PI + opt.eps ? 'pushed round by the pin' : 'thrown ahead; waits for the pin');
  }
  function studLever(m, o = {}) {
    const Cc = [-13.5, 0], Dc = [13.5, 0], RC = 13, RD = 13, n = o.studs ?? 10, rs = 10.5, rst = 1.1, wt = 2.2, pD = TAU / n;
    const L = [0, -17.5], fin = [[10.0, -10.4], [11.28, -8.37], [12.2, -9.1], [12.2, -11.2], [8.5, -14.5], [3, -16.3]], endL = [-8.245, -12.76], rEnd = 0.8;
    const studs = s => { const o2 = []; for (let i = 0; i < n; i++) { const a = s + deg(18) + i * pD; o2.push([Dc[0] + rs * Math.cos(a), Dc[1] + rs * Math.sin(a)]); } return o2; };
    const tap = (c, La) => { const a = -c + deg(o.tapAt ?? 0) + PI / 2; return [Cc, [Cc[0] + La * Math.cos(a), Cc[1] + La * Math.sin(a)]]; }; // c: C's turning (clockwise), the tappet points up at c = 0
    const run = (La, N = 5760) => tabulate(TAU, N, { s: 0 }, (st, c) => { let s0 = st.s; const [A, B] = tap(c, La);
      for (const q of studs(s0)) if (segDist(q, A, B) < rst + wt / 2) { s0 = s0 + bis(x => studs(s0 + x).every(q2 => segDist(q2, A, B) >= rst + wt / 2), 0, pD); }
      return { s: s0 }; }, st => [st.s], 2);
    // the tappet's length is chosen so that one stroke moves D exactly one stud space
    let lo = 14, hi = 16.6; for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2, t = run(mid, 360); if (t[t.length - 1][0] - t[0][0] > pD) hi = mid; else lo = mid; }
    const La = (lo + hi) / 2, tab = run(La), drift = tab[tab.length - 1][0] - tab[0][0];
    const sOf = c => lookup(tab, TAU, c, 0, drift);
    // the lever: turned clockwise (finger out) just as far as the studs require
    const finAt = l => xf(fin, L, l, L), need = c => { const st = studs(sOf(c)), ok = l => { const f = finAt(-l); return st.every(q => sdist(q, f) >= rst); }; return bis(ok, 0, 0.5, 26); };
    // the studs thrust the finger out (need); the lever stays where it is left until the far side of C's notch (rimMax) brings it back.
    // The notch is shaped from rimMax: it opens before the stroke, is as deep as the deepest thrust, and ramps back after it.
    const NL = 2880, nd = Array.from({ length: NL + 1 }, (_, i) => need(i / NL * TAU));
    let i0 = nd.findIndex(v => v > 1e-4), i1 = NL - [...nd].reverse().findIndex(v => v > 1e-4);
    const cs = i0 / NL * TAU, ce = i1 / NL * TAU, lpk = Math.max(...nd) + 0.02;
    const rimMax = c => { c = mod(c, TAU); return lpk * smooth((c - cs + 0.4) / 0.3) * (1 - smooth((c - ce - 0.05) / 0.4)); };
    const lv = []; let H = 0; for (let i = 0; i <= NL; i++) { if (i < i0) H = 0; H = Math.max(H, nd[i]); lv.push([-Math.min(rimMax(i / NL * TAU), H)]); }
    const lever = c => lookup(lv, TAU, c, 0);
    const eL = c => xf([endL], L, lever(c), L)[0];
    // C's rim: a circle, with the notch the lever's end sweeps out (in C's own frame)
    const NA = 720, rim = new Float64Array(NA).fill(RC);
    for (let i = 0; i < 2880; i++) { const c = i / 2880 * TAU, e = xf([endL], L, -rimMax(c), L)[0], v = rotP([e[0] - Cc[0], e[1] - Cc[1]], c), ang = Math.atan2(v[1], v[0]), d = Math.hypot(v[0], v[1]) - rEnd;
      for (let k = -6; k <= 6; k++) { const j = mod(Math.round(ang / TAU * NA) + k, NA), aj = j / NA * TAU, dd = Math.sqrt(Math.max(0, rEnd * rEnd - (Math.hypot(v[0], v[1]) * (aj - ang)) ** 2)); rim[j] = Math.min(rim[j], Math.hypot(v[0], v[1]) - dd); } }
    const Cpts = Array.from(rim, (r, j) => [r * Math.cos(j / NA * TAU), r * Math.sin(j / NA * TAU)]);
    m.baseSpeed = 0.8;
    m.drawOver(R => { const c = m.phase(), s = sOf(c), G = R.g, l = lever(c);
      polyAt(R, Cpts, Cc[0], Cc[1], -c, 'wood', 1.2);
      R.circle(Dc[0], Dc[1], RD, 'wood', 1.2); for (const q of studs(s)) R.circle(q[0], q[1], rst, 'steel', 1);
      G.save(); G.translate(Dc[0], Dc[1]); G.rotate(s); R.line(3.4, 0, 6.5, 0, 1.6); G.restore();
      R.circle(Dc[0], Dc[1], 3.2, 'iron', 1); R.circle(Dc[0], Dc[1], 1.3, 'paper', 1);
      const [A, B] = tap(c, La), ta = Math.atan2(B[1] - A[1], B[0] - A[0]);
      G.save(); G.translate(A[0], A[1]); G.rotate(ta); R.poly([[0, -3.2], [La, -wt / 2], [La, wt / 2], [0, 3.2]], 'iron', 1.1); R.circle(La, 0, wt / 2, 'iron', 0.8); G.restore();
      R.circle(Cc[0], Cc[1], 3.6, 'steel', 1); R.circle(Cc[0], Cc[1], 1.3, 'paper', 1);
      const lp = xf([[-8.9, -13.3], [-7.6, -12.2], [-2, -14.6], [0, -15.3], fin[0], fin[1], fin[2], fin[3], fin[4], [3, -18.6], [0, -19.8], [-2.4, -19.4], [-8.4, -13.8]], L, l, L);
      R.poly(lp, 'iron', 1.1); const e = eL(c); R.circle(e[0], e[1], rEnd, 'iron', 1.1); R.pinAt(L[0], L[1]);
      R.text('A', Cc[0] + 9 * Math.cos(ta) - 2.6 * Math.sin(ta), Cc[1] + 9 * Math.sin(ta) + 2.6 * Math.cos(ta), { size: 11 }); R.text('C', Cc[0] - 6, Cc[1] - 6, { size: 12 }); R.text('D', Dc[0] + 0.5, Dc[1] - 6, { size: 12 });
    });
    m.touch('one stud space per turn of C', () => drift - pD, 1e-6);
    m.touch('the tappet never passes through a stud', mm => { const c = mm.phase(), [A, B] = tap(c, La); return Math.min(0, ...studs(sOf(c)).map(q => segDist(q, A, B) - rst - wt / 2)); }, 0.03);
    m.touch('the lever’s end never cuts into C, and bears on it wherever C holds the lever', mm => { const c = mm.phase(), e = eL(c), v = rotP([e[0] - Cc[0], e[1] - Cc[1]], c), gap = sdist(v, Cpts) - rEnd; return -lever(c) >= rimMax(c) - 1e-3 ? gap : Math.min(0, gap); }, 0.06);
    const free = c => { const [A, B] = tap(c, La); return studs(sOf(c)).every(q => segDist(q, A, B) > rst + wt / 2 + 0.05); };
    m.rel('D stands while the tappet is clear of the studs', mm => mm.phase(), mm => sOf(mm.phase()), 0, 0.02, mm => free(mm.phase()));
    m.touch('D never turns back', mm => Math.min(0, sOf(mm.phase()) - sOf(mm.phase() - 0.02)), 1e-6);
    m.setView(-30, -24, 30, 22);
  }
  /* ================= 68, 69: a single tooth turning a notched wheel one notch per turn ================= */
  /* The tooth's round tip enters a radial notch of C where its circle crosses C's rim, carries it across the line of centres and
     leaves at the mirror point, so C turns exactly one notch; between the notches C's rim is hollowed to the radius of B's plain
     rim, which locks it. B's rim is relieved beside the tooth just as far as C's corners sweep into it (computed). */
  function singleTooth(m, o = {}) {
    const n = o.n ?? 12, al = PI / n, d = o.d ?? 27.5, Rc = o.Rc ?? 13.8, rB = o.rB ?? d - Rc + 0.6, tipR = o.tipR ?? 1.1;
    const re0 = o.re ?? Rc - 0.6, a = Math.hypot(d - re0 * Math.cos(al), re0 * Math.sin(al)); // the tooth's reach, so that it meets a notch at radius re0
    const B = [-d / 2, 0], C = [d / 2, 0], sw = tipR + 0.12, tr = tipR + 0.25;
    // the tooth meets the straight part of a notch at radius re, where its circle crosses the notch's line at +-al
    const re = d * Math.cos(al) - Math.sqrt(a * a - d * d * Math.sin(al) ** 2), ent = Math.atan2(re * Math.sin(al), d - re * Math.cos(al));
    const r1 = d - a - tipR - 0.4; // the notch's bottom
    const tipAt = f => [B[0] + a * Math.cos(-f), B[1] + a * Math.sin(-f)]; // f: B's clockwise turning from the line of centres
    const psiOf = ph => { const k = Math.floor((ph + PI) / TAU), f = ph - k * TAU;
      let w; if (f < -ent) w = 0; else if (f > ent) w = 2 * al; else { const T = tipAt(f); w = wrap(Math.atan2(T[1] - C[1], T[0] - C[0]) - (PI - al)); }
      return k * 2 * al + w; };
    // C's outline in its own frame, sampled along rays: rim Rc, hollows for B's rim, radial notches, and the room the tooth's tip sweeps
    const NA = 2160, rC = new Float64Array(NA), hol = rB + 0.1;
    for (let j = 0; j < NA; j++) { const t = j / NA * TAU; let r = Rc;
      const kh = Math.round((t - PI) / (2 * al)), c0 = PI + 2 * al * kh, pr = d * Math.cos(t - c0), q2 = pr * pr - (d * d - hol * hol); if (q2 > 0) r = Math.min(r, pr - Math.sqrt(q2));
      rC[j] = r; }
    for (let i = 0; i <= 600; i++) { const f = -ent - 0.5 + (2 * ent + 1) * i / 600, T = tipAt(f), ps = psiOf(f), v = rotP([T[0] - C[0], T[1] - C[1]], -ps), rho = Math.hypot(v[0], v[1]), tc = Math.atan2(v[1], v[0]);
      for (let k = -40; k <= 40; k++) { const j = mod(Math.round(tc / TAU * NA) + k, NA), dl = wrap(j / NA * TAU - tc), sp = rho * Math.sin(Math.abs(dl)); if (sp < tr && Math.abs(dl) < PI / 2) rC[j] = Math.min(rC[j], rho * Math.cos(dl) - Math.sqrt(tr * tr - sp * sp)); } }
    // splice in the notches: straight walls sw either side of each notch's line, round at the bottom r1
    const cPts = []; let inK = null, last = null;
    const slotOf = (q) => { const t = Math.atan2(q[1], q[0]), kn = Math.round((t - PI - al) / (2 * al)), na = PI + al + 2 * al * kn, u = q[0] * Math.cos(na) + q[1] * Math.sin(na), v = -q[0] * Math.sin(na) + q[1] * Math.cos(na); return { na, u, v, inside: Math.abs(v) < sw && u > r1 - sw }; };
    for (let j = 0; j <= NA; j++) { const r = rC[j % NA], t = j / NA * TAU, q = [r * Math.cos(t), r * Math.sin(t)], sl = slotOf(q);
      if (sl.inside) { if (!inK && last) { inK = sl; const ax = [Math.cos(sl.na), Math.sin(sl.na)], pp = [-ax[1], ax[0]], P2 = (u, v) => [u * ax[0] + v * pp[0], u * ax[1] + v * pp[1]], ul = Math.hypot(...last);
          cPts.push(P2(ul, -sw), P2(r1, -sw), ...arcPts(r1 * ax[0], r1 * ax[1], sw, sl.na - PI / 2, sl.na - 3 * PI / 2, 10), P2(r1, sw)); inK.P2 = P2; } continue; }
      if (inK) { cPts.push(inK.P2(Math.hypot(...q), sw)); inK = null; }
      if (j < NA) cPts.push(q); last = q; }
    // B's outline: plain rim rB, relieved wherever C's rim passes into it while the tooth works
    const NB = 1440, bR = new Float64Array(NB).fill(rB);
    for (let i = 0; i <= 500; i++) { const f = -ent - 0.3 + (2 * ent + 0.6) * i / 500, ps = psiOf(f);
      for (let q = 0; q < cPts.length; q++) { const w = rotP(cPts[q], ps), X = C[0] + w[0] - B[0], Y = C[1] + w[1] - B[1], rr = Math.hypot(X, Y); if (rr > rB + 0.1) continue;
        const j = mod(Math.round((Math.atan2(Y, X) + f) / TAU * NB), NB); for (let k = -1; k <= 1; k++) { const jj = mod(j + k, NB); bR[jj] = Math.min(bR[jj], rr - 0.3); } } }
    const bPts = Array.from(bR, (r, j) => [r * Math.cos(j / NB * TAU), r * Math.sin(j / NB * TAU)]);
    const tw = o.toothW ?? 1.8, tooth = [[rB - 2.5, -tw], [a - tipR * 0.5, -tipR], ...arcPts(a, 0, tipR, -PI / 2, PI / 2, 8), [a - tipR * 0.5, tipR], [rB - 2.5, tw]];
    m.baseSpeed = o.speed ?? 0.9;
    // o.flip mirrors the layout (B on the right, turning anticlockwise), o.rot turns the whole figure; labels are placed through tf
    const fl = o.flip ? -1 : 1, ro = o.rot ?? 0, tf = q => rotP([fl * q[0], q[1]], ro);
    m.drawOver(R => { const ph = m.phase(), G = R.g, ps = psiOf(ph);
      G.save(); G.rotate(ro); G.scale(fl, 1);
      G.save(); G.translate(C[0], C[1]); G.rotate(ps); R.poly(cPts, o.fillC ?? 'iron', 1.15); R.circle(0, 0, 2.8, 'steel', 1); R.circle(0, 0, 1.2, 'paper', 1); G.restore();
      G.save(); G.translate(B[0], B[1]); G.rotate(-ph); R.poly(tooth, o.fillB ?? 'brass', 1.1); R.poly(bPts, o.fillB ?? 'brass', 1.15); R.circle(0, 0, 2.8, 'steel', 1); R.circle(0, 0, 1.2, 'paper', 1); G.restore();
      G.restore();
      if (o.labels) o.labels(R, ph, B, C, a, tf);
    });
    const working = ph => { const f = mod(ph + PI, TAU) - PI; return f > -ent + 0.005 && f < ent - 0.005; };
    m.rel('C stands, locked by B’s rim, while the tooth is away', mm => mm.phase(), mm => psiOf(mm.phase()), 0, 0.02, mm => !working(mm.phase()));
    m.touch('the tooth’s tip runs in the notch while it drives', mm => { const ph = mm.phase(); if (!working(ph)) return 0; const f = mod(ph + PI, TAU) - PI, T = tipAt(f), na = PI - al + psiOf(ph) - 2 * al * Math.floor((ph + PI) / TAU);
      return -Math.sin(na) * (T[0] - C[0]) + Math.cos(na) * (T[1] - C[1]); }, 0.01);
    m.touch('C only ever turns anticlockwise', mm => Math.min(0, psiOf(mm.phase()) - psiOf(mm.phase() - 0.01)), 1e-9);
    m.touch('one notch per turn of B', () => psiOf(TAU) - psiOf(0) - 2 * al, 1e-9);
    m.touch('B’s plain rim reaches into C’s hollow (the lock)', () => Math.min(0, rB + Rc - d - 0.3), 1e-9);
    return { B, C, a, rB };
  }
  /* ================= 70, 71: guard rims ================= */
  /* The stud wheel (left) and the driving wheel (right, anticlockwise) overlap. A rim on the driver's face stands between the
     studs: in 70 the studs either side bear on its outside, in 71 two studs bear on its inside. Only the opening(s), cut here
     exactly where the studs must pass while the tappet drives, let the stud wheel turn; the tappet turns it one stud space. */
  const rimGeo = new Map();
  function guardRim(m, o) {
    const n = o.n, p = TAU / n, rs = o.rs, d = o.d, rst = 0.9, wt = 1.6, t = 1.0, Ac = [-d / 2, 0], Cc = [d / 2, 0], th0 = o.inside ? p / 2 : 0;
    const studs = s => { const r = []; for (let k = 0; k < n; k++) { const a = th0 + k * p - s; r.push([Ac[0] + rs * Math.cos(a), Ac[1] + rs * Math.sin(a)]); } return r; }; // s: the stud wheel's clockwise turning
    const Dof = th => Math.hypot(d - rs * Math.cos(th), rs * Math.sin(th));
    // the rim: in 70 outside the middle stud and touching the two beside it; in 71 touching the two inside it
    const rIn = o.inside ? Dof(p / 2 + 0.01) + rst : Dof(p) - rst - t, rOut = rIn + t;
    const tap = (c, La) => [Cc, [Cc[0] + La * Math.cos(c), Cc[1] + La * Math.sin(c)]]; // c: the driver's turning; the tappet points at angle c (at the studs when c = PI)
    const clear = (st, A, B) => st.every(q => segDist(q, A, B) >= rst + wt / 2);
    const run = (La, N) => tabulate(TAU, N, { s: 0 }, (stt, c) => { if (Math.abs(wrap(c - PI)) > 1.4) return stt; /* the tappet points away */ let s0 = stt.s; const [A, B] = tap(c, La);
      if (!clear(studs(s0), A, B)) s0 += bis(x => clear(studs(s0 + x), A, B), 0, p * 0.6); return { s: s0 }; }, x => [x.s], 2);
    // the tappet is just long enough to carry a stud from its resting place to the mirror place beyond the line of centres
    const eps = o.inside ? 0.01 : 0, La = Dof(p - th0 + eps) - rst - wt / 2 - 1e-3; // (71: a hair longer, so it catches the next stud)
    // the stud wheel's motion and the rim's openings depend only on the dimensions: worked out once for each set
    const NR = 1440, gkey = [n, rs, d, !!o.inside].join(','), { tab, drift, cut, rimArcs } = rimGeo.get(gkey) || (() => {
      const tab = run(La, 5760), drift = tab[tab.length - 1][0] - tab[0][0], sOf = c => lookup(tab, TAU, c, 0, drift);
      // the opening(s): wherever a stud crosses the rim's band, in the driver's frame
      const cut = new Uint8Array(NR);
      for (let i = 0; i <= 2880; i++) { const c = i / 2880 * TAU, s0 = sOf(c); for (const q of studs(s0)) { const v = rotP([q[0] - Cc[0], q[1] - Cc[1]], -c), rho = Math.hypot(v[0], v[1]);
        if (rho < rIn - rst + 0.02 || rho > rOut + rst - 0.02) continue; /* studs merely bearing on the rim do not cut it */ const a0 = Math.atan2(v[1], v[0]), da = Math.asin(Math.min(1, (rst + 0.2) / rho));
        for (let j = Math.floor((a0 - da) / TAU * NR); j <= Math.ceil((a0 + da) / TAU * NR); j++) cut[mod(j, NR)] = 1; } }
      const rimArcs = []; { let st = -1; const start = cut.indexOf(0); for (let k = 0; k <= NR; k++) { const j = mod(start + k, NR); if (!cut[j] && st < 0) st = start + k; if ((cut[j] || k === NR) && st >= 0) { rimArcs.push([st / NR * TAU, (start + k) / NR * TAU]); st = -1; } } }
      const g = { tab, drift, cut, rimArcs }; rimGeo.set(gkey, g); return g; })();
    const sOf = c => lookup(tab, TAU, c, 0, drift);
    m.baseSpeed = o.speed ?? 0.8;
    m.drawOver(R => { const c = m.phase(), s0 = sOf(c), G = R.g, [A, B] = tap(c, La);
      R.circle(Cc[0], Cc[1], Math.max(o.RC, rOut + 0.8), 'wood', 1.2);
      const ringPoly = (a0, a1) => arcPts(0, 0, rOut, a0, a1, 40).concat(arcPts(0, 0, rIn, a1, a0, 40));
      G.save(); G.translate(Ac[0], Ac[1]); G.rotate(-s0); R.circle(0, 0, rs + 2.5, 'wood', 1.2); R.circle(0, 0, 2.8, 'steel', 1); R.circle(0, 0, 1.2, 'paper', 1); R.line(3, 0, 6, 0, 1.4); G.restore();
      if (o.inside) { G.save(); G.translate(Cc[0], Cc[1]); G.rotate(c); for (const [a0, a1] of rimArcs) R.poly(ringPoly(a0, a1), 'iron', 1); G.restore(); }
      // hidden behind the stud wheel: the rim (70) and the tappet, dotted as Brown draws them
      G.save(); G.setLineDash([R.lw(2.5), R.lw(2)]);
      if (!o.inside) { G.save(); G.translate(Cc[0], Cc[1]); G.rotate(c); for (const [a0, a1] of rimArcs) R.polyline(ringPoly(a0, a1).concat([[rOut * Math.cos(a0), rOut * Math.sin(a0)]]), 'ink', 0.9); G.restore(); }
      const ta = c; G.save(); G.translate(Cc[0], Cc[1]); G.rotate(ta); R.poly([[0, -2.6], [La, -wt / 2], [La, wt / 2], [0, 2.6]], null, 1); G.restore(); G.restore();
      for (const q of studs(s0)) R.circle(q[0], q[1], rst, 'steel', 1);
      R.circle(Cc[0], Cc[1], 2.8, 'steel', 1); R.circle(Cc[0], Cc[1], 1.2, 'paper', 1);
      const L = o.labels; R.text(L[0], Ac[0] - 4, Ac[1] + 5, { size: 12 }); R.text(L[2], Cc[0] + 5, Cc[1] - 6, { size: 12 }); R.text(L[1], Cc[0] + 0.55 * La * Math.cos(c) - 2.5 * Math.sin(c), Cc[1] + 0.55 * La * Math.sin(c) + 2.5 * Math.cos(c), { size: 10 });
    });
    const free = c => { const [A, B] = tap(c, La); return studs(sOf(c)).every(q => segDist(q, A, B) > rst + wt / 2 + 0.05); };
    const wellClear = c => [-0.03, 0, 0.03].every(e => free(c + e)); // clear by more than a sampling step
    m.rel('the stud wheel stands while the tappet is clear', mm => mm.phase(), mm => sOf(mm.phase()), 0, 0.02, mm => wellClear(mm.phase()));
    m.touch('one stud space per turn of the driver', () => drift - p, 1e-6);
    m.touch('the stud wheel only turns one way (clockwise)', mm => Math.min(0, sOf(mm.phase()) - sOf(mm.phase() - 0.01)), 1e-9);
    m.touch('the tappet never passes through a stud', mm => { const c = mm.phase(), [A, B] = tap(c, La); return Math.min(0, ...studs(sOf(c)).map(q => segDist(q, A, B) - rst - wt / 2)); }, 0.03);
    // the lock: whenever the tappet is clear, a stud bears on the rim (in the driver's frame there is rim at its angle), one each side
    const rimAt = (c, q) => { const v = rotP([q[0] - Cc[0], q[1] - Cc[1]], -c), j = mod(Math.round(Math.atan2(v[1], v[0]) / TAU * NR), NR); return !cut[j]; };
    m.touch('while the opening is away, studs bear on the rim on both sides', mm => { const c = mm.phase(); if (Math.abs(wrap(c - PI)) < 1.2) return 0; const st = studs(sOf(c));
      const bear = st.filter(q => { const D = Math.hypot(q[0] - Cc[0], q[1] - Cc[1]); return Math.abs(o.inside ? rIn - D - rst : D - rst - rOut) < 0.12; });
      return bear.length >= 2 && bear.some(q => q[1] > 0.5) && bear.some(q => q[1] < -0.5) && bear.every(q => rimAt(c, q)) ? 0 : 1; }, 0.5);
    const V = o.view, RC = Math.max(o.RC, rOut + 0.8), ym = Math.max(V[3], rs + 5.5, RC + 3);
    m.setView(Math.min(V[0], -d / 2 - rs - 5.5), -ym, Math.max(V[2], d / 2 + RC + 3), ym);
    m.analysis = {
      input: { label: 'Driver (tappet)', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Stud wheel (clockwise)', unit: '°', fn: mm => sOf(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell', 'ratio', 'accel'],
      extra: [{ label: 'Stud wheel moves per turn (one stud space)', unit: '°', reduce: 'value', fn: () => 360 / n, digits: 1 }, { label: 'Tappet length (worked out to carry one stud)', unit: 'mm', reduce: 'value', fn: () => La }]
    };
    return { La };
  }
  function tiltHammer(m, o = {}) {
    const nW = o.wipers ?? 4, T = TAU / nW, P = [36, 12.5], knob = [0.5, 11.6], rk = 1.5, gF = o.g ?? 9;
    const wiper = []; { const r0 = 3.6, r1 = o.reach ?? 14, sw = 0.95; // a blade curving back from the direction of turning
      for (let i = 0; i <= 12; i++) { const u = i / 12, r = r0 + (r1 - r0) * u, a = sw * u * u; wiper.push([r * Math.cos(a), r * Math.sin(a)]); }
      for (let i = 12; i >= 0; i--) { const u = i / 12, r = r0 + (r1 - r0) * u, a = sw * u * u + 0.42 - 0.3 * u; wiper.push([r * Math.cos(a), r * Math.sin(a)]); } }
    const wipersAt = th => { const out = []; for (let k = 0; k < nW; k++) out.push(xf(wiper, [0, 0], th + k * T)); return out; };
    const knobAt = l => xf([knob], P, -l, P)[0];
    const clear = (l, th) => { const c = knobAt(l); return wipersAt(th).every(w => sdist(c, w) >= rk); };
    // B's angle is -ph (clockwise); lam is the hammer's lift (its head rises as the helve turns clockwise about P)
    const tab = tabulate(T, 1500, { l: 0, v: 0 }, (st, ph, h) => { const th = -ph, fl = Math.max(0, st.l - st.v * h - 0.5 * gF * h * h);
      const l2 = clear(fl, th) ? fl : bis(x => clear(x, th), fl, fl + 0.8); return { l: l2, v: l2 < st.l - 1e-9 ? (st.l - l2) / h : 0 }; }, st => [st.l]);
    const lam = ph => lookup(tab, T, ph, 0);
    const helve = [[-38, 15.5], [-30, 20.5], [-20, 21.5], [-6, 18.8], [20, 17], [34, 15.6], [38.5, 15.6], [38.5, 9.6], [34, 9.6], [33, 13.4], [20, 14.2], [3, 15], [1.8, 11.4], [-0.8, 11.4], [-2, 15.3], [-8, 15.6], [-20, 17.8], [-26, 16.6], [-30, 15.5]];
    m.baseSpeed = o.speed ?? 0.7;
    m.drawUnder(R => { R.rect(-44, -15, 15, 22, 'iron', 1.1); R.hatchRect(-44, -15, 15, 22, 1.8); R.rect(-40, 7, 9, 1.5, 'steel', 1); // the anvil and the work on it
      R.poly([[24, -15], [24, 0], [31, 0], [31, 11.5], [33, 11.5], [33, 9.5], [39, 9.5], [39, 11.5], [41, 11.5], [41, 0], [48, 0], [48, -15]], 'iron', 1.1); R.hatchRect(24, -15, 24, 15, 1.8);
      R.ground(-46, -15, 50, -15); R.rect(-2.6, -15, 5.2, 12, 'iron', 1); });
    m.drawOver(R => { const ph = m.phase(), l = lam(ph), G = R.g;
      G.save(); G.rotate(-ph); for (let k = 0; k < nW; k++) { G.save(); G.rotate(k * T); R.poly(wiper, 'iron', 1.1); G.restore(); } R.circle(0, 0, 4.2, 'iron', 1.1); R.circle(0, 0, 2, 'steel', 1); R.circle(0, 0, 0.8, 'paper', 1); G.restore();
      R.poly(xf(helve, P, -l, P), 'wood', 1.2); const kc = knobAt(l); R.circle(kc[0], kc[1], rk, 'steel', 1);
      const hd = xf([[-38.5, 8.5], [-29.5, 8.5], [-29.5, 16.5], [-38.5, 16.5]], P, -l, P); R.poly(hd, 'iron', 1.1); // the hammer's face
      R.circle(P[0], P[1], 1.8, 'steel', 1); R.circle(P[0], P[1], 0.7, 'ink', 0.5);
      R.text('A', -12, 24.5, { size: 12 }); R.text('B', -8.5, -9, { size: 12 }); });
    m.touch('the hammer, when lifted, rides on a wiper or is falling free', mm => { const ph = mm.phase(), l = lam(ph); if (l < 1e-4 || lam(ph - 0.005) > l + 1e-6) return 0; const c = knobAt(l); return Math.min(...wipersAt(-ph).map(w => sdist(c, w))) - rk; }, 0.04);
    m.touch('the knob never cuts into a wiper', mm => { const ph = mm.phase(), c = knobAt(lam(ph)); return Math.min(0, Math.min(...wipersAt(-ph).map(w => sdist(c, w))) - rk); }, 0.04);
    m.touch('four blows per turn of B: the hammer is down on the work once in every wiper period', mm => Math.min(...tab.map(r => r[0])), 1e-9);
    m.measure('Lift of the head', () => (lam(m.phase()) * 74).toFixed(1));
    m.setView(-46, -17, 50, 30);
  }
  function springCatch(m, o = {}) {
    const z = o.z ?? 10, p = TAU / z, RA = 8.5, h = 2.6, RD = 15.5, gC = deg(o.at ?? 140), rOut = RA + 0.9, rIn = RA - h + 0.5, rBase = RA + 2.4;
    const ramp = 0.16; // how far (in D's turning) the tip takes to be pressed in or to spring out
    const u = ph => ph - 0.6;   // how far B's tip has passed C (D turns clockwise at unit rate)
    const k = ph => Math.floor(u(ph) / TAU), w = ph => u(ph) - k(ph) * TAU;
    const alpha = ph => -(k(ph) * p + clamp(w(ph), 0, p));               // A: clockwise, one tooth per turn
    const tipR = ph => { const x = w(ph), y = x > TAU - ramp ? x - TAU : x; return y < -ramp ? rOut : y < 0 ? rOut + (rIn - rOut) * smooth((y + ramp) / ramp) : y <= p ? rIn : y < p + ramp ? rIn + (rOut - rIn) * smooth((y - p) / ramp) : rOut; };
    const psi = ph => gC - u(ph);           // B's tip, world angle; its root is p further round (anticlockwise)
    const eps = 0.05;                       // the tip bears on a tooth's face just ahead of it
    // A's outline: tooth faces at a0 + j p (radial drop from RA to RA - h on the anticlockwise side), the back rising anticlockwise
    const a0 = gC - eps, rA = th => { const f = mod(th - a0, p) / p; return RA - h + h * f; }; // in A's frame (face where f jumps)
    const aPts = []; for (let j = 0; j < z; j++) for (let i = 0; i <= 10; i++) { const th = a0 + j * p + i / 10 * (p - 0.002); aPts.push([rA(th) * Math.cos(th), rA(th) * Math.sin(th)]); }
    const bOuter = (ph, th) => { const t0 = psi(ph), d = mod(th - t0, TAU); if (d > p) return null; const f = d / p; return tipR(ph) + (rBase - tipR(ph)) * f + 0.45; };
    const cR = ph => { const b = bOuter(ph, gC), ra = rA(gC - alpha(ph)); return Math.max(ra, b ?? 0); };
    m.baseSpeed = o.speed ?? 0.9;
    m.drawOver(R => { const ph = m.phase(), al = alpha(ph), G = R.g, t0 = psi(ph);
      G.save(); G.rotate(-ph); R.circle(0, 0, RD, 'wood', 1.2); R.line(RD - 4, 0, RD - 1, 0, 1.4); G.restore();
      R.poly(xf(aPts, [0, 0], al), 'brass', 1.1); R.circle(0, 0, 2.8, 'iron', 1); R.circle(0, 0, 1.2, 'paper', 1);
      // B: a bent spring from its block on D to its tip
      const bp = []; for (let i = 0; i <= 16; i++) { const f = i / 16, th = t0 + f * p, r = tipR(ph) + (rBase - tipR(ph)) * f * f * (3 - 2 * f); bp.push([r * Math.cos(th), r * Math.sin(th)]); }
      R.polyline(bp, 'ink', 2.6); R.polyline(bp, 'steel', 1.4);
      const tb = t0 + p; G.save(); G.rotate(tb); R.rect(rBase - 0.6, -0.2, 2.6, 2.2, 'iron', 1); G.restore();
      // C: fixed at the lower left, its end bearing on A's teeth or on B
      const rc = cR(ph), cx = (rc + 0.3) * Math.cos(gC), cy = (rc + 0.3) * Math.sin(gC);
      G.beginPath(); G.moveTo(-22, -21); G.quadraticCurveTo(-23, cy + 1.5, cx, cy); G.strokeStyle = R.colors.ink; G.lineWidth = R.lw(3.2); G.stroke(); G.strokeStyle = R.colors.steel; G.lineWidth = R.lw(1.6); G.stroke();
      R.rect(-30, -24, 12, 6, 'iron', 1); R.hatchRect(-30, -24, 12, 6, 1.4);
      R.text('A', 1.5, 4.2, { size: 12 }); R.text('D', 9, -12.5, { size: 12 }); R.text('B', 1.08 * (rBase + 1.8) * Math.cos(t0 + p * 0.6), 1.08 * (rBase + 1.8) * Math.sin(t0 + p * 0.6), { size: 11 }); R.text('C', -19, -2, { size: 11 });
    });
    const engaged = ph => w(ph) > 0.01 && w(ph) < p - 0.01;
    m.rel('pressed by C, B drags A round with D (clockwise)', mm => -mm.phase(), mm => alpha(mm.phase()), 1, 0.02, mm => engaged(mm.phase()));
    m.rel('otherwise A rests', mm => mm.phase(), mm => alpha(mm.phase()), 0, 0.02, mm => w(mm.phase()) > p + 0.01);
    m.touch('while B drives, its tip bears on a tooth’s face', mm => { const ph = mm.phase(); if (!engaged(ph)) return 0; const face = a0 + alpha(ph); return mod(psi(ph) - face - eps + p / 2, p) - p / 2; }, 1e-6);
    m.touch('one tooth per turn of D', () => alpha(TAU + 0.7) - alpha(0.7) + p, 1e-9);
    m.setView(-30, -25, 20, 20);
  }
  function mutBevel(m, o = {}) {
    const z = o.z ?? 24, nT = o.teeth ?? 11, Li = 9, Lo = 17, h = PI / 4, w = o.speed ?? 0.9;
    // C turns about the upright axis; seen from above anticlockwise (c increasing). Its teeth span [t0, t0 + nT p) in its own frame.
    const p = TAU / z, t0 = 0;
    // a point of C at its own angle th is at world angle th + c about the axis; A's mesh point is at world angle PI (left), B's at 0 (right)
    // teeth of C that have gone through a mesh point up to C's turning c (each tooth through turns the gear one tooth)
    const passed = (c, at) => { const x = c - (at - t0 - nT * p) ; const k = Math.floor(x / TAU), f = x - k * TAU; return k * nT + clamp(f / p, 0, nT); };
    // A (left, its axis pointing left from the apex) and B (right): equal mitres, so each turns one tooth for each tooth of C through its mesh
    const aA = c => passed(c, PI) * p, aB = c => passed(c, 0) * p;
    m.baseSpeed = w;
    const ap = [0, 2];
    m.drawOver(R => { const c = m.phase(), G = R.g;
      // shafts: C's upright shaft below, A's and B's outward
      R.rect(-1.6, ap[1] - Lo * 0.75 - 18, 3.2, 18, 'steel', 1); R.rect(-Lo * 0.75 - 16, ap[1] - 1.4, 16, 2.8, 'steel', 1); R.rect(Lo * 0.75, ap[1] - 1.4, 16, 2.8, 'steel', 1);
      // C seen from the side: its near half faces us. Right-handed about its axis (down, [0,-1,0]) is clockwise seen from above, so it turns by -c
      bevel3(R, ap, [0, -1, 0], [1, 0, 0], h, Li, Lo, z, -c, 'brass', { teeth: i => { const th = (i + 0.5) * p; return mod(th - t0, TAU) < nT * p; } });
      // A: axis pointing left; B: pointing right. Their turning about the common horizontal line (+x) is opposite in sense for the same tooth flow.
      bevel3(R, ap, [-1, 0, 0], [0, -1, 0], h, Li, Lo, z, aA(c) + p / 2, 'steel');
      bevel3(R, ap, [1, 0, 0], [0, -1, 0], h, Li, Lo, z, aB(c) + p / 2, 'steel');
      R.text('A', -Lo * 0.62, ap[1] + Lo * 0.55, { size: 12 }); R.text('B', Lo * 0.62, ap[1] + Lo * 0.55, { size: 12 }); R.text('C', 0, ap[1] - Lo * 0.95 - 3, { size: 12 });
    });
    // A's angle about +x is -aA (its axis points along -x), B's is +aB: they turn opposite ways
    m.rel('A turns one tooth per tooth of C while C’s teeth pass it', mm => mm.phase(), mm => aA(mm.phase()), 1, 0.02, mm => { const f = mod(mm.phase() - (PI - t0 - nT * p), TAU); return f > 0.01 && f < nT * p - 0.01; });
    m.rel('B likewise, while the teeth pass it', mm => mm.phase(), mm => aB(mm.phase()), 1, 0.02, mm => { const f = mod(mm.phase() - (-t0 - nT * p), TAU); return f > 0.01 && f < nT * p - 0.01; });
    m.rel('A stands while C’s plain part passes it', mm => mm.phase(), mm => aA(mm.phase()), 0, 0.02, mm => { const f = mod(mm.phase() - (PI - t0 - nT * p), TAU); return f > nT * p + 0.01 && f < TAU - 0.01; });
    m.rel('about their common line A and B turn opposite ways, one at a time', mm => mm.phase(), mm => -aA(mm.phase()) + aB(mm.phase()) , 1, 0.02, () => false);
    m.expects.pop();
    m.measure('A and B', () => 'each turns ' + nT + ' teeth of ' + z + ' per turn of C, opposite ways');
    m.setView(-34, -32, 34, 22);
  }
  function tappetCounter(m, o = {}) {
    const z = o.z ?? 24, p = TAU / z, RA = 11, h = 2.4, Ac = [-8, 0], C = [12, -3.5], W = [-6, -17], rW = 30.5, rDs = 1.1, gT = 40;
    const arm = [[C[0] - 0.2, C[1] + 1], [21.5, C[1] + 1], [21.5, C[1] - 1], [C[0] - 0.2, C[1] - 1]]; // the right arm's top edge carries D
    const Dat = ph => { const a = deg(62) - ph; return [W[0] + rW * Math.cos(a), W[1] + rW * Math.sin(a)]; };
    const clearD = (l, ph) => { const q = Dat(ph); return sdist(q, xf(arm, C, -l, C)) >= rDs; };
    // the tappet's lowering l (right arm down = clockwise), with D pressing it and gravity bringing it back; one stroke per turn
    const tabL = tabulate(TAU, 2400, { l: 0, v: 0 }, (st, ph, hh) => { const fl = Math.max(0, st.l - st.v * hh - 0.5 * gT * hh * hh);
      const l2 = clearD(fl, ph) ? fl : bis(x => clearD(x, ph), fl, fl + 0.8); return { l: l2, v: l2 < st.l - 1e-9 ? (st.l - l2) / hh : 0 }; }, x => [x.l], 1);
    const lmax = Math.max(...tabL.map(r => r[0]));
    // the left arm's length is chosen so the full stroke turns A exactly one tooth: B's end E starts just under a tooth's face
    const E0dir = PI; const Eat = (La, l) => [C[0] + La * Math.cos(E0dir - l), C[1] + La * Math.sin(E0dir - l)];
    const ang = q => Math.atan2(q[1] - Ac[1], q[0] - Ac[0]);
    let lo = 4, hi = 30; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (ang(Eat(mid, lmax)) - ang(Eat(mid, 0)) > p) hi = mid; else lo = mid; }
    const La = (lo + hi) / 2, lam = ph => lookup(tabL, TAU, ph, 0);
    const turns = ph => Math.floor(ph / TAU);
    const runMax = []; { let mx = 0; for (const r of tabL) { mx = Math.max(mx, r[0]); runMax.push([mx]); } }
    const alpha = ph => turns(ph) * p + clamp(ang(Eat(La, lookup(runMax, TAU, ph, 0))) - ang(Eat(La, 0)), 0, p);   // anticlockwise
    // A's outline: a radial face at the start of each tooth, its back falling to the root before the next face
    const a0 = ang(Eat(La, 0)) + 0.012, rA = th => RA - h * (mod(th - a0, p) / p);
    const aPts = []; for (let j = 0; j < z; j++) for (let i = 0; i <= 8; i++) { const th = a0 + j * p + i / 8 * (p - 0.003); aPts.push([Ac[0] + rA(th) * Math.cos(th), Ac[1] + rA(th) * Math.sin(th)]); }
    const insideA = (q, al) => { const v = [q[0] - Ac[0], q[1] - Ac[1]], th = Math.atan2(v[1], v[0]) - al; return Math.hypot(...v) < rA(th) - 1e-3; };
    m.baseSpeed = o.speed ?? 1;
    m.drawOver(R => { const ph = m.phase(), l = lam(ph), al = alpha(ph), G = R.g;
      // part of the large wheel, with the stud D
      const a0w = deg(70) - ph, ring = arcPts(W[0], W[1], rW + 4, deg(78), deg(8), 30).concat(arcPts(W[0], W[1], rW - 3.5, deg(8), deg(78), 30));
      R.poly(ring, 'wood', 1.1); for (let k = -6; k < 12; k++) { const a = mod(-ph, deg(9)) + deg(9) * k; if (a > deg(9) && a < deg(77)) R.line(W[0] + (rW + 3.2) * Math.cos(a), W[1] + (rW + 3.2) * Math.sin(a), W[0] + (rW + 4) * Math.cos(a), W[1] + (rW + 4) * Math.sin(a), 0.6); }
      const dq = Dat(ph), dv = mod(deg(62) - ph, TAU); if (dv > deg(9) && dv < deg(77)) R.circle(dq[0], dq[1], rDs, 'steel', 1);
      G.save(); G.translate(Ac[0], Ac[1]); G.rotate(al); G.translate(-Ac[0], -Ac[1]); R.poly(aPts, 'brass', 1.1); G.restore();
      R.circle(Ac[0], Ac[1], 3, 'iron', 1); R.circle(Ac[0], Ac[1], 1.3, 'paper', 1);
      // the click at the top left
      const Pk = [Ac[0] - 7.5, Ac[1] + 12.5], Lk = 5, okK = t => { const q = [Pk[0] + Lk * Math.cos(t), Pk[1] + Lk * Math.sin(t)]; return !insideA(q, al); };
      const tk = bis(okK, -1.4, 0.3, 24); /* the click falls onto the teeth */ G.save(); G.translate(Pk[0], Pk[1]); G.rotate(tk); R.link(Lk, 1.6, 'iron', [0], null, []); G.restore(); R.pinAt(Pk[0], Pk[1]);
      // the tappet and its jointed end B
      const E = Eat(La, l), tp = xf([[C[0] + 10, C[1] + 1], [C[0] + 10, C[1] - 1]], C, -l, C);
      G.save(); G.translate(C[0], C[1]); G.rotate(-l); R.poly([[-La + 0.3, -1.1], [9.5, -1.1], [9.5, 1.1], [-La + 0.3, 1.1]], 'iron', 1.1); G.restore();
      const jl = 3, okJ = t => { const q = [E[0] + jl * Math.cos(t), E[1] + jl * Math.sin(t)]; return !insideA(q, al) && !insideA([(E[0] + q[0]) / 2, (E[1] + q[1]) / 2], al); };
      const straight = PI - l, tj = okJ(straight) ? straight : straight + bis(x => okJ(straight + x), 0, 1.5, 24); // folds downward to pass the teeth
      G.save(); G.translate(E[0], E[1]); G.rotate(tj); R.poly([[0, -0.9], [jl, -0.6], [jl, 0.6], [0, 0.9]], 'steel', 1); G.restore(); R.circle(E[0], E[1], 0.6, 'paper', 0.8);
      R.pinAt(C[0], C[1]);
      R.text('A', Ac[0] - 1, Ac[1] - 6, { size: 12 }); R.text('B', E[0] + 1, E[1] - 4, { size: 11 }); R.text('C', C[0] + 2.5, C[1] - 3.8, { size: 11 }); if (dv > deg(9) && dv < deg(70)) R.text('D', dq[0] + 2.6, dq[1] + 2, { size: 11 });
    });
    m.touch('one tooth per turn of the large wheel', () => alpha(TAU + 1e-6) - alpha(1e-6) - p, 1e-6);
    m.touch('A only turns forwards (anticlockwise)', mm => Math.min(0, alpha(mm.phase()) - alpha(mm.phase() - 0.01)), 1e-9);
    m.touch('while D presses the tappet, it bears on the arm', mm => { const ph = mm.phase(), l = lam(ph); if (l < 1e-4 || lam(ph - 0.005) > l + 1e-6) return 0; return sdist(Dat(ph), xf(arm, C, -l, C)) - rDs; }, 0.04);
    m.touch('while A turns, B lifts it at a tooth’s face', mm => { const ph = mm.phase(); if (alpha(ph + 0.004) - alpha(ph) < 1e-6) return 0; const E = Eat(La, lam(ph)); return mod(ang(E) - (a0 + alpha(ph) - 0.012) + p / 2, p) - p / 2; }, 0.02);
    m.setView(-22, -18, 28, 20);
  }
  function twoPawlLever(m, o = {}) {
    const rh = 14.5, n = o.holes ?? 24, ptc = TAU / n, A = [30, 1], e1 = 8.5, e2 = -6, L1 = 19;
    const P = (e, l) => [A[0] - e * Math.sin(l), A[1] + e * Math.cos(l)];   // a point of the lever at height e above A, the lever turned by l
    const tipA = (e, L, l) => { const q = cc(P(e, l), L, [0, 0], rh, e > 0 ? -1 : -1); return Math.atan2(q[1], q[0]); };
    let Lam = 0.2, L2 = 17;
    const d = (e, L, lam) => tipA(e, L, lam) - tipA(e, L, -lam);
    for (let it = 0; it < 6; it++) {
      // the stroke: the two pawls together carry the wheel one hole space... (|d1| + |d2| = ptc)
      { let lo = 0.02, hi = 0.6; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (Math.abs(d(e1, L1, mid)) + Math.abs(d(e2, L2, mid)) > ptc) hi = mid; else lo = mid; } Lam = (lo + hi) / 2; }
      // ...and the second pawl's tip lies a whole number of holes from the first's at the end of a stroke
      const off = L => tipA(e2, L, Lam) - tipA(e1, L1, Lam), tgt = Math.round(off(L2) / ptc) * ptc;
      { let lo = L2 - 1.5, hi = L2 + 1.5; const sg = Math.sign(off(hi) - off(lo)); for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if ((off(mid) - tgt) * sg > 0) hi = mid; else lo = mid; } L2 = (lo + hi) / 2; }
    }
    const th1 = l => tipA(e1, L1, l), th2 = l => tipA(e2, L2, l);
    const s1 = Math.sign(th1(Lam) - th1(-Lam));      // pawl 1 drives while the lever turns this way
    const up = s1 > 0 ? th1 : th2, dn = s1 > 0 ? th2 : th1, D1 = up(Lam) - up(-Lam), D2 = dn(-Lam) - dn(Lam);
    const lev = t => Lam * Math.sin(t);
    const beta = t => { const u = t + PI / 2, k = Math.floor(u / TAU), f = u - k * TAU, l = lev(t); // f in [0, PI): rising; [PI, 2PI): falling
      return k * (D1 + D2) + (f < PI ? up(l) - up(-Lam) : D1 + dn(l) - dn(Lam)); };
    const b0 = th1(-Lam) - Math.floor(th1(-Lam) / ptc) * ptc; // put a hole under pawl 1 when it starts
    m.baseSpeed = o.speed ?? 1.1;
    m.drawOver(R => { const t = m.phase(), l = lev(t), b = beta(t), G = R.g;
      G.save(); G.rotate(b); R.circle(0, 0, 17, 'iron', 1.2); R.circle(0, 0, 12.6, 'paper', 1); for (let i = 0; i < 4; i++) { G.save(); G.rotate(i * PI / 2 + PI / 4); R.rect(0, -1.3, 13, 2.6, 'iron', 1); G.restore(); }
      R.circle(0, 0, 3.4, 'iron', 1.1); R.circle(0, 0, 1.4, 'paper', 1);
      for (let i = 0; i < n; i++) { const a = b0 + i * ptc; R.circle(rh * Math.cos(a), rh * Math.sin(a), 0.75, 'paper', 0.8); } G.restore();
      // the lever and its two pawls
      const top = P(16, l), bot = P(-16, l); R.line(bot[0], bot[1], top[0], top[1], 3.6); R.line(bot[0], bot[1], top[0], top[1], 2.2, 'steel');
      for (const [e, L, th] of [[e1, L1, th1(l)], [e2, L2, th2(l)]]) { const q = P(e, l), tp = [rh * Math.cos(th), rh * Math.sin(th)]; R.line(q[0], q[1], tp[0], tp[1], 2.4); R.line(q[0], q[1], tp[0], tp[1], 1.1, 'steel'); R.circle(tp[0], tp[1], 0.65, 'ink', 0.5); R.circle(q[0], q[1], R.lw(3), 'paper', 1); }
      R.pinAt(A[0], A[1]);
      R.text('A', A[0] + 3, A[1] + 1, { size: 11 }); R.text('B', -12, 15, { size: 12 }); R.text('C', bot[0] + 2.5, bot[1] + 1, { size: 11 });
    });
    const onHole = (th, t) => { const x = mod(th - beta(t) - b0 + ptc / 2, ptc) - ptc / 2; return x; };
    m.touch('the driving pawl stays in its hole', mm => { const t = mm.phase(), u = mod(t + PI / 2, TAU), l = lev(t); return u < PI ? onHole(up(l), t) : onHole(dn(l), t); }, 1e-3);
    m.touch('each pawl falls into a hole at the end of its return', mm => { const t = mm.phase(), u = mod(t + PI / 2, TAU); if (Math.abs(u - PI) > 0.02 && Math.min(u, TAU - u) > 0.02) return 0; return Math.abs(onHole(th1(lev(t)), t)) + Math.abs(onHole(th2(lev(t)), t)); }, 0.01);
    m.rel('B turns anticlockwise one hole per double stroke', mm => mm.phase(), mm => beta(mm.phase()), ptc / TAU, 0.25);
    m.touch('B never turns back', mm => Math.min(0, beta(mm.phase()) - beta(mm.phase() - 0.01)), 1e-9);
    m.setView(-22, -20, 36, 20);
  }
  function beamPawls(m, o = {}) {
    const z = o.z ?? 36, p = TAU / z, RA = 15, h = 2, r0 = RA - h, Ap = [0, 21], Lam = o.swing ?? 0.16;
    const pins = [[-13, 21], [11, 21]], Ls = [16.2, 17.5];
    const pinAt = (i, l) => xf([pins[i]], Ap, l, Ap)[0];
    const rOf = u => r0 + h * mod(u, p) / p;          // in the wheel's frame: a face at every multiple of p, the back rising anticlockwise
    const tipAt = (i, l, b) => { const P = pinAt(i, l); let r = r0 + 0.2, q; for (let k = 0; k < 4; k++) { q = cc(P, Ls[i], [0, 0], r, -1); r = rOf(Math.atan2(q[1], q[0]) - b) + 0.05; } return q; };
    const lev = t => Lam * Math.sin(t);
    const N = 1200, T = TAU;
    const tab = tabulate(T, N, { b: 0, k: [0, 0], init: true }, (st, t) => {
      let b = st.b, k = st.k.slice(); const l = lev(t);
      for (let i = 0; i < 2; i++) { const q = tipAt(i, l, b), u = Math.atan2(q[1], q[0]) - b;
        if (st.init) k[i] = Math.floor(u / p);
        if (u < k[i] * p) b = Math.atan2(q[1], q[0]) - k[i] * p;            // the tip drags the face in front of it (clockwise)
        else if (u > (k[i] + 1) * p) k[i] += 1; }                           // going back, it drops into the next space
      return { b, k, init: false }; }, st => [st.b], 4);
    const drift = tab[tab.length - 1][0] - tab[0][0];
    const beta = t => lookup(tab, T, t, 0, drift);
    const wheel = []; for (let i = 0; i < z; i++) for (let j = 0; j <= 6; j++) { const u = i * p + j / 6 * (p - 0.002); wheel.push([rOf(u) * Math.cos(u), rOf(u) * Math.sin(u)]); }
    m.baseSpeed = o.speed ?? 1.2;
    m.drawOver(R => { const t = m.phase(), l = lev(t), b = beta(t), G = R.g;
      G.save(); G.rotate(b); R.poly(wheel, 'brass', 1.1); R.circle(0, 0, r0 - 1.5, null, 0.8); for (let i = 0; i < 6; i++) { G.save(); G.rotate(i * PI / 3); R.rect(0, -0.5, r0 - 1.6, 1, 'brass', 0.6); G.restore(); } R.circle(0, 0, 2.2, 'brass', 1); G.restore();
      // the A-frame in front of the wheel
      R.poly([[-2.5, 22], [2.5, 22], [16, -19], [11, -19], [1.2, 12], [-1.2, 12], [-11, -19], [-16, -19]], 'wood', 1.1);
      R.poly([[-5.5, 2], [5.5, 2], [6.5, -1.5], [-6.5, -1.5]], 'wood', 1); R.circle(0, 0, 1.3, 'steel', 1); R.ground(-22, -19, 22, -19);
      for (let i = 0; i < 2; i++) { const P = pinAt(i, l), q = tipAt(i, l, b); R.line(P[0], P[1], q[0], q[1], 4); R.line(P[0], P[1], q[0], q[1], 2.4, 'steel'); }
      const e0 = pinAt(0, l), e1 = xf([[32, 21]], Ap, l, Ap)[0]; R.line(e0[0], e0[1], e1[0], e1[1], 4.2); R.line(e0[0], e0[1], e1[0], e1[1], 2.6, 'wood');
      for (let i = 0; i < 2; i++) { const P = pinAt(i, l); R.circle(P[0], P[1], R.lw(3), 'paper', 1); } R.pinAt(Ap[0], Ap[1]);
      R.text('A', 19, -2, { size: 12 }); R.text('B', 30, 25.5, { size: 12 });
    });
    m.touch('the wheel only turns one way (clockwise)', mm => Math.max(0, beta(mm.phase()) - beta(mm.phase() - 0.01)), 1e-9);
    m.touch('a whole number of teeth per double stroke', () => { const x = drift / p; return x - Math.round(x); }, 1e-6);
    const half = Math.round(tab.length / 2), adv1 = tab[0][0] - tab[half][0], adv2 = tab[half][0] - tab[tab.length - 1][0];
    m.touch('both strokes drive: the wheel advances on the left pawl\u2019s stroke and on the right\u2019s', () => Math.min(adv1, adv2) > p * 0.5 ? 0 : 1, 0.5);
    m.measure('Teeth per double stroke', () => String(Math.round(-drift / p)));
    m.setView(-26, -21, 36, 27);
  }
  /* closed form: the upper arm's pawl drives while B moves right, the lower's while it moves left. Each stroke is made exactly one
     tooth (B's travel is solved for that), and the lower pawl's length so that each pawl ends its return just behind a face. */
  function alternating(o) { // o.ang(i, t): arm i's angle; i = 0 drives for t in (-PI/2, PI/2), i = 1 in (PI/2, 3PI/2); both clockwise
    const D0 = o.ang(0, -PI / 2) - o.ang(0, PI / 2), D1 = o.ang(1, PI / 2) - o.ang(1, 3 * PI / 2);
    return t => { const u = t + PI / 2, k = Math.floor(u / TAU), f = u - k * TAU; return -k * (D0 + D1) - (f < PI ? o.ang(0, -PI / 2) - o.ang(0, t) : D0 + o.ang(1, PI / 2) - o.ang(1, t)); };
  }
  function radialArms(m, o = {}) {
    const z = o.z ?? 40, p = TAU / z, RA = 15, h = 1.6, r0 = RA - h, ra = 17.5, Lk = 20, B0 = [33, 0], Lp0 = 5.2;
    const rOf = u => r0 + h * mod(u, p) / p;
    let X = 3, Lp1 = Lp0;
    const Bx = t => B0[0] + X * Math.sin(t), armEnd = (i, t) => cc([0, 0], ra, [Bx(t), 0], Lk, i ? -1 : 1), armA = (i, t) => { const e = armEnd(i, t); return Math.atan2(e[1], e[0]); };
    { let lo = 0.5, hi = 8; for (let i = 0; i < 50; i++) { X = (lo + hi) / 2; if (armA(0, -PI / 2) - armA(0, PI / 2) > p) hi = X; else lo = X; } X = (lo + hi) / 2; }
    const tipAng = (i, t) => { const q = cc(armEnd(i, t), i ? Lp1 : Lp0, [0, 0], r0 + 0.05, -1); return Math.atan2(q[1], q[0]); }; // a driving tip sits at the root, against a face
    { const off = L => { Lp1 = L; return mod(tipAng(1, PI / 2) - tipAng(0, PI / 2) + p / 2, p) - p / 2; }; let lo = Lp0 - 1.2, hi = Lp0 + 1.2; const sg = Math.sign(off(hi) - off(lo));
      for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (off(mid) * sg > 0) hi = mid; else lo = mid; } Lp1 = (lo + hi) / 2; }
    const beta = alternating({ ang: armA });
    const f0 = tipAng(0, -PI / 2) - 0.0;     // a face under the upper pawl's tip when its stroke begins
    const wheel = []; for (let i = 0; i < z; i++) for (let j = 0; j <= 6; j++) { const u = i * p + j / 6 * (p - 0.002); wheel.push([rOf(u) * Math.cos(u), rOf(u) * Math.sin(u)]); }
    const tipOf = (i, t) => { const b = beta(t) + f0, E = armEnd(i, t), L = i ? Lp1 : Lp0, aOf = r => { const q = cc(E, L, [0, 0], r, -1); return Math.atan2(q[1] - E[1], q[0] - E[0]); };
      const aIn = aOf(r0 + 0.02), aOut = aOf(RA + 0.6), at = x => { const a = aIn + (aOut - aIn) * x; return [E[0] + L * Math.cos(a), E[1] + L * Math.sin(a)]; };
      const out = x => { const q = at(x); return Math.hypot(q[0], q[1]) >= rOf(Math.atan2(q[1], q[0]) - b) - 1e-4; }; return at(bis(out, 0, 1, 30)); }; // the pawl lies down on the teeth
    m.baseSpeed = o.speed ?? 1.1;
    m.drawOver(R => { const t = m.phase(), b = beta(t) + f0, G = R.g;
      G.save(); G.rotate(b); R.poly(wheel, 'brass', 1.1); R.circle(0, 0, r0 - 2, 'paper', 1); R.circle(0, 0, 3.6, 'brass', 1); G.restore();
      for (let i = 0; i < 2; i++) { const E = armEnd(i, t), q = tipOf(i, t);
        R.line(0, 0, E[0], E[1], 4.4); R.line(0, 0, E[0], E[1], 2.8, 'iron'); R.line(E[0], E[1], q[0], q[1], 3); R.line(E[0], E[1], q[0], q[1], 1.6, 'steel');
        R.line(E[0], E[1], Bx(t), 0, 2.2); R.line(E[0], E[1], Bx(t), 0, 1, 'steel'); R.circle(E[0], E[1], R.lw(3.2), 'paper', 1); }
      R.rect(Bx(t), -1.2, 14, 2.4, 'iron', 1); R.circle(Bx(t), 0, R.lw(3.4), 'paper', 1); R.guide(B0[0] + 5, 1.9, B0[0] + 14, 1.9, -1); R.guide(B0[0] + 5, -1.9, B0[0] + 14, -1.9, 1);
      R.circle(0, 0, 1.6, 'steel', 1);
      R.text('A', -8, 3, { size: 12 }); R.text('B', Bx(t) + 2, 4, { size: 12 }); R.text('C', 6, 8.5, { size: 11 }); R.text('C', 6, -8.5, { size: 11 });
    });
    const drv = t => mod(t + PI / 2, TAU) < PI ? 0 : 1;
    m.touch('the driving pawl stays against its face', mm => { const t = mm.phase(), i = drv(t); return mod(tipAng(i, t) - beta(t) - f0 + p / 2, p) - p / 2; }, 1e-6);
    m.touch('the returning pawl never cuts into a tooth', mm => { const t = mm.phase(), i = 1 - drv(t), q = rotP(tipOf(i, t), -(beta(t) + f0)); return Math.min(0, sdist(q, wheel)); }, 0.06);
    m.rel('upper arm’s stroke: A turns clockwise with it', mm => armA(0, mm.phase()), mm => beta(mm.phase()), 1, 0.01, mm => drv(mm.phase()) === 0 && Math.abs(Math.cos(mm.phase())) > 0.05);
    m.rel('lower arm’s stroke: A turns clockwise with it', mm => armA(1, mm.phase()), mm => beta(mm.phase()), 1, 0.01, mm => drv(mm.phase()) === 1 && Math.abs(Math.cos(mm.phase())) > 0.05);
    m.touch('one tooth per stroke, two per double stroke', () => beta(TAU - PI / 2) - beta(-PI / 2) + 2 * p, 1e-6);
    m.setView(-20, -20, 48, 20);
  }
  function mutRack(m, o = {}) {
    const z = o.z ?? 14, nT = o.teeth ?? 5, mm = 1.4, r = mm * z / 2, p = TAU / z, pitch = PI * mm, A = [8, -4], xr = A[0] - r, tR = o.ret ?? 0.55;
    const ph0 = -p / 2 - PI;                               // turning clockwise, the toothed arc's first tooth reaches the rack (A's leftmost point)
    const e = ph => mod(ph - ph0, TAU);
    const y = ph => { const v = e(ph); if (v <= nT * p) return r * v; const u = (v - nT * p) / tR; return u >= 1 ? 0 : r * nT * p * (1 + Math.cos(PI * u)) / 2; };
    const full = MK.gearOutline(z, r, mm, false), out = [];
    for (let i = 0; i < full.length; i++) { const ti = Math.floor(i / 7), q = full[i]; if (ti < nT) out.push(q); else { const t = Math.atan2(q[1], q[0]), rr = r - 1.25 * mm; out.push([rr * Math.cos(t), rr * Math.sin(t)]); } }
    const rackPts = yy => { const pts = [], add = mm, ded = 1.25 * mm, hw = pitch * 0.25, tw = hw * 0.62, rw = hw * 1.22, x = xr;
      pts.push([x - 3.4, -30 + yy]); for (let j = -9; j <= 2; j++) { const c = A[1] + yy + j * pitch; if (c < -28 + yy || c > -1 + yy + 0.01 + 6) continue; for (const [dy, dx] of [[-rw, -ded], [-hw, 0], [-tw, add], [tw, add], [hw, 0], [rw, -ded]]) pts.push([x + dx, c + dy]); }
      pts.push([x - 3.4, 6 + yy]); return [[x - 3.4, -30 + yy], [x - ded, -30 + yy]].concat(pts.slice(1, -1)).concat([[x - ded, 6 + yy], [x - 3.4, 6 + yy]]); };
    m.baseSpeed = o.speed ?? 0.9;
    m.drawOver(R => { const ph = m.phase(), yy = y(ph), G = R.g;
      // the rod: rack below, plain rod above through the collar B and the spring C to the guide at the top
      R.rect(xr - 3.0, 6 + yy, 2.2, 30, 'steel', 1); R.rect(xr - 3.0, -40 + yy, 2.2, 10.5, 'steel', 1);
      R.poly(rackPts(yy), 'iron', 1.1);
      const yc = 8 + yy, yt = 34; R.rect(xr - 5.4, yc, 7, 1.8, 'iron', 1); // the collar B, on which the spring bears
      const coils = 9, sp = []; for (let i = 0; i <= coils * 2; i++) sp.push([xr - 1.9 + (i % 2 ? 2.8 : -2.8) * (i > 0 && i < coils * 2 ? 1 : 0), yc + 1.8 + (yt - yc - 1.8) * i / (coils * 2)]); R.polyline(sp, 'ink', 1.3);
      R.rect(xr - 7, yt, 10.2, 2, 'iron', 1); R.hatchRect(xr - 7, yt, 10.2, 2, 1.2); R.rect(xr - 7, -44, 10.2, 2, 'iron', 1); R.hatchRect(xr - 7, -44, 10.2, 2, 1.2);
      G.save(); G.translate(A[0], A[1]); G.rotate(-ph); R.gearBody(out, r, mm, 'brass', 'solid', 1.4); G.restore();
      R.text('A', A[0] + 4, A[1] - 4, { size: 12 }); R.text('B', xr - 8, yc + 1, { size: 12 }); R.text('C', xr + 4, (yc + yt) / 2, { size: 12 });
    });
    const eng = ph => { const v = e(ph); return v > 0.01 && v < nT * p - 0.01; };
    m.rel('while the teeth pass, the rack rises with A’s pitch circle', mm => -mm.phase(), mm => y(mm.phase()), -r, 0.01, mm => eng(mm.phase()));
    m.touch('the spring returns the rack to its start before the first tooth comes round', () => y(ph0 - 0.02) + Math.abs(y(ph0 + 1e-6)), 1e-4);
    m.touch('the rack never rises above its stroke nor sinks below its start', mm => { const v = y(mm.phase()); return v < -1e-9 ? v : v > r * nT * p + 1e-9 ? 1 : 0; }, 1e-6);
    m.setView(-30, -46, 30, 40);
  }
  function stopWheel(m, o = {}) {
    const Ac = [0, 0], e = o.ecc ?? 4, Bc = [e, 0], rs = 12, w = 1.5, rc = 6, rl = 12.5, RB = 17.5, RBi = 4;
    const lug = [[rc - 0.5, 0], [rl, 0]].concat(arcPts(0, 0, rl, -0.02, -0.16, 4), [[rc + 1, -0.75], [rc - 0.3, -0.9]]); // the radial face leads (A turns clockwise)
    const cam = arcPts(0, 0, rc, 0, -TAU + 0.01, 60);
    const stops = b => [0, PI].map(k => { const a = b + k, c = [Bc[0] + rs * Math.cos(a), Bc[1] + rs * Math.sin(a)]; return xf([[-w, -w], [w, -w], [w, w], [-w, w]], c, a); });
    const hit = (b, al) => { const L = xf(lug, Ac, al), Cm = xf(cam, Ac, al); return stops(b).some(sq => sq.some(q => K.pointIn(L, q[0], q[1]) || K.pointIn(Cm, q[0], q[1])) || L.some(q => K.pointIn(sq, q[0], q[1]))); };
    const tab = tabulate(TAU, 2400, { b: PI }, (st, ph) => { const al = -ph + 0.4; let b = st.b; if (hit(b, al)) b -= bis(x => !hit(b - x, al), 0, 1); return { b }; }, st => [st.b], 2);
    const drift = tab[tab.length - 1][0] - tab[0][0], beta = ph => lookup(tab, TAU, ph, 0, drift);
    m.baseSpeed = o.speed ?? 0.8;
    m.drawOver(R => { const ph = m.phase(), b = beta(ph), al = -ph + 0.4, G = R.g;
      G.save(); G.translate(Bc[0], Bc[1]); G.rotate(b); R.circle(0, 0, RB, 'wood', 1.2); R.circle(0, 0, RB - 3, null, 0.7); G.restore();
      const sq = stops(b); R.poly(sq[0], 'iron', 1); R.poly(sq[1], 'iron', 1); R.hatchPoly(sq[0], 0.9); R.hatchPoly(sq[1], 0.9);
      G.save(); G.rotate(al); R.poly(lug, 'iron', 1.1); R.circle(0, 0, rc, 'iron', 1.1); G.restore();
      R.circle(Ac[0], Ac[1], 2.4, 'steel', 1); R.circle(Ac[0], Ac[1], 1, 'paper', 1);
      const lab = (k, s2) => { const a = b + k, c = [Bc[0] + (rs + 3.2) * Math.cos(a), Bc[1] + (rs + 3.2) * Math.sin(a)]; R.text(s2, c[0], c[1], { size: 11 }); };
      lab(0, 'C'); lab(PI, 'D'); R.text('A', -2.5, 3.5, { size: 11 }); R.text('B', Bc[0] + 9, Bc[1] + 12.5, { size: 12 });
    });
    m.touch('B turns half a turn for each turn of A', () => drift + PI, 1e-6);
    m.touch('B only turns clockwise, with A', mm => Math.max(0, beta(mm.phase()) - beta(mm.phase() - 0.01)), 1e-9);
    m.touch('the lug never cuts into a stop', mm => { const ph = mm.phase(); return hit(beta(ph) + 0.002, -ph + 0.4) && hit(beta(ph) - 0.002, -ph + 0.4) ? 1 : 0; }, 0.5);
    let moving = 0; for (let i = 1; i < tab.length; i++) if (Math.abs(tab[i][0] - tab[i - 1][0]) > 1e-9) moving++;
    m.touch('B rests for part of every turn', () => moving < tab.length * 0.8 && moving > tab.length * 0.2 ? 0 : 1, 0.5);
    m.setView(-22, -21, 26, 21);
  }
  function hookedPawls(m, o = {}) {
    const Pv = [0, 30], e = 7, Lam = o.swing ?? 0.24, xs = 3.2, dt = 1.4, Ls = [20.5, 20.5];
    const X = [xs - 0.5, -(xs - 0.5)];                         // pawl 0 hangs from the left and hooks the right-hand teeth, pawl 1 the reverse
    const att = (i, l) => xf([[i ? e : -e, 0]], [0, 0], l).map(q => [Pv[0] + q[0], Pv[1] + q[1]])[0];
    const hookY = (i, l, x = X[i]) => { const P = att(i, l); return P[1] - Math.sqrt(Ls[i] ** 2 - (x - P[0]) ** 2); };
    const lev = t => Lam * Math.sin(t);
    // pawl 0 lifts while the lever's left side rises (l falling, t in (PI/2, 3PI/2)); pawl 1 while l rises
    const D0 = hookY(0, -Lam) - hookY(0, Lam), D1 = hookY(1, Lam) - hookY(1, -Lam), pitch = D0 + D1;
    const y = t => { const u = t + PI / 2, k = Math.floor(u / TAU), f = u - k * TAU, l = lev(t);
      return k * pitch + (f < PI ? hookY(1, l) - hookY(1, -Lam) : D1 + hookY(0, l) - hookY(0, Lam)); };
    // each side's teeth: a level underside where the hook takes hold at the start of its stroke (bar frame), sloping back above
    const base = [hookY(0, Lam) - y(PI / 2), hookY(1, -Lam) - y(-PI / 2)];
    const prot = (i, yb) => { const f = mod(yb - base[i], pitch) / pitch; return dt * (1 - f); }; // how far the tooth stands into the slot
    const edgeX = (i, yb) => (i ? -1 : 1) * (xs - prot(i, yb));
    const hookAt = (i, t) => { const l = lev(t), u = mod(t + PI / 2, TAU), drives = (i === 1) === (u < PI);
      if (drives) return [X[i], hookY(i, l)];
      let yy = hookY(i, l); for (let k = 0; k < 6; k++) { const x = edgeX(i, yy - y(t)) - (i ? -0.5 : 0.5) * 0 + (i ? 0.5 : -0.5) * 0; yy = hookY(i, l, (i ? 1 : -1) * Math.min(Math.abs(x), Math.abs(X[i])) * (i ? -1 : 1) * (i ? -1 : 1)); }
      return [(i ? 1 : -1) * 0 + (i ? -Math.min(Math.abs(edgeX(i, yy - y(t))), Math.abs(X[i])) : Math.min(Math.abs(edgeX(i, yy - y(t))), Math.abs(X[i]))), yy]; };
    m.baseSpeed = o.speed ?? 1.1;
    m.drawOver(R => { const t = m.phase(), l = lev(t), yb = y(t), G = R.g;
      // the bar A with its slot, and the teeth on both inner edges, scrolled to the bar's height
      const top = 42, bot = -34; R.rect(-7, bot, 14, top - bot, "iron", 1.1);
      G.save(); G.beginPath(); G.rect(-7, bot, 14, top - bot); G.clip();
      R.rect(-xs, bot - 2, 2 * xs, top - bot + 4, 'paper', 1);
      for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1; for (let k = -12; k <= 12; k++) { const y0 = yb + base[i] + k * pitch; if (y0 < bot - pitch || y0 > top + pitch) continue;
        R.poly([[sg * xs, y0], [sg * (xs - dt), y0], [sg * xs, y0 + pitch]], 'iron', 0.9); } }
      G.restore(); R.rect(-7, bot, 14, top - bot, null, 1.1);
      R.guide(-7.6, -20, -7.6, -6, -1); R.guide(7.6, -20, 7.6, -6, 1);
      // the pawls, crossing
      for (let i = 0; i < 2; i++) { const P = att(i, l), q = hookAt(i, t), sg = i ? -1 : 1; R.line(P[0], P[1], q[0], q[1], 2.6); R.line(P[0], P[1], q[0], q[1], 1.3, 'steel'); R.line(q[0], q[1], q[0] + sg * 1.1, q[1] + 0.9, 2.2); R.circle(P[0], P[1], R.lw(3), 'paper', 1); }
      // the lever with its weights
      const Lf = xf([[-17, 0]], [0, 0], l)[0], Rt = xf([[17, 0]], [0, 0], l)[0]; R.line(Pv[0] + Lf[0], Pv[1] + Lf[1], Pv[0] + Rt[0], Pv[1] + Rt[1], 3.4); R.line(Pv[0] + Lf[0], Pv[1] + Lf[1], Pv[0] + Rt[0], Pv[1] + Rt[1], 2, 'iron');
      R.circle(Pv[0] + Lf[0], Pv[1] + Lf[1], 2.8, 'iron', 1.1); R.circle(Pv[0] + Rt[0], Pv[1] + Rt[1], 2.8, 'iron', 1.1); R.pinAt(Pv[0], Pv[1]);
      R.text('A', 10, -26, { size: 12 }); R.text('C', 12, 36, { size: 12 });
    });
    const drv = t => mod(t + PI / 2, TAU) < PI ? 1 : 0;
    m.touch('the lifting hook keeps its place under a tooth', mm => { const t = mm.phase(), i = drv(t); return mod(hookY(i, lev(t)) - y(t) - base[i] + pitch / 2, pitch) - pitch / 2; }, 1e-6);
    m.touch('the bar never goes down', mm => Math.min(0, y(mm.phase()) - y(mm.phase() - 0.01)), 1e-9);
    m.rel('each stroke lifts the bar by the hook’s rise', mm => hookY(drv(mm.phase()), lev(mm.phase())), mm => y(mm.phase()), 1, 0.01, mm => Math.abs(Math.cos(mm.phase())) > 0.05);
    m.measure('Rise per double stroke', () => pitch.toFixed(2));
    m.setView(-26, -36, 26, 40);
  }
  function treadles(m, o = {}) {
    const z = o.z ?? 28, p = TAU / z, RA = 12, h = 1.6, r0 = RA - h, Ac = [-8, 8], La = 15, F = [-30, -22], Cp = [26, 6], rC = 2.4;
    const a0 = [deg(15), deg(-35)], E0 = a0.map(a => [Ac[0] + La * Math.cos(a), Ac[1] + La * Math.sin(a)]), dQ = E0.map(e => e[0] - F[0]), Lr = E0.map(e => e[1] - F[1]);
    const setQ1 = d => { dQ[1] = d; Lr[1] = Math.hypot(E0[1][0] - F[0] - d, E0[1][1] - F[1]); };
    const rOf = u => r0 + h * mod(u, p) / p; let T = 0.1, Lp1 = 5;
    const tau = (i, t) => (i ? 1 : -1) * T * Math.sin(t);           // treadle 0 goes down while t runs from -PI/2 to PI/2
    const Q = (i, t) => [F[0] + dQ[i] * Math.cos(tau(i, t)), F[1] + dQ[i] * Math.sin(tau(i, t))];
    const armEnd = (i, t) => cc(Ac, La, Q(i, t), Lr[i], 1), armA = (i, t) => { const e = armEnd(i, t); return Math.atan2(e[1] - Ac[1], e[0] - Ac[0]); };
    const fitT = () => { let lo = 0.01, hi = 0.4; for (let i = 0; i < 50; i++) { T = (lo + hi) / 2; if (armA(0, -PI / 2) - armA(0, PI / 2) > p) hi = T; else lo = T; } T = (lo + hi) / 2; };
    // the lower rod's place on its treadle is chosen so that its arm's stroke is one tooth too
    { let lo = dQ[1] - 12, hi = dQ[1] + 12; const D1 = d => { setQ1(d); fitT(); return armA(1, PI / 2) - armA(1, 3 * PI / 2); }; const sg = Math.sign(D1(hi) - D1(lo));
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if ((D1(mid) - p) * sg > 0) hi = mid; else lo = mid; } setQ1((lo + hi) / 2); fitT(); }
    const Lp = i => i ? Lp1 : 5, rel = q => [q[0] - Ac[0], q[1] - Ac[1]];
    const tipAng = (i, t) => { const q = rel(cc(rel(armEnd(i, t)), Lp(i), [0, 0], r0 + 0.05, -1)); return Math.atan2(q[1], q[0]); };
    const tipAt = (i, t) => { const e = rel(armEnd(i, t)), q = cc(e, Lp(i), [0, 0], r0 + 0.05, -1); return Math.atan2(q[1], q[0]); };
    { const off = L => { Lp1 = L; return mod(tipAt(1, PI / 2) - tipAt(0, PI / 2) + p / 2, p) - p / 2; }; let lo = 3, hi = 3; // find a true zero (not the wrap of the modulus)
      for (let i = 0; i < 400; i++) { const a = 3 + i * 0.0125, b = a + 0.0125, fa = off(a), fb = off(b); if (fa * fb <= 0 && Math.abs(fa) < p / 4 && Math.abs(fb) < p / 4) { lo = a; hi = b; break; } }
      const sg = Math.sign(off(hi) - off(lo)) || 1; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (off(mid) * sg > 0) hi = mid; else lo = mid; } Lp1 = (lo + hi) / 2; }
    const beta = alternating({ ang: armA }), f0 = tipAt(0, -PI / 2);
    const wheel = []; for (let i = 0; i < z; i++) for (let j = 0; j <= 6; j++) { const u = i * p + j / 6 * (p - 0.002); wheel.push([rOf(u) * Math.cos(u), rOf(u) * Math.sin(u)]); }
    const tipOf = (i, t) => { const b = beta(t) + f0, E = rel(armEnd(i, t)), L = Lp(i), aOf = r => { const q = cc(E, L, [0, 0], r, -1); return Math.atan2(q[1] - E[1], q[0] - E[0]); };
      const aIn = aOf(r0 + 0.02), aOut = aOf(RA + 0.6), at = x => { const a = aIn + (aOut - aIn) * x; return [E[0] + L * Math.cos(a), E[1] + L * Math.sin(a)]; };
      const q = at(bis(x => { const c = at(x); return Math.hypot(c[0], c[1]) >= rOf(Math.atan2(c[1], c[0]) - b) - 1e-4; }, 0, 1, 30)); return [q[0] + Ac[0], q[1] + Ac[1]]; };
    m.baseSpeed = o.speed ?? 1.1;
    m.drawOver(R => { const t = m.phase(), b = beta(t) + f0, G = R.g;
      // the stand for C, the floor, the treadles' fulcrum
      R.rect(Cp[0] - 4.5, -30, 1.6, 36, 'wood', 1); R.rect(Cp[0] + 3, -30, 1.6, 36, 'wood', 1); R.ground(-40, -30, 40, -30); R.poly([[F[0] - 4, -30], [F[0] + 4, -30], [F[0] + 1.5, F[1]], [F[0] - 1.5, F[1]]], 'iron', 1);
      for (let i = 1; i >= 0; i--) { const e = [F[0] + 62 * Math.cos(tau(i, t)), F[1] + 62 * Math.sin(tau(i, t))]; R.line(F[0], F[1], e[0], e[1], 3.4); R.line(F[0], F[1], e[0], e[1], 2, 'wood'); }
      // the strap: up from each treadle (one behind the other) over C
      const yS = i => F[1] + (Cp[0] - F[0]) * Math.tan(tau(i, t)); R.rect(Cp[0] - rC - 0.5, yS(1), 1, Cp[1] - yS(1), 'band', 0.8); R.rect(Cp[0] + rC - 0.5, yS(0), 1, Cp[1] - yS(0), 'band', 0.8);
      K.pulleyAt(R, Cp[0], Cp[1], rC, (yS(0) - yS(0)) - tau(0, t) * 40 / rC, 'iron', 0); R.rect(Cp[0] - 3.2, Cp[1] - 0.6, 6.4, 1.2, 'steel', 0.8);
      G.save(); G.translate(Ac[0], Ac[1]); G.rotate(b); R.poly(wheel, 'brass', 1.1); R.circle(0, 0, 3, 'brass', 1); G.restore(); R.circle(Ac[0], Ac[1], 1.4, 'steel', 1);
      for (let i = 0; i < 2; i++) { const E = armEnd(i, t), q = tipOf(i, t), Qi = Q(i, t);
        R.line(Ac[0], Ac[1], E[0], E[1], 4.2); R.line(Ac[0], Ac[1], E[0], E[1], 2.6, 'iron'); R.line(E[0], E[1], q[0], q[1], 3); R.line(E[0], E[1], q[0], q[1], 1.6, 'steel');
        R.line(E[0], E[1], Qi[0], Qi[1], 2.4); R.line(E[0], E[1], Qi[0], Qi[1], 1.2, 'steel'); R.circle(E[0], E[1], R.lw(3), 'paper', 1); R.circle(Qi[0], Qi[1], R.lw(3), 'paper', 1); }
      R.pinAt(F[0], F[1]); R.text('A', Ac[0] - 6, Ac[1] + 1, { size: 12 }); R.text('B', Ac[0] + 8, Ac[1] - 2.5, { size: 11 }); R.text('C', Cp[0], Cp[1] + 6, { size: 12 }); R.text('D', 36, -17, { size: 12 });
    });
    const drv = t => mod(t + PI / 2, TAU) < PI ? 0 : 1;
    m.touch('the driving pawl stays against its face', mm => { const t = mm.phase(), i = drv(t); return mod(tipAt(i, t) - beta(t) - f0 + p / 2, p) - p / 2; }, 1e-6);
    m.rel('the treadle trodden down drives A clockwise through its arm', mm => armA(drv(mm.phase()), mm.phase()), mm => beta(mm.phase()), 1, 0.01, mm => Math.abs(Math.cos(mm.phase())) > 0.05);
    m.touch('one tooth per stroke, two per double stroke', () => beta(TAU - PI / 2) - beta(-PI / 2) + 2 * p, 1e-6);
    m.touch('the rods keep their length', mm => { const t = mm.phase(); return Math.hypot(armEnd(1, t)[0] - Q(1, t)[0], armEnd(1, t)[1] - Q(1, t)[1]) - Lr[1]; }, 1e-6);
    m.setView(-42, -32, 42, 24);
  }
  function opposedArcs(m, o = {}) {
    const B = [0, 24], Ra = 22.6, Psi = o.swing ?? 0.2, k = o.k ?? 5, pd = 4 * Ra * Psi / k, ht = 1.4, RD = Math.round(TAU * 22 / pd) * pd / TAU; // a whole number of teeth round D
    const psi = t => Psi * Math.sin(t);
    const s = t => { const u = t + PI / 2, kk = Math.floor(u / PI), f = u - kk * PI; return Ra * Psi * (2 * kk + 1 - Math.cos(f)); }; // D's near side: Ra x (all the rocking)
    const xa = t => Ra * psi(t);                    // the front arc's teeth, at the bottom, move this far to the right
    const rel = (t, back) => back ? mod(-xa(t) - s(t) + 3 * Ra * Psi, pd) : mod(xa(t) - s(t) + Ra * Psi, pd); // 0 when its teeth sit in D's spaces
    const drivesFront = t => Math.cos(t) > 0;
    const lift = (t, back) => { const r = rel(t, back) / pd; return (back ? !drivesFront(t) : drivesFront(t)) ? 0 : ht * (back ? r : 1 - r); }; // riding up the backs of D's teeth
    m.baseSpeed = o.speed ?? 1;
    // an arc hanging from B, its teeth (roots at Ra, points at Ra + ht) along its lower edge; dir: which way their upright faces look
    const arcTeeth = (dir) => { const a0 = -PI / 2 - 0.42, n = Math.floor(0.84 * Ra / pd), pts = [[0, 2.5]];
      for (let i = 0; i <= n; i++) { const a = a0 + i * pd / Ra; pts.push([Ra * Math.cos(a), Ra * Math.sin(a)]); if (i < n) { const ta = dir > 0 ? a + pd / Ra - 0.003 : a + 0.003; pts.push([(Ra + ht) * Math.cos(ta), (Ra + ht) * Math.sin(ta)]); } }
      pts.push([0, -2.5].map((v, j) => j ? 2.5 : 0)); return pts; };
    const front = arcTeeth(1), back = arcTeeth(-1);
    m.drawOver(R => { const t = m.phase(), G = R.g, ps = psi(t), sv = s(t);
      // the back arc, dotted, and its lift
      G.save(); G.setLineDash([R.lw(3), R.lw(2)]); G.translate(B[0], B[1] + lift(t, true)); G.rotate(ps); R.polyline(back.concat([back[0]]), 'ink', 0.9); G.restore();
      // D edge on: its rim and the teeth along its near half, each at its angle round the shaft
      R.rect(-1.6, -30, 3.2, 28, 'steel', 1); R.rect(-RD, -4.5, 2 * RD, 4.5, 'iron', 1.1);
      G.save(); G.beginPath(); G.rect(-RD, -0.01, 2 * RD, ht + 0.2); G.clip(); const n = Math.round(TAU * RD / pd), dp = TAU / n;
      const offD = -0.42 * Ra - Ra * Psi; for (let i = 0; i < n; i++) { const ph = i * dp + (sv + offD) / RD; const c = Math.cos(ph); if (c <= 0.02) continue; const x0 = RD * Math.sin(ph), x1 = RD * Math.sin(ph + dp);
        R.poly([[x0, 0], [x0, ht], [x1, 0]], 'iron', 0.8); } G.restore();
      R.text('D', -RD - 3, -2, { size: 12 });
      // the front arc C on the rock-shaft B, and the arm and rod A that rock it
      G.save(); G.translate(B[0], B[1] + lift(t, false)); G.rotate(ps); R.poly(front, 'wood', 1.1); R.poly([[-2.5, 0], [2.5, 0], [1.6, 9], [-1.6, 9]], 'iron', 1); G.restore();
      const Ae = [B[0] + 9 * Math.cos(PI / 2 + ps), B[1] + 9 * Math.sin(PI / 2 + ps)]; R.line(Ae[0], Ae[1], Ae[0] + 26, Ae[1] + 3, 2.4); R.line(Ae[0], Ae[1], Ae[0] + 26, Ae[1] + 3, 1.2, "steel");
      R.circle(B[0], B[1], 2.2, 'steel', 1.1); R.circle(Ae[0], Ae[1], R.lw(3), 'paper', 1);
      R.text("A", Ae[0] + 23, Ae[1] + 6.5, { size: 12 }); R.text('B', B[0] + 4.5, B[1] + 1, { size: 12 }); R.text('C', 9, 10, { size: 12 });
      R.text(drivesFront(t) ? 'the front arc drives' : 'the arc behind drives', 0, -36, { size: 10.5 });
    });
    m.touch('D’s near side only ever moves to the right', mm => Math.min(0, s(mm.phase()) - s(mm.phase() - 0.01)), 1e-9);
    m.rel('front arc driving: D’s teeth keep pace with it', mm => xa(mm.phase()), mm => s(mm.phase()), 1, 0.01, mm => Math.cos(mm.phase()) > 0.05);
    m.rel('back arc driving: D’s near side moves against its swing (its far side with it)', mm => xa(mm.phase()), mm => s(mm.phase()), -1, 0.01, mm => Math.cos(mm.phase()) < -0.05);
    m.touch('the driving arc’s teeth sit in D’s spaces', mm => { const t = mm.phase(), r = rel(t, !drivesFront(t)); return Math.min(r, pd - r); }, 1e-6);
    m.setView(-30, -38, 40, 36);
  }
  function ropeCatch(m, o = {}) {
    const RW = 16, Pc = [-8.66, 5], H = [-3.15, 4.5], Be = [-17.4, -2.2], rB = 0.9, ys = 9.5, rLug = 6.1, hA = Math.atan2(H[1], H[0]);
    const endB = (w, k) => { const pw = rotP(Pc, w), v = rotP([Be[0] - Pc[0], Be[1] - Pc[1]], w + k); return [pw[0] + v[0], pw[1] + v[1]]; };
    const hookP = (w, k) => { const pw = rotP(Pc, w), v = rotP([H[0] - Pc[0], H[1] - Pc[1]], w + k); return [pw[0] + v[0], pw[1] + v[1]]; };
    // the catch turns (anticlockwise on its joint) just enough to keep its end below the stop's underside
    const kap = w => { const ok = k => endB(w, k)[1] <= ys - rB; return ok(0) ? 0 : bis(ok, 0, 1.2, 40); };
    // driven: the wheel stands where the hook lies on the lug's (radial) face; released where the hook stands clear of the lug
    const phE = 0.5, face = ph => -ph + phE + hA, hAng = w2 => { const q = hookP(w2, kap(w2)); return Math.atan2(q[1], q[0]); };
    const wDrive = ph => { const fa = face(ph); return bis(w2 => wrap(hAng(w2) - fa) >= 0, -2.5, 0, 40); };
    let phR; { let lo = phE, hi = phE + 2; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2, w2 = wDrive(mid); if (Math.hypot(...hookP(w2, kap(w2))) > rLug) hi = mid; else lo = mid; } phR = (lo + hi) / 2; }
    const wR = wDrive(phR), tF = o.fall ?? 0.9, Af = -wR / (tF * tF);
    const w = ph => { const f = mod(ph, TAU); if (f < phE) return 0; if (f < phR) return wDrive(f); return Math.min(0, wR + Af * (f - phR) ** 2); };
    const camA = ph => face(ph) + 0.04;
    m.baseSpeed = o.speed ?? 0.8;
    m.drawUnder(R => { R.poly([[-3, 2], [3, 2], [13, -24], [8, -24], [0, -6], [-8, -24], [-13, -24]], 'wood', 1.1); R.rect(-24, -24, 4, 40, 'wood', 1.1); R.rect(-24, 16, 44, 3, 'wood', 1.1); R.ground(-30, -24, 26, -24);
      R.rect(-20, ys, 6, 3, 'iron', 1); R.hatchRect(-20, ys, 6, 3, 1.1); }); // the fixed stop, on the post
    m.drawOver(R => { const ph = m.phase(), ww = w(ph), k = kap(ww), G = R.g;
      // the rope, drawn in at the bottom of the wheel and led away to the pump
      G.save(); G.setLineDash([R.lw(5), R.lw(2)]); G.lineDashOffset = -ww * RW; R.line(0, -RW - 0.4, 34, -RW - 0.4, 2.2, 'band'); G.restore(); R.text('to the pump', 26, -RW - 3.5, { size: 9 });
      G.save(); G.rotate(ww); R.circle(0, 0, RW, 'iron', 1.2); R.circle(0, 0, RW - 2.4, 'paper', 1); for (let i = 0; i < 4; i++) { G.save(); G.rotate(i * PI / 2 + PI / 4); R.rect(2.5, -1, RW - 4.6, 2, 'iron', 1); G.restore(); } G.restore();
      // the cam C on the shaft
      G.save(); G.rotate(camA(ph)); R.poly([[0, -2.6], [rLug, -0.2], [rLug, 0.6], [0, 2.6]].map(q => rotP(q, -0.25)), 'steel', 1.1); G.restore(); R.circle(0, 0, 2.8, 'steel', 1.1); R.circle(0, 0, 1.2, 'paper', 1);
      // the catch B on its joint
      const pw = rotP(Pc, ww), hp = hookP(ww, k), bp = endB(ww, k); R.polyline([bp, pw, hp], 'ink', 3.6); R.polyline([bp, pw, hp], 'iron', 2.2);
      const hd = rotP([0.9, 1.2], ww + k); R.line(hp[0], hp[1], hp[0] + hd[0], hp[1] + hd[1], 2.6); R.circle(bp[0], bp[1], rB, 'iron', 1); R.circle(pw[0], pw[1], R.lw(3.4), 'paper', 1);
      R.text('A', 11, 11, { size: 12 }); R.text('B', bp[0] - 2.2, bp[1] - 1.6, { size: 11 }); R.text('C', 2, -5, { size: 11 });
    });
    const drv = ph => { const f = mod(ph, TAU); return f > phE + 0.01 && f < phR - 0.01; };
    m.rel('hooked, the wheel goes round with the shaft (clockwise)', mm => -mm.phase(), mm => w(mm.phase()), 1, 0.12, mm => drv(mm.phase()));
    m.touch('hooked, the hook bears on the cam’s face', mm => { const ph = mm.phase(); if (!drv(ph)) return 0; const hp = hookP(w(ph), kap(w(ph))); return wrap(Math.atan2(hp[1], hp[0]) - face(ph)); }, 0.002);
    m.touch('the catch’s end never rises into the stop', mm => Math.max(0, endB(w(mm.phase()), kap(w(mm.phase())))[1] - (ys - rB)), 1e-6);
    m.touch('the wheel is back at rest before the cam comes round', () => w(TAU + phE - 0.01), 1e-9);
    m.measure('Rope drawn in each turn', () => (-wR * RW).toFixed(1));
    m.setView(-30, -26, 36, 21);
  }
  S[71] = m => guardRim(m, { n: m.params.n, rs: m.params.rs, d: m.params.d, RA: 13, RC: 14, inside: true, La: [10, 14], labels: ['C', 'A', 'B'], view: [-26, -18, 28, 18] });
  S[71].params = [
    { key: 'n', label: 'Studs on the wheel C', min: 10, max: 13, step: 1, value: 10, unit: '' },
    { key: 'rs', label: 'Radius of the circle of studs', min: 8, max: 10.5, step: 0.5, value: 10.5, unit: 'mm' },
    { key: 'd', label: 'Between the centres', min: 22, max: 28, step: 0.5, value: 23, unit: 'mm' }
  ];
})();
