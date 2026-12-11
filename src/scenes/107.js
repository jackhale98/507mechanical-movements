/* No. 107. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): stroke, strokes per turn, drum radius, reversal. */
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
  // a drum seen side on (axis along x), its face cut with a groove x = f(s) (s = angle round the drum); the near face moves down for a
  // positive turn. Returns helpers. The groove is the developed centre line offset by rho each side, mapped to the view.
  function drumGroove(R, o, th) {
    const { Rd, W, f, rho } = o, g = R.g, x0 = -W / 2, x1 = W / 2;
    R.rect(x0, -Rd, W, 2 * Rd, o.fill || 'iron', 1.2);
    // a few faint lines running round the drum show it turning
    g.save(); g.beginPath(); g.rect(x0, -Rd, W, 2 * Rd); g.clip();
    for (let k = 0; k < 24; k++) { const sg = mod(k / 24 * TAU + th, TAU); if (sg > PI) continue; const y = Rd * Math.cos(sg); R.line(x0, y, x0 + 1.6, y, 0.5); R.line(x1 - 1.6, y, x1, y, 0.5); }
    const N = 260, walls = [[], []], cen = [];
    for (let i = 0; i <= N; i++) { const sg = i / N * PI, sm = sg - th, [x, dx] = f(sm), nrm = Math.hypot(Rd, dx);
      cen.push([x, Rd * Math.cos(sg)]);
      for (const [k, sd] of [[0, 1], [1, -1]]) { const u = Rd * sm - sd * rho * dx / nrm, xx = x + sd * rho * Rd / nrm, sv = u / Rd + th; if (sv >= 0 && sv <= PI) walls[k].push([xx, Rd * Math.cos(sv)]); } }
    const poly = walls[0].concat(walls[1].slice().reverse());
    R.poly(poly, 'paper', 0.01); R.polyline(walls[0], 'ink', 1.1); R.polyline(walls[1], 'ink', 1.1);
    g.restore();
    R.rect(x0 - 12, -1.6, 12, 3.2, 'steel', 1); R.rect(x1, -1.6, 12, 3.2, 'steel', 1);
    return cen;
  }
  // a follower pin in the groove at the top of the drum, carried by a slider on a rod hung from the ceiling (Brown's 106 and 107)
  const grooveCam = (o = {}) => m => {
    const P = m.params, n = P.n ?? o.n ?? 1, A = P.A ?? o.A ?? 8, e = P.e != null ? P.e / 100 : o.e ?? 0.07, Rd = P.R ?? o.R ?? 18, rho = o.rho ?? 1.5, W = o.W ?? 2 * A + 4 * rho + 6;
    const f = s => { const [v, dv] = triR(s * n / TAU, A, e); return [v, dv * n / TAU]; };
    const drv = m.body(-90, -90, 0); m.pivot(drv, -90, -90, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 0.5);
    m.drive(drv, o.speed ?? 0.8);
    const X = th => f(-th)[0], yRod = Rd + 9, yC = yRod + 12;
    const fol = m.kin(X(0), 0, 0, 4); fol.label = 'follower';
    m.draw(fol, R => { R.rect(-rho + 0.15, Rd - 2, 2 * rho - 0.3, yRod - Rd + 2, 'steel', 1.1); R.rect(-4, yRod - 3.4, 8, 6.8, 'brass', 1.2); R.circle(0, yRod, 1.9, 'paper', 1); });
    m.script(fol, th => ({ x: X(th), y: 0, a: 0 }));
    let cen = null;
    m.drawUnder(R => { const th = m.phase(); cen = drumGroove(R, { Rd, W, f, rho }, th); R.dash(-W / 2 - 14, 0, W / 2 + 14, 0); });
    m.drawOver(R => {
      const xa = A + 10;
      R.rect(-xa - 6, yRod - 1.4, 2 * xa + 12, 2.8, 'steel', 1.1);
      for (const x of [-xa, xa]) { R.rect(x - 2, yRod - 4, 4, yC - yRod + 4, 'iron', 1.1); }
      R.rect(-xa - 10, yC, 2 * xa + 20, 5, 'paper', 0.01); R.hatchRect(-xa - 10, yC, 2 * xa + 20, 5, 1.6); R.line(-xa - 10, yC, xa + 10, yC, 1.3);
    });
    const fx = mm => fol.body.getPosition().x;
    // the groove centre where it crosses the top (computed from the drawn centre line, s = -th there)
    m.touch('follower pin sits in the groove at the top of the drum', mm => { const th = mm.phase(), [x] = f(-th); return fx(mm) - x; }, 0.001);
    const lin = sgn => mm => { const u = mod(-mm.phase() * n / TAU, 1); return sgn > 0 ? (u > e + 0.01 && u < 0.5 - e - 0.01) : (u > 0.5 + e + 0.01 && u < 1 - e - 0.01); };
    m.rel('follower travels at uniform speed one way (stroke per ' + (n > 1 ? '1/' + n + ' ' : '') + 'half turn)', mm => mm.phase(), fx, -4 * A * n / TAU, 0.01, lin(1));
    m.rel('and at the same uniform speed back', mm => mm.phase(), fx, 4 * A * n / TAU, 0.01, lin(-1));
    m.measure('Strokes per turn of the cam', () => String(2 * n));
    m.setView(-W / 2 - 16, -Rd - 4, W / 2 + 16, yC + 6);
    m.analysis = {
      input: { label: 'Drum', unit: '°', fn: () => drv.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Follower', unit: 'mm', fn: fx }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Slant of the groove to the drum’s axis (pressure angle)', unit: '°', reduce: 'value', fn: () => slantDeg({ n, A, e, R: Rd }), digits: 0,
          warn: v => v > 55 ? 'The groove crosses the drum so steeply that the pin is pushed more against the groove’s side than along the follower: hard wear, and a risk of jamming.' : null },
        { label: 'Radius of the groove at a reversal (pin radius ' + rho + ')', unit: 'mm', reduce: 'value', fn: () => turnR({ n, A, e, R: Rd }) }]
    };
  };
  // the groove on the drum's developed surface: slant of the straight part, and the radius of the parabolic reversal
  const slantDeg = p => Math.atan(4 * p.A * p.n / (TAU * p.R)) * 180 / PI;
  const turnR = p => p.e * TAU * TAU * p.R * p.R / (4 * p.A * p.n * p.n);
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
  S[107] = grooveCam({ n: 4, A: 6, Rd: 20, e: 0.1, rho: 1.3, speed: 0.4 });
  S[107].params = [
    { key: 'A', label: 'Half the stroke, before the reversals are rounded', min: 2, max: 14, step: 0.5, value: 6, unit: 'mm' },
    { key: 'n', label: 'Double strokes per turn of the drum', min: 1, max: 6, step: 1, value: 4, unit: '' },
    { key: 'R', label: 'Drum radius', min: 8, max: 30, step: 0.5, value: 18, unit: 'mm' },
    { key: 'e', label: 'Share of each stroke spent reversing', min: 2, max: 24, step: 1, value: 10, unit: '%' }
  ];
  S[107].feasible = p => turnR({ n: p.n, A: p.A, e: p.e / 100, R: p.R }) < 1.3 + 0.3 ? 'The groove turns back more sharply than the pin can follow: lengthen the reversal, use a larger drum, a shorter stroke or fewer strokes per turn.' : null;
})();
