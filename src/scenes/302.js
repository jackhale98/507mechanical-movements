/* No. 302: balance-wheel (verge) escapement: crown wheel D seen edge-on, verge C with pallets A (front) and B (back), balance with two balls. */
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
  /* ---------------- 302 ----------------
     Brown 302: "Balance-wheel escapement. C is the balance; A, B, are the pallets; and D is the escape-wheel." His figure is the old
     verge: the crown wheel D is seen edge-on (a band with its teeth standing up, the near teeth moving to the right, arrow), its
     upright arbor going down to a pinion; the verge C lies end-on above it, its two pallets A (in front, solid) and B (behind, dotted)
     set at about 80° to each other, and the balance (here a bar with two balls) is fast on the verge.
     Built as the true projection: a tooth at angle ψ from the front stands at x = Rc·sin ψ (the band's teeth crowd towards its ends);
     the near teeth move right, the far ones left. A pallet is a flat plate containing the verge's axis, so it is seen as a line, and a
     tooth touches it in the projection exactly when it does in the solid: pallet A meets only the near teeth, B only the far ones.
     The balance swings to and fro (amplitude given); at each instant the wheel goes on as far as the pallets let it, and is driven
     back when a pallet goes deeper (the verge's recoil). One tooth passes each pallet per full swing. */
  const cache302 = {};
  function build302(p) {
    const key = JSON.stringify(p); if (cache302[key]) return cache302[key];
    const { z, Rc, h, c, rel, amp } = p, pitch = TAU / z, pl = Rc * pitch, w = p.wf * pl, th = 0.55;
    const C = [0, c];
    // the pallets made to suit the wheel: where they cross the line of the tips they stand 1.8 pitches apart (one tooth and nearly
    // half the next, so that a near and a far tooth are caught in turn), and each is long enough to let its tooth go rel past the middle
    const half = Math.atan(0.9 * pl / c) / deg(1), L = c / Math.cos(deg(half + rel));
    // tooth k (wheel angle W): outline points (u, y) along the rim, leading (upright) face at u = 0
    const prof = [[-w, -h - 0.6], [-w, -h], [0, 0], [0, -h - 0.6]], profD = densify(prof, 0.25);
    const proj = (ps, psi) => ps.map(([u, y]) => [Rc * Math.sin(psi + u / Rc), y]);
    // pallets in the verge's frame: plates from the axis, A pointing down and to the right, B down and to the left
    const plate = a => { const ux = Math.cos(a), uy = Math.sin(a), nx = -uy * th / 2, ny = ux * th / 2; return [[nx - 0.4 * ux, ny - 0.4 * uy], [L * ux + nx, L * uy + ny], [L * ux - nx, L * uy - ny], [-nx - 0.4 * ux, -ny - 0.4 * uy]]; };
    const aA = deg(-90 + half), aB = deg(-90 - half), palA = plate(aA), palB = plate(aB);
    const rot = (ps, a) => { const cs = Math.cos(a), sn = Math.sin(a); return ps.map(([x, y]) => [C[0] + x * cs - y * sn, C[1] + x * sn + y * cs]); };
    const thAt = t => deg(amp) * Math.sin(TAU * t), palAD = densify(palA, 0.25), palBD = densify(palB, 0.25);
    let at = null;   // the pallets as they stand at one moment, kept while the wheel is tried in many places
    const stand = t => { const a = thAt(t), one = (P, D) => { const q = rot(P, a); return { P: q, d: rot(D, a), b: bbox(q) }; }; return { t, A: one(palA, palAD), B: one(palB, palBD) }; };
    function contact(W, t, deep) {
      if (!at || at.t !== t) at = stand(t); let worst = 0;
      for (let k = 0; k < z; k++) {
        const psi = W + k * pitch, s = Math.sin(psi), cs = Math.cos(psi); if (Math.abs(Rc * s) > L + w + 1) continue;
        const Q = cs > 0 ? at.A : at.B, x1 = Rc * s, x0 = Rc * Math.sin(psi - w / Rc); if (Q.b[2] > 0 || Math.max(x0, x1) < Q.b[0] || Math.min(x0, x1) > Q.b[1]) continue;
        const v = overlap(proj(prof, psi), proj(profD, psi), Q.P, Q.d, deep); if (v && !deep) return 1; worst = Math.max(worst, v);
      }
      return worst;
    }
    // start with a near tooth just to the left of pallet A
    const run = contactRun((W, t) => contact(W, t, false) > 0, { pitch, eps: pitch / 40, W0: -pitch * 1.2, N: 200 });
    let pen = 0; for (let i = 0; i < run.N; i += 3) { const t = (i + 0.5) / run.N; pen = Math.max(pen, contact(run.at(t), t, true)); }
    return (cache302[key] = { z, Rc, h, c, L, pitch, pl, w, half, C, prof, proj, palA, palB, aA, aB, thAt, contact, run, pen });
  }
  S[302] = m => {
    const p = m.params, E = m._E = build302(p), { z, Rc, h, C, pitch, run, thAt } = E;
    const per = 2.0; m.baseSpeed = 1 / per;                               // phase = number of full swings of the balance
    const Wat = t => run.at(t);
    // the crown wheel: drawn in the world from its angle (the body only carries the angle)
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'crown wheel D';
    m.script(wheel, t => ({ x: 0, y: 0, a: Wat(t) }));
    const band = 5.5, armL = 40, pr = 4.2;
    m.draw(wheel, (R, mm, part) => {
      R.g.rotate(-part.body.getAngle()); const W = part.body.getAngle();
      // far teeth (dotted), then the band, then the near teeth
      const teeth = [];
      for (let k = 0; k < z; k++) { const psi = W + k * pitch; teeth.push({ psi, cs: Math.cos(psi), pts: E.proj(E.prof.slice(0, 3).concat([[0, -h]]), psi) }); }
      R.g.save(); R.g.setLineDash([R.lw(2), R.lw(2)]);
      for (const t of teeth) if (t.cs < 0) R.polyline(t.pts.slice(1), 'ink', 0.7);
      R.g.restore();
      // the vertical arbor and pinion (stripes run with the wheel: its near side moves right)
      R.rect(-1.2, -h - band - armL, 2.4, armL, 'steel', 1);
      K.drumSide(R, 0, -h - band - armL - 2, 9, 2 * pr, W, { r: pr, fill: 'steel', teeth: true, pitch: 1.6, shaft: false, vertical: true });
      R.rect(-0.7, -h - band - armL - 9, 1.4, 2.5, 'steel', 0.8);
      R.rect(-Rc, -h - band, 2 * Rc, band, 'brass', 1.1);
      for (const t of teeth) if (t.cs >= 0) { const q = t.pts; R.poly([[q[0][0], -h], q[1], q[2], q[3]], 'brass', 0.9); }
      R.text('D', -Rc + 3, -h - band / 2 - 0.2, { size: 11 });
    });
    // verge with the balance (a bar and two balls), the pallets A (front) and B (behind)
    const verge = m.kin(C[0], C[1], 0, 3); verge.label = 'verge';
    const balance = m.kin(C[0], C[1], 0, 0); balance.label = 'balance';     // at the back end of the verge: behind the wheel
    const bal = 26, ball = 6.5, ba = deg(112);
    m.draw(balance, R => {
      const ux = Math.cos(ba), uy = Math.sin(ba);
      for (const s of [1, -1]) { R.poly([[s * ux * 2 - uy * 0.9, s * uy * 2 + ux * 0.9], [s * ux * bal - uy * 0.9, s * uy * bal + ux * 0.9], [s * ux * bal + uy * 0.9, s * uy * bal - ux * 0.9], [s * ux * 2 + uy * 0.9, s * uy * 2 - ux * 0.9]], 'steel', 1);
        R.circle(s * ux * (bal + ball - 0.5), s * uy * (bal + ball - 0.5), ball, 'brass', 1.1); }
    });
    m.draw(verge, R => {
      R.g.save(); R.g.setLineDash([R.lw(2.5), R.lw(2)]); R.poly(E.palB, null, 0.9); R.g.restore();
      R.poly(E.palA, 'steel', 1); R.circle(0, 0, 1.6, 'steel', 1.1); R.circle(0, 0, 0.6, 'paper', 0.8);
    });
    m.script(verge, t => ({ x: C[0], y: C[1], a: thAt(t) }));
    m.script(balance, t => ({ x: C[0], y: C[1], a: thAt(t) }));
    m.addPin(verge, m.ground, C[0], C[1]);
    m.drawOver(R => {
      R.text('C', C[0] + 2.2, C[1] + 2.6, { size: 11 }); const a = thAt(m.phase()), on = (u, s) => R.text(s, C[0] + (E.L * 0.55) * Math.cos(u + a) + Math.sign(Math.cos(u)) * 2.6, C[1] + (E.L * 0.55) * Math.sin(u + a) + 1, { size: 11 }); on(E.aA, 'A'); on(E.aB, 'B');
      R.text('near teeth →   far teeth (dotted) ←', -Rc / 2, -h - band - 3.2, { size: 9 });
    });
    // ---- what must hold
    m.touch('contact run: the wheel goes on exactly one tooth per full swing of the balance (near teeth to the right)', () => Math.abs(run.adv / pitch - 1) + run.repErr / pitch + run.trouble, 1e-6);
    m.touch('no tooth ever inside a pallet over a swing (worst overlap, drawing units)', () => E.pen, 0.04);
    m.touch('no tooth inside a pallet in this frame', mm => E.contact(wheel.body.getAngle(), mm.phase(), true), 0.1);
    m.touch('recoil: a far tooth is driven back by pallet B and a near one by A (at least 1/20 tooth)', () => run.recoil > 0.05 * pitch ? 0 : 1, 0.5);
    m.measure('Wheel per swing', () => (run.adv / pitch).toFixed(3) + ' tooth');
    m.measure('Pallets', () => E.L.toFixed(1) + ' mm long, ' + (2 * E.half).toFixed(0) + '° apart');
    m.measure('Recoil', () => (run.recoil / pitch).toFixed(2) + ' tooth');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Balance angle', unit: '°', fn: mm => thAt(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Crown wheel', unit: '°', fn: () => wheel.body.getAngle() * 180 / PI }],
      keys: ['travel', 'dwell'], cycle: 1,
      extra: [{ label: 'Recoil of the wheel', unit: 'tooth', reduce: 'value', fn: () => run.recoil / pitch }],
      notes: ['The balance’s swing is given; the wheel goes on only as far as the pallets allow and is driven back while a pallet goes deeper.']
    };
    m.setView(-Rc - 6, -h - band - armL - 12, Rc + 6, C[1] + bal + 2 * ball + 2);
  };
  S[302].params = [
    { key: 'z', label: 'Teeth on the crown wheel (odd)', min: 17, max: 41, step: 2, value: 27, unit: '' },
    { key: 'Rc', label: 'Crown wheel radius', min: 24, max: 36, step: 1, value: 30, unit: 'mm' },
    { key: 'h', label: 'Tooth height', min: 2, max: 5, step: 0.25, value: 3.5, unit: 'mm' },
    { key: "c", label: "Verge axis above the tooth tips", min: 5, max: 10, step: 0.1, value: 7.5, unit: 'mm' },
    { key: 'rel', label: 'Balance past its middle when a tooth is let go', min: 1, max: 6, step: 0.5, value: 4, unit: '°' },
    { key: 'wf', label: 'Tooth width (share of the pitch)', min: 0.3, max: 0.7, step: 0.05, value: 0.5, unit: '' },
    { key: 'amp', label: 'Swing of the balance (each way)', min: 8, max: 30, step: 1, value: 16, unit: '°' }
  ];
  S[302].feasible = p => { if (p.z % 2 === 0) return 'A verge needs an odd number of teeth: a near tooth must stand opposite a gap among the far ones.';
    const E = build302(p), r = E.run, near = ': go back towards the first ones.';
    return r.trouble || r.repErr / E.pitch > 1e-6 ? 'The wheel jams on a pallet or slips past them at these settings' + near : Math.abs(r.adv / E.pitch - 1) > 1e-6 ? 'The wheel does not go on just one tooth a swing at these settings' + near
      : E.pen > 0.04 ? 'A tooth cuts into a pallet at these settings' + near : r.recoil < 0.05 * E.pitch ? 'So small a swing hardly drives the wheel back: swing the balance further.' : null; };
  S[302].note = 'Brown draws the balance as a bar with two balls, its arms broken off; the wheel is given 27 teeth, and the pallets’ length, angle and height are close to his. The far teeth and the pallet B, which works on them, are dotted.';
})();
