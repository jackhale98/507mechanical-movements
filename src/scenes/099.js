/* No. 99. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pitch of the spiral (feed per turn), disk radius. */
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
  /* ================= 99: spiral feed guide ================= */
  // An Archimedean spiral rib on the face of the disk; the follower's stud lies between two turns, so each turn of the disk
  // moves it one pitch along its guide (the drill's feed). The disk turns several times one way, then back.
  const spiralFeed = (o = {}) => m => {
    const P = m.params, Rd = P.R ?? o.R ?? 30, r0 = o.r0 ?? 6, pf = P.pitch ?? o.pitch ?? 4.4, rw = o.rib ?? 0.55, turns = (o.turns ?? 5.2) * (4.4 / pf) * (Rd - r0 - 1.12) / 22.88; // 5.2 turns at Brown's, filling the disk
    const k = pf / TAU, pin = pf / 2 - rw - 0.08;
    const spiral = []; for (let i = 0; i <= 900; i++) { const t = i / 900 * turns * TAU; spiral.push([(r0 + k * t) * Math.cos(t), (r0 + k * t) * Math.sin(t)]); }
    const disk = m.body(0, 0, 0); m.hitCircle(disk, Rd); m.pivot(disk, 0, 0, m.ground, { hidden: true, noMount: true });
    m.draw(disk, R => { R.circle(0, 0, Rd, 'iron', 1.2); R.circle(0, 0, Rd - 1.6, null, 0.6); rib(R, spiral, rw, 'steel'); R.circle(0, 0, 3.6, 'steel', 1.1); R.hatchPoly(K.arcPts(0, 0, 3.6, 0, TAU, 24), 1.1); });
    // the stud is at the bottom (world angle -90°); material angle there is -pi/2 - phi
    const tMid = turns * TAU * 0.5, n0 = Math.round((tMid + PI / 2) / TAU);
    const rf = ph => r0 + k * (-PI / 2 - ph + n0 * TAU) + pf / 2;
    const fol = m.kin(0, -rf(0), 0, 4); fol.label = 'feed slide';
    const yb = -Rd - 7;
    m.draw(fol, R => { R.circle(0, 0, pin + 1.6, 'brass', 1.1); R.circle(0, 0, pin, 'steel', 1); R.circle(0, 0, R.lw(1.3), 'ink', 0.5); R.rect(-1.4, -pin - 1.6, 2.8, -10, 'steel', 1); });
    m.script(fol, ph => ({ x: 0, y: -rf(ph), a: 0 }));
    m.drawOver(R => { const y = -rf(m.phase()); R.rect(-1.4, y - pin - 11.6, 2.8, 0, 'steel', 1); R.rect(-1.4, yb - 6, 2.8, y - pin - 11.6 - (yb - 6), 'steel', 1); R.rect(-6, y - pin - 11.6 - 5.5, 12, 5.5, 'iron', 1.1); R.hatchRect(-6, y - pin - 11.6 - 5.5, 12, 5.5, 1.5); });
    m.drawUnder(R => { R.guide(-6.6, yb + 8, -6.6, -Rd - 26, -1); R.guide(6.6, yb + 8, 6.6, -Rd - 26, 1); R.pinAt(0, 0); });
    m.drive(disk, 2.2); const sw = 1.9 * TAU; m.swing = [-sw, sw];
    const fy = mm => fol.body.getPosition().y;
    m.rel('stud moves one pitch per turn of the disk, towards the centre as the disk turns anticlockwise', disk, fy, k, 0.01);
    m.touch('stud bears between two turns of the rib', mm => { const p = rotP([0, fy(mm)], -disk.body.getAngle()); return distPoly(p, spiral, false) - (pf / 2); }, 0.05);
    m.measure('Feed', () => pf + ' mm per turn');
    m.setView(-Rd - 4, -Rd - 28, Rd + 4, Rd + 3);
    m.analysis = {
      input: { label: 'Disk', unit: '°', fn: () => disk.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Feed slide', unit: 'mm', fn: fy }],
      keys: ['ratio', 'ma'],
      ma: { label: 'Feed thrust ÷ force at the disk’s rim (no friction)', scale: Rd },
      extra: [{ label: 'Feed per turn', unit: 'mm', reduce: 'value', fn: () => pf }]
    };
    { // force: friction where the rib slides past the stud, μ ≈ 0.1: efficiency tan λ ÷ tan(λ + φ), λ the rib's slant (feed per turn ÷
      // circumference) at the stud's radius; taken at mid-feed, it falls toward the centre and rises toward the rim
      const phi = Math.atan(0.1), ef = r => Math.tan(Math.atan(k / r)) / Math.tan(Math.atan(k / r) + phi), rM = rf(0), rO = Math.min(Rd - 1, r0 + k * turns * TAU), rI = r0 + pf / 2;
      m.analysis.eff = ef(rM);
      m.analysis.notes = [`Efficiency allowed for: ${Math.round(100 * ef(rM))}%, at mid-feed (the rib slants ${(Math.atan(k / rM) * 180 / PI).toFixed(1)}° there), with a friction coefficient of about 0.1 between rib and stud: tan λ ÷ tan(λ + φ). It runs from about ${Math.round(100 * ef(rO))}% at the rim to ${Math.round(100 * ef(rI))}% near the centre; the slide’s own guides are not counted.`];
      m.analysis.warns = ['Self-locking: the rib slants far less than the angle of friction, so a push on the feed slide cannot turn the disk back.']; }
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
  // gear outline with only some teeth (keep(i) for tooth i, whose centre is at i * 2pi/z); the rest cut down to the root circle
  function mutilated(z, r, mm, keep) { const pts = MK.gearOutline(z, r, mm, false), rf = r - 1.25 * mm;
    return pts.map((q, j) => { const i = Math.floor(j / 7); if (keep(i)) return q; const a = Math.atan2(q[1], q[0]); return [rf * Math.cos(a), rf * Math.sin(a)]; }); }
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  S[99] = spiralFeed();
  S[99].params = [
    { key: 'pitch', label: 'Pitch of the spiral (feed per turn)', min: 2, max: 5, step: 0.1, value: 4.4, unit: 'mm' },
    { key: 'R', label: 'Disk radius', min: 27, max: 44, step: 0.5, value: 30, unit: 'mm' }
  ];
  S[99].feasible = p => (5.2 * (4.4 / p.pitch) * (p.R - 6 - 1.12) / 22.88 < 5) ? 'The spiral has too few turns on this disk for the slide’s travel (the disk turns nearly two turns each way): use a larger disk or a finer pitch.' : null;
})();
