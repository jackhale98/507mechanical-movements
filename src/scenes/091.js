/* No. 91. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): stroke (side of the triangle), hub radius. */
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
  /* ================= 91: triangular eccentric ================= */
  // A curved triangle of constant breadth (each side an arc struck from the opposite corner) turns about one corner, which is rounded
  // into the hub, between the two flat faces of a yoke. Breadth w + 2 rho is the same in every direction, so both faces always touch:
  // the yoke stands while the arc about the shaft (or the hub) bears, and moves while a corner sweeps across.
  const triEccentric = (o = {}) => m => {
    const P = m.params, w = P.w ?? o.w ?? 20, rho = P.rho ?? o.rho ?? 3.2, H = w + 2 * rho, s3 = Math.sqrt(3) / 2;
    const V = [[0, 0], [-w / 2, w * s3], [w / 2, w * s3]];
    const inWedge = (u, i) => { const j = (i + 1) % 3, k = (i + 2) % 3, a = [V[j][0] - V[i][0], V[j][1] - V[i][1]], b = [V[k][0] - V[i][0], V[k][1] - V[i][1]];
      const cr = (p, q) => p[0] * q[1] - p[1] * q[0]; return cr(a, u) * cr(a, b) >= 0 && cr(b, u) * cr(b, a) >= 0; };
    const supPt = u => { let best = null, hb = -1e9; // the outline point whose outward normal is u
      for (let i = 0; i < 3; i++) { const d = V[i][0] * u[0] + V[i][1] * u[1];
        if (inWedge(u, i) && d + w > hb) { hb = d + w; best = [V[i][0] + (w + rho) * u[0], V[i][1] + (w + rho) * u[1]]; }
        if (inWedge([-u[0], -u[1]], i) && d > hb) { hb = d; best = [V[i][0] + rho * u[0], V[i][1] + rho * u[1]]; } }
      return { p: best, h: hb + rho }; };
    const prof = []; for (let i = 0; i < 720; i++) { const t = i / 720 * TAU; prof.push(supPt([Math.cos(t), Math.sin(t)]).p); }
    const O = [0, 0];
    const cam = m.body(O[0], O[1], 0); m.hitCircle(cam, w * 0.6, 0, w * 0.5); m.pivot(cam, O[0], O[1], m.ground, { hidden: true, noMount: true });
    m.draw(cam, R => { R.poly(prof, 'iron', 1.2); R.circle(0, 0, rho * 0.62, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, rho * 0.62, 0, TAU, 24), 1.2); R.line(0, rho * 0.7, 0, w * 0.55, 0.7); });
    const hUp = ph => supPt(rotP([0, 1], -ph)).h; // height of the cam's top above the shaft
    const Y = ph => O[1] + hUp(ph) - H / 2;        // the yoke's centre
    const hw = w + rho + 1.8, th = 3.2, rodW = 3.4, rodL = w + 12;
    const yoke = m.kin(0, Y(0), 0, 3); yoke.label = 'yoke';
    m.draw(yoke, R => {
      const g = R.g, bx = hw + th, by = H / 2 + th;
      g.beginPath(); g.moveTo(-bx, -by); g.quadraticCurveTo(-bx - 2.5, 0, -bx, by); g.lineTo(bx, by); g.quadraticCurveTo(bx + 2.5, 0, bx, -by); g.closePath();
      g.moveTo(-hw, -H / 2); g.lineTo(hw, -H / 2); g.lineTo(hw, H / 2); g.lineTo(-hw, H / 2); g.closePath(); R.fillStroke('steel', 1.2);
      R.rect(-hw + 2, H / 2 - 1.1, 2 * hw - 4, 1.1, 'brass', 0.8); R.rect(-hw + 2, -H / 2, 2 * hw - 4, 1.1, 'brass', 0.8); // wearing strips: the faces the cam bears on
      R.rect(-rodW / 2, by, rodW, rodL, 'steel', 1.1); R.rect(-rodW / 2, -by - rodL, rodW, rodL, 'steel', 1.1);
    });
    m.script(yoke, ph => ({ x: 0, y: Y(ph), a: 0 }));
    const gy = H / 2 + th + w / 2 + 1; // guides: the rods stay in them over the whole stroke
    m.drawUnder(R => { for (const s of [1, -1]) { R.guide(-rodW / 2 - 0.6, s * gy, -rodW / 2 - 0.6, s * (gy + rodL - w - 2), -1); R.guide(rodW / 2 + 0.6, s * gy, rodW / 2 + 0.6, s * (gy + rodL - w - 2), 1); } });
    m.drawOver(R => R.pinAt(O[0], O[1]));
    m.drive(cam, 1.0);
    // checks: both faces bear on the outline (measured from the drawn outline, not from the support formula)
    const ext = (ph, s) => { let b = -1e9; for (const q of prof) { const p = rotP(q, ph); b = Math.max(b, s * p[1]); } return b; };
    m.touch('cam bears on the upper face', mm => { const ph = mm.phase(); return ext(ph, 1) - (yoke.body.getPosition().y + H / 2); }, 0.03);
    m.touch('cam bears on the lower face', mm => { const ph = mm.phase(); return -ext(ph, -1) - (yoke.body.getPosition().y - H / 2); }, 0.03);
    const yy = mm => yoke.body.getPosition().y, inDwell = (c, half) => mm => Math.abs(K.wrap(mm.phase() - c)) < half;
    m.rel('yoke stands at the top while the arc about the shaft bears', mm => mm.phase(), yy, 0, 0.02, inDwell(0, deg(28)));
    m.rel('yoke stands at the bottom while the hub bears', mm => mm.phase(), yy, 0, 0.02, inDwell(PI, deg(28)));
    m.measure('Yoke', () => 'stands 60°, moves 120°, stands 60°, returns 120° (stroke ' + w + ' mm)');
    m.setView(-hw - th - 6, -(H / 2 + th + rodL + w / 2 - 6), hw + th + 6, H / 2 + th + rodL + w / 2 - 6);
    m.analysis = {
      input: { label: 'Eccentric', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Yoke', unit: 'mm', fn: yy }],
      keys: ['travel', 'dwell', 'ratio', 'accel'],
      extra: [{ label: 'Breadth of the eccentric (inside of the yoke)', unit: 'mm', reduce: 'value', fn: () => H }],
      notes: ['The yoke’s speed jumps where a corner of the triangle takes over from an arc: it starts and stops with a knock, worse the faster the shaft turns.']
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
  S[91] = triEccentric();
  S[91].params = [
    { key: 'w', label: 'Stroke (side of the triangle)', min: 8, max: 34, step: 0.5, value: 20, unit: 'mm' },
    { key: 'rho', label: 'Hub radius (rounding of the corners)', min: 1.5, max: 8, step: 0.1, value: 3.2, unit: 'mm' }
  ];
  S[91].feasible = p => p.rho > p.w * 0.35 ? 'The hub is too large for the triangle: its corners would vanish into it and the yoke would barely stop. Keep the hub radius under a third of the stroke.' : null;
})();
