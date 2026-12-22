/* No. 108. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): traverse, turns per traverse, cylinder radius. */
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
  /* ---------- grooved drums: uniform travel with short rounded reversals ---------- */
  // triangle wave of period 1 in u, between -A and A, with parabolic reversals of half-width e (in u); value and slope
  const triR = (u, A, e) => { u = mod(u, 1); let v = u < 0.5 ? u : u - 1, sg = -1; // trough at u = 0
    if (u >= 0.25 && u < 0.75) { v = u - 0.5; sg = 1; } // peak at u = 0.5
    if (Math.abs(v) < e) return [sg * (A * (1 - 2 * e) - (2 * A / e) * v * v), sg * (-(4 * A / e) * v)];
    return [sg * (A - 4 * A * Math.abs(v)), sg * (-4 * A * Math.sign(v))]; };
  /* ================= 108: right- and left-hand grooves ================= */
  // An upright cylinder cut with a right-hand and a left-hand groove that run into each other at the ends: one endless groove that
  // rises over `revs` turns and comes back down over as many. The follower's pointed shoe (long enough to pass the crossings) is on a
  // carriage sliding on the upright rod at the left; it bears in the groove at the cylinder's left edge. A wheel at the foot drives it.
  const rlThread = (o = {}) => m => {
    const Pm = m.params, Rc = Pm.R ?? o.R ?? 10, H = Pm.H ?? o.H ?? 44, revs = Pm.revs ?? o.revs ?? 3.5, rho = o.rho ?? 1.2, e = o.e ?? 0.035, P = 2 * revs * TAU;
    const lead = H / revs, yB = -H / 2 - 7, yT = H / 2 + 7, xg = -Rc - 16;
    const F = s => { const [v, dv] = triR(s / P, H / 2, e); return [v, dv / P]; };
    const drv = m.body(-90, -90, 0); m.pivot(drv, -90, -90, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 0.5);
    m.drive(drv, 2.0);
    const sf = th => -PI / 2 - th, Yf = th => F(sf(th))[0];
    const car = m.kin(xg, Yf(0), 0, 4); car.label = 'follower';
    m.draw(car, R => { R.rect(-3, -4, 6, 8, 'brass', 1.2); R.poly([[3, -1.4], [-xg - Rc - 4, -0.9], [-xg - Rc + 1.1, 0], [-xg - Rc - 4, 0.9], [3, 1.4]], 'steel', 1.1); });
    m.script(car, th => ({ x: xg, y: Yf(th), a: 0 }));
    m.drawUnder(R => {
      const th = m.phase(), g = R.g;
      R.rect(xg - 1.2, yB, 2.4, yT - yB, 'steel', 1.1);                                 // the guide rod
      R.rect(-1.4, yB - 3, 2.8, yT - yB + 6, 'steel', 1);                               // the spindle
      R.rect(xg - 4, yT, -xg + Rc + 8, 3.4, 'iron', 1.2); R.rect(xg - 4, yB - 3.4, -xg + Rc + 8, 3.4, 'iron', 1.2);
      // the cylinder and its grooves: near face only (x = Rc sin(sigma), sigma = s + th)
      R.rect(-Rc, -H / 2 - 4, 2 * Rc, H + 8, 'iron', 1.2);
      g.save(); g.beginPath(); g.rect(-Rc, -H / 2 - 4, 2 * Rc, H + 8); g.clip();
      for (let j = 0; j < 2 * revs + 1; j++) {
        const walls = [[], []];
        for (let i = 0; i <= 120; i++) { const sg = -PI / 2 + i / 120 * PI, s0 = sg - th - j * TAU, [y, dy] = F(s0), nrm = Math.hypot(Rc, dy);
          for (const [k, sd] of [[0, 1], [1, -1]]) { const u = Rc * s0 + sd * rho * dy / nrm, yy = y - sd * rho * Rc / nrm, sv = u / Rc + th + j * TAU; if (sv >= -PI / 2 && sv <= PI / 2) walls[k].push([Rc * Math.sin(sv), yy]); } }
        if (walls[0].length > 1 && walls[1].length > 1) { R.poly(walls[0].concat(walls[1].slice().reverse()), 'paper', 0.01); R.polyline(walls[0], 'ink', 0.9); R.polyline(walls[1], 'ink', 0.9); }
      }
      g.restore();
      const rw = Rc + 4; K.drumSide(R, 0, yB + 3.4, 3.4, 2 * rw, th, { vertical: true, r: rw, teeth: true, pitch: 1.8, fill: 'brass', shaft: false });
    });
    const fy = mm => car.body.getPosition().y;
    // the groove, sampled once round its whole length, in (developed angle, height); the shoe tip must lie on it
    const ng = Math.max(2000, Math.ceil(P / 0.018)), gpts = []; for (let i = 0; i <= ng; i++) { const s = i / ng * P; gpts.push([s, F(s)[0]]); }
    m.touch('shoe bears in the groove at the left edge of the cylinder', mm => { const th = mm.phase(), s = mod(sf(th), P), y = fy(mm);
      let best = 1e9; for (let i = 0; i < gpts.length; i++) { const d = Math.abs(gpts[i][1] - y); if (Math.abs(gpts[i][0] - s) < 0.02 || Math.abs(gpts[i][0] - s - P) < 0.02) best = Math.min(best, d); } return best; }, 0.08);
    const u = mm => mod(sf(mm.phase()) / P, 1), lin = sgn => mm => sgn > 0 ? (u(mm) > e + 0.005 && u(mm) < 0.5 - e - 0.005) : (u(mm) > 0.5 + e + 0.005 && u(mm) < 1 - e - 0.005);
    m.rel('carriage moves at uniform speed one way, one lead per turn', mm => mm.phase(), fy, -lead / TAU, 0.01, lin(1));
    m.rel('and at the same speed back', mm => mm.phase(), fy, lead / TAU, 0.01, lin(-1));
    m.measure('Turns of the cylinder per stroke', () => String(revs));
    m.setView(xg - 8, yB - 8, Rc + 10, yT + 6);
    m.analysis = {
      input: { label: 'Cylinder', unit: '°', fn: () => drv.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Carriage', unit: 'mm', fn: fy }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      cycle: P,
      extra: [{ label: 'Travel per turn (the lead)', unit: 'mm', reduce: 'value', fn: () => lead },
        { label: 'Slant of the grooves to the cylinder’s axis', unit: '°', reduce: 'value', fn: () => Math.atan(TAU * Rc / lead) * 180 / PI, digits: 0 }]
    };
    { // a point in the groove: friction μ ≈ 0.1 where it slides along the groove's side: tan λ ÷ tan(λ + φ), λ the groove's slant across the cylinder
      const lam = Math.atan(lead / (TAU * Rc)), phi = Math.atan(0.1), ef = Math.tan(lam) / Math.tan(lam + phi);
      m.analysis.eff = ef;
      m.analysis.notes = [`Efficiency allowed for: ${Math.round(100 * ef)}%, from the groove’s slant (${(lam * 180 / PI).toFixed(1)}° across the cylinder) with a friction coefficient of about 0.1 between the point and the groove: tan λ ÷ tan(λ + φ). The carriage’s own guides are not counted.`]; }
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
  S[108] = rlThread();
  S[108].params = [
    { key: 'H', label: 'Traverse, before the reversals are rounded', min: 16, max: 70, step: 1, value: 44, unit: 'mm' },
    { key: 'revs', label: 'Turns of the cylinder per traverse', min: 1, max: 7, step: 0.5, value: 3.5, unit: '' },
    { key: 'R', label: 'Cylinder radius', min: 5, max: 18, step: 0.5, value: 10, unit: 'mm' }
  ];
  S[108].feasible = p => (p.H / p.revs) < 2 * 1.2 * 2.2 ? 'The turns of the groove would run into one another: the lead must be well over twice the groove’s width. Use fewer turns per traverse or a longer traverse.' : null;
})();
