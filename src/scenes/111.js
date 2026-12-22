/* No. 111. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): the two pitches. */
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
  /* ---------- grooved drums: uniform travel with short rounded reversals ---------- */
  // triangle wave of period 1 in u, between -A and A, with parabolic reversals of half-width e (in u); value and slope
  const triR = (u, A, e) => { u = mod(u, 1); let v = u < 0.5 ? u : u - 1, sg = -1; // trough at u = 0
    if (u >= 0.25 && u < 0.75) { v = u - 0.5; sg = 1; } // peak at u = 0.5
    if (Math.abs(v) < e) return [sg * (A * (1 - 2 * e) - (2 * A / e) * v * v), sg * (-(4 * A / e) * v)];
    return [sg * (A - 4 * A * Math.abs(v)), sg * (-4 * A * Math.sign(v))]; };
  // a cross-bar turning about an upright axis, seen from the front: its ends swing towards and away from us (the nearer ball drawn last)
  function crossBar(R, x, y, L, ang, ball = 3.6) {
    const c = Math.cos(ang), s = Math.sin(ang), ends = [[L * c, -L * s], [-L * c, L * s]].sort((p, q) => p[1] - q[1]);
    R.circle(x + ends[0][0], y, ball, 'iron', 1.1);
    R.rect(x - Math.abs(L * c), y - 1.1, Math.abs(2 * L * c) + 0.01, 2.2, 'steel', 1);
    R.rect(x - 3.6, y - 2.4, 7.2, 4.8, 'steel', 1.1);
    R.circle(x + ends[1][0], y, ball, 'iron', 1.1);
  }
  /* ================= 111: differential screw ================= */
  // One piece with two threads of the same hand: the coarse one (pitch p1) turns in a fixed nut, the fine one (pitch p2) carries a die
  // that is held from turning. Per turn the piece advances p1 and the die p1 - p2. (Brown says the threads "run in different
  // directions"; with opposite hands the die would move p1 + p2, so to get the difference he describes the hands must be the same.)
  const diffScrew = (o = {}) => m => {
    const P = m.params, p1 = P.p1 ?? o.p1 ?? 6, p2 = P.p2 ?? o.p2 ?? 5, r1 = o.r1 ?? 5, r2 = o.r2 ?? 3, hand = o.hand ?? 1, A = o.amp ?? 1.2 * TAU;
    m.baseSpeed = 0.6;
    const th = t => A * Math.sin(t), Yp = t => hand * p1 * th(t) / TAU, Yd = t => hand * (p1 - p2) * th(t) / TAU;
    const yN = 10, yD = -18, top = 30, bot = -30 - Math.max(0, 1.2 * p2 - 7); // the fine thread is made long enough for the die's run
    m.drawUnder(R => {
      R.rect(-r1 - 9, yN, 2 * r1 + 18, 5, 'iron', 1.2); R.hatchRect(-r1 - 9, yN, 2 * r1 + 18, 5, 1.6);
      R.rect(-r1 - 13, -42, 4, yN + 5 + 42, 'iron', 1.1); R.rect(r1 + 9, -42, 4, yN + 5 + 42, 'iron', 1.1); R.rect(-r1 - 17, -46, 2 * r1 + 34, 4, 'iron', 1.1); R.hatchRect(-r1 - 17, -46, 2 * r1 + 34, 4, 1.6); // the frame
      for (const sx of [-1, 1]) R.guide(sx * (r2 + 7.6), yD - 8, sx * (r2 + 7.6), yD + 8, sx);
    });
    m.drawOver(R => {
      const t = m.phase(), y = Yp(t), a = th(t);
      screwAt(R, 0, 0, PI / 2, { x0: y - 2, x1: y + top, r: r1, d: Math.min(1.5, 0.3 * p1), p: p1, hand, ang: a, xr: y });
      R.poly([[-r2, y - 2], [r2, y - 2], [r1 - 1.5, y - 0.5], [-r1 + 1.5, y - 0.5]], 'steel', 1);
      screwAt(R, 0, 0, PI / 2, { x0: y + bot, x1: y - 2, r: r2, d: Math.min(0.9, 0.3 * p2), p: p2, hand, ang: a, xr: y });
      R.rect(-r1 - 9, yN, 2 * r1 + 18, 5, 'iron', 1.2); R.hatchRect(-r1 - 9, yN, 2 * r1 + 18, 5, 1.6); // the fixed nut (in front)
      const yd = yD + Yd(t); R.rect(-r2 - 7, yd - 4, 2 * r2 + 14, 8, 'brass', 1.2); R.hatchRect(-r2 - 7, yd - 4, 2 * r2 + 14, 8, 1.8);
      crossBar(R, 0, y + top + 2.4, 18, a, 3);
    });
    const ta = mm => th(mm.phase());
    const fwd = mm => Math.cos(mm.phase()) > 0.05; // one way of the swing: both ways sum to nothing
    m.rel('the piece advances the coarse pitch per turn', ta, mm => Yp(mm.phase()), hand * p1 / TAU, 0.01, fwd);
    m.rel('the die advances only the difference of the pitches per turn', ta, mm => Yd(mm.phase()), hand * (p1 - p2) / TAU, 0.01, fwd);
    m.touch('the fixed nut stays on the coarse thread', mm => { const y = Yp(mm.phase()); return Math.max(0, (y - 2) - yN, (yN + 5) - (y + top)); }, 0.001);
    m.touch('the die stays on the fine thread', mm => { const y = Yp(mm.phase()), yd = yD + Yd(mm.phase()); return Math.max(0, (y + bot) - (yd - 4), (yd + 4) - (y - 2)); }, 0.001);
    m.measure('Die travel per turn', () => +(p1 - p2).toFixed(2) + ' mm (= ' + p1 + ' − ' + p2 + ')');
    m.setView(-30, Math.min(-48, -A / TAU * p1 + bot - 4), 30, 50);
    m.analysis = {
      input: { label: 'Screw', unit: '°', fn: mm => ta(mm) * 180 / PI, effort: { force: 200, radius: 18, label: 'Hand at the bar’s end' } },
      outputs: [{ label: 'Die', unit: 'mm', fn: mm => Yd(mm.phase()) }, { label: 'Screw (endways)', unit: 'mm', fn: mm => Yp(mm.phase()), force: false /* no force block: the screw’s own travel through the fixed nut; the load is on the die */ }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Die travel per turn (p1 − p2)', unit: 'mm', reduce: 'value', fn: () => p1 - p2 },
        { label: 'Thrust on the die ÷ force at the bar’s ends (no friction)', unit: '', reduce: 'value', fn: () => p1 === p2 ? Infinity : TAU * 18 / Math.abs(p1 - p2), digits: 0 }],
      notes: [p1 === p2 ? 'With equal pitches the die does not move at all.' : p2 > p1 ? 'With the fine thread the coarser of the two, the die moves the other way from the screw.' : null].filter(Boolean)
    };
    { // efficiency of the two threads together (V-threads, μ ≈ 0.1, μ′ = μ ÷ cos 30°): against a load F on the die the coarser thread
      // is worked against it and the finer one with it, so the torque is F (rA tan(λA + φ′) − rB tan(λB − φ′)) against F |p1 − p2| ÷ 2π ideal
      const phi = Math.atan(0.1 / Math.cos(PI / 6)), th = (pp, r, d) => ({ r: r - d / 2, lam: Math.atan(pp / (TAU * (r - d / 2))) });
      const t1 = th(p1, r1, Math.min(1.5, 0.3 * p1)), t2 = th(p2, r2, Math.min(0.9, 0.3 * p2)), [A, B] = p1 >= p2 ? [t1, t2] : [t2, t1];
      const need = A.r * Math.tan(A.lam + phi) - B.r * Math.tan(B.lam - phi), back = A.r * Math.tan(A.lam - phi) - B.r * Math.tan(B.lam + phi);
      if (p1 !== p2 && need > 0) { const ef = Math.abs(p1 - p2) / TAU / need; m.analysis.eff = ef;
        m.analysis.notes.push(`Efficiency allowed for: ${Math.round(100 * ef)}%. Both threads rub under the whole load while the die moves only by their difference, so friction (about 0.1 on V-threads) takes most of the effort: the torque needed is the load × (rA tan(λA + φ′) − rB tan(λB − φ′)) against the load × |p1 − p2| ÷ 2π without friction.`);
        if (back <= 0) m.analysis.warns = ['Self-locking: a push on the die cannot turn the screw back.']; } }
  };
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
  S[111] = diffScrew();
  S[111].params = [
    { key: 'p1', label: 'Pitch of the outer screw (in the fixed nut)', min: 2, max: 10, step: 0.1, value: 6, unit: 'mm' },
    { key: 'p2', label: 'Pitch of the inner screw (in the die)', min: 1, max: 10, step: 0.1, value: 5, unit: 'mm' }
  ];
})();
