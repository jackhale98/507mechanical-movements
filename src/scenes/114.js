/* No. 114. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): teeth (half of them cut away), module. */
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
  /* ================= 114: mutilated pinion and two racks ================= */
  // Teeth on half the pinion: for half a turn they drive the upper rack (the frame goes left), for the other half the lower rack
  // (it comes back). Uniform turning gives uniform travel each way. Rack teeth are placed so that every tooth meets a space.
  const mutilatedRacks = (o = {}) => m => {
    const P = m.params, z = P.z ?? o.z ?? 16, mm = P.module ?? o.module ?? 1.6, r = mm * z / 2, p = PI * mm, half = z / 2, x0 = r * PI / 2;
    const step = TAU / z, cs = i => (i + 0.5) * step; // tooth centres over the first half turn
    const outl = mutilated(z, r, mm, i => i < half).map(q => rotP(q, step / 2));
    const pin = m.body(0, 0, 0); m.hitCircle(pin, r); m.pivot(pin, 0, 0, m.ground, { hidden: true, noMount: true });
    m.draw(pin, R => { R.poly(outl, 'brass', 1.15); R.circle(0, 0, r * 0.45, 'brass', 0.8); R.circle(0, 0, 2.4, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 2.4, 0, TAU, 20), 1); R.line(0, 2.4, 0, r * 0.45, 1.2); });
    const X = ph => { const q = mod(ph + PI / 2, TAU); return q < PI ? x0 - r * q : x0 - r * PI + r * (q - PI); };
    const top = ph => mod(ph + PI / 2, TAU) < PI;
    const a = x0 + 2 * p, b = r + 1.25 * mm + 2.2, th = 3.4;
    const fr = m.kin(X(0), 0, 0, 2); fr.label = 'frame';
    // top rack spaces (frame coordinates): x0 - r PI + r cs(i) ... see the derivation in the notes: X_T(c) = r PI - x0 - r c, X_B(c) = -x0 + r c
    const gT = PI * r - x0 - r * cs(0), gB = -x0 + r * cs(0); // rack spaces where the pinion's teeth come
    m.draw(fr, R => { oblongFrame(R, a, b, th, 12); rackAt(R, -a - 2, a + 2, r, -1, gT, mm, b - r, 'iron'); rackAt(R, -a - 2, a + 2, -r, 1, gB, mm, b - r, 'iron'); });
    m.script(fr, ph => ({ x: X(ph), y: 0, a: 0 }));
    m.drawOver(R => R.pinAt(0, 0));
    m.drive(pin, 1.0);
    const fx = mm2 => fr.body.getPosition().x, near = ph => { const q = mod(ph + PI / 2, PI); return q > 0.12 && q < PI - 0.12; };
    m.rel('teeth on the upper rack: the frame goes left at the pitch radius per radian', pin, fx, -r, 0.01, mm2 => top(mm2.phase()) && near(mm2.phase()));
    m.rel('teeth on the lower rack: it comes back at the same speed', pin, fx, r, 0.01, mm2 => !top(mm2.phase()) && near(mm2.phase()));
    m.touch('the engaged rack rolls on the pitch circle without slip', mm2 => { const ph = pin.body.getAngle(), q = mod(ph + PI / 2, TAU), c = top(ph) ? PI / 2 - ph : -PI / 2 - ph;
      const X0 = top(ph) ? PI * r - x0 - r * mod(c, TAU) : -x0 + r * mod(c, TAU); return (top(ph) ? 0 : 0) + (-fx(mm2) - X0) - (top(ph) ? 0 : 0); }, 0.02);
    m.measure('Frame', () => 'left for half a turn, right for the other half');
    m.setView(-a - b - th - 12 - x0, -b - th - 6, a + b + th + 12 + x0, b + th + 6);
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: () => pin.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Frame', unit: 'mm', fn: fx }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Stroke (half the pitch circumference)', unit: 'mm', reduce: 'value', fn: () => PI * r }],
      notes: ['The frame reverses at once when the last tooth leaves one rack and the first meets the other: a knock at every reversal, so it suits slow work.']
    };
  };
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  S[114] = mutilatedRacks();
  S[114].params = [
    { key: 'z', label: 'Teeth on the full pinion (half are cut away)', min: 8, max: 32, step: 2, value: 16, unit: '' },
    { key: 'module', label: 'Module (pitch diameter ÷ teeth)', min: 0.8, max: 2.4, step: 0.1, value: 1.6, unit: 'mm' }
  ];
})();
