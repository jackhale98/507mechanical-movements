/* No. 104. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): module, teeth on the wheel. */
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
  /* ================= 104: screw and wheel ================= */
  // The screw lies along the bed; the wheel, on a standard fixed to the slide, gears with it (its mid-plane section is a rack).
  // First the screw turns while the slide is held: the wheel turns, one tooth per turn of the screw. Then the screw stands and the
  // wheel is turned: it rolls along the screw like a pinion on a rack and carries the slide.
  // the angle of something turned through each stage of a repeating cycle (stage lengths D[i], mean speeds w[i], nothing over the whole
  // cycle), gathering speed over the first eighth of the stage and losing it over the last, so that it starts and stops without a jerk
  const eased = (t, D, w) => { const r = 0.125, E = u => u < r ? u * u / (2 * r * (1 - r)) : u > 1 - r ? 1 - (1 - u) * (1 - u) / (2 * r * (1 - r)) : (u - r / 2) / (1 - r);
    let v = mod(t, D.reduce((a, b) => a + b, 0)), A = 0; for (let i = 0; i < D.length; i++) { if (v < D[i]) return A + D[i] * w[i] * E(v / D[i]); A += D[i] * w[i]; v -= D[i]; } return A; };
  const screwWheel = (o = {}) => m => {
    const P = m.params, mm = P.module ?? o.module ?? 1.6, z = P.z ?? o.z ?? 18, hand = o.hand ?? 1, pt = PI * mm, rw = mm * z / 2, rsp = o.rsp ?? 4.2, Ys = 18;
    const rs = rsp + mm, dth = 2.25 * mm, yc = Ys - rsp - rw, xl = -Math.max(52, rw + mm + 14), xe = Math.max(52, 1.344 * rw + 26); // the bed is long enough for the slide's run (0.42 rad/s for 3.2 s)
    m.baseSpeed = 1;
    const D = [3.2, 0.6, 3.2, 0.6, 3.2, 0.6, 3.2, 0.6], ws = 1.9, wb = 0.42;
    const th = t => eased(t, D, [ws, 0, 0, 0, -ws, 0, 0, 0]);  // screw
    const be = t => eased(t, D, [0, 0, wb, 0, 0, 0, -wb, 0]);  // wheel turned by hand
    const stage = t => K.stages(t, D)[0];
    const xc = t => -10 + rw * be(t);
    const xb0 = 0 + hand * pt * 0.5; // a crest of the screw's bottom silhouette at ang 0 (xr = 0)
    const a0 = (-10 - xb0) / rw + PI / 2 - PI / z;
    const wa = t => a0 + hand * th(t) / z + be(t);
    const wheel = m.kin(xc(0), yc, wa(0), 3); wheel.label = 'wheel';
    m.draw(wheel, R => { R.gearBody(gearPts(z, rw, mm), rw, mm, 'brass', 'holes', 1.6); });
    m.script(wheel, t => ({ x: xc(t), y: yc, a: wa(t) }));
    const slide = m.kin(xc(0), 0, 0, 2); slide.label = 'slide';
    const yb = yc - rw - 9;
    m.draw(slide, R => { R.poly([[-3.4, yc], [3.4, yc], [6, yb + 3.5], [-6, yb + 3.5]], 'iron', 1.1); R.circle(0, yc, 3.6, 'iron', 1.1); R.rect(-14, yb, 28, 3.5, 'iron', 1.2); });
    m.script(slide, t => ({ x: xc(t), y: 0, a: 0 }));
    m.drawUnder(R => { R.rect(xl - 2, yb - 5, xe - xl + 4, 5, 'iron', 1.1); R.hatchRect(xl - 2, yb - 5, xe - xl + 4, 5, 1.8); R.rect(xl - 6, yb - 5, 4, Ys + rs + 4 - yb + 5, 'iron', 1.1); R.rect(xe + 2, yb - 5, 4, Ys + rs + 4 - yb + 5, 'iron', 1.1); });
    m.drawOver(R => { const t = m.phase();
      screwH(R, { x0: xl - 2, x1: xe + 2, y: Ys, r: rs, d: dth, p: pt, hand, ang: th(t), xr: 0, prof: 'rack' });
      squareEnd(R, xe + 6, xe + 12, Ys, 2.4, th(t)); R.circle(0, yc, 0, null, 0);
      const st = stage(t); R.text(st === 0 || st === 4 ? 'the screw turns: the wheel turns, the slide stands' : st === 2 || st === 6 ? 'the wheel is turned: it runs along the screw with the slide' : '', 0, Ys + rs + 7, { size: 10.5 });
      const p = wheel.body.getPosition(); R.pinAt(p.x, p.y); });
    const tt = mm => mm.phase(), sx = mm => slide.body.getPosition().x, ang = mm => wheel.body.getAngle();
    // each rel over one stage at a time: over a stage and its return both sums come to nothing
    for (const sg of [0, 4]) m.rel('screw turning: wheel turns one tooth per turn of the screw' + (sg ? ' (back)' : ''), mm => th(tt(mm)), mm => wa(tt(mm)), hand / z, 0.01, mm => stage(tt(mm)) === sg);
    m.rel('screw turning: the slide stands', mm => th(tt(mm)), sx, 0, 0.01, mm => stage(tt(mm)) % 4 === 0);
    for (const sg of [2, 6]) m.rel('wheel turned ' + (sg === 2 ? 'anticlockwise: slide moves right' : 'back: slide returns') + ' by the pitch radius per radian', mm => be(tt(mm)), sx, rw, 0.01, mm => stage(tt(mm)) === sg);
    m.touch('wheel pitch circle touches the screw pitch line', mm => (Ys - rsp) - (wheel.body.getPosition().y + rw), 0.001);
    m.touch('wheel teeth stay in the thread spaces', mm => { const t = tt(mm), xb = 0 - hand * pt * th(t) / TAU + hand * pt / 2;
      const gap = wheel.body.getPosition().x - rw * (ang(mm) + PI / z - PI / 2); const e = mod(gap - xb + pt / 2, pt) - pt / 2; return e; }, 0.02);
    m.setView(xl - 8, yb - 8, xe + 14, Ys + rs + 11);
    const cyc = D.reduce((a, b) => a + b, 0);
    m.analysis = {
      force: false, // no force block: the input is the cycle of Brown’s two uses in turn (the screw drives the wheel, then the wheel drives the slide), not one driving part

      input: { label: 'Cycle', unit: '°', fn: mm => mm.phase() / cyc * 360 },
      outputs: [{ label: 'Wheel', unit: '°', fn: mm => wa(tt(mm)) * 180 / PI }, { label: 'Slide', unit: 'mm', fn: sx }, { label: 'Screw', unit: '°', fn: mm => th(tt(mm)) * 180 / PI }],
      keys: ['travel', 'dwell'],
      cycle: cyc,
      extra: [{ label: 'Wheel turns per turn of the screw', unit: '', reduce: 'value', fn: () => 1 / z, digits: 4 },
        { label: 'Slide travel per turn of the wheel', unit: 'mm', reduce: 'value', fn: () => TAU * rw }],
      notes: ['The curves follow Brown’s two uses in turn: first the screw drives the wheel (the slide stands), then the wheel is turned and runs along the screw with the slide.']
    };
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
  S[104] = screwWheel();
  S[104].params = [
    { key: 'module', label: 'Module (thread pitch ÷ π)', min: 0.8, max: 2.4, step: 0.1, value: 1.6, unit: 'mm' },
    { key: 'z', label: 'Teeth on the wheel', min: 10, max: 40, step: 1, value: 18, unit: '' }
  ];
})();
