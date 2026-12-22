/* No. 94. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): plate radius, pitch of the spiral, number of slots. */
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
  /* ================= 94: variable crank ================= */
  // Two plates on one centre. The front plate (drawn solid) has six radial slots; the plate behind it (its groove drawn dashed, as Brown
  // draws it) has a spiral groove r = r0 + k t. The bolt passes through both, so turning the spiral plate slides it along its slot,
  // changing the throw of the crank. Here the slotted plate is held and the spiral plate is turned to and fro.
  const variableCrank = (o = {}) => m => {
    const P = m.params, Rp = P.R ?? o.R ?? 27, r0 = o.r0 ?? 6.5, pitch = P.pitch ?? o.pitch ?? 4.6, k = pitch / TAU, gw = o.gw ?? 1.25, slots = P.slots ?? o.slots ?? 6;
    const turns = 3.2 * (4.6 / pitch) * (Rp - 4 - r0) / 16.5; // 3.2 turns at Brown's: the spiral fills the same share of the plate at any pitch
    const gam = o.slotAt ?? deg(240); // the slot the bolt is in (lower left, as Brown draws it)
    const amp = o.amp ?? 1.05 * TAU; // the spiral plate's swing
    m.baseSpeed = 0.55;
    const psi = t => amp * Math.sin(t); // spiral plate angle
    const t0 = (turns / 2) * TAU;       // spiral parameter at the bolt when psi = 0 (half way out)
    const n0 = Math.round((((r0 + 1.8 + Rp - 4) / 2 - r0) / k - gam) / TAU); // the turn of the spiral that puts the bolt nearest the middle of its slot
    const boltR = ps => r0 + k * (gam - ps + n0 * TAU);
    const spiral = []; for (let i = 0; i <= 400; i++) { const t = i / 400 * turns * TAU; spiral.push([(r0 + k * t) * Math.cos(t), (r0 + k * t) * Math.sin(t)]); }
    const back = m.kin(0, 0, 0, 0); back.label = 'spiral plate';
    m.draw(back, R => { R.circle(0, 0, Rp + 1.6, 'iron', 1.2); R.rect(Rp, -1.6, 4.5, 3.2, 'iron', 1); });
    m.script(back, t => ({ x: 0, y: 0, a: psi(t) }));
    const sIn = r0 + 1.8, sOut = Rp - 4;
    m.drawUnder(R => R.centre(0, 0, Rp + 6));
    m.drawOver(R => {
      const t = m.phase(), ps = psi(t), g = R.g;
      // the slotted front plate
      g.beginPath(); g.arc(0, 0, Rp, 0, TAU); R.fillStroke('steel', 1.2);
      // the spiral groove behind, in hidden lines
      g.save(); g.rotate(ps); g.setLineDash([R.lw(4), R.lw(3)]);
      for (const s of [1, -1]) { const off = []; for (let i = 0; i < spiral.length; i++) { const a = spiral[Math.max(0, i - 1)], b = spiral[Math.min(spiral.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); off.push([spiral[i][0] - s * gw * dy / L, spiral[i][1] + s * gw * dx / L]); }
        R.path(off, false); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.8); g.stroke(); }
      g.restore();
      for (let i = 0; i < slots; i++) { const a = gam + i * TAU / slots; g.save(); g.rotate(a); g.beginPath(); g.arc(sIn, 0, gw, PI / 2, 3 * PI / 2); g.lineTo(sOut, -gw); g.arc(sOut, 0, gw, -PI / 2, PI / 2); g.closePath(); R.fillStroke('paper', 1); g.restore(); }
      R.circle(0, 0, r0 - 1.2, 'steel', 1.1); R.circle(0, 0, r0 - 3.2, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, r0 - 3.2, 0, TAU, 24), 1.2);
      // the bolt and its washer
      const rb = boltR(ps), bx = rb * Math.cos(gam), by = rb * Math.sin(gam);
      R.circle(bx, by, gw + 1.2, 'brass', 1.1); R.circle(bx, by, gw - 0.25, 'steel', 1); R.circle(bx, by, R.lw(1.3), 'ink', 0.5);
    });
    const bolt = () => { const rb = boltR(psi(m.phase())); return [rb * Math.cos(gam), rb * Math.sin(gam)]; };
    m.touch('bolt stays on the centre line of its slot', mm => { const p = bolt(); return -p[0] * Math.sin(gam) + p[1] * Math.cos(gam); }, 0.01);
    m.touch('bolt stays in the spiral groove', mm => { const a = back.body.getAngle(); return distPoly(rotP(bolt(), -a), spiral, false); }, 0.03);
    m.touch('bolt stays within the slot ends', mm => { const r = Math.hypot(...bolt()); return Math.max(0, sIn - r, r - sOut); }, 0.01);
    m.rel('turning the spiral plate anticlockwise draws the bolt in (pitch / turn)', back, mm => Math.hypot(...bolt()), -k, 0.01, mm => Math.cos(mm.phase()) > 0.05); // one way of the swing: over both ways it sums to nothing
    m.measure('Throw of the crank', () => Math.hypot(...bolt()).toFixed(1) + ' mm');
    m.setView(-Rp - 8, -Rp - 4, Rp + 8, Rp + 4);
    m.analysis = {
      force: false, // no force block: turning the spiral plate sets the crank’s throw: an adjustment, not a drive

      input: { label: 'Spiral plate', unit: '°', fn: () => back.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Throw of the crank (bolt from the centre)', unit: 'mm', fn: () => Math.hypot(...bolt()) }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Change of throw per turn of the spiral plate', unit: 'mm', reduce: 'value', fn: () => pitch },
        { label: 'Throw, least to greatest the slots allow', unit: 'mm', reduce: 'value', fn: () => sOut - sIn }]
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
  S[94] = variableCrank();
  S[94].params = [
    { key: 'R', label: 'Plate radius', min: 22, max: 40, step: 0.5, value: 27, unit: 'mm' },
    { key: 'pitch', label: 'Pitch of the spiral (change of throw per turn)', min: 2, max: 6, step: 0.1, value: 4.6, unit: 'mm' },
    { key: 'slots', label: 'Radial slots', min: 2, max: 10, step: 1, value: 6, unit: '' }
  ];
  S[94].feasible = p => {
    // the bolt's run as the spiral plate swings 1.05 turns each way about its middle position, against the slot and the spiral's ends
    const r0 = 6.5, turns = 3.2 * (4.6 / p.pitch) * (p.R - 4 - r0) / 16.5, k = p.pitch / TAU, gam = 240 * PI / 180, n0 = Math.round((((r0 + 1.8 + p.R - 4) / 2 - r0) / k - gam) / TAU);
    const mid = r0 + k * (gam + n0 * TAU), half = 1.05 * p.pitch;
    if (turns < 2.2) return 'The spiral can’t make enough turns on a plate this small at this pitch: make the plate larger or the pitch finer.';
    if (mid - half < r0 + 1.8 || mid + half > p.R - 4) return 'The bolt would run off the end of its slot over the plate’s swing: make the plate larger or the pitch finer.';
    if (mid - half < r0 || mid + half > r0 + p.pitch * turns) return 'The bolt would run off the end of the spiral groove: make the plate larger or the pitch finer.';
    return null;
  };
})();
