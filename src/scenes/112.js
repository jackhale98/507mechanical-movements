/* No. 112. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): lead of the stock's thread, stroke of the button. */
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
  // the same, drawn along any axis: (cx, cy) is the local origin, dir the axis angle (PI/2 for an upright rod)
  function screwAt(R, cx, cy, dir, o) { const g = R.g; g.save(); g.translate(cx, cy); g.rotate(dir); screwH(R, Object.assign({ y: 0 }, o)); g.restore(); }
  /* ---------- grooved drums: uniform travel with short rounded reversals ---------- */
  // triangle wave of period 1 in u, between -A and A, with parabolic reversals of half-width e (in u); value and slope
  const triR = (u, A, e) => { u = mod(u, 1); let v = u < 0.5 ? u : u - 1, sg = -1; // trough at u = 0
    if (u >= 0.25 && u < 0.75) { v = u - 0.5; sg = 1; } // peak at u = 0.5
    if (Math.abs(v) < e) return [sg * (A * (1 - 2 * e) - (2 * A / e) * v * v), sg * (-(4 * A / e) * v)];
    return [sg * (A - 4 * A * Math.abs(v)), sg * (-4 * A * Math.sign(v))]; };
  /* ================= 112: Persian drill ================= */
  // The stock has a very quick (many-start) thread and turns freely in the head, which rests against the body. The button, held from
  // turning in the hand, is pulled up and down the stock, turning it one way and then the other: lead per turn, so turn = 2 pi y / lead.
  // The drill's flat point shows the turning: its width is its width x |cos(angle)| as seen from the front.
  const persianDrill = (o = {}) => m => {
    const P = m.params, lead = P.lead ?? o.lead ?? 36, starts = Math.max(1, Math.round((o.starts ?? 6) * lead / 36)), rs = o.r ?? 1.9, hand = o.hand ?? 1, A = P.amp ?? o.amp ?? 13; // 6 starts at Brown's: the thread's pitch stays about 6
    m.baseSpeed = 1.6;
    const yn = t => A * Math.sin(t), th = t => -hand * TAU * yn(t) / lead;
    const yTop = 34, yBot = -30;
    m.drawUnder(R => {
      // the head (it rests against the body and does not turn)
      R.poly([[-9, yTop + 5], [-6, yTop + 8.5], [6, yTop + 8.5], [9, yTop + 5], [5, yTop + 2.5], [2.6, yTop], [-2.6, yTop], [-5, yTop + 2.5]], 'wood', 1.2);
      R.rect(-14, -46, 28, 6, 'wood', 1.1); R.hatchRect(-14, -46, 28, 6, 1.8); // the work
    });
    m.drawOver(R => {
      const t = m.phase(), a = th(t), y = yn(t), g = R.g;
      screwAt(R, 0, 0, PI / 2, { x0: yBot, x1: yTop, r: rs, d: 0.6, p: lead / starts, lead, hand, ang: a, xr: 0 });
      R.rect(-2.6, yBot - 4, 5.2, 4, 'steel', 1.1); // ferrule
      const wb = 3.2, c = Math.cos(a), hw = wb * Math.abs(c) + 0.25; // the flat drill point
      R.poly([[-hw, yBot - 4], [hw, yBot - 4], [hw, -38], [0, -40.5], [-hw, -38]], 'steel', 1.1); R.line(0, yBot - 4, 0, -40.5, 0.5);
      // the button, held in the hand
      R.poly([[-6, y - 3.4], [6, y - 3.4], [6, y - 2], [3.6, y - 1.4], [3.6, y + 1.4], [6, y + 2], [6, y + 3.4], [-6, y + 3.4], [-6, y + 2], [-3.6, y + 1.4], [-3.6, y - 1.4], [-6, y - 2]], 'brass', 1.2);
    });
    m.rel('pulling the button up the stock turns the drill (one turn per lead of ' + lead + ')', mm => yn(mm.phase()), mm => th(mm.phase()), -hand * TAU / lead, 0.01, mm => Math.cos(mm.phase()) > 0.05); // on the pull up: up and down sum to nothing
    m.touch('the button stays on the threaded stock', mm => { const y = yn(mm.phase()); return Math.max(0, yBot + 4 - y, y - (yTop - 4)); }, 0.001);
    m.measure('Drill turns per stroke', () => (2 * A / lead).toFixed(2) + ' each way');
    m.setView(-24, -48, 24, 46);
    m.analysis = {
      input: { label: 'Button', unit: 'mm', fn: mm => yn(mm.phase()) },
      outputs: [{ label: 'Drill', unit: '°', fn: mm => th(mm.phase()) * 180 / PI }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Drill turns per stroke of the button', unit: '', reduce: 'value', fn: () => 2 * A / lead, digits: 2 },
        { label: 'Turning moment on the drill per unit pull (lead ÷ 2π, no friction)', unit: 'mm', reduce: 'value', fn: () => lead / TAU }]
    };
    { const rm = rs - 0.3, lam = Math.atan(lead / (TAU * rm)), phi = Math.atan(0.1 / Math.cos(PI / 6)), ef = lam > phi ? Math.tan(lam - phi) / Math.tan(lam) : 0;
      m.analysis.eff = ef;
      m.analysis.notes = [`Efficiency allowed for: ${Math.round(100 * ef)}%: the button’s push turns the stock through its steep thread (${(lam * 180 / PI).toFixed(0)}° at the mean radius), the screw driven from its nut, tan(λ − φ′) ÷ tan λ with a friction coefficient of about 0.1 on the thread (μ ÷ cos 30°).`]; }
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
  S[112] = persianDrill();
  S[112].params = [
    { key: 'lead', label: 'Lead of the stock’s thread (travel per turn)', min: 12, max: 80, step: 1, value: 36, unit: 'mm' },
    { key: 'amp', label: 'Half the stroke of the button', min: 4, max: 26, step: 0.5, value: 13, unit: 'mm' }
  ];
})();
