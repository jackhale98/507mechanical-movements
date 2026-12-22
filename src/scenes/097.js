/* No. 97. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): least radius, lift, roller radius, cam radius. */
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
  /* ================= 97: grooved heart cam ================= */
  // The groove's centre line is the heart of uniform motion r = r0 + lift * u (u rising and falling linearly with the angle); the
  // groove is that line swept by the roller, so the roller touches both walls. The follower rod lies to the right, as Brown draws it.
  const groovedHeart = (o = {}) => m => {
    const P = m.params, Rd = P.R ?? o.R ?? 31, r0 = P.r0 ?? o.r0 ?? 8.5, lift = P.lift ?? o.lift ?? 15, rho = P.rho ?? o.rho ?? 1.9, N = 720;
    const rr = t => { const u = mod(t, TAU); return r0 + lift * (u < PI ? u / PI : 2 - u / PI); };
    const centre = []; for (let i = 0; i < N; i++) { const t = i / N * TAU; centre.push([rr(t) * Math.cos(t), rr(t) * Math.sin(t)]); }
    const cam = m.body(0, 0, 0); m.hitCircle(cam, Rd); m.pivot(cam, 0, 0, m.ground, { hidden: true, noMount: true });
    m.draw(cam, R => { R.circle(0, 0, Rd, 'iron', 1.2); groove(R, centre, rho, true); R.circle(0, 0, 4.2, 'steel', 1.1); R.circle(0, 0, 1.8, 'paper', 1); R.line(0, 4.2, 0, r0 - rho - 1, 1.4); });
    const X = ph => rr(-ph); // the roller sits on the centre line where it crosses the follower's line (angle 0)
    const L = 30, fol = m.kin(X(0), 0, 0, 4); fol.label = 'follower';
    m.draw(fol, R => { R.rect(0, -1.6, L + Rd, 3.2, 'steel', 1.1); R.circle(0, 0, rho + 0.7, 'steel', 1.1); R.circle(0, 0, rho - 0.15, 'brass', 1); R.circle(0, 0, R.lw(1.3), 'ink', 0.5); });
    m.script(fol, ph => ({ x: X(ph), y: 0, a: 0 }));
    m.drawUnder(R => { R.guide(Rd + 3, 2.2, Rd + 15, 2.2, -1); R.guide(Rd + 3, -2.2, Rd + 15, -2.2, 1); });
    m.drawOver(R => R.pinAt(0, 0));
    m.drive(cam, 0.9);
    const fx = mm => fol.body.getPosition().x;
    m.touch('roller centre stays on the groove centre line', mm => distPoly(rotP([fx(mm), 0], -cam.body.getAngle()), centre), 0.03);
    const t = mm => mod(-mm.phase(), TAU), away = (a, b) => mm => { const u = t(mm); return u > a && u < b; };
    m.rel('follower moves out uniformly (lift per half turn)', mm => mm.phase(), fx, lift / PI, 0.01, away(PI + 0.05, TAU - 0.05));
    m.rel('follower returns uniformly', mm => mm.phase(), fx, -lift / PI, 0.01, away(0.05, PI - 0.05));
    m.measure('Follower', () => 'uniform speed out and back, stroke ' + lift + ' mm');
    m.setView(-Rd - 3, -Rd - 3, Rd + 17, Rd + 3);
    m.analysis = {
      input: { label: 'Cam', unit: '°', fn: () => cam.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Follower', unit: 'mm', fn: fx }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Pressure angle, greatest', unit: '°', reduce: 'max', fn: mm => { const r = fx(mm); return Math.atan2(lift / PI, r) * 180 / PI; },
        warn: v => v > 35 ? 'The groove meets the roller at a steep slant: much of the push goes into the guides and the groove walls instead of the follower.' : null }],
      notes: ['A heart of uniform motion reverses the follower instantly at both ends of the stroke: fine at low speed, a knock at high speed.']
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
  S[97] = groovedHeart();
  S[97].params = [
    { key: 'r0', label: 'Least radius of the groove', min: 7.5, max: 14, step: 0.5, value: 8.5, unit: 'mm' },
    { key: 'lift', label: 'Lift (stroke)', min: 3, max: 21, step: 0.5, value: 15, unit: 'mm' },
    { key: 'rho', label: 'Roller radius', min: 1, max: 3.5, step: 0.1, value: 1.9, unit: 'mm' },
    { key: 'R', label: 'Cam plate radius', min: 26, max: 48, step: 0.5, value: 31, unit: 'mm' }
  ];
  S[97].feasible = p => {
    if (p.r0 + p.lift + p.rho + 2 > p.R) return 'The groove runs off the edge of the plate: make the plate larger, or the lift or least radius smaller.';
    if (p.r0 - p.rho - 1 < 4.2) return 'The groove would cut into the hub: increase the least radius or use a smaller roller.';
    return null;
  };
})();
