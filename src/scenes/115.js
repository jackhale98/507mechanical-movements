/* No. 115. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): teeth, module, swing of the wheels. */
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
  /* ================= 115: two equal wheels and a double rack ================= */
  // Two equal wheels gear together; the upper drives the upper rack, the lower the lower rack. They turn opposite ways and so push
  // both racks the same way with equal force and speed. The wheels are turned to and fro.
  const doubleRack = (o = {}) => m => {
    const P = m.params, z = P.z ?? o.z ?? 14, mm = P.module ?? o.module ?? 2, r = mm * z / 2, p = PI * mm, A = P.stroke != null ? P.stroke / (2 * r) : o.amp ?? 1.6; // Brown's: the wheels swing 1.6 rad each way, a stroke of 44.8
    m.baseSpeed = 0.7;
    const th = t => A * Math.sin(t);
    const up = m.kin(0, r, 0, 3), lo = m.kin(0, -r, 0, 3); up.label = 'upper wheel'; lo.label = 'lower wheel';
    for (const g of [up, lo]) m.draw(g, R => { R.gearBody(gearPts(z, r, mm), r, mm, 'brass', 'solid', 2.2); R.hatchPoly(K.arcPts(0, 0, 2.2, 0, TAU, 20), 1); });
    m.script(up, t => ({ x: 0, y: r, a: th(t) }));
    m.script(lo, t => ({ x: 0, y: -r, a: -th(t) - PI / z }));
    const a = r * A + 2 * p - 6, b = 2 * r + 1.25 * mm + 2, wt = 3.4;
    const gT = r * PI / 2 - p / 2, gB = r * (PI / 2 - PI / z) - p / 2; // rack spaces (less p/2), from the wheels' tooth phases at rest
    const fr = m.kin(0, 0, 0, 2); fr.label = 'double rack';
    m.draw(fr, R => { oblongFrame(R, a, b, wt, 10); rackAt(R, -a - 4, a + 4, 2 * r, -1, gT + p / 2, mm, b - 2 * r, 'iron'); rackAt(R, -a - 4, a + 4, -2 * r, 1, gB + p / 2, mm, b - 2 * r, 'iron'); });
    m.script(fr, t => ({ x: -r * th(t), y: 0, a: 0 }));
    m.addPin(up, m.ground, 0, r); m.addPin(lo, m.ground, 0, -r);
    const fx = mm2 => fr.body.getPosition().x;
    const fwd = mm2 => Math.cos(mm2.phase()) > 0.05; // one way of the swing: both ways sum to nothing
    m.rel('wheels gear together: equal and opposite turning', up, lo, -1, 0.001, fwd);
    m.rel('the racks travel at the pitch radius per radian, to the left as the upper wheel turns anticlockwise', up, fx, -r, 0.001, fwd);
    m.touch('upper wheel and upper rack: pitch circle on pitch line', mm2 => (2 * r) - (up.body.getPosition().y + r), 0.001);
    m.touch('the wheels mesh at r1 + r2', mm2 => up.body.getPosition().y - lo.body.getPosition().y - 2 * r, 0.001);
    m.measure('Force and speed', () => 'equal on both racks');
    m.setView(-a - b - wt - 12 - r * A, -b - wt - 4, a + b + wt + 12 + r * A, b + wt + 4);
    m.analysis = {
      input: { label: 'Upper wheel', unit: '°', fn: () => up.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Double rack', unit: 'mm', fn: fx }, { label: 'Lower wheel', unit: '°', fn: () => lo.body.getAngle() * 180 / PI, force: false /* no force block: in Brown both wheels drive the rack; the lower one is not a load */ }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Rack travel per turn of the wheels', unit: 'mm', reduce: 'value', fn: () => TAU * r }]
    };
  };
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  S[115] = doubleRack();
  S[115].feasible = p => p.stroke / (p.module * p.z) > PI ? 'The wheels would have to turn more than half a turn each way: use larger wheels or a shorter stroke.' : null;
  S[115].params = [
    { key: 'z', label: 'Teeth on each wheel', min: 8, max: 30, step: 1, value: 14, unit: '' },
    { key: 'module', label: 'Module (pitch diameter ÷ teeth)', min: 1, max: 3, step: 0.1, value: 2, unit: 'mm' },
    { key: 'stroke', label: 'Stroke of the racks', min: 10, max: 90, step: 0.1, value: 44.8, unit: 'mm' }
  ];
})();
