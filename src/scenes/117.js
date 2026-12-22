/* No. 117. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pitch radius, half-stroke, roller radius, dwell. */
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
  /* ================= 117: cam acting between two rollers in a yoke ================= */
  // The rollers' centres lie on the cam's pitch curve r(phi) = R0 + e f(phi) at opposite ends of a diameter; f(phi + pi) = -f(phi), so
  // r(phi) + r(phi + pi) = 2 R0 and the two rollers, a fixed 2 R0 apart in the yoke, always both touch. The cam itself is the inner
  // envelope of the roller. f dwells at +1 and -1 (valve open, valve shut) with harmonic travel between. Rollers roll without slip.
  const camRollers = (o = {}) => m => {
    const P = m.params, R0 = P.R0 ?? o.R0 ?? 15, e = P.e ?? o.e ?? 4, rho = P.rho ?? o.rho ?? 4, rs = o.shaft ?? 4, dw = P.dwell != null ? deg(P.dwell) : o.dwell ?? deg(35), kk = (PI / 2) / (PI / 2 - dw);
    const g = u => { u = Math.abs(u); return u <= dw ? 1 : Math.cos(kk * (u - dw)); };
    const f = ph => { const u = K.wrap(ph); return Math.abs(u) <= PI / 2 ? g(u) : -g(K.wrap(u - PI)); };
    const rp = ph => R0 + e * f(ph), pitch = ph => [rp(ph) * Math.cos(ph), rp(ph) * Math.sin(ph)];
    const N = 1440, prof = [];
    for (let i = 0; i < N; i++) { const ph = i / N * TAU, a = pitch(ph - 1e-4), b = pitch(ph + 1e-4), tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty), c = pitch(ph); prof.push([c[0] - rho * ty / L, c[1] + rho * tx / L]); }
    const cam = m.body(0, 0, 0); m.hitCircle(cam, R0); m.pivot(cam, 0, 0, m.ground, { hidden: true, noMount: true });
    m.draw(cam, R => { R.poly(prof, 'iron', 1.2); R.circle(0, 0, rs, 'steel', 1.1); R.hatchPoly(K.arcPts(0, 0, rs, 0, TAU, 28), 1.4); R.line(rs, 0, R0 - e - rho - 0.8, 0, 1.2); });
    const Y = th => e * f(PI / 2 - th); // the yoke's rise
    // roller turning, tabulated once over a turn of the cam: d(psi) = ((k x Q) . t - vC . t) / rho, t = k x n, n from roller centre to contact
    const rollTab = sgn => { const M = 2048, tab = new Float64Array(M + 1); let acc = 0;
      const C = th => [0, sgn * R0 + Y(th)], Q = th => { const ph = sgn * PI / 2 - th, a = pitch(ph - 1e-4), b = pitch(ph + 1e-4), tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty);
        const nw = rotP([ty / L, -tx / L], th), c = C(th); return [c[0] - rho * nw[0], c[1] - rho * nw[1]]; }; // contact: along the pitch curve's normal
      for (let i = 0; i < M; i++) { const th = (i + 0.5) / M * TAU, dt = 1e-4, c = C(th), q = Q(th), n = [(q[0] - c[0]) / rho, (q[1] - c[1]) / rho], t = [-n[1], n[0]];
        const vC = [(C(th + dt)[0] - C(th - dt)[0]) / (2 * dt), (C(th + dt)[1] - C(th - dt)[1]) / (2 * dt)], kq = [-q[1], q[0]];
        acc += ((kq[0] * t[0] + kq[1] * t[1]) - (vC[0] * t[0] + vC[1] * t[1])) / rho * TAU / M; tab[i + 1] = acc; }
      return th => { const k = Math.floor(th / TAU), fr = (th - k * TAU) / TAU * M, i = Math.min(M - 1, Math.floor(fr)), u = fr - i; return k * tab[M] + tab[i] * (1 - u) + tab[i + 1] * u; }; };
    const yoke = m.kin(0, Y(0), 0, 3); yoke.label = 'yoke';
    const W = R0 + e + 3, hT = R0 + rho + 2;
    m.draw(yoke, R => {
      for (const sx of [-1, 1]) R.rect(sx * W - 1.1, -hT - 2, 2.2, 2 * hT + 4, 'steel', 1);
      for (const sy of [-1, 1]) { R.rect(-W - 3, sy * hT - (sy < 0 ? 3.4 : 0), 2 * W + 6, 3.4, 'iron', 1.2); R.poly([[-rho - 1, sy * hT], [rho + 1, sy * hT], [1.6, sy * R0], [-1.6, sy * R0]], 'iron', 1); }
      R.rect(-2.2, hT + 3.4, 4.4, 14, 'steel', 1.1); R.rect(-2.2, -hT - 3.4, 4.4, -30, 'steel', 1.1); R.rect(-12, -hT - 37.4, 24, 4, 'brass', 1.2); // the rod to the valve
    });
    m.script(yoke, th => ({ x: 0, y: Y(th), a: 0 }));
    const rolls = [1, -1].map(sg => { const ro = m.kin(0, sg * R0 + Y(0), 0, 4), tab = rollTab(sg); ro.label = sg > 0 ? 'upper roller' : 'lower roller';
      m.draw(ro, R => { R.circle(0, 0, rho, 'steel', 1.2); R.circle(0, 0, rho * 0.55, null, 0.6); R.line(rho * 0.55, 0, rho - 0.4, 0, 1.2); R.circle(0, 0, 1, 'paper', 1); });
      m.script(ro, th => ({ x: 0, y: sg * R0 + Y(th), a: tab(th) })); return ro; });
    m.drawUnder(R => { const gy = 0; for (const sx of [-1, 1]) { R.rect(sx * W - 3, gy - 6, 6, 12, 'iron', 1.1); } });
    m.drawOver(R => { for (const sx of [-1, 1]) { R.rect(sx * W - 3, -6, 6, 12, 'iron', 1.1); R.hatchRect(sx * W - 3, -6, 6, 12, 1.6); } R.guide(-2.8, -hT - 21, -2.8, -hT - 10, -1); R.guide(2.8, -hT - 21, 2.8, -hT - 10, 1); });
    m.drive(cam, 0.9);
    const yy = mm => yoke.body.getPosition().y;
    for (const [i, sg] of [[0, 1], [1, -1]]) m.touch((sg > 0 ? 'upper' : 'lower') + ' roller touches the cam', mm => { const c = rolls[i].body.getPosition(), q = rotP([c.x, c.y], -cam.body.getAngle()); return distPoly(q, prof) - rho; }, 0.03);
    const at = (c) => mm => Math.abs(K.wrap(PI / 2 - mm.phase() - c)) < dw - 0.05;
    m.rel('valve held open (dwell) while the cam\'s high part passes', mm => mm.phase(), yy, 0, 0.01, at(0));
    m.rel('valve held shut (dwell) while the low part passes', mm => mm.phase(), yy, 0, 0.01, at(PI));
    m.measure('Yoke', () => 'dwell, rise, dwell, fall; stroke ' + (2 * e) + ' mm');
    m.touch('the cam clears its shaft (its least radius exceeds the shaft)', mm => Math.max(0, rs + 0.5 - Math.min(...prof.map(q => Math.hypot(q[0], q[1])))), 0.001);
    m.setView(-W - 16, -hT - 38 - e, W + 16, hT + 18 + e + 3);
    m.analysis = {
      input: { label: 'Cam', unit: '°', fn: () => cam.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Yoke (valve rod)', unit: 'mm', fn: yy }, { label: 'Upper roller', unit: '°', fn: () => rolls[0].body.getAngle() * 180 / PI, force: false /* no force block: the roller only rolls on the cam; it carries no load */ }],
      keys: ['travel', 'dwell', 'ratio', 'accel']
    };
  };
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  S[117] = camRollers();
  S[117].params = [
    { key: 'R0', label: 'Mean radius of the rollers’ path (half their spacing)', min: 10, max: 24, step: 0.5, value: 15, unit: 'mm' },
    { key: 'e', label: 'Half the stroke', min: 1, max: 8, step: 0.25, value: 4, unit: 'mm' },
    { key: 'rho', label: 'Roller radius', min: 2, max: 7, step: 0.25, value: 4, unit: 'mm' },
    { key: 'dwell', label: 'Dwell at each end (each side of the middle)', min: 0, max: 60, step: 1, value: 35, unit: '°' }
  ];
  S[117].feasible = p => {
    const dw = p.dwell * PI / 180, kk = (PI / 2) / (PI / 2 - dw), g = u => { u = Math.abs(u); return u <= dw ? 1 : Math.cos(kk * (u - dw)); };
    const f = ph => { const u = Math.atan2(Math.sin(ph), Math.cos(ph)); return Math.abs(u) <= PI / 2 ? g(u) : -g(Math.atan2(Math.sin(u - PI), Math.cos(u - PI))); };
    if (p.R0 - p.e - p.rho < 4 + 0.5) return 'The cam would be cut away down to its shaft: a larger path radius, a smaller stroke or smaller rollers.';
    // the cam is the pitch curve moved in by the roller radius: where the curve bends more sharply than the roller, the cam would be undercut
    const n = 720, P = i => { const ph = i / n * 2 * PI, r = p.R0 + p.e * f(ph); return [r * Math.cos(ph), r * Math.sin(ph)]; };
    for (let i = 0; i < n; i++) { const a = P(i - 1), b = P(i), c = P(i + 1), cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      const la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(c[0] - b[0], c[1] - b[1]), lc = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (cr > 0 && la * lb * lc / (2 * Math.abs(cr)) < p.rho * 1.02) return 'The cam’s outline would be undercut where it turns more sharply than the roller: use smaller rollers, a shorter dwell or a smaller stroke.'; }
    return null;
  };
})();
