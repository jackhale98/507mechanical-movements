/* No. 109. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): lead of the leading screw, teeth on the two change wheels. */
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
  /* ================= 109: thread-cutting frame ================= */
  // The leading screw (left) turns in the frame without moving endways; the cross-head's nut on it carries a cutter against the blank
  // (right). The blank is turned from the leading screw by the change wheels at the foot, so the cutter traces a thread of pitch
  // lead x z2 / z1, of the opposite hand (the wheels gear directly). Cut, withdraw the cutter, run back, a fresh blank, feed in.
  // the angle of something turned through each stage of a repeating cycle (stage lengths D[i], mean speeds w[i], nothing over the whole
  // cycle), gathering speed over the first eighth of the stage and losing it over the last, so that it starts and stops without a jerk
  const eased = (t, D, w) => { const r = 0.125, E = u => u < r ? u * u / (2 * r * (1 - r)) : u > 1 - r ? 1 - (1 - u) * (1 - u) / (2 * r * (1 - r)) : (u - r / 2) / (1 - r);
    let v = mod(t, D.reduce((a, b) => a + b, 0)), A = 0; for (let i = 0; i < D.length; i++) { if (v < D[i]) return A + D[i] * w[i] * E(v / D[i]); A += D[i] * w[i]; v -= D[i]; } return A; };
  const threadFrame = (o = {}) => m => {
    const P = m.params, L1 = P.lead ?? o.lead ?? 4, h1 = o.hand ?? 1, z1 = P.z1 ?? o.z1 ?? 20, z2 = P.z2 ?? o.z2 ?? 28, mm = o.module ?? 1.1, r1 = o.r1 ?? 3.2, rb = o.rb ?? 3.8, dep = 1.3;
    const d = mm * (z1 + z2) / 2, xL = -d / 2, xB = d / 2, yG = -30, yT = 34, yS = 22, turns = (o.turns ?? 6.5) * 4 / L1; // the cut is 26 long whatever the lead
    const Lb = L1 * z2 / z1, hb = -h1;
    m.baseSpeed = 1;
    const D = [7, 0.7, 3.5, 1.4, 0.7], w = turns * TAU / 7;
    const th = t => eased(t, D, [w, 0, -2 * w, 0, 0]);
    const st = t => K.stages(t, D);
    const yc = t => yS - h1 * L1 * th(t) / TAU;      // the cross-head (cutter height)
    const thB = t => -th(t) * z1 / z2;                  // the blank, geared from the leading screw
    const out = t => { const [i, u] = st(t); return i === 1 ? smooth(u) : i === 2 || i === 3 ? 1 : i === 4 ? 1 - smooth(u) : 0; }; // cutter withdrawn
    const yEnd = yS - h1 * L1 * turns;
    const xr = yS - Lb / 2 + 0; // phase of the cut thread: a root passes the cutter (left edge of the blank, local top) at every moment
    const head = m.kin(xL, yc(0), 0, 4); head.label = 'cross-head';
    m.draw(head, R => { R.rect(-r1 - 2.5, -3.2, 2 * r1 + 5, 6.4, 'brass', 1.2); R.hatchRect(-r1 - 2.5, -3.2, 2 * r1 + 5, 6.4, 1.8); R.rect(r1 + 2.5, -2, d - r1 - rb - 2.5 - 6, 4, 'brass', 1.1); });
    m.script(head, t => ({ x: xL, y: yc(t), a: 0 }));
    const cut = m.kin(xB - rb - 6, yc(0), 0, 5); cut.label = 'cutter';
    m.draw(cut, R => { R.rect(-3, -2.6, 3, 5.2, 'brass', 1.1); R.poly([[0, -1.3], [6 - 0.01, -0.0], [6 + dep, 0], [6 - 0.01, 0.0], [0, 1.3]].filter((q, i) => i !== 2), 'steel', 1); R.poly([[0, -1.2], [6 + dep, 0], [0, 1.2]], 'steel', 1); });
    m.script(cut, t => ({ x: xB - rb - 6 - 1.8 * out(t), y: yc(t), a: 0 }));
    m.drawUnder(R => {
      const t = m.phase(), [i, u] = st(t);
      R.rect(xL - 9, yT, d + 18, 4, 'iron', 1.2); R.rect(xL - 9, yG - 9, d + 18, 4, 'iron', 1.2);
      // change wheels at the foot, edge on (their near faces move opposite ways)
      K.drumSide(R, xL, yG, 4, 2 * mm * z1 / 2, th(t), { vertical: true, r: mm * z1 / 2, teeth: true, pitch: 1.6, fill: 'brass', shaft: false });
      K.drumSide(R, xB, yG, 4, 2 * mm * z2 / 2, thB(t), { vertical: true, r: mm * z2 / 2, teeth: true, pitch: 1.6, fill: 'steel', shaft: false });
      R.rect(xL - 1.2, yG - 5, 2.4, 3, 'steel', 1); R.rect(xB - 1.2, yG - 5, 2.4, 3, 'steel', 1);
      // the leading screw and the blank
      screwAt(R, xL, 0, PI / 2, { x0: yG + 2, x1: yT, r: r1, d: 1.2, p: L1, hand: h1, ang: th(t), xr: 0 });
      R.rect(xB - rb, yG + 2, 2 * rb, yT - yG - 2, 'steel', 1.1);
      const g = R.g; g.save(); g.beginPath(); g.rect(xB - rb - 1, yG, 2 * rb + 2, yT - yG); g.clip();
      for (let k = 0; k < 12; k++) { const sg = mod(k / 12 * TAU - PI / 2 + thB(t), TAU); if (sg > PI) continue; const x = xB + rb * Math.sin(sg - PI / 2) * -1; R.line(x, yG + 2, x, yT, 0.35); }
      g.restore();
      // the thread already cut: from where the cut began down to the cutter (all of it once the pass is done), fading as a fresh blank goes in
      const lo = i === 0 ? yc(t) : yEnd, alpha = i === 3 ? 1 - smooth(u) : i === 4 ? 0 : 1;
      if (alpha > 0.01 && yS - lo > 0.05) { g.save(); g.globalAlpha = alpha; screwAt(R, xB, 0, PI / 2, { x0: lo, x1: yS, r: rb, d: dep, p: Lb, hand: hb, ang: thB(t), xr }); g.restore(); }
      R.text(i === 0 ? 'cutting' : i === 1 ? 'cutter withdrawn' : i === 2 ? 'running back' : i === 3 ? 'a fresh blank' : 'cutter fed in', 0, yT + 8, { size: 10.5 });
    });
    const tt = mm2 => mm2.phase(), cy = mm2 => head.body.getPosition().y;
    // each over one stage (cutting, running back): over the whole cycle the screw's turns sum to nothing
    for (const sg of [0, 2]) {
      m.rel('cross-head moves one lead of the leading screw per turn' + (sg ? ' (running back)' : ''), mm2 => th(tt(mm2)), cy, -h1 * L1 / TAU, 0.01, mm2 => st(tt(mm2))[0] === sg);
      m.rel('change wheels: the blank turns z1/z2 as fast, the other way' + (sg ? ' (running back)' : ''), mm2 => th(tt(mm2)), mm2 => thB(tt(mm2)), -z1 / z2, 0.001, mm2 => st(tt(mm2))[0] === sg);
    }
    m.touch('cutter point at the root of the thread it cuts while cutting', mm2 => { const t = tt(mm2); if (st(t)[0] !== 0) return 0;
      // root at the blank's left edge (local top in the upright view) must pass through the cutter point
      const top = xr - hb * Lb * thB(t) / TAU, root = top + Lb / 2, e = mod(cut.body.getPosition().y - root + Lb / 2, Lb) - Lb / 2;
      return Math.abs(e) + Math.abs(cut.body.getPosition().x + 6 + dep - (xB - rb + dep)); }, 0.01);
    m.measure('Pitch cut', () => (Lb).toFixed(2) + ' mm = lead × ' + z2 + '/' + z1 + (hb < 0 ? ' (left-hand)' : ''));
    m.setView(xL - 12, yG - 12, xB + 12, yT + 11);
    const cyc = D.reduce((a, b) => a + b, 0);
    m.analysis = {
      force: false, // no force block: the input is the cycle of the cut and the return, not one driving part

      input: { label: 'Cycle', unit: '°', fn: mm2 => tt(mm2) / cyc * 360 },
      outputs: [{ label: 'Cutter (cross-head)', unit: 'mm', fn: cy }, { label: 'Blank', unit: '°', fn: mm2 => thB(tt(mm2)) * 180 / PI }, { label: 'Leading screw', unit: '°', fn: mm2 => th(tt(mm2)) * 180 / PI }],
      keys: ['travel', 'dwell'],
      cycle: cyc,
      extra: [{ label: 'Pitch cut (lead × z2 ÷ z1)', unit: 'mm', reduce: 'value', fn: () => Lb, digits: 3 }],
      notes: ['The wheels gear directly, so the thread cut is of the other hand from the leading screw: ' + (hb < 0 ? 'left-hand here, from a right-hand screw' : 'right-hand here, from a left-hand screw') + '. An idler wheel between them would cut the same hand.']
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
  S[109] = threadFrame();
  S[109].params = [
    { key: 'lead', label: 'Lead of the leading screw', min: 2, max: 8, step: 0.1, value: 4, unit: 'mm' },
    { key: 'z1', label: 'Teeth on the wheel of the leading screw', min: 12, max: 40, step: 1, value: 20, unit: '' },
    { key: 'z2', label: 'Teeth on the wheel of the blank', min: 12, max: 40, step: 1, value: 28, unit: '' }
  ];
  S[109].feasible = p => p.lead * p.z2 / p.z1 < 2.2 * 1.3 ? 'The thread to be cut is finer than the cutter can make on this blank (its point cuts 1.3 deep): use a wheel ratio nearer 1 or a coarser leading screw.' : null;
})();
