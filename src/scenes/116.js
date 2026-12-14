/* No. 116. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pinion teeth, module, ratchet teeth, ratchet teeth passed per stroke. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, deg } = K;
  const MK = window.MechKit;
  /* ---------- small shared helpers ---------- */
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const outlines = new Map();
  const gearPts = (z, r, mm, internal) => { const k = z + ':' + r + ':' + mm + ':' + !!internal; if (!outlines.has(k)) outlines.set(k, MK.gearOutline(z, r, mm, internal)); return outlines.get(k); };
  function gearAt(R, z, mm, x, y, a, fill = 'brass', web) { const r = mm * z / 2, g = R.g; g.save(); g.translate(x, y); g.rotate(a); R.gearBody(gearPts(z, r, mm), r, mm, fill, web ?? (r > 9 ? 'holes' : 'solid'), Math.max(1.2, r * 0.12)); g.restore(); }
  // distance from point p to a polyline (closed or open)
  function distPoly(p, pts, closed = true) {
    let best = 1e9; const n = pts.length, cnt = closed ? n : n - 1;
    for (let i = 0; i < cnt; i++) { const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-12;
      const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1), qx = a[0] + t * dx - p[0], qy = a[1] + t * dy - p[1]; best = Math.min(best, Math.hypot(qx, qy)); }
    return best;
  }
  // a groove of half-width w swept along a path (round joins = exactly the region a pin of radius w can reach)
  function groove(R, pts, w, closed, fill = 'paper', dashed) {
    const g = R.g; g.save(); R.path(pts, closed); g.lineJoin = 'round'; g.lineCap = 'round';
    if (dashed) g.setLineDash([R.lw(5), R.lw(3)]);
    g.strokeStyle = R.colors.ink; g.lineWidth = 2 * w + R.lw(2.2); g.stroke();
    g.setLineDash([]); g.strokeStyle = R.col(fill); g.lineWidth = 2 * w; g.stroke(); g.restore();
  }
  // a raised rib of half-width w along a path
  function rib(R, pts, w, fill = 'steel', closed = false) { groove(R, pts, w, closed, fill); }
  /* ---------- grooved drums: uniform travel with short rounded reversals ---------- */
  // triangle wave of period 1 in u, between -A and A, with parabolic reversals of half-width e (in u); value and slope
  const triR = (u, A, e) => { u = mod(u, 1); let v = u < 0.5 ? u : u - 1, sg = -1; // trough at u = 0
    if (u >= 0.25 && u < 0.75) { v = u - 0.5; sg = 1; } // peak at u = 0.5
    if (Math.abs(v) < e) return [sg * (A * (1 - 2 * e) - (2 * A / e) * v * v), sg * (-(4 * A / e) * v)];
    return [sg * (A - 4 * A * Math.abs(v)), sg * (-4 * A * Math.sign(v))]; };
  /* ---------- racks and oblong frames ---------- */
  // a straight rack from X0 to X1 with its pitch line at y, teeth pointing `dir` (+1 up, -1 down), tooth centres at gap + p/2 + k p,
  // the same tooth form as mech.js uses for its gears, and a back of thickness th
  function rackAt(R, X0, X1, y, dir, gap, mm, th, fill = 'iron') {
    const p = PI * mm, add = mm, ded = 1.25 * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, pts = [[X0, y - dir * th], [X0, y - dir * ded]];
    const k0 = Math.ceil((X0 - gap - p / 2 + rw) / p), k1 = Math.floor((X1 - gap - p / 2 - rw) / p);
    for (let k = k0; k <= k1; k++) { const c = gap + p / 2 + k * p; pts.push([c - rw, y - dir * ded], [c - hw, y], [c - tw, y + dir * add], [c + tw, y + dir * add], [c + hw, y], [c + rw, y - dir * ded]); }
    pts.push([X1, y - dir * ded], [X1, y - dir * th]); R.poly(pts, fill, 1.1);
  }
  // an oblong ring (flat top and bottom, round ends) with a rod at each end: inner half-length a, inner half-height b, wall t
  function oblongFrame(R, a, b, t, rod, fill = 'steel') {
    const g = R.g; g.beginPath();
    g.moveTo(-a, b + t); g.lineTo(a, b + t); g.arc(a, 0, b + t, PI / 2, -PI / 2, true); g.lineTo(-a, -b - t); g.arc(-a, 0, b + t, -PI / 2, PI / 2, true); g.closePath();
    g.moveTo(-a, b); g.arc(-a, 0, b, PI / 2, 3 * PI / 2); g.lineTo(a, -b); g.arc(a, 0, b, -PI / 2, PI / 2); g.closePath();
    R.fillStroke(fill, 1.2);
    if (rod) { R.rect(a + b + t - 0.5, -1.8, rod, 3.6, fill, 1.1); R.rect(-a - b - t + 0.5, -1.8, -rod, 3.6, fill, 1.1); }
  }
  /* ================= 116: two racks and two ratchet pinions as a substitute for the crank ================= */
  // The frame carries two racks in different planes; a separate pinion, loose on the shaft, gears with each. Outside each pinion a
  // ratchet wheel is fast on the shaft, and a pawl on the pinion engages it; the two ratchets are set opposite ways. Whichever way the
  // frame moves, one pinion turns forwards and drives the shaft through its pawl, while the other runs back loose. Since the racks are
  // in different planes they are drawn here as two sections one above the other (upper rack | lower rack), on the same shaft.
  // The stroke is a whole number of ratchet teeth of relative turning, so each pawl drops onto a tooth face just as its stroke begins.
  const rackRatchet = (o = {}) => m => {
    const Pm = m.params, z = Pm.z ?? o.z ?? 24, mm = Pm.module ?? o.module ?? 1, r = mm * z / 2, p = PI * mm, zr = Pm.zr ?? o.zr ?? 10, Rr = o.Rr ?? 6.4, hr = o.hr ?? 1.5, kT = Pm.teeth ?? o.teeth ?? 6, e = 0.06, T = o.T ?? 5;
    const step = TAU / zr, Ap = kT * step * r / 4, A = Ap / (1 - 2 * e);
    m.baseSpeed = 1;
    const X = t => triR(t / T, A, e)[0];
    const Sh = t => { const u = t / T, h = Math.floor(2 * u), xs = mod(h, 2) === 0 ? -Ap : Ap; return (h * 2 * Ap + Math.abs(X(t) - xs)) / r; };
    const saw = tt => Rr - hr * mod(tt, step) / step; // ratchet radius at its own angle tt; faces at multiples of step
    const ratchet = []; for (let k = 0; k < zr; k++) { ratchet.push([Rr * Math.cos(k * step), Rr * Math.sin(k * step)]); for (let j = 1; j <= 8; j++) { const a = k * step + j / 8 * step * 0.985, rr = saw(a); ratchet.push([rr * Math.cos(a), rr * Math.sin(a)]); } }
    // the pawl, in the pinion's frame: pivot Pv, tip at angle gam on the root circle when driving
    const gam = 0.35, Pv = [(Rr + 2.6) * Math.cos(gam - 0.95), (Rr + 2.6) * Math.sin(gam - 0.95)], tip0 = [(Rr - hr) * Math.cos(gam), (Rr - hr) * Math.sin(gam)], Lp = Math.hypot(tip0[0] - Pv[0], tip0[1] - Pv[1]);
    const side = (() => { for (const sd of [1, -1]) { const q = K.cc(Pv, Lp, [0, 0], Rr - hr, sd); if (Math.hypot(q[0] - tip0[0], q[1] - tip0[1]) < 1e-6) return sd; } return 1; })();
    const tipAt = rho => { let rr = Rr - hr, q = tip0; for (let i = 0; i < 8; i++) { q = K.cc(Pv, Lp, [0, 0], rr, side); rr = saw(Math.atan2(q[1], q[0]) + rho); } return q; };
    const del = 0.03 * step;
    // pinion angles: upper P = cT - x/r (drives while x falls), lower P = cB + x/r (drives while x rises); rho = P - shaft at drive = -del - gam
    const cT = (-del - gam) + 3 * Ap / r, cB = (-del - gam) + Ap / r;
    const PT = t => cT - X(t) / r, PB = t => cB + X(t) / r;
    const drivesT = t => mod(t / T, 1) > 0.5, a = Ap + 2 * p, b = r + 1.25 * mm + 2.4, wt = 3, dy = b + wt + 6;
    const secs = [{ y: dy, P: PT, top: true }, { y: -dy, P: PB, top: false }];
    // rack spaces: from the pinion's tooth phase (tooth k at local angle 2 pi k / z) where it meets the rack
    const gapT = -r * (cT - PI / 2), gapB = r * (cB + PI / 2);
    const pins = secs.map(sc => { const pn = m.kin(0, sc.y, 0, 3); pn.label = sc.top ? 'upper pinion' : 'lower pinion';
      m.draw(pn, R => { R.gearBody(gearPts(z, r, mm), r, mm, 'brass', 'solid', 1.5); });
      m.script(pn, t => ({ x: 0, y: sc.y, a: sc.P(t) })); return pn; });
    const shaft = m.kin(0, 0, 0, 1); shaft.label = 'shaft'; m.script(shaft, t => ({ x: 0, y: 0, a: Sh(t) }));
    const frs = secs.map(sc => { const fr = m.kin(0, sc.y, 0, 2);
      m.draw(fr, R => { oblongFrame(R, a, b, wt, 0); R.rect(-a - b - wt + 0.5, -1.8, -10, 3.6, 'steel', 1.1);
        if (sc.top) rackAt(R, -a - 2, a + 2, r, -1, gapT, mm, b - r, 'iron'); else rackAt(R, -a - 2, a + 2, -r, 1, gapB, mm, b - r, 'iron'); });
      m.script(fr, t => ({ x: X(t), y: sc.y, a: 0 })); return fr; });
    const pawlTip = (sc, t) => { const P = sc.P(t), rho = P - Sh(t), q = tipAt(rho); return { q, P }; };
    m.drawOver(R => { const t = m.phase(), S0 = Sh(t), g = R.g;
      secs.forEach((sc, i) => {
        g.save(); g.translate(0, sc.y);
        g.save(); g.rotate(S0); R.poly(ratchet, 'steel', 1.1); R.circle(0, 0, 2.2, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, 2.2, 0, TAU, 20), 1); g.restore();
        const { q, P } = pawlTip(sc, t); g.save(); g.rotate(P);
        const ang = Math.atan2(q[1] - Pv[1], q[0] - Pv[0]); g.save(); g.translate(Pv[0], Pv[1]); g.rotate(ang); R.poly([[-1, -1], [Lp - 0.6, -0.5], [Lp, 0], [Lp - 0.6, 0.5], [-1, 1]], 'iron', 1); g.restore();
        R.circle(Pv[0], Pv[1], 0.9, 'paper', 0.9); g.restore();
        const drv = sc.top ? drivesT(t) : !drivesT(t);
        R.text((sc.top ? 'upper rack' : 'lower rack') + (drv ? ': this pinion drives the shaft' : ': this pinion runs back loose'), 0, sc.top ? b + wt + 3.2 : -b - wt - 3.2, { size: 10 });
        g.restore(); });
    });
    const tt = mm2 => mm2.phase(), fx = mm2 => frs[0].body.getPosition().x;
    for (const left of [true, false]) { const w = mm2 => drivesT(tt(mm2)) === left; // each stroke on its own: to and fro sum to nothing
      m.rel('upper rack and pinion' + (left ? '' : ' (return)'), fx, pins[0], -1 / r, 0.01, w);
      m.rel('lower rack and pinion' + (left ? '' : ' (return)'), fx, pins[1], 1 / r, 0.01, w); }
    m.rel('frame going left: the upper pinion drives the shaft forwards', pins[0], shaft, 1, 0.01, mm2 => drivesT(tt(mm2)) && Math.abs(X(tt(mm2))) < Ap * 0.9);
    m.rel('frame going right: the lower pinion drives it, the same way', pins[1], shaft, 1, 0.01, mm2 => !drivesT(tt(mm2)) && Math.abs(X(tt(mm2))) < Ap * 0.9);
    for (const [i, sc] of secs.entries()) m.touch((sc.top ? 'upper' : 'lower') + ' pawl tip on its ratchet', mm2 => { const t = tt(mm2), { q, P } = pawlTip(sc, t), w = rotP(q, P - Sh(t)); return distPoly(w, ratchet); }, 0.12);
    m.measure('Shaft', () => 'turns one way: ' + (4 * Ap / r / TAU).toFixed(2) + ' turn per double stroke');
    m.setView(-a - b - wt - 12 - Ap, -2 * dy, a + b + wt + 2 + Ap, 2 * dy);
    m.analysis = {
      input: { label: 'Racks', unit: 'mm', fn: fx },
      outputs: [{ label: 'Shaft', unit: '°', fn: () => shaft.body.getAngle() * 180 / PI }, { label: 'Upper pinion', unit: '°', fn: () => pins[0].body.getAngle() * 180 / PI, force: false /* no force block: the pinion passes the racks’ drive to the shaft through its pawl; the load is on the shaft */ }],
      keys: ['travel', 'ratio', 'dwell'],
      cycle: T,
      extra: [{ label: 'Stroke of the racks', unit: 'mm', reduce: 'range', fn: fx },
        { label: 'Shaft turns per double stroke', unit: '', reduce: 'value', fn: () => 4 * Ap / r / TAU, digits: 3 }],
      notes: ['The shaft stops for a moment at each end of the stroke, while the pawls change over: it turns one way, but not steadily.']
    };
  };
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  S[116] = rackRatchet();
  S[116].params = [
    { key: 'z', label: 'Teeth on each pinion', min: 16, max: 40, step: 1, value: 24, unit: '' },
    { key: 'module', label: 'Module (pitch diameter ÷ teeth)', min: 0.8, max: 1.6, step: 0.05, value: 1, unit: 'mm' },
    { key: 'zr', label: 'Teeth on each ratchet wheel', min: 6, max: 20, step: 1, value: 10, unit: '' },
    { key: 'teeth', label: 'Ratchet teeth passed per stroke', min: 2, max: 12, step: 1, value: 6, unit: '' }
  ];
  S[116].feasible = p => p.module * p.z / 2 < 6.4 + 4.5 ? 'The pinion is too small to carry its pawl outside the ratchet wheel: more teeth or a larger module.' : (p.teeth / p.zr > 0.95 ? 'Each stroke would turn the pinion nearly a full turn or more relative to the shaft; the racks would be very long. Fewer ratchet teeth per stroke or more teeth on the ratchet.' : null);
})();
