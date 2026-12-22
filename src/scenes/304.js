/* No. 304: pin-wheel escapement (Lepaute): half-round pins on the wheel's face, an anchor whose two feet have dead faces and bevelled ends. */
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

  /* ---------------- 304 ----------------
     Brown 304: "Pin-wheel escapement, somewhat resembling the stud escapement shown by 292. The pins, A, B, of the escape-wheel are of
     two different forms, but the form of those on the right side is the best." His figure: a spoked wheel with a ring of pins standing
     on its face; the anchor turns on an axis above and to the right of the wheel (a round plate with two screws) and two arms hang from
     it, their feet reaching in among the pins near B.
     Built as the Lepaute pin-wheel escapement: the pins are half-round (A's form), flat face leading; the wheel turns clockwise, so at the
     pallets the pins come down. The anchor's axis stands on the tangent to the circle of pins at the pallets, so the feet move across
     the pins' path. Each foot is a blade whose upper face is an arc about the anchor's axis (a dead face: a pin resting on it does not
     move while the anchor swings) ending in a bevel (the impulse face). The outer foot U lies above the inner foot L; a pin rests on U,
     slides down U's bevel as U is drawn out (impulse to the right), drops onto L, rests there, slides down L's bevel as L is drawn out
     (impulse to the left) and goes free; the next pin then lands on U. One pin passes per full swing. The arms lie in front of the pins;
     only the blades reach back into the pins' plane. The pendulum that rocks the anchor is not drawn (as in Brown). */
  const cache304 = {};
  function build304(p) {
    const key = JSON.stringify(p); if (cache304[key]) return cache304[key];
    const { z, Rp, D, swing } = p, rp = p.rp, tU = 0.6 * rp, gL = 0.4355 * TAU * Rp / z, tL = 0.6 * rp, bw = 0.6 * rp, uEnd = -1.2 * rp, lEnd = 1.2 * rp, xArm = Math.max(3.2 * rp, swing + 1.6 * rp);   // (the feet long enough that a pin never runs off their inner ends)
    const pitch = TAU / z, phi0 = deg(p.at), X0 = [Rp * Math.cos(phi0), Rp * Math.sin(phi0)];
    const tdir = [Math.sin(phi0), -Math.cos(phi0)], ndir = [Math.cos(phi0), Math.sin(phi0)];
    const Lw = (x, y) => [X0[0] + x * ndir[0] - y * tdir[0], X0[1] + x * ndir[1] - y * tdir[1]];   // local (x across, y up the path) -> world
    const P = Lw(0, D);
    const arcL = (r, x0, x1, n) => { const o = []; for (let i = 0; i <= n; i++) { const b = (x0 + (x1 - x0) * i / n) / r; o.push(Lw(r * Math.sin(b), D - r * Math.cos(b))); } return o; };
    // the feet at anchor angle 0, in world coordinates: top faces are arcs about P
    const U = arcL(D, uEnd + bw, xArm, 48).concat(arcL(D + tU, xArm, uEnd, 12));
    const Lf = arcL(D + gL, -xArm, lEnd - bw, 48).concat(arcL(D + gL + tL, lEnd, -xArm, 12));
    const UD = densify(U, 0.1), LD = densify(Lf, 0.1);
    const A = swing / D, thAt = t => A * Math.sin(TAU * t);
    const rotP = (pts, a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [P[0] + (x - P[0]) * c - (y - P[1]) * s, P[1] + (x - P[0]) * s + (y - P[1]) * c]); };
    // a pin: flat face leading (clockwise), the half-round behind; reference point = middle of the flat face, on the circle Rp
    const pinLoc = []; for (let i = 0; i <= 10; i++) { const a = -PI / 2 + PI * i / 10; pinLoc.push([rp * Math.sin(a), rp * Math.cos(a) + 0]); }
    // pinLoc in (radial, along-motion-backwards): flat face from (-rp,0) to (rp,0), bulge backwards (against the motion)
    const pinAt = ang => { const r = [Math.cos(ang), Math.sin(ang)], back = [-Math.sin(ang), Math.cos(ang)];      // backwards = anticlockwise
      return pinLoc.map(([u, v]) => [(Rp + u) * r[0] + v * back[0], (Rp + u) * r[1] + v * back[1]]); };
    const pinD = pinLoc.length;
    let at = null;   // the feet as they stand at one moment, kept while the wheel is tried in many places
    const stand = t => { const a = thAt(t); return { t, feet: [[U, UD], [Lf, LD]].map(([q, d]) => { const Q = rotP(q, a), b = bbox(Q); return { Q, d: rotP(d, a), b: [b[0] - rp, b[1] + rp, b[2] - rp, b[3] + rp] }; }) }; };
    function contact(W, t, deep) {   // W: the wheel's clockwise turn
      if (!at || at.t !== t) at = stand(t); let worst = 0;
      for (let k = 0; k < z; k++) {
        const ang = k * pitch - W, da = K.wrap(ang - phi0); if (Math.abs(da) > (xArm + 4 * rp) / Rp + 0.15) continue;
        const cx = Rp * Math.cos(ang), cy = Rp * Math.sin(ang), near = at.feet.filter(f => cx > f.b[0] && cx < f.b[1] && cy > f.b[2] && cy < f.b[3]); if (!near.length) continue;
        const pin = pinAt(ang), pd = densify(pin, 0.2);
        for (const f of near) { const v = overlap(f.Q, f.d, pin, pd, deep); if (v && !deep) return 1; worst = Math.max(worst, v); }
      }
      return worst;
    }
    const run = contactRun((W, t) => contact(W, t, false) > 0, { pitch, eps: pitch / 40, W0: phi0 - 1.5 * pitch, N: 200 });
    let pen = 0; for (let i = 0; i < run.N; i += 3) { const t = (i + 0.5) / run.N; pen = Math.max(pen, contact(run.at(t), t, true)); }
    return (cache304[key] = { z, Rp, D, rp, pitch, phi0, X0, P, U, Lf, A, thAt, pinAt, contact, run, pen, Lw, xArm, tU, gL, tL, pinD });
  }
  S[304] = m => {
    const p = m.params, E = m._E = build304(p), { z, Rp, P, pitch, run, thAt } = E;
    m.baseSpeed = 1 / 2.2;                                   // phase = full swings of the anchor
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'pin wheel';
    const rim0 = Rp - 2.2 * E.rp, rim1 = Rp + 1.6 * E.rp, pinOut = E.pinAt(0);
    m.draw(wheel, R => {
      R.g.beginPath(); R.g.arc(0, 0, rim1, 0, TAU); R.g.moveTo(rim0, 0); R.g.arc(0, 0, rim0, 0, TAU, true); R.fillStroke('brass', 1.1);
      for (let i = 0; i < 5; i++) { R.g.save(); R.g.rotate(i * TAU / 5 + 0.3); R.rect(0, -1.6, rim0 + 0.2, 3.2, 'brass', 1); R.g.restore(); }
      R.circle(0, 0, 6, 'brass', 1.1); R.circle(0, 0, 1.6, 'paper', 1);
      for (let i = 0; i < 8; i++) R.circle(4 * Math.cos(i * TAU / 8), 4 * Math.sin(i * TAU / 8), 0.6, 'paper', 0.8);
      for (let k = 0; k < z; k++) { R.g.save(); R.g.rotate(k * pitch); R.poly(pinOut, 'steel', 0.9); R.g.restore(); }
    });
    m.script(wheel, t => ({ x: 0, y: 0, a: -run.at(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    // the anchor: plate at P with two screws, two arms down to the feet U (outer) and L (inner); drawn in front of the pins (see-through, so the pins behind them show)
    const anc = m.kin(P[0], P[1], 0, 3); anc.label = 'anchor';
    const loc = q => [q[0] - P[0], q[1] - P[1]], U = E.U.map(loc), Lf = E.Lf.map(loc), w = E.rp * 1.3;
    const X = E.Lw, n = q => loc(q);
    const armR = [n(X(E.xArm - 2 * w, E.tU * 0.2)), n(X(E.xArm, -E.tU)), n(X(E.xArm + 1.5 * w, E.D * 0.55)), [8.5, 2.5], [2, -6]];
    const armL = [n(X(-E.xArm, -E.gL - E.tL)), n(X(-E.xArm + w, -E.gL)), n(X(-E.xArm + w + 1.2, E.D * 0.45)), [-1.5, -6.5], [-6.5, -3.5], n(X(-E.xArm - w, E.D * 0.45)), n(X(-E.xArm - w, -E.gL - E.tL))];
    m.draw(anc, R => {
      R.g.save(); R.g.globalAlpha = 0.55; R.poly(armL, 'steel', 1.05); R.poly(armR, 'steel', 1.05); R.g.restore(); R.poly(U, 'steel', 1.05); R.poly(Lf, 'steel', 1.05);
      R.circle(0, 0, 8.5, 'steel', 1.1); R.circle(0, 0, 2.6, 'paper', 1); R.circle(0, 0, 1.1, 'steel', 0.9);
      for (const s of [-1, 1]) { R.circle(s * 5.4, 0, 1.3, 'paper', 0.9); R.line(s * 5.4 - 0.9, -0.9, s * 5.4 + 0.9, 0.9, 0.8); }
    });
    m.script(anc, t => ({ x: P[0], y: P[1], a: thAt(t) }));
    m.addPin(anc, m.ground, P[0], P[1]);
    m.drawOver(R => {
      const a = (deg(150)), b = E.Lw(-E.xArm - 2.5, -E.gL - 1.5);
      R.text('A', (Rp + 0.2) * Math.cos(a) + 3.5, (Rp + 0.2) * Math.sin(a), { size: 12 }); R.text('B', b[0] - 1, b[1] - 3, { size: 12 });
      R.arrowArc(0, 0, rim0 - 3, deg(70), deg(40));
    });
    // ---- what must hold
    m.touch('contact run: the wheel goes on exactly one pin per full swing of the anchor (clockwise)', () => Math.abs(run.adv / pitch - 1) + run.repErr / pitch + run.trouble, 1e-6);
    m.touch('no pin ever inside a foot over a swing (worst overlap, drawing units)', () => E.pen, 0.05);
    m.touch('no pin inside a foot in this frame', mm => E.contact(-wheel.body.getAngle(), mm.phase(), true), 0.15);
    m.touch("dead faces: the wheel does not recoil (backward turn over a swing, in pins; the arcs are drawn as fine chords)", () => run.recoil / pitch, 1e-4);
    const turn = t => run.at(t);
    m.measure('Wheel per swing', () => (run.adv / pitch).toFixed(3) + ' pin');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */,
      input: { label: 'Anchor angle', unit: '°', fn: mm => thAt(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Wheel (clockwise)', unit: '°', fn: mm => turn(mm.phase()) * 180 / PI }],
      keys: ['travel', 'dwell'], cycle: 1,
      notes: ['The anchor’s swing is given (the pendulum is not drawn); the wheel goes on only as the feet let the pins pass.']
    };
    m.setView(-rim1 - 3, -rim1 - 3, Math.max(rim1, P[0] + 10) + 4, Math.max(rim1, P[1] + 10) + 3);
  };
  S[304].params = [
    { key: 'z', label: 'Pins on the wheel', min: 24, max: 38, step: 1, value: 36, unit: "" },
    { key: 'Rp', label: 'Radius of the circle of pins', min: 28, max: 40, step: 0.5, value: 30, unit: 'mm' },
    { key: 'rp', label: 'Pin radius', min: 0.8, max: 1.25, step: 0.05, value: 1.2, unit: 'mm' },
    { key: 'D', label: 'Anchor arms (axis to the upper foot)', min: 25, max: 60, step: 1, value: 38, unit: 'mm' },
    { key: 'at', label: 'Where the feet meet the pins (angle on the wheel)', min: -30, max: 30, step: 1, value: 8, unit: '°' },
    { key: 'swing', label: 'Swing of the feet (each way)', min: 3, max: 8, step: 0.1, value: 4, unit: 'mm' }
  ];
  S[304].feasible = p => { const pitchL = TAU * p.Rp / p.z; return pitchL < 4.15 * p.rp ? "The pins are too close together: a pin must clear the lower foot while the one after it rests on the upper foot (pin spacing at least 4.2 pin radii)." : p.swing < 2.6 * p.rp ? 'The swing is too small to draw a foot clear of a pin: swing further, or use thinner pins.' : Math.abs(build304(p).run.adv / build304(p).pitch - 1) + build304(p).run.trouble > 1e-6 ? 'The wheel jams on a foot or slips past at these settings: go back towards the first ones.' : null; };
  S[304].note = 'Brown shows the wheel and anchor without saying how the feet act; they are built here as Lepaute’s pin-wheel pallets (dead faces about the anchor’s axis, bevelled ends), with half-round pins (his A form). The anchor’s arms are taken to lie in front of the pins.';
})();
