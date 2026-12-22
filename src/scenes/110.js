/* No. 110. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pitch of the roller's threads, turns of the roller per double traverse. */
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
  /* ---------- grooved drums: uniform travel with short rounded reversals ---------- */
  // triangle wave of period 1 in u, between -A and A, with parabolic reversals of half-width e (in u); value and slope
  const triR = (u, A, e) => { u = mod(u, 1); let v = u < 0.5 ? u : u - 1, sg = -1; // trough at u = 0
    if (u >= 0.25 && u < 0.75) { v = u - 0.5; sg = 1; } // peak at u = 0.5
    if (Math.abs(v) < e) return [sg * (A * (1 - 2 * e) - (2 * A / e) * v * v), sg * (-(4 * A / e) * v)];
    return [sg * (A - 4 * A * Math.abs(v)), sg * (-4 * A * Math.sign(v))]; };
  /* ================= 110: spooling roller with half-nuts ================= */
  // Brown's plan view: the roller (left half a right-hand thread, right half a left-hand thread) between the frame ends; below it the
  // spindle, whose two arms carry half-nuts, one over the roller and one under it. Rocking the spindle with the lever puts one nut in
  // and takes the other out, and the spindle traverses one way or the other. The rocking happens out of the plane of the plan, so an
  // end view (below, enlarged 1.6x) shows it. The roller turns steadily; each traverse lasts a whole number of its turns, so the nut
  // going in always finds its thread.
  const spoolingRoller = (o = {}) => m => {
    const P = m.params, p = P.pitch ?? o.pitch ?? 2.6, r = o.r ?? 4.5, dep = Math.min(0.9, 0.35 * p), yR = 12, yS = -8, Dl = yR - yS, X = 36, TE = 4, Ts = 1.2, kTurns = P.turns ?? o.turns ?? 11;
    const w = kTurns * TAU / (2 * TE + 2 * Ts);    // the roller's speed: a whole number of turns per cycle
    const a0 = 1.25 * dep / Dl;                     // rock angle: either nut is clear by 1.25 x thread depth at mid-rock, both in mid-way never
    const alpha = (u, from) => from * a0 * (1 - 2 * smooth(u)); // -a0 (A in) to +a0 (B in), or back
    const dispA = al => 2 * Dl * Math.sin(Math.abs(al + a0) / 2), dispB = al => 2 * Dl * Math.sin(Math.abs(al - a0) / 2);
    const solve = fn => { let lo = 0, hi = 1; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (fn(mid)) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const uA = solve(u => dispA(alpha(u, -1)) >= dep), uB = solve(u => dispB(alpha(u, -1)) < dep); // A leaves, B arrives (A -> B shift)
    const v = p * w / TAU;
    const D = [TE, uA * Ts, (uB - uA) * Ts, (1 - uB) * Ts, TE, uA * Ts, (uB - uA) * Ts, (1 - uB) * Ts], V = [-v, -v, 0, v, v, v, 0, -v];
    const travel = v * (TE + (uA + 1 - uB) * Ts);
    m.baseSpeed = 1;
    const th = t => w * t, xr = t => travel / 2 + K.piecewise(t, D, V);
    const stage = t => K.stages(t, [TE, Ts, TE, Ts]);
    const al = t => { const [i, u] = stage(t); return i === 0 ? -a0 : i === 1 ? alpha(u, -1) : i === 2 ? a0 : alpha(u, 1); };
    const aIn = t => dispA(al(t)) < dep - 1e-9, bIn = t => dispB(al(t)) < dep - 1e-9;
    const xa = -18, xb = 18, ex = 0, ey = -40, sc = 1.6; // arms on the spindle; end view centre and scale
    const sp = m.kin(xr(0), yS, 0, 3); sp.label = 'spindle';
    m.draw(sp, R => {
      R.rect(-44, -1.6, 98, 3.2, 'steel', 1.1);
      for (const [x, over] of [[xa, true], [xb, false]]) { R.rect(x - 3.5, -3.5, 7, 7, 'iron', 1.1); R.rect(x - 1.3, 3.5, 2.6, Dl - r - 4.5, 'iron', 1.1);
        if (over) R.rect(x - 3.5, Dl - r - 1.5, 7, 2 * r + 3, 'iron', 1.2); else { R.rect(x - 3.5, Dl - r - 2.2, 7, 2, 'iron', 1); R.rect(x - 3.5, Dl + r + 0.2, 7, 2, 'iron', 1); } }
      R.rect(50, -3, 4, 6, 'iron', 1.1); R.rect(51.2, -15, 1.6, 30, 'steel', 1); R.circle(52, 15.5, 1.6, 'steel', 1); R.circle(52, -15.5, 1.6, 'steel', 1);
    });
    m.script(sp, t => ({ x: xr(t), y: yS, a: 0 }));
    sp.z = 2;
    m.drawUnder(R => { const t = m.phase();
      screwH(R, { x0: -X + 1, x1: -2.5, y: yR, r, d: dep, p, hand: 1, ang: th(t) });
      R.rect(-2.5, yR - r + dep, 5, 2 * r - 2 * dep, 'steel', 1);
      screwH(R, { x0: 2.5, x1: X - 1, y: yR, r, d: dep, p, hand: -1, ang: th(t) });
      R.rect(X - 1, yR - 1.4, 10, 2.8, 'steel', 1); R.rect(-X - 9, yR - 1.4, 8, 2.8, 'steel', 1);
    });
    m.drawOver(R => { const t = m.phase();
      for (const x of [-X - 6, X + 1]) R.rect(x, yS - 6, 5, yR + r + 3 - yS + 6, 'wood', 1.2);
      // end view, looking along the roller from the right: roller section (turning), spindle, the two arms with their half-nuts, the lever
      const g = R.g; g.save(); g.translate(ex, ey); g.scale(-sc, sc); // seen from the left end, so the lever (at the right end) is behind
      const S0 = [-Dl / 2, 0], C = [Dl / 2, 0], a = al(t);
      const arm = (rot, over) => { g.save(); g.translate(S0[0], S0[1]); g.rotate(rot); g.translate(-S0[0], -S0[1]);
        const s = over ? 1 : -1, na = K.arcPts(C[0], C[1], r + 0.05, s > 0 ? PI * 0.97 : -PI * 0.97, s > 0 ? PI * 0.12 : -PI * 0.12, 18), nb = K.arcPts(C[0], C[1], r + 2.2, s > 0 ? PI * 0.12 : -PI * 0.12, s > 0 ? PI * 0.97 : -PI * 0.97, 18);
        R.poly(na.concat(nb), 'iron', 1.1); R.poly([[S0[0], S0[1] + s * 1.2], [C[0] - r - 2.2, s * (0.6)], [C[0] - r - 2.2, s * 2.6], [S0[0], S0[1] + s * 3.4]], 'iron', 1); g.restore(); };
      g.save(); g.translate(S0[0], S0[1]); g.rotate(a); R.rect(-15, -0.8, 30, 1.6, 'steel', 0.9); R.circle(15.5, 0, 1.1, 'steel', 0.9); R.circle(-15.5, 0, 1.1, 'steel', 0.9); g.restore();
      R.circle(C[0], C[1], r, 'steel', 1.1); R.circle(C[0], C[1], r - dep, null, 0.5); R.line(C[0], C[1], C[0] + (r - dep) * Math.cos(th(t)), C[1] + (r - dep) * Math.sin(th(t)), 1.2); R.circle(C[0], C[1], 0.8, 'paper', 0.8);
      arm(a + a0, true); arm(a - a0, false);
      R.circle(S0[0], S0[1], 1.8, 'steel', 1.1); R.circle(S0[0], S0[1], 0.6, 'paper', 0.8);
      g.restore();
      R.text('end view from the left', ex + 30, ey + 11, { size: 10 });
      R.text(aIn(t) ? 'upper half-nut in (right-hand thread): the spindle goes left' : bIn(t) ? 'lower half-nut in (left-hand thread): the spindle goes right' : 'rocking: both half-nuts clear', 4, 25, { size: 10.5 });
    });
    const tt = mm => mm.phase(), sx = mm => sp.body.getPosition().x;
    const cA = xr(0) + p * th(0) / TAU, tb = TE + uB * Ts + 1e-6, cB = xr(tb) - p * th(tb) / TAU;
    m.rel('upper nut in: one pitch to the left per turn of the roller', mm => th(tt(mm)), sx, -p / TAU, 0.01, mm => aIn(tt(mm)));
    m.rel('lower nut in: one pitch to the right per turn', mm => th(tt(mm)), sx, p / TAU, 0.01, mm => bIn(tt(mm)));
    m.rel('both nuts clear: the spindle stands', mm => th(tt(mm)), sx, 0, 0.01, mm => !aIn(tt(mm)) && !bIn(tt(mm)));
    m.touch('never both half-nuts in at once', mm => aIn(tt(mm)) && bIn(tt(mm)) ? 1 : 0, 0.001);
    m.touch('the nut that is in sits in its thread (and finds it on going in)', mm => { const t = tt(mm), x = sx(mm);
      if (aIn(t)) return mod(x + p * th(t) / TAU - cA + p / 2, p) - p / 2; if (bIn(t)) return mod(x - p * th(t) / TAU - cB + p / 2, p) - p / 2; return 0; }, 0.005);
    m.measure('Traverse', () => travel.toFixed(1) + ' mm each way');
    m.setView(-X - 10, ey - 18, 62, yR + r + 6 + 9);
    const cyc = 2 * TE + 2 * Ts;
    m.analysis = {
      input: { label: 'Roller', unit: '°', fn: mm => th(tt(mm)) * 180 / PI },
      outputs: [{ label: 'Spindle', unit: 'mm', fn: sx }],
      keys: ['travel', 'dwell', 'ratio'],
      cycle: cyc,
      extra: [{ label: 'Traverse each way', unit: 'mm', reduce: 'range', fn: sx }, { label: 'Spindle travel per turn of the roller', unit: 'mm', reduce: 'value', fn: () => p }]
    };
    { // the thread's efficiency: a V-thread dep deep on radius r, μ ≈ 0.1: tan λ ÷ tan(λ + φ′)
      const lam = Math.atan(p / (TAU * (r - dep / 2))), phi = Math.atan(0.1 / Math.cos(PI / 6)), ef = Math.tan(lam) / Math.tan(lam + phi);
      m.analysis.eff = ef;
      m.analysis.notes = [`Efficiency allowed for: ${Math.round(100 * ef)}%, the half-nut’s thread, from its lead angle (${(lam * 180 / PI).toFixed(1)}° at the mean radius) with a friction coefficient of about 0.1 on a V-thread (μ ÷ cos 30°): tan λ ÷ tan(λ + φ′).`];
      if (lam <= phi) m.analysis.warns = ['Self-locking: the fine thread is flatter than the angle of friction, so a push on the spindle cannot turn the roller, and under half the effort reaches the spindle.']; }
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
  S[110] = spoolingRoller();
  S[110].params = [
    { key: 'pitch', label: 'Pitch of the roller’s threads', min: 1, max: 4, step: 0.1, value: 2.6, unit: 'mm' },
    { key: 'turns', label: 'Turns of the roller per double traverse', min: 4, max: 20, step: 1, value: 11, unit: '' }
  ];
  // the traverse, as the build works it out: the shift between nuts takes about half the rocking time at Brown's proportions
  S[110].feasible = p => p.pitch * p.turns / 10.4 * (4 + 1.2) > 23 ? 'The spindle would traverse so far that its half-nuts run off the ends of their threads: use fewer turns per traverse or a finer pitch.' : null;
})();
