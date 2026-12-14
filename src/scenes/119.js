/* No. 119. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): module, pinion teeth, teeth round each end, teeth along each side. */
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
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  /* ================= 119: oblong endless rack ================= */
  // The bar carries an oblong rack with teeth all round its outside (straight sides, half-round ends). The pinion turns steadily;
  // its shaft can only rise and fall in the fixed slotted bar. Above the rack it drives the bar one way, then it rolls round the end
  // (the bar slows, stops and turns back smoothly while the shaft drops through the slot), drives it back from below, and so on.
  // The rack is fixed on the face of the bar; the bar's end rods lie behind the rack, so the pinion passes in front of them.
  const endlessRack = (o = {}) => m => {
    const P = m.params, mm = P.module ?? o.module ?? 1.4, z = P.z ?? o.z ?? 12, ke = P.endTeeth ?? o.endTeeth ?? 5, ns = P.sideTeeth ?? o.sideTeeth ?? 8;
    const p = PI * mm, r = mm * z / 2, re = ke * mm, Ls = ns * p, Rr = re + r, Ltot = 2 * Ls + 2 * PI * re;
    const segs = [Ls / r, PI * Rr / r, Ls / r, PI * Rr / r], Phi = segs.reduce((a, b) => a + b, 0);
    const state = ph => { let q = mod(ph, Phi), i = 0; while (i < 3 && q >= segs[i]) { q -= segs[i]; i++; }
      if (i === 0) return { xb: Ls / 2 - r * q, Y: Rr, side: 1 };
      if (i === 1) { const al = PI / 2 - q * r / Rr; return { xb: -Ls / 2 - Rr * Math.cos(al), Y: Rr * Math.sin(al), side: 0 }; }
      if (i === 2) return { xb: -Ls / 2 + r * q, Y: -Rr, side: -1 };
      const al = -PI / 2 - q * r / Rr; return { xb: Ls / 2 - Rr * Math.cos(al), Y: Rr * Math.sin(al), side: 0 }; };
    // the pitch line of the rack, by arc length from the left end of the top side, going clockwise (rack frame)
    const pitchAt = u => { u = mod(u, Ltot);
      if (u < Ls) return [[-Ls / 2 + u, re], [0, 1]]; u -= Ls;
      if (u < PI * re) { const b = PI / 2 - u / re; return [[Ls / 2 + re * Math.cos(b), re * Math.sin(b)], [Math.cos(b), Math.sin(b)]]; } u -= PI * re;
      if (u < Ls) return [[Ls / 2 - u, -re], [0, -1]]; u -= Ls;
      const b = -PI / 2 - u / re; return [[-Ls / 2 + re * Math.cos(b), re * Math.sin(b)], [Math.cos(b), Math.sin(b)]]; };
    const NP = Math.round(Ltot / 0.05), loop = [], outline = [];
    for (let i = 0; i < NP; i++) { const u = i / NP * Ltot, [P, n] = pitchAt(u), h = toothH(u, mm); loop.push(P); outline.push([P[0] + h * n[0], P[1] + h * n[1]]); }
    const psi = ph => -ph - PI / 2 - PI / z; // the pinion turns clockwise; a space at its lowest point when it starts on the top side
    const st0 = state(0);
    const bar = m.kin(st0.xb, 0, 0, 1); bar.label = 'rack bar';
    m.draw(bar, R => { R.rect(-140, -2, 280, 4, 'steel', 1.1); R.poly(outline, 'iron', 1.1);
      R.rect(-Ls / 2 - re + 4, -re + 2.6, Ls + 2 * re - 8, 2 * re - 5.2, 'steel', 0.9); for (const x of [-Ls / 2 + 2, Ls / 2 - 2]) { R.circle(x, 2.2, 0.8, 'paper', 0.8); R.circle(x, -2.2, 0.8, 'paper', 0.8); } });
    m.script(bar, ph => ({ x: state(ph).xb, y: 0, a: 0 }));
    const pin = m.kin(0, st0.Y, psi(0), 3); pin.label = 'pinion';
    m.draw(pin, R => R.gearBody(gearPts(z, r, mm), r, mm, 'brass', 'solid', 1.2));
    m.script(pin, ph => ({ x: 0, y: state(ph).Y, a: psi(ph) }));
    const yS = Rr + 7;
    m.drawUnder(R => { R.rect(-70, yS + 8, 140, 4, 'iron', 1.1); R.hatchRect(-70, yS + 8, 140, 4, 1.6); R.rect(-70, -yS - 12, 140, 4, 'iron', 1.1); R.hatchRect(-70, -yS - 12, 140, 4, 1.6); });
    m.drawOver(R => { const g = R.g, y = state(m.phase()).Y;
      g.beginPath(); g.rect(-2.8, -yS - 8, 5.6, 2 * yS + 16); g.rect(-1.3, -Rr - 1.3, 2.6, 2 * Rr + 2.6); R.fillStroke('steel', 1.1); // the slotted bar, in front
      R.circle(0, y, 1.25, 'iron', 1); R.circle(0, y, R.lw(1.2), 'ink', 0.5); });
    const drv = m.body(-200, -200, 0); m.pivot(drv, -200, -200, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 0.5); m.drive(drv, 1.1);
    const bx = mm2 => bar.body.getPosition().x, side = mm2 => state(mm2.phase()).side;
    m.rel('pinion above the rack: the bar goes left at the pitch radius per radian', mm2 => mm2.phase(), bx, -r, 0.01, mm2 => side(mm2) === 1);
    m.rel('pinion below: it comes back at the same speed', mm2 => mm2.phase(), bx, r, 0.01, mm2 => side(mm2) === -1);
    m.touch('pinion pitch circle stays on the rack\'s pitch line (also round the ends)', mm2 => { const c = pin.body.getPosition(); return distPoly([c.x - bx(mm2), c.y], loop) - r; }, 0.02);
    m.touch('pinion spaces meet the rack teeth', mm2 => { const c = pin.body.getPosition(), q = [c.x - bx(mm2), c.y];
      let bi = 0, bd = 1e9; for (let i = 0; i < loop.length; i++) { const d = Math.hypot(loop[i][0] - q[0], loop[i][1] - q[1]); if (d < bd) { bd = d; bi = i; } }
      const u = bi / NP * Ltot, dr = mod(u + p / 2, p) - p / 2, dir = Math.atan2(loop[bi][1] - q[1], loop[bi][0] - q[0]), lam = dir - pin.body.getAngle();
      const dp = r * (mod(lam - PI / z + PI / z, TAU / z) - PI / z); return Math.abs(Math.abs(dr) - Math.abs(dp)); }, 0.12);
    m.measure('Bar', () => 'uniform each way, reversing smoothly round the ends');
    const xm = Math.max(64, Ls / 2 + Rr + re + 8);
    m.setView(-xm, -yS - 14, xm, yS + 14);
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm2 => mm2.phase() * 180 / PI },
      outputs: [{ label: 'Rack bar', unit: 'mm', fn: bx }, { label: 'Pinion shaft (in the slotted bar)', unit: 'mm', fn: () => pin.body.getPosition().y, force: false /* no force block: the pinion’s shaft is let rise and fall in its slot; it carries no load */ }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      cycle: Phi,
      extra: [{ label: 'Pinion turns per double stroke', unit: '', reduce: 'value', fn: () => Phi / TAU, digits: 2 }]
    };
  };
  S[119] = endlessRack();
  S[119].params = [
    { key: 'module', label: 'Module (pitch diameter ÷ teeth)', min: 0.8, max: 2, step: 0.1, value: 1.4, unit: 'mm' },
    { key: 'z', label: 'Teeth on the pinion', min: 8, max: 20, step: 1, value: 12, unit: '' },
    { key: 'endTeeth', label: 'Radius of the rack’s ends, in modules', min: 3, max: 10, step: 1, value: 5, unit: '' },
    { key: 'sideTeeth', label: 'Teeth along each straight side', min: 2, max: 16, step: 1, value: 8, unit: '' }
  ];
})();
