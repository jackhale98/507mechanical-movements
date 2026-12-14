/* No. 305: single-pin escapement: a small disk with one pin, the pallets being the edges of a Z-shaped opening in the pendulum bob. */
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
    const bis = (lo, hi, t) => { for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; if (hit(mid, t)) hi = mid; else lo = mid; } return lo; };
    const settle = (W, t) => {
      if (hit(W, t)) { let n = 1; while (n < 800 && hit(W - n * eps, t)) { if (!hit(W + n * eps, t)) { trouble++; return bis(W + n * eps, W + (n - 1) * eps, t); } n++; } if (n >= 800) { trouble++; return W; } return bis(W - n * eps, W - (n - 1) * eps, t); }
      let lo = W, n = 0; const mx = o.maxRun || Math.ceil(2 * pitch / eps); while (n < mx && !hit(lo + eps, t)) { lo += eps; n++; } if (n >= mx) trouble++;
      return bis(lo, lo + eps, t);
    };
    let W = o.W0; const tabs = []; let repErr = 1;
    for (let rep = 0; rep < (o.reps || 6); rep++) {
      const tab = new Float64Array(N + 1); for (let i = 0; i <= N; i++) { W = settle(W, i / N); tab[i] = W; } tabs.push(tab);
      if (tabs.length > 1) { const pr = tabs[tabs.length - 2]; repErr = 0; for (let i = 0; i <= N; i++) repErr = Math.max(repErr, Math.abs(tab[i] - pr[i] - pitch)); if (repErr < 1e-7) break; }
    }
    const tab = tabs[tabs.length - 1], adv = tab[N] - tab[0], tabP = Float64Array.from(tab, (v, i) => v - tab[0] - (adv - pitch) * i / N);
    const at = t => { const k = Math.floor(t), f = (t - k) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i; return tab[0] + k * pitch + tabP[i] * (1 - v) + tabP[i + 1] * v; };
    let recoil = 0, hi = -1e9; for (let i = 0; i <= N; i++) { hi = Math.max(hi, tab[i]); recoil = Math.max(recoil, hi - tab[i]); }
    return { tab, at, adv, repErr, trouble, recoil, N };
  }

  /* ---------------- 305 ----------------
     Brown 305: "A single-pin pendulum escapement. The escape-wheel is a very small disk with single eccentric pin; it makes half a
     revolution for every beat of the pendulum, giving the impulse on the upright faces of the pallets, the horizontal faces of which are
     dead ones." His figure: a pear-shaped pendulum bob with a Z-shaped opening made of two quarter-round pockets, upper left and lower
     right, meeting at a corner J; the disk turns behind it, its pin standing in the opening.
     Built so: the pockets' straight edges are the pallets. Their "horizontal" edges are arcs about the pendulum's point of suspension
     (dead faces: the pin rests on one while the bob swings and does not move), their upright edges are radial lines through J (impulse
     faces). The disk turns clockwise: its pin rests on the lower edge of the upper pocket (right of the disk's centre), is released when
     the bob has swung far enough to the left that J passes it, then drives the upright edge of the lower pocket to the left while it
     swings down and round; on the left it comes up against the upper edge of the lower pocket and rests there until the bob swings back
     to the right, then drives the upright edge of the upper pocket to the right and comes over the top to rest again. The contacts are
     worked out exactly (a round pin against the corner regions), at each instant the disk going on as far as the bob allows. */
  const cache305 = {};
  function build305(p) {
    const key = JSON.stringify(p); if (cache305[key]) return cache305[key];
    const { r, rp, Lp, E } = p, A = Math.asin(E / Lp), Pv = [0, Lp];
    const thAt = t => A * Math.sin(TAU * t);
    const pinC = W => [r * Math.cos(-W), r * Math.sin(-W)];             // W: the disk's clockwise turn
    // the material at the opening, in the pendulum's frame: polar about Pv (rho, psi from straight down, + to the right).
    // lower-left: rho > r1 = Lp + d, psi < 0 (its top edge, an arc about Pv, is one dead face; its right edge the upright face)
    // upper-right: rho < r2 = Lp - d, psi > 0 (its lower edge the other dead face). d > rp leaves the pin a way across between them.
    const d = p.d, r1 = Lp + d, r2 = Lp - d;
    function gaps(c, th) {   // signed distances from the pin's centre to the two pieces (negative = inside), and its distance from J
      const dx = c[0] - Pv[0], dy = c[1] - Pv[1], rho = Math.hypot(dx, dy), psi = Math.atan2(dx, -dy) - th, lat = rho * Math.sin(Math.abs(psi));
      const corner = rr => { const x = rho * Math.sin(psi), y = rho * Math.cos(psi) - rr; return Math.hypot(x, y); };
      const gLL = psi < 0 ? (rho > r1 ? -Math.min(rho - r1, lat) : r1 - rho) : (rho > r1 ? lat : corner(r1));
      const gUR = psi > 0 ? (rho < r2 ? -Math.min(r2 - rho, lat) : rho - r2) : (rho < r2 ? lat : corner(r2));
      return [gLL, gUR, corner(Lp)];
    }
    const contact = (W, t) => { const g = gaps(pinC(W), thAt(t)); return Math.max(0, rp - Math.min(g[0], g[1])); };
    const run = contactRun((W, t) => contact(W, t) > 0, { pitch: TAU, eps: 0.02, W0: -3 * PI / 4, N: 400, maxRun: 2000 });
    let pen = 0, reach = 0, lockA = 0;
    for (let i = 0; i < run.N; i++) { const t = (i + 0.5) / run.N; pen = Math.max(pen, contact(run.at(t), t)); reach = Math.max(reach, gaps(pinC(run.at(t)), thAt(t))[2]); }
    const rk = reach + rp + 0.6;                                         // pocket radius: the pin's whole path relative to J, with room
    return (cache305[key] = { r, rp, Lp, E, A, Pv, thAt, pinC, gaps, contact, run, pen, rk });
  }
  S[305] = m => {
    const p = m.params, E = build305(p), { r, rp, Lp, Pv, thAt, run, rk } = E;
    m.baseSpeed = 1 / 2.4;                                               // phase = full swings (two beats)
    const W = t => run.at(t);
    const disk = m.kin(0, 0, 0, 0); disk.label = 'escape disk';
    const dr = r + rp + 0.9;
    m.draw(disk, R => { R.circle(0, 0, dr, 'brass', 1.1); R.circle(0, 0, 0.45, 'ink', 0.5); });
    m.script(disk, t => ({ x: 0, y: 0, a: -W(t) }));
    // the pendulum: rod from the suspension, the pear-shaped bob with the two pockets (an even-odd fill leaves them open)
    const pen = m.kin(Pv[0], Pv[1], 0, 2); pen.label = 'pendulum';
    const J = [0, -Lp];                                                  // the corner, in the pendulum's frame
    const arcAbout = (cx, cy, rr, a0, a1, n = 24) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } return o; };
    const E2 = E, rr1 = Lp + p.d, rr2 = Lp - p.d;
    const arcP = (rr, a0, a1, n = 10) => { const o = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + a0 + (a1 - a0) * i / n; o.push([rr * Math.cos(a), rr * Math.sin(a)]); } return o; };
    // the opening: up the upright face from J2, round the upper pocket, along the dead face to J1, down the other upright face,
    // round the lower pocket and back along the other dead face to J2
    const opening = [[0, -rr2], [0, -Lp + rk]].concat(arcAbout(J[0], J[1], rk, PI / 2, PI, 16).slice(1, -1), arcP(rr1, -rk / Lp, 0).slice(0, -1),
      [[0, -rr1], [0, -Lp - rk]], arcAbout(J[0], J[1], rk, -PI / 2, 0, 16).slice(1, -1), arcP(rr2, rk / Lp, 0).slice(0, -1));
    const bw = rk * 1.9;
    const top = -Lp * 0.38, bot = -Lp - rk * 2.4;
    const outline = []; for (let i = 0; i <= 30; i++) { const u = i / 30, y = top + (bot + 3 - top) * u, wdt = 1.5 + (bw - 1.5) * Math.pow(Math.sin(PI / 2 * Math.min(1, u / 0.72)), 3); outline.push([wdt, y]); }
    const right = outline.concat([[bw * 0.85, bot]]), left = right.map(([x, y]) => [-x, y]).reverse();
    const shape = right.concat(left);
    m.draw(pen, R => {
      R.rect(-1.2, -Lp * 0.38, 2.4, Lp * 0.38 - 2, 'steel', 1); R.circle(0, 0, 2.4, 'steel', 1.1); R.circle(0, 0, 0.9, 'paper', 0.9);
      R.g.beginPath(); for (const poly of [shape, opening]) { R.g.moveTo(poly[0][0], poly[0][1]); for (const q of poly) R.g.lineTo(q[0], q[1]); R.g.closePath(); } R.fillStroke('iron', 1.15);
      for (const s of [-1, 1]) { R.circle(s * bw * 0.42, bot + rk * 0.75, rk * 0.42, 'paper', 1); R.circle(s * bw * 0.42, bot + rk * 0.75, rk * 0.17, 'ink', 0.5); }
    });
    m.script(pen, t => ({ x: Pv[0], y: Pv[1], a: thAt(t) }));
    m.addPin(pen, m.ground, Pv[0], Pv[1]);
    const pin = m.kin(0, 0, 0, 4); pin.label = 'pin';
    m.draw(pin, R => { R.circle(r, 0, rp, 'steel', 1); });
    m.script(pin, t => ({ x: 0, y: 0, a: -W(t) }));
    m.drawOver(R => {
      const th = thAt(m.phase()), Jw = [Lp * Math.sin(th), Lp - Lp * Math.cos(th)];
      R.text('J', Jw[0] + 1.3, Jw[1] + 1.3, { size: 10 });
      R.arrowArc(0, 0, dr + 1.4, deg(160), deg(110));
    });
    // ---- what must hold
    m.touch('contact run: the disk goes on half a turn per beat, one turn per full swing, clockwise', () => Math.abs(run.adv / TAU - 1) + run.repErr + run.trouble, 1e-6);
    m.touch('the pin never inside the bob over a swing (worst overlap)', () => E.pen, 0.01);
    m.touch('the pin never inside the bob in this frame', mm => E.contact(-disk.body.getAngle(), mm.phase()), 0.01);
    m.touch('dead faces: the disk never turns back', () => run.recoil, 1e-6);
    m.touch('the pin keeps inside the pockets (clear of their curved sides)', mm => Math.max(0, E.gaps(E.pinC(-disk.body.getAngle()), thAt(mm.phase()))[2] + rp - rk), 1e-6);
    let lock = 0; for (let i = 1; i <= run.N; i++) if (Math.abs(run.tab[i] - run.tab[i - 1]) < 1e-9) lock++;
    m.measure('Disk at rest (locked)', () => (100 * lock / run.N).toFixed(0) + '% of the time');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Pendulum angle', unit: '°', fn: mm => thAt(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Disk (clockwise)', unit: '°', fn: mm => W(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['The pendulum’s swing is given; the disk goes on only as the pallets let its pin pass.']
    };
    const vh = rk * 2.4 + 24;   // the bob only: the rod runs up out of the view to the suspension, Lp above J (Brown draws it broken off)
    m.setView(-vh / 2, -rk * 2.4 - 1.5, vh / 2, -rk * 2.4 - 1.5 + vh);
  };
  S[305].params = [
    { key: 'r', label: 'Pin’s distance from the disk’s centre', min: 1.5, max: 6, step: 0.1, value: 3, unit: 'mm' },
    { key: 'rp', label: 'Pin radius', min: 0.3, max: 1.2, step: 0.05, value: 0.6, unit: 'mm' },
    { key: 'Lp', label: 'Pendulum length (to the corner J)', min: 30, max: 120, step: 1, value: 60, unit: 'mm' },
    { key: 'd', label: 'Half the step between the two dead faces', min: 0.3, max: 2, step: 0.05, value: 0.85, unit: 'mm' },
    { key: 'E', label: 'Swing of the bob at J (each way)', min: 2, max: 12, step: 0.1, value: 4.6, unit: 'mm' }
  ];
  S[305].feasible = p => p.d <= p.rp ? 'The two dead faces must stand further apart than the pin’s diameter, or the pin cannot pass from one pocket to the other.' : p.E < p.r + p.rp + 0.3 ? 'The bob does not swing far enough: the corner J must pass beyond the pin’s path on each side (swing more than the pin’s distance plus its radius).' : null;
  S[305].note = 'Brown calls the dead faces horizontal; here they are arcs about the point of suspension (they look horizontal) so that the pin truly rests on them, and the two are set a little apart in height so that the pin can cross from one pocket to the other.';
})();
