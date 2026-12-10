/* No. 36. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, band, toothed } = window.SceneKit;
  S[36] = m => { // mangle wheel: a C-shaped band toothed on both edges. The pinion turns steadily one way; it works on the
    // outer edge (the wheel turns against it), rounds the band's end, then works on the inner edge (the wheel turns with it).
    // Its shaft rises and falls in the slot of the upright bar and is kept in gear by the groove cut round the band.
    const z = 8, mm = 1, rp = z * mm / 2, pitch = PI * mm, R1 = 24, R2 = 14, Rm = (R1 + R2) / 2, rc = (R1 - R2) / 2;
    const N = 73, span = (N * pitch - PI * (R1 - R2)) / (R1 + R2); // a whole number of teeth round the band
    // the pitch loop, anticlockwise round the band: outer arc, end cap, inner arc (back), other end cap
    const P = [], ds = 0.05;
    const seg = (n, f) => { for (let i = 0; i < n; i++) P.push(f(i / n)); };
    const dir = a => [Math.cos(a), Math.sin(a)];
    seg(Math.ceil(span * R1 / ds), u => { const a = -span / 2 + span * u; return { p: [R1 * Math.cos(a), R1 * Math.sin(a)], n: a }; });
    seg(Math.ceil(PI * rc / ds), u => { const b = span / 2 + PI * u, T = dir(span / 2); return { p: [Rm * T[0] + rc * Math.cos(b), Rm * T[1] + rc * Math.sin(b)], n: b }; });
    seg(Math.ceil(span * R2 / ds), u => { const a = span / 2 - span * u; return { p: [R2 * Math.cos(a), R2 * Math.sin(a)], n: a + PI + 0 * u }; });
    seg(Math.ceil(PI * rc / ds), u => { const b = -span / 2 + PI + PI * u, T = dir(-span / 2); return { p: [Rm * T[0] + rc * Math.cos(b), Rm * T[1] + rc * Math.sin(b)], n: b }; });
    // the inner arc's normal runs from span/2+PI down to -span/2+PI: keep it continuous
    let L = 0; for (let i = 0; i < P.length; i++) { if (i) L += Math.hypot(P[i].p[0] - P[i - 1].p[0], P[i].p[1] - P[i - 1].p[1]); P[i].u = L; }
    const per = L + Math.hypot(P[0].p[0] - P[P.length - 1].p[0], P[0].p[1] - P[P.length - 1].p[1]);
    // pinion: centre off the pitch curve by rp along the outward normal; relative spin from rolling; wheel turned so the centre is straight below
    const C = PI + PI / z; let th0 = null, thPrev = 0, thAcc = 0;
    for (const q of P) { q.c = [q.p[0] + rp * Math.cos(q.n), q.p[1] + rp * Math.sin(q.n)]; const th = -PI / 2 - Math.atan2(q.c[1], q.c[0]);
      if (th0 === null) { thAcc = th; } else { let d = th - thPrev; d = Math.atan2(Math.sin(d), Math.cos(d)); thAcc += d; } thPrev = th; th0 = 1; q.th = thAcc; q.psi = q.u / rp + q.n + C + q.th; }
    const psiPer = per / rp + TAU; // the pinion's turns for one round of the band
    const at = psi => { const k = Math.floor((psi - P[0].psi) / psiPer), v = psi - k * psiPer; let lo = 0, hi = P.length - 1;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P[mid].psi <= v) lo = mid; else hi = mid; }
      const A = P[lo], B = P[hi], f = Math.max(0, Math.min(1, (v - A.psi) / ((B.psi - A.psi) || 1))); return { th: A.th + (B.th - A.th) * f, r: Math.hypot(A.c[0], A.c[1]) * (1 - f) + Math.hypot(B.c[0], B.c[1]) * f }; };
    // the band's toothed outline: tooth profile along the outward normal, a tooth at every whole pitch of u
    const prof = u => { const f = u / pitch, d = Math.abs(f - Math.round(f)) * pitch, tip = 0.155 * pitch, mid = 0.25 * pitch, root = 0.305 * pitch;
      return d < tip ? mm : d < mid ? mm * (mid - d) / (mid - tip) : d < root ? -1.25 * mm * (d - mid) / (root - mid) : -1.25 * mm; };
    const outline = [], groove = [];
    for (let i = 0; i < P.length; i += 2) { const q = P[i], h = prof(q.u); outline.push([q.p[0] + h * Math.cos(q.n), q.p[1] + h * Math.sin(q.n)]); groove.push(q.c); }
    const W = m.kin(0, 0, 0, 1); W.label = 'mangle wheel';
    m.draw(W, R => { R.circle(0, 0, 33, 'wood', 1.2); R.polyline(groove.concat([groove[0]]), 'ink', 3.2); R.polyline(groove.concat([groove[0]]), 'paper', 1.6);
      R.poly(outline, 'iron', 1.0); R.circle(0, 0, 4.4, 'steel', 1); R.circle(0, 0, 1.4, 'paper', 1); });
    m.addPin(W, m.ground, 0, 0);
    m.baseSpeed = 1.6; // phase = the pinion's angle
    m.script(W, ph => ({ x: 0, y: 0, a: at(ph).th }));
    const pin = window.MechKit.gearOutline(z, rp, mm, false);
    m.drawOver(R => { const ph = m.phase(), q = at(ph), g = R.g;
      g.save(); g.translate(0, -q.r); g.rotate(ph); R.gearBody(pin, rp, mm, 'brass', 'solid', 0.9); g.restore();
      // the stationary upright with its slot, in front
      const top = -(R2 - rp) + 2, bot = -(R1 + rp) - 2;
      R.poly([[-2.6, -40], [2.6, -40], [2.6, top], [-2.6, top]], 'steel', 1.1); R.rect(-1.1, bot, 2.2, top - bot - 1.5, 'paper', 0.9);
      R.rect(-6, -42, 12, 2.4, 'iron', 1); R.ground(-16, -42, 16, -42); R.circle(0, -q.r, 1, 'ink', 0.5); });
    // checks: the wheel turns against the pinion at rp/R1 on the outer edge and with it at rp/R2 on the inner edge
    m.touch('wheel speed matches the edge in gear', mm2 => { const ph = mm2.phase(), e = 0.05, q = at(ph), w = (at(ph + e).th - at(ph - e).th) / (2 * e), r = q.r;
      if (Math.abs(r - (R1 + rp)) < 0.01) return (w + rp / R1) * 10; if (Math.abs(r - (R2 - rp)) < 0.01) return (w - rp / R2) * 10; return 0; }, 0.15);
    m.setView(-38, -44, 38, 36);
    m.measure('Wheel', () => { const q = at(m.phase()); return Math.abs(q.r - (R1 + rp)) < 0.01 ? 'turns against the pinion' : Math.abs(q.r - (R2 - rp)) < 0.01 ? 'turns with the pinion' : 'pinion rounding the end of the band'; });
  };
})();
