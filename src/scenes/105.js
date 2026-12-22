/* No. 105. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pitch, reach of the cross-bar, turns of the bar per stroke. */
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
  // the same, drawn along any axis: (cx, cy) is the local origin, dir the axis angle (PI/2 for an upright rod)
  function screwAt(R, cx, cy, dir, o) { const g = R.g; g.save(); g.translate(cx, cy); g.rotate(dir); screwH(R, Object.assign({ y: 0 }, o)); g.restore(); }
  /* ================= 105: screw press ================= */
  // The screw turns in a nut fixed in the frame, so it moves endways one lead per turn and drives the ram below it (the ram is guided
  // and does not turn). The cross-bar with its balls is seen edge on; its ends swing towards and away from us as it turns.
  const screwPress = (o = {}) => m => {
    const P = m.params, rs = o.r ?? 3.4, pt = P.pitch ?? o.pitch ?? 5, hand = o.hand ?? 1, Lh = P.bar ?? o.bar ?? 30, A = P.turns != null ? P.turns * TAU : o.amp ?? 1.4 * TAU;
    m.baseSpeed = 0.7;
    const th = t => -A * (0.5 - 0.5 * Math.cos(t)); // turned down and back
    const Y = t => hand * pt * th(t) / TAU;      // screw rise
    const yN = 4, yTop = 26, yBot = -10, work = -36, Ymin = Math.min(Y(0), Y(PI)); // nut, screw top and bottom at Y = 0; the work's top face
    m.drawUnder(R => {
      // the frame: a bent standard from the base up and over to the nut, with a lower arm guiding the ram
      R.poly([[16, -40], [24, -40], [24, yN + 4], [4, yN + 4], [4, yN - 3], [16, yN - 3]], 'iron', 1.2);
      R.poly([[16, -24], [24, -24], [24, -19], [8, -19], [8, -24]], 'iron', 1.1);
      R.rect(-28, -46, 60, 6, 'iron', 1.2); R.hatchRect(-28, -46, 60, 6, 1.8);
      R.rect(-10, -40, 20, 4, 'steel', 1.1); // the work on the bed
    });
    m.drawOver(R => {
      const t = m.phase(), y = Y(t), a = th(t);
      // the ram hangs from the screw's foot (a swivel) and slides in the lower arm without turning
      const rb = work + (y - Ymin); R.rect(-5, rb, 10, yBot + y - rb, 'steel', 1.2); R.rect(-6.5, rb, 13, 2.4, 'iron', 1); R.circle(0, yBot + y, 2.2, 'brass', 1);
      R.rect(-8, -24, 3, 5, 'iron', 1.1); R.rect(5, -24, 3, 5, 'iron', 1.1); R.hatchRect(-8, -24, 3, 5, 1.2); R.hatchRect(5, -24, 3, 5, 1.2);
      screwAt(R, 0, 0, PI / 2, { x0: yBot + y, x1: yTop + y, r: rs, d: Math.min(1.4, 0.3 * pt), p: pt, hand, ang: a, xr: 0 });
      R.rect(-7, yN - 3, 14, 7, 'iron', 1.2); R.hatchRect(-7, yN - 3, 14, 7, 1.6); // the nut
      // the cross-bar: ends at x = +-Lh cos a, depth -+Lh sin a (the end nearer us drawn last)
      const yb = yTop + y + 3, c = Math.cos(a), s = Math.sin(a), ends = [[Lh * c, -Lh * s], [-Lh * c, Lh * s]].sort((p, q) => p[1] - q[1]);
      R.circle(ends[0][0], yb, 4.2, 'iron', 1.1);
      R.rect(Math.min(-Lh * c, Lh * c), yb - 1.1, Math.abs(2 * Lh * c) + 0.01, 2.2, 'steel', 1);
      R.rect(-4, yb - 2.5, 8, 5, 'steel', 1.1);
      R.circle(ends[1][0], yb, 4.2, 'iron', 1.1);
    });
    const ry = mm => Y(mm.phase()), ta = mm => th(mm.phase());
    m.rel('screw (and ram) moves one lead per turn of the bar; a clockwise turn (from above) lowers it', ta, ry, hand * pt / TAU, 0.01, mm => Math.sin(mm.phase()) > 0.05); // on the way down: down and back sum to nothing
    m.touch('ram comes down onto the work and never into it', mm => Math.max(0, work - (work + ry(mm) - Ymin)), 0.001);
    m.touch('ram stays in its guide', mm => { const top = yBot + ry(mm), bot = work + ry(mm) - Ymin; return Math.max(0, -19 - top, bot - (-24)); }, 0.001);
    m.measure('Ram travel per turn', () => pt + ' mm (one lead)');
    m.setView(-Math.max(36, Lh + 6), -48, Math.max(36, Lh + 6), 40);
    m.analysis = {
      input: { label: 'Cross-bar', unit: '°', fn: mm => ta(mm) * 180 / PI, effort: { force: 200, radius: Lh, label: 'Hand at the ball' } },
      outputs: [{ label: 'Ram', unit: 'mm', fn: ry }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Thrust on the ram ÷ force at the balls (no friction)', unit: '', reduce: 'value', fn: () => TAU * Lh / pt, digits: 0 },
        { label: 'Ram travel per turn (the lead)', unit: 'mm', reduce: 'value', fn: () => pt }],
      notes: ['The heavy balls on the bar store energy as it is swung round: it is their momentum, as much as the screw’s leverage, that strikes the blow.']
    };
    { // the thread's efficiency: V-thread drawn about 0.3 × pitch deep (at most 1.4) on radius rs, μ ≈ 0.1: tan λ ÷ tan(λ + φ′)
      const rm = rs - Math.min(1.4, 0.3 * pt) / 2, lam = Math.atan(pt / (TAU * rm)), phi = Math.atan(0.1 / Math.cos(PI / 6)), ef = Math.tan(lam) / Math.tan(lam + phi);
      m.analysis.eff = ef;
      m.analysis.notes.push(`Efficiency allowed for: ${Math.round(100 * ef)}%, the thread’s, from its lead angle (${(lam * 180 / PI).toFixed(1)}° at the mean radius) with a friction coefficient of about 0.1 on a V-thread (μ ÷ cos 30°): tan λ ÷ tan(λ + φ′). This is a steady push; the blow struck by the swinging balls is another matter.`);
      m.analysis.warns = [lam <= phi ? 'Self-locking: the thread is flatter than the angle of friction, so the ram cannot drive the screw back.'
        : 'A thread this steep no longer holds by friction: a push on the ram can turn the screw back, so the pressure lasts only while the bar is held.']; }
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
  S[105] = screwPress();
  S[105].params = [
    { key: 'pitch', label: 'Pitch (lead) of the screw', min: 2, max: 8, step: 0.1, value: 5, unit: 'mm' },
    { key: 'bar', label: 'Reach of the cross-bar (centre to ball)', min: 10, max: 50, step: 1, value: 30, unit: 'mm' },
    { key: 'turns', label: 'Turns of the bar per stroke', min: 0.4, max: 2.5, step: 0.1, value: 1.4, unit: '' }
  ];
  S[105].feasible = p => p.pitch * p.turns > 9 ? `The ram would travel ${(p.pitch * p.turns).toFixed(1)} mm, more than its guide allows (9 mm): fewer turns or a finer pitch.` : null;
})();
