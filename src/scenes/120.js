/* No. 120. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): module, teeth on the two pinions, shaft turn to close. */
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
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  /* ================= 120: jaws closed by toothed segments ================= */
  // Each jaw turns on the common pin and carries a toothed segment: the left jaw (in front) a segment with teeth outside, geared with the
  // small pinion; the right jaw (behind), through the pear-shaped loop, a segment with teeth inside, geared with the large pinion. Both
  // pinions are fast on one shaft, held at a fixed distance from the pin by the frame (dashed, behind). External gearing turns its
  // segment against the shaft, internal gearing with it, so the jaws turn opposite ways and close. The shaft distance
  // d = 2 r_b r_s / (r_b - r_s) makes r_s / (d - r_s) = r_b / (d + r_b), so both jaws close at the same rate, as Brown draws them.
  const segmentJaws = (o = {}) => m => {
    const P = m.params, mm = P.module ?? o.module ?? 1.5, zs = P.zs ?? o.zs ?? 10, zb = P.zb ?? o.zb ?? 16, rs = mm * zs / 2, rb = mm * zb / 2, d = 2 * rb * rs / (rb - rs);
    const Ra = d - rs, Rb = d + rb, k = rs / Ra, open = deg(P.open ?? 22.5), thC = open / k, Sh = [0, -d];
    const fs = PI / 2 - PI / zs, fb = -PI / 2; // how the pinions are keyed on the shaft: a space of the small one at the top, a tooth of the large one at the foot
    m.baseSpeed = 0.8;
    const th = t => thC * (0.5 - 0.5 * Math.cos(t));
    const sector = (R, a0, span, ext, back) => { const pts = [], N = 160, dA = PI * mm / R;
      for (let i = 0; i <= N; i++) { const l = -PI / 2 - span + 2 * span * i / N, h = toothH(R * (l - a0), mm), rr = ext ? R + h : R - h; pts.push([rr * Math.cos(l), rr * Math.sin(l)]); }
      for (let i = N; i >= 0; i--) { const l = -PI / 2 - span + 2 * span * i / N; pts.push([back * Math.cos(l), back * Math.sin(l)]); } return pts; };
    const segA = sector(Ra, -PI / 2, Math.max(0.55, open + 0.13), true, Ra - 1.25 * mm - 3.2), segB = sector(Rb, -PI / 2 + PI * mm / Rb / 2, Math.max(0.6, open + 0.13), false, Rb + 1.25 * mm + 2.4);
    const bez = (P0, P1, P2, n) => { const o2 = []; for (let i = 0; i <= n; i++) { const u = i / n, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; o2.push([a * P0[0] + b * P1[0] + c * P2[0], a * P0[1] + b * P1[1] + c * P2[1]]); } return o2; };
    const strip = (cl, w0, w1) => { const L = [], Rt = []; for (let i = 0; i < cl.length; i++) { const a = cl[Math.max(0, i - 1)], b = cl[Math.min(cl.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy), w = (w0 + (w1 - w0) * i / (cl.length - 1)) / 2;
      L.push([cl[i][0] - w * dy / n, cl[i][1] + w * dx / n]); Rt.push([cl[i][0] + w * dy / n, cl[i][1] - w * dx / n]); } return L.concat(Rt.reverse()); };
    // the jaws as they are when closed (tips meeting on the centre line); each part is drawn in its own frame at the open position
    const jawCl = bez([-2, 3.5], [-34, 24], [-0.7, 37], 40), jawClosed = strip(jawCl, 6, 1.4); // tips 1.4 thick, meeting at the centre line
    const locA = jawClosed.map(q => rotP(q, k * thC)), locB = jawClosed.map(q => rotP([-q[0], q[1]], -k * thC));
    const Rl = Rb + 1.25 * mm + 3.9, aL = Math.max(0.62, open + 0.15), sideR = bez([Rl * Math.cos(-PI / 2 + aL), Rl * Math.sin(-PI / 2 + aL)], [44, -6], [3, -1.5], 24);
    const loopCl = sideR.slice().reverse().concat(K.arcPts(0, 0, Rl, -PI / 2 + aL, -PI / 2 - aL, 30)).concat(sideR.map(q => [-q[0], q[1]]));
    const loopB = strip(loopCl, 3, 3);
    const jB = m.kin(0, 0, 0, 1), jA = m.kin(0, 0, 0, 3); jB.label = 'right jaw'; jA.label = 'left jaw';
    m.draw(jB, R => { R.poly(loopB, 'steel', 1.1); R.poly(segB, 'steel', 1.1); R.poly(locB.map(q => rotP(q, 0)), 'steel', 1.2); });
    const armA = [-1, 1].map(sg => { const e = (Ra - 1.25 * mm - 2.4), a = -PI / 2 + sg * 0.46; return strip([[sg * 1.6, -3.2], [e * Math.cos(a), e * Math.sin(a)]], 2.6, 2.6); });
    m.draw(jA, R => { for (const q of armA) R.poly(q, 'brass', 1.1);
      R.poly(segA, 'brass', 1.1); R.poly(locA, 'brass', 1.2); });
    m.script(jA, t => ({ x: 0, y: 0, a: -k * th(t) }));
    m.script(jB, t => ({ x: 0, y: 0, a: k * th(t) }));
    const pb = m.kin(Sh[0], Sh[1], 0, 2), ps = m.kin(Sh[0], Sh[1], 0, 4); pb.label = 'large pinion'; ps.label = 'small pinion';
    m.draw(pb, R => R.gearBody(gearPts(zb, rb, mm), rb, mm, 'iron', 'solid', 1.8));
    m.draw(ps, R => { R.gearBody(gearPts(zs, rs, mm), rs, mm, 'iron', 'solid', 1.8); R.circle(0, 0, 2.6, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 2.6, 0, TAU, 20), 1); });
    m.script(pb, t => ({ x: Sh[0], y: Sh[1], a: fb + th(t) })); m.script(ps, t => ({ x: Sh[0], y: Sh[1], a: fs + th(t) }));
    m.drawUnder(R => { const g = R.g; g.save(); g.setLineDash([R.lw(5), R.lw(3)]); R.poly([[-3, 2], [3, 2], [5, -d], [0, -d - 5], [-5, -d]], null, 0.8); g.restore(); });
    m.drawOver(R => { R.circle(0, 0, 4.6, 'steel', 1.2); R.circle(0, 0, 2.2, 'paper', 1); R.circle(0, 0, 1.2, 'steel', 0.8); });
    const tt = mm2 => mm2.phase(), ang = b => b.body.getAngle();
    const cl = mm2 => Math.sin(tt(mm2)) > 0.05; // while closing: closing and opening sum to nothing
    m.rel('small pinion and outside-toothed segment: the left jaw turns back, r_s/R_a', ps, jA, -k, 0.001, cl);
    m.rel('large pinion and inside-toothed segment: the right jaw turns with it, r_b/R_b', pb, jB, rb / Rb, 0.001, cl);
    m.touch('both jaws close at the same rate', mm2 => ang(jA) + ang(jB), 0.001);
    // gearing at the two points of contact on the centre line: a segment tooth meets a pinion space
    m.touch('small pinion spaces meet the outside teeth', mm2 => { const dA = mod(Ra * (-PI / 2 - ang(jA) + PI / 2) + PI * mm / 2, PI * mm) - PI * mm / 2, dP = mod(rs * (PI / 2 - ang(ps) - PI / zs) + PI * mm / 2, PI * mm) - PI * mm / 2; return Math.abs(Math.abs(dA) - Math.abs(dP)); }, 0.02);
    m.touch('large pinion teeth meet the inside spaces', mm2 => { const dB = mod(Rb * (-PI / 2 - ang(jB) + PI / 2 - PI * mm / Rb / 2) + PI * mm / 2, PI * mm) - PI * mm / 2, dP = mod(rb * (-PI / 2 - ang(pb) - PI / zb) + PI * mm / 2, PI * mm) - PI * mm / 2; return Math.abs(Math.abs(dB) - Math.abs(dP)); }, 0.02);
    m.touch('the jaws\' tips meet when closed', mm2 => { const c = jawCl[jawCl.length - 1], tA = rotP(rotP(c, k * thC), -k * thC), tB = rotP(rotP([-c[0], c[1]], -k * thC), k * thC); return Math.hypot(tA[0] - tB[0], tA[1] - tB[1]) - 1.4; }, 0.01);
    m.measure('Each jaw turns', () => (k * thC * 180 / PI).toFixed(0) + '° for ' + (thC * 180 / PI).toFixed(0) + '° of the shaft');
    const xm = Math.max(62, Rl * Math.sin(aL + open) + 6);
    m.setView(-xm, -Rl - 6, xm, 44);
    const tipGap = () => { const c = jawCl[jawCl.length - 1], tA = rotP(rotP(c, k * thC), ang(jA)), tB = rotP(rotP([-c[0], c[1]], -k * thC), ang(jB)); return Math.hypot(tA[0] - tB[0], tA[1] - tB[1]) - 1.4; };
    m.analysis = {
      input: { label: 'Shaft', unit: '°', fn: mm2 => th(tt(mm2)) * 180 / PI },
      outputs: [{ label: 'Gap between the jaws’ tips', unit: 'mm', fn: tipGap }, { label: 'Left jaw', unit: '°', fn: () => ang(jA) * 180 / PI, force: false /* no force block: each jaw has its own pinion, so the shaft’s torque is shared; the grip between the tips is the useful figure */ }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Turn of the shaft from open to closed', unit: '°', reduce: 'value', fn: () => thC * 180 / PI, digits: 0 },
        { label: 'Each jaw turns, per turn of the shaft', unit: '', reduce: 'value', fn: () => k, digits: 3 },
        { label: 'Distance from the jaws’ pin to the shaft', unit: 'mm', reduce: 'value', fn: () => d }],
      notes: ['The jaws turn only ' + k.toFixed(2) + ' as fast as the shaft, and share its turning moment between them, so their grip is about ' + (1 / (2 * k)).toFixed(1) + ' times the moment on the shaft, divided by the reach from the jaws’ pin to the grip (no friction).']
    };
  };
  S[120] = segmentJaws();
  S[120].params = [
    { key: 'module', label: 'Module (pitch diameter ÷ teeth)', min: 1, max: 2, step: 0.05, value: 1.5, unit: 'mm' },
    { key: 'zs', label: 'Teeth on the small pinion', min: 7, max: 12, step: 1, value: 10, unit: '' },
    { key: 'zb', label: 'Teeth on the large pinion', min: 13, max: 24, step: 1, value: 16, unit: '' },
    { key: 'open', label: 'Each jaw opens', min: 5, max: 35, step: 0.5, value: 22.5, unit: '°' }
  ];
  S[120].feasible = p => {
    const rs = p.module * p.zs / 2, rb = p.module * p.zb / 2;
    if (p.zb < p.zs + 3) return 'The large pinion must have at least three more teeth than the small one, or the shaft goes impossibly far from the jaws’ pin.';
    const d = 2 * rb * rs / (rb - rs);
    if (d > 90) return 'With pinions this nearly equal the shaft would sit ' + d.toFixed(0) + ' mm from the jaws’ pin, more than the jaws are long: make them more unequal.';
    if (d - rb - p.module < 4.6) return 'The large pinion would foul the jaws’ pin: make the pinions more nearly equal.';
    if (d - rs - rs < 2 * p.module + 4) return 'The small pinion would foul the jaws’ pin: make the pinions more nearly equal.';
    return null;
  };
})();
