/* No. 36: mangle wheel: a pinion working on both edges of a toothed band turns the wheel to and fro. Parametric (Tune panel): radius and width of the band, pinion teeth, module. */
(function () {
  'use strict';
  const { S, PI, TAU, band, toothed } = window.SceneKit;
  S[36] = m => { // mangle wheel: a C-shaped band toothed on both edges. The pinion turns steadily one way; it works on the
    // outer edge (the wheel turns against it), rounds the band's end, then works on the inner edge (the wheel turns with it).
    // Its shaft rises and falls in the slot of the upright bar and is kept in gear by the groove cut round the band.
    const { z, mod: mm, R2, w } = m.params, R1 = R2 + w, rp = z * mm / 2, pitch = PI * mm, Rm = (R1 + R2) / 2, rc = (R1 - R2) / 2, rh = Math.min(4.4, R2 - 2 * rp - 1.25 * mm - 0.3); // rh: the wheel's hub, clear of the pinion
    // a whole number of teeth round the band, which spans about 300 degrees as in Brown's figure (72 teeth at his size), or less where the
    // pinion needs a wider gap to round one end of the band clear of the other
    const open = Math.max(TAU - 63 * PI / 38, 2 * Math.asin(Math.min(1, (w + 2 * rp + 2.3 * mm) / (R1 + R2))));
    const N = Math.floor(((TAU - open) * (R1 + R2) + PI * (R1 - R2)) / pitch), span = (N * pitch - PI * (R1 - R2)) / (R1 + R2);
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
    const W = m.kin(0, 0, 0, 1); W.label = 'mangle wheel'; const Rd = Math.max(33, R1 + 2 * rp + 1), yG = -Math.max(40, Rd + 7);
    m.draw(W, R => { R.circle(0, 0, Rd, 'wood', 1.2); R.polyline(groove.concat([groove[0]]), 'ink', 3.2); R.polyline(groove.concat([groove[0]]), 'paper', 1.6);
      R.poly(outline, 'iron', 1.0); R.circle(0, 0, rh, 'steel', 1); R.circle(0, 0, Math.min(1.4, rh * 0.5), 'paper', 1); });
    m.addPin(W, m.ground, 0, 0);
    m.baseSpeed = 1.6; // phase = the pinion's angle
    m.script(W, ph => ({ x: 0, y: 0, a: at(ph).th }));
    const pin = window.MechKit.gearOutline(z, rp, mm, false);
    m.drawOver(R => { const ph = m.phase(), q = at(ph), g = R.g;
      g.save(); g.translate(0, -q.r); g.rotate(ph); R.gearBody(pin, rp, mm, 'brass', 'solid', 0.9); g.restore();
      // the stationary upright with its slot, in front
      const top = -(R2 - rp) + 2, bot = -(R1 + rp) - 2;
      R.poly([[-2.6, yG], [2.6, yG], [2.6, top], [-2.6, top]], 'steel', 1.1); R.rect(-1.1, bot, 2.2, top - bot - 1.5, 'paper', 0.9);
      R.rect(-6, yG - 2, 12, 2.4, 'iron', 1); R.ground(-16, yG - 2, 16, yG - 2); R.circle(0, -q.r, 1, 'ink', 0.5); });
    // checks: the wheel turns against the pinion at rp/R1 on the outer edge and with it at rp/R2 on the inner edge
    m.touch('wheel speed matches the edge in gear', mm2 => { const ph = mm2.phase(), e = 0.05, a = at(ph - e), b = at(ph + e), w = (b.th - a.th) / (2 * e), on = r => Math.abs(a.r - r) < 1e-4 && Math.abs(b.r - r) < 1e-4; // on that edge all through the sample
      return on(R1 + rp) ? (w + rp / R1) * 10 : on(R2 - rp) ? (w - rp / R2) * 10 : 0; }, 0.15);
    m.touch('rounding one end of the band the pinion clears the other', () => { const D = 2 * Rm * Math.sin((TAU - span) / 2); return Math.max(0, 2 * rc + 2 * rp + 2 * mm - D); }, 1e-6);
    const grow = (u, v) => [Math.min(u[0], v[0]), Math.min(u[1], v[1]), Math.max(u[2], v[2]), Math.max(u[3], v[3])], R2D = 180 / PI;
    m.setView(...grow([-38, -44, 38, 36], [-Rd - 5, yG - 4, Rd + 5, Rd + 3]));
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm2 => mm2.phase() * R2D },
      outputs: [{ label: 'Mangle wheel', unit: '°', fn: mm2 => at(mm2.phase()).th * R2D }],
      keys: ['travel', 'ratio', 'quickReturn'], cycle: psiPer,
      extra: [{ label: 'Outer edge of the band, radius', unit: 'mm', reduce: 'value', fn: () => R1 }, { label: 'Wheel speed on the outer edge', unit: '× the pinion', reduce: 'value', fn: () => rp / R1, digits: 3 }, { label: 'on the inner edge', unit: '× the pinion', reduce: 'value', fn: () => rp / R2, digits: 3 },
        { label: 'Teeth round the band', unit: '', reduce: 'value', fn: () => N, digits: 0 }]
    };
    m.measure('Wheel', () => { const q = at(m.phase()); return Math.abs(q.r - (R1 + rp)) < 0.01 ? 'turns against the pinion' : Math.abs(q.r - (R2 - rp)) < 0.01 ? 'turns with the pinion' : 'pinion rounding the end of the band'; });
  };
  S[36].params = [
    { key: 'R2', label: 'Inner edge of the band, radius', min: 12, max: 28, step: 0.5, value: 14, unit: 'mm' },
    { key: 'w', label: 'Width of the band', min: 8, max: 20, step: 0.5, value: 10, unit: 'mm' },
    { key: 'z', label: 'Teeth on the pinion', min: 6, max: 10, step: 1, value: 8, unit: '' },
    { key: 'mod', label: 'Module (tooth size)', min: 0.6, max: 1.2, step: 0.1, value: 1, unit: 'mm' }
  ];
  S[36].feasible = p => { const rp = p.z * p.mod / 2;
    if (p.w < Math.max(4 * p.mod, 2 * rp)) return 'The band is too narrow for the pinion to round its ends: make it wider, or the pinion smaller.';
    if (p.R2 - 2 * rp - 1.25 * p.mod < 2.3) return 'Working on the inner edge the pinion would reach the wheel’s hub: make the inner edge larger.';
    return null; };
})();
