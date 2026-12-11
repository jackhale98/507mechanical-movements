/* No. 98. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): crank radius, shaft to arm pivot, spread of the groove. */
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
  /* ================= 98: crank pin in an endless groove ================= */
  // The crank pin on the disk runs in an endless groove cut in the back of the arm (dashed, as Brown draws it). The groove is an oblong
  // whose ends lie exactly at the pin's nearest and farthest distances from the arm's pivot, so the pin goes out along one side and back
  // along the other: the arm swings by a different law on each half turn.
  const endlessGroove = (o = {}) => m => {
    const P0 = m.params, r = P0.r ?? o.r ?? 13, D = P0.D ?? o.D ?? 34, b = P0.b ?? o.b ?? 4.2, Rd = Math.max(o.R ?? 23, r + 6), gw = o.gw ?? 1.3;
    const O = [0, 0], Q = [D, 2], Lq = Math.hypot(Q[0] - O[0], Q[1] - O[1]), a = r - b, L = Lq; // stadium centre at the pivot-to-shaft distance
    const P = ph => [O[0] + r * Math.cos(ph + PI * 0.5), O[1] + r * Math.sin(ph + PI * 0.5)];
    // the angle (in the arm's frame, about the pivot, from the arm's axis) of the point at distance d on the upper (+1) or lower (-1) side
    const along = (d, side) => {
      const c1 = L - a, c2 = L + a; let x, y;
      if (d * d < c1 * c1 + b * b) { x = (d * d - b * b + c1 * c1) / (2 * c1); y = Math.sqrt(Math.max(0, d * d - x * x)); }
      else if (d * d > c2 * c2 + b * b) { x = (d * d - b * b + c2 * c2) / (2 * c2); y = Math.sqrt(Math.max(0, d * d - x * x)); }
      else { y = b; x = Math.sqrt(d * d - b * b); }
      return Math.atan2(side * y, x);
    };
    // the arm's axis points from Q towards the groove (local +x). The pin goes out on one side and back on the other.
    const psi = ph => { const p = P(ph), dx = p[0] - Q[0], dy = p[1] - Q[1], d = Math.hypot(dx, dy), beta = Math.atan2(dy, dx);
      const out = dx * -Math.sin(ph + PI * 0.5) + dy * Math.cos(ph + PI * 0.5); // sign of dd/dphi: going out or coming back
      return beta - along(clamp(d, L - r, L + r), out >= 0 ? 1 : -1); };
    const stad = []; for (let i = 0; i <= 40; i++) { const t = -PI / 2 + i / 40 * PI; stad.push([L + a + b * Math.cos(t), b * Math.sin(t)]); }
    for (let i = 0; i <= 40; i++) { const t = PI / 2 + i / 40 * PI; stad.push([L - a + b * Math.cos(t), b * Math.sin(t)]); }
    const disk = m.body(O[0], O[1], 0); m.hitCircle(disk, Rd); m.pivot(disk, O[0], O[1], m.ground, { hidden: true, noMount: true });
    m.draw(disk, R => { R.circle(0, 0, Rd, 'iron', 1.2); R.circle(0, 0, 3.4, 'steel', 1); R.line(0, 3.4, 0, r - 2.5, 1.4); });
    const arm = m.kin(Q[0], Q[1], psi(0), 3); arm.label = 'vibrating arm';
    m.draw(arm, R => {
      const g = R.g, w = b + gw + 2.6;
      g.beginPath(); g.arc(L + a, 0, w, -PI / 2, PI / 2); g.arc(L - a, 0, w, PI / 2, 3 * PI / 2); g.closePath(); R.fillStroke('steel', 1.2);
      R.poly([[0, -2.4], [L - a - w + 1, -3.6], [L - a - w + 1, 3.6], [0, 2.4]], 'steel', 1.1);
      R.rect(-2, -2.2, -8, 4.4, 'steel', 1.1);
      R.circle(0, 0, 4, 'steel', 1.2); R.circle(0, 0, 2.6, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, 2.6, 0, TAU, 20), 1.1);
      groove(R, stad, gw, true, 'steel', true); // cut in the back face: hidden lines
    });
    m.script(arm, ph => ({ x: Q[0], y: Q[1], a: psi(ph) }));
    m.drawOver(R => { const p = P(m.phase()); R.circle(p[0], p[1], gw - 0.1, 'brass', 1); R.circle(p[0], p[1], R.lw(1.2), 'ink', 0.5);
      R.g.save(); R.g.setLineDash([R.lw(3), R.lw(2)]); R.circle(O[0], O[1], 3.4, null, 0.8); R.g.restore(); });
    m.drive(disk, 0.9);
    m.trail(arm, -10, 0, { max: 500 });
    m.touch('crank pin stays on the centre line of the endless groove', mm => { const p = P(mm.phase()), A = arm.body.getAngle(), q = rotP([p[0] - Q[0], p[1] - Q[1]], -A);
      const sx = clamp(q[0], L - a, L + a); return Math.hypot(q[0] - sx, q[1]) - b; }, 0.02);
    m.measure('Arm', () => 'out along one side of the groove, back along the other');
    let y0 = -Rd - 3, y1 = Rd + 3; const wv = b + gw + 2.6; // the view takes in the arm's whole swing
    for (let i = 0; i < 360; i++) { const A = psi(i / 360 * TAU); for (const q of [[L + a + wv, 0], [L - a - wv, 0], [L + a, wv], [L + a, -wv], [L - a, wv], [L - a, -wv]]) { const p = rotP(q, A); y0 = Math.min(y0, Q[1] + p[1] - 2); y1 = Math.max(y1, Q[1] + p[1] + 2); } }
    m.setView(-Rd - 3, y0, D + 16, y1);
    m.analysis = {
      input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Arm', unit: '°', fn: () => arm.body.getAngle() * 180 / PI }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel']
    };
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
  S[98] = endlessGroove();
  S[98].params = [
    { key: 'r', label: 'Crank radius', min: 6, max: 20, step: 0.5, value: 13, unit: 'mm' },
    { key: 'D', label: 'Shaft to the arm’s pivot', min: 24, max: 60, step: 0.5, value: 34, unit: 'mm' },
    { key: 'b', label: 'Half the spread of the groove (out and back paths)', min: 1.5, max: 8, step: 0.1, value: 4.2, unit: 'mm' }
  ];
  S[98].feasible = p => {
    const L = Math.hypot(p.D, 2);
    if (p.b >= p.r - 1) return 'The groove is wider than the crank’s throw: the pin would never reach its ends. Narrow it or lengthen the crank.';
    if (L - p.r - p.b - 1.3 - 2.6 < 5) return 'The groove would run into the arm’s pivot: move the pivot further from the shaft or shorten the crank.';
    return null;
  };
})();
