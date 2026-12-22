/* No. 306: three-legged pendulum escapement: a three-legged wheel in an S-shaped opening of a plate carried by the pendulum. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, TAU = Math.PI * 2, PI = Math.PI, deg = d => d * PI / 180;
  const hyp = Math.hypot;
  /* ---- shared escapement helpers (a copy in each escapement file) ---- */
  function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function edgeDist(pts, x, y) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0] - ax, by = pts[i][1] - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, hyp(x - ax - t * bx, y - ay - t * by)); } return d; }
  function densify(pts, h) { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / h));
    for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; }
  // overlap of two polygons given with their dense outlines: 0 if apart, else (deep) the deepest outline point inside the other
  function bbox(P) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, x1, y0, y1]; }
  function overlap(A, dA, B, dB, deep) { let w = 0; const a = bbox(A), b = bbox(B);
    if (a[0] > b[1] || b[0] > a[1] || a[2] > b[3] || b[2] > a[3]) return 0;
    for (const [x, y] of dA) if (x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3] && inPoly(B, x, y)) { if (!deep) return 1; w = Math.max(w, edgeDist(B, x, y)); }
    for (const [x, y] of dB) if (x >= a[0] && x <= a[1] && y >= a[2] && y <= a[3] && inPoly(A, x, y)) { if (!deep) return 1; w = Math.max(w, edgeDist(A, x, y)); }
    return w; }
  /* contact run: at each of N samples of one period the driven wheel goes forward as far as the other parts allow; if a part has
     moved into it, it is driven back (recoil). Periods are run until one repeats the one before; the table is then made exactly
     periodic (the wheel goes on exactly one `pitch` per period). */
  function contactRun(hit, o) {
    const N = o.N || 480, eps = o.eps, pitch = o.pitch; let trouble = 0;
    const bis = (lo, hi, t) => { while (hi - lo > 1e-9) { const mid = (lo + hi) / 2; if (hit(mid, t)) hi = mid; else lo = mid; } return lo; };
    const settle = (W, t) => {
      if (hit(W, t)) { let n = 1; while (n < 800 && hit(W - n * eps, t)) { if (!hit(W + n * eps, t)) { trouble++; return bis(W + n * eps, W + (n - 1) * eps, t); } n++; } if (n >= 800) { trouble++; return W; } return bis(W - n * eps, W - (n - 1) * eps, t); }
      let lo = W, n = 0; const mx = o.maxRun || Math.ceil(2 * pitch / eps); while (n < mx && !hit(lo + eps, t)) { lo += eps; n++; } if (n >= mx) trouble++;
      return bis(lo, lo + eps, t);
    };
    let W = o.W0; const tabs = []; let repErr = 1;
    for (let rep = 0; rep < (o.reps || 6); rep++) {
      trouble = 0;   // only the last round counts: the first may begin with a part inside another
      const tab = new Float64Array(N + 1); for (let i = 0; i <= N; i++) { if (trouble < 9) W = settle(W, i / N); tab[i] = W; } tabs.push(tab);
      if (tabs.length > 1) { const pr = tabs[tabs.length - 2]; repErr = 0; for (let i = 0; i <= N; i++) repErr = Math.max(repErr, Math.abs(tab[i] - pr[i] - pitch)); if (repErr < 1e-7) break; }
    }
    const tab = tabs[tabs.length - 1], adv = tab[N] - tab[0], tabP = Float64Array.from(tab, (v, i) => v - tab[0] - (adv - pitch) * i / N);
    const at = t => { const k = Math.floor(t), f = (t - k) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i; return tab[0] + k * pitch + tabP[i] * (1 - v) + tabP[i + 1] * v; };
    let recoil = 0, hi = -1e9; for (let i = 0; i <= N; i++) { hi = Math.max(hi, tab[i]); recoil = Math.max(recoil, hi - tab[i]); }
    return { tab, at, adv, repErr, trouble, recoil, N };
  }

  /* ---------------- 306 ----------------
     Brown 306: "Three-legged pendulum escapement. The pallets are formed in an opening in a plate attached to the pendulum, and the three
     teeth of the escape-wheel operate on the upper and lower pallets alternately. One tooth is shown in operation on the upper pallet."
     His figure: a plate across two pendulum rods (it swings to and fro, arrow) with an S-shaped opening; inside, a three-legged wheel.
     The opening's top edge steps down at the middle and its bottom edge steps up: the two steps are the pallets.
     Built so: the opening is an oval minus two corner pieces of the plate, top right (its upright left face is the upper pallet) and
     bottom left (its upright right face is the lower pallet). The wheel turns clockwise: a leg's tip coming over the top presses on the
     upper pallet and drives it to the right as the plate swings right (impulse), until the tip passes below the pallet's corner and the
     wheel runs on; a tip then meets the lower pallet, which is still coming towards it (recoil), and drives it to the left on the return
     swing, and so on: one leg passes per full swing. The plate swings on the pendulum (a circular arc about the suspension, far above).
     The contacts are worked out exactly at build time (round tips against the corner pieces). */
  const cache306 = {};
  function legShape(R, rt, w, n) {    // a leg from the hub to its tip at (R, 0), bowed back against the turning (clockwise) so its leading edge is hollow and clears the pallets' corners
    const o = [], b = [], bow = p => 0.18 * R * Math.sin(PI * p);
    for (let i = 0; i <= n; i++) { const p = i / n, x = 1.2 + (R - 1.2) * p, y = bow(p), hw = w * (1 - 0.75 * p) / 2; o.push([x, y + hw]); b.push([x, y - hw]); }
    return o.concat(b.reverse());
  }
  function build306(p) {
    const key = JSON.stringify(p); if (cache306[key]) return cache306[key];
    const { R, Lp } = p, a = p.fa * R, su = p.fs * R, E = p.fE * R, rt = 0.035 * R, A = Math.asin(E / Lp), Pv = [0, Lp], thAt = t => A * Math.sin(TAU * t), pitch = TAU / 3;
    const tip = (W, k) => { const ang = PI / 2 - W + k * pitch; return [R * Math.cos(ang), R * Math.sin(ang)]; };   // W: clockwise turn
    const toPlate = (q, th) => { const c = Math.cos(-th), s = Math.sin(-th), x = q[0] - Pv[0], y = q[1] - Pv[1]; return [x * c - y * s, x * s + y * c + Lp]; };
    const corner = (x, y, X, Y, sx, sy) => { const u = sx * (x - X), v = sy * (y - Y); return u > 0 && v > 0 ? -Math.min(u, v) : Math.hypot(Math.min(0, u), Math.min(0, v)); };
    const yU = R - a;   // the corner pieces: x > su, y > yU (upper) and x < -su, y < -yU (lower), in the plate's frame (origin at the wheel's centre at mid-swing)
    function contact(W, t) { const th = thAt(t); let w = 0;
      for (let k = 0; k < 3; k++) { const q = toPlate(tip(W, k), th); w = Math.max(w, rt - corner(q[0], q[1], su, yU, 1, 1), rt - corner(q[0], q[1], -su, -yU, -1, -1)); }
      return w; }
    const run = contactRun((W, t) => contact(W, t) > 0, { pitch, eps: 0.01, W0: -0.02, N: 400 });
    let pen = 0; for (let i = 0; i < run.N; i++) { const t = (i + 0.5) / run.N; pen = Math.max(pen, contact(run.at(t), t)); }
    // the legs must stay clear of the corner pieces (only their tips work) and inside the opening's oval
    const leg = legShape(R, rt, 1.4, 10), ax = R + E + 2.2, ay = R + 1.6;
    let legClash = 0, out = 0;
    for (let i = 0; i < run.N; i += 2) { const t = i / run.N, W = run.at(t), th = thAt(t);
      for (let k = 0; k < 3; k++) { const ang = PI / 2 - W + k * pitch, c = Math.cos(ang), s = Math.sin(ang);
        for (const [x, y] of leg) { const q = toPlate([x * c - y * s, x * s + y * c], th);
          legClash = Math.max(legClash, -Math.min(0, corner(q[0], q[1], su, yU, 1, 1)), -Math.min(0, corner(q[0], q[1], -su, -yU, -1, -1)));
          out = Math.max(out, (q[0] / ax) ** 2 + (q[1] / ay) ** 2 - 1); } } }
    return (cache306[key] = { R, a, su, E, Lp, rt, A, Pv, thAt, pitch, tip, contact, run, pen, leg, legClash, out, yU, ax, ay });
  }
  S[306] = m => {
    const p = m.params, E = build306(p), { R, Lp, Pv, thAt, run, pitch, su, yU, ax, ay } = E;
    m.baseSpeed = 1 / 2.4;
    const W = t => run.at(t);
    const wheel = m.kin(0, 0, 0, 3); wheel.label = 'three-legged wheel';
    m.draw(wheel, R2 => { for (let k = 0; k < 3; k++) { R2.g.save(); R2.g.rotate(PI / 2 + k * pitch); R2.poly(E.leg, 'steel', 1); R2.circle(R, E.leg[10][1] - 0.15, E.rt, 'steel', 0.8); R2.g.restore(); }
      R2.circle(0, 0, 1.9, 'steel', 1); R2.circle(0, 0, 0.7, 'paper', 0.9); });
    m.script(wheel, t => ({ x: 0, y: 0, a: -W(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    // the plate (frame: origin at the wheel's centre at mid-swing), carried by the two pendulum rods; the opening is left open (even-odd)
    const pl = m.kin(Pv[0], Pv[1], 0, 2); pl.label = 'pendulum plate';
    const hw = ax + 5, hh = ay + 4;
    // cut the corner pieces out of the oval: walk the oval and replace the arcs inside each piece by the piece's two edges
    const oval = []; for (let i = 0; i <= 180; i++) { const u = TAU * i / 180; oval.push([ax * Math.cos(u), ay * Math.sin(u)]); }
    const inU = q => q[0] > su && q[1] > yU, inL = q => q[0] < -su && q[1] < -yU, shape = [];
    for (let i = 0; i < oval.length - 1; i++) { const q = oval[i], q2 = oval[i + 1];
      if (inU(q) || inL(q)) continue; shape.push(q);
      if (inU(q2) && !inU(q)) shape.push([ax * Math.sqrt(Math.max(0, 1 - (yU / ay) ** 2)), yU], [su, yU], [su, ay * Math.sqrt(Math.max(0, 1 - (su / ax) ** 2))]);
      if (inL(q2) && !inL(q)) shape.push([-ax * Math.sqrt(Math.max(0, 1 - (yU / ay) ** 2)), -yU], [-su, -yU], [-su, -ay * Math.sqrt(Math.max(0, 1 - (su / ax) ** 2))]); }
    const loc = q => [q[0], q[1] - Lp];
    const plate = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(loc), hole = shape.map(loc);
    m.draw(pl, R2 => {
      for (const s of [-1, 1]) { const x = s * (hw - 3.2); R2.rect(x - 1.8, -Lp - hh - 7, 3.6, 2 * hh + 14, 'wood', 1); }
      R2.g.beginPath(); for (const poly of [plate, hole]) { R2.g.moveTo(poly[0][0], poly[0][1]); for (const q of poly) R2.g.lineTo(q[0], q[1]); R2.g.closePath(); } R2.fillStroke('brass', 1.15);
      for (const [sx, sy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const x = sx * (hw - 2.2), y = -Lp + sy * (hh - 2.4); R2.circle(x, y, 0.9, 'paper', 0.9); R2.line(x - 0.6, y - 0.6, x + 0.6, y + 0.6, 0.8); }
    });
    m.script(pl, t => ({ x: Pv[0], y: Pv[1], a: thAt(t) }));
    m.drawOver(R2 => { R2.text('upper pallet', su + 6, yU + 2.4, { size: 9 }); R2.text('lower pallet', -su - 6, -yU - 2.4, { size: 9 }); });
    m.drawUnder(R2 => { const y = -hh - 2.6; R2.line(-5, y, 5, y, 1.2, 'accent'); R2.line(5, y, 3.6, y + 0.8, 1.2, 'accent'); R2.line(5, y, 3.6, y - 0.8, 1.2, 'accent'); R2.line(-5, y, -3.6, y + 0.8, 1.2, 'accent'); R2.line(-5, y, -3.6, y - 0.8, 1.2, 'accent'); });
    // ---- what must hold
    m.touch('contact run: the wheel goes on one leg (a third of a turn) per full swing, clockwise', () => Math.abs(run.adv / pitch - 1) + run.repErr + run.trouble, 1e-6);
    m.touch('no tip ever inside the plate over a swing (worst overlap)', () => E.pen, 0.03);
    m.touch('no tip inside the plate in this frame', mm => E.contact(-wheel.body.getAngle(), mm.phase()), 0.06);
    m.touch('only the tips work: the legs never reach the pallets, and stay inside the opening', () => E.legClash + Math.max(0, E.out), 1e-6);
    m.touch('recoil: each pallet drives the wheel back a little after the drop', () => run.recoil > 0.01 * pitch ? 0 : 1, 0.5);
    m.measure('Recoil of the wheel', () => (run.recoil * 180 / PI).toFixed(1) + '°');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Pendulum angle', unit: '°', fn: mm => thAt(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => W(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell'], cycle: 1,
      extra: [{ label: 'Recoil of the wheel', unit: '°', reduce: 'value', fn: () => run.recoil * 180 / PI }],
      notes: ['The pendulum’s swing is given; the wheel goes on only as the pallets let it.']
    };
    m.setView(-hw - E.E - 2, -hh - 5, hw + E.E + 2, hh + 5);
  };
  S[306].params = [
    { key: 'R', label: 'Length of a leg (centre to tip)', min: 5, max: 16, step: 0.1, value: 10, unit: 'mm' },
    { key: 'fa', label: 'Depth of the pallets below the tips’ circle (share of a leg)', min: 0.05, max: 0.15, step: 0.01, value: 0.14, unit: '' },
    { key: 'fs', label: 'Pallets’ upright faces from the centre line (share of a leg)', min: 0.1, max: 0.3, step: 0.01, value: 0.12, unit: '' },
    { key: 'fE', label: 'Swing of the plate each way (share of a leg)', min: 0.48, max: 0.9, step: 0.01, value: 0.5, unit: '' },
    { key: 'Lp', label: 'Pendulum length', min: 80, max: 600, step: 5, value: 400, unit: 'mm' }
  ];
  S[306].feasible = p => { const E = build306(p), r = E.run;
    return Math.abs(r.adv / E.pitch - 1) + r.repErr + r.trouble > 1e-6 ? 'The wheel jams on a pallet or slips past it at these settings: go back towards the first ones.' : r.recoil <= 0.01 * E.pitch ? 'So small a swing does not drive the wheel back: swing the plate further.'
      : E.pen > 0.03 || E.legClash > 1e-6 || E.out > 1e-6 ? 'A leg runs into the plate at these settings: go back towards the first ones.' : null; };
  S[306].note = 'Brown’s legs bow forward; here they bow back (hollow in front) so that only their tips can touch the pallets’ corners.';
})();
