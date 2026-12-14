/* No. 103. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pitch, screw radius. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, deg } = K;
  const MK = window.MechKit;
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
  /* a threaded rod seen from the side, axis along local +x from x0 to x1 at height y. r: outer radius, d: thread depth, p: pitch,
     lead: axial advance per turn (starts x pitch), hand: +1 right-hand, -1 left-hand, ang: the rod's turn about +x (right-handed),
     xr: where a crest crosses the top silhouette when ang = 0. A crest at angular position s (0 top, pi bottom, through the near side)
     sits at x = xr + hand * lead * (s - ang) / 2pi (mod p). Near-face crest lines are the true projections of the helix.
     prof: 'v' (vee) or 'rack' (the gear-rack profile, so a wheel can mesh with the bottom silhouette). */
  function screwH(R, o) {
    const { x0, x1, y, r, d, p } = o, lead = o.lead ?? p, h = o.hand ?? 1, ang = o.ang ?? 0, xr = o.xr ?? 0, g = R.g;
    const top = xr - h * lead * ang / TAU, bot = top + h * lead / 2;
    const prof = u => { u = mod(u + p / 2, p) - p / 2; const a = Math.abs(u) / p; // 0 at a crest, 0.5 at a root
      if (o.prof === 'rack') { const tw = 0.155, hw = 0.25, rw = 0.305, dd = d / 2.25; return a < tw ? r : a < hw ? r - dd * (a - tw) / (hw - tw) : a < rw ? r - dd - 1.25 * dd * (a - hw) / (rw - hw) : r - d; }
      if (o.prof === 'square') return a < 0.25 ? r : r - d;
      return r - d * 2 * a; };
    const N = Math.max(8, Math.ceil((x1 - x0) / p * 24)), pts = [];
    for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; pts.push([x, y + prof(x - top)]); }
    for (let i = N; i >= 0; i--) { const x = x0 + (x1 - x0) * i / N; pts.push([x, y - prof(x - bot)]); }
    R.poly(pts, o.fill || 'steel', 1.1);
    g.save(); g.beginPath(); g.rect(x0, y - r - 1, x1 - x0, 2 * r + 2); g.clip();
    const k0 = Math.floor((x0 - top) / p) - 2, k1 = Math.ceil((x1 - top) / p) + 2, rc = r - d * 0.15, rr = r - d * 0.85;
    for (let k = k0; k <= k1; k++) for (const [off, rad, w] of [[0, rc, 0.9], [p / 2, rr, 0.5]]) {
      const c = []; for (let j = 0; j <= 12; j++) { const sg = j / 12 * PI; c.push([top + k * p + off + h * lead * sg / TAU, y + rad * Math.cos(sg)]); }
      R.polyline(c, 'ink', w); }
    g.restore();
  }
  // a square shaft end seen from the side, turned by ang about the axis (local +x): its outline and the edges on the near side
  function squareEnd(R, x0, x1, y, s, ang) {
    const c = [0, 1, 2, 3].map(k => { const t = ang + PI / 4 + k * PI / 2; return [s * Math.SQRT2 * Math.cos(t), s * Math.SQRT2 * Math.sin(t)]; });
    const ys = c.map(q => q[0]), lo = Math.min(...ys), hi = Math.max(...ys);
    R.rect(x0, y + lo, x1 - x0, hi - lo, 'steel', 1.1);
    for (const q of c) if (q[1] > 0.05 * s && q[0] > lo + 0.01 && q[0] < hi - 0.01) R.line(x0, y + q[0], x1, y + q[0], 0.7);
  }
  /* ================= 103: screw-driven slide ================= */
  // The screw turns in the upright of the frame and cannot move endways; the T-shaped slide's nut is on it, and its foot runs on the bed.
  // Right-hand thread: a positive turn (about the screw's axis, pointing right) draws the slide to the left, one lead per turn.
  const screwSlide = (o = {}) => m => {
    const P = m.params, rs = P.r ?? o.r ?? 3.6, pt = P.pitch ?? o.pitch ?? 4.2, hand = o.hand ?? 1, Ys = 14, xl = -40, xe = 44, dth = Math.min(1.5, 0.36 * pt); // thread depth 1.5 at Brown's
    const drv = m.body(-90, -90, 0); m.pivot(drv, -90, -90, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 0.5);
    m.drive(drv, 2.4); m.swing = [-2.6 * TAU, 2.6 * TAU];
    const nutX = ph => 2 - hand * pt * ph / TAU;
    const slide = m.kin(nutX(0), 0, 0, 3); slide.label = 'slide';
    m.draw(slide, R => { R.rect(-6, Ys - rs - 1.2, 12, 2 * rs + 2.4, 'brass', 1.2); R.rect(-2.4, -6, 4.8, Ys - rs - 1.2 + 6, 'brass', 1.1); R.rect(-9, -9, 18, 3.6, 'brass', 1.1); });
    m.script(slide, ph => ({ x: nutX(ph), y: 0, a: 0 }));
    m.drawUnder(R => {
      R.rect(xl - 8, -16, 8, Ys + rs + 12, 'iron', 1.2); R.rect(xl - 8, -16, xe + 12 - xl, 6.6, 'iron', 1.2); R.hatchRect(xl - 8, -16, xe + 12 - xl, 6.6, 1.8);
      R.line(xl, -9.4, xe + 4, -9.4, 1.2); R.rect(xl, -9.4 - 0.01, xe + 4 - xl, 0.01, null, 0.6);
    });
    m.drawOver(R => {
      const ph = m.phase(), x = nutX(ph);
      screwH(R, { x0: xl, x1: x - 6, y: Ys, r: rs, d: dth, p: pt, hand, ang: ph });
      screwH(R, { x0: x + 6, x1: xe, y: Ys, r: rs, d: dth, p: pt, hand, ang: ph });
      R.rect(xl - 8, Ys - rs - 1, 8, 2 * rs + 2, 'iron', 1.1); R.rect(xl - 10, Ys - rs + 0.6, 2, 2 * rs - 1.2, 'steel', 1); // collar
      squareEnd(R, xl - 16, xl - 10, Ys, 2.2, ph);
    });
    const sx = mm => slide.body.getPosition().x;
    m.rel('slide moves one lead per turn, to the left for a positive turn of the right-hand screw', drv, sx, -hand * pt / TAU, 0.01);
    m.touch('slide stays on the bed', mm => slide.body.getPosition().y, 0.001);
    m.touch('nut stays on the threaded length', mm => Math.max(0, xl + 6 - sx(mm), sx(mm) - (xe - 6)), 0.01);
    m.measure('Slide travel per turn', () => pt + ' (one lead)');
    m.setView(xl - 18, -20, xe + 6, Ys + rs + 8);
    const helix = Math.atan(pt / (TAU * (rs - dth / 2))) * 180 / PI; // at the mean radius of the thread
    m.analysis = {
      input: { label: 'Screw', unit: '°', fn: () => drv.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Slide', unit: 'mm', fn: sx }],
      keys: ['ratio'],
      extra: [{ label: 'Travel per turn (the lead)', unit: 'mm', reduce: 'value', fn: () => pt },
        { label: 'Helix angle of the thread', unit: '°', reduce: 'value', fn: () => helix, digits: 1,
          warn: v => v > 7 ? 'A thread this steep no longer holds by friction: a push on the slide can turn the screw back.' : null }]
    };
    { const lam = helix * PI / 180, phi = Math.atan(0.1 / Math.cos(PI / 6)), ef = Math.tan(lam) / Math.tan(lam + phi); // V-thread, μ ≈ 0.1
      m.analysis.eff = ef;
      m.analysis.notes = [`Efficiency allowed for: ${Math.round(100 * ef)}%, the thread’s alone, from its helix angle at the mean radius with a friction coefficient of about 0.1 on a 60° V-thread (μ ÷ cos 30°): tan λ ÷ tan(λ + φ′).`];
      if (lam <= phi) m.analysis.warns = ['Self-locking: the thread is flatter than the angle of friction, so a push on the slide cannot turn the screw back, and under half the effort reaches the slide.']; }
  };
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
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  S[103] = screwSlide();
  S[103].params = [
    { key: 'pitch', label: 'Pitch (lead) of the screw', min: 1.5, max: 10, step: 0.1, value: 4.2, unit: 'mm' },
    { key: 'r', label: 'Screw radius', min: 2.5, max: 7, step: 0.1, value: 3.6, unit: 'mm' }
  ];
})();
