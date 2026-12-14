/* No. 240: three kinds of stop (click or detent) for a ratchet wheel: a long strut above, a hooked arm at the side, and a short click pressed by a spring below. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, clamp } = K;

  /* Brown's figure (no text beyond the title): a ratchet wheel with three stops on it, each pivoted on the frame: a long straight one lying
     over the top from a pivot at the right, a curved hooked one from a pivot at the left, and below a short click C held up to the teeth by
     a bent spring fixed to the frame. All three hold the wheel against turning clockwise (the top one as a strut, the other two as hooks)
     and let it turn anticlockwise. Shown here with the wheel turning the free way: each stop rides up the back of a tooth and falls off its
     face into the next notch. Exact: each stop's tip lies on the wheel's outline, found as the first point of the outline its tip meets as
     it turns about its pivot toward the wheel (so each fall into a notch is instantaneous, as a click's is). */
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  // where a stop hanging from P (length L) comes to rest: turn it from beta0 in direction sgn until its tip first meets the outline
  function restTip(P, L, beta0, sgn, poly) {
    let best = null, bestD = 1e9;
    for (let i = 0; i < poly.length; i++) {
      const q1 = poly[i], q2 = poly[(i + 1) % poly.length], dx = q2[0] - q1[0], dy = q2[1] - q1[1], fx = q1[0] - P[0], fy = q1[1] - P[1];
      const a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - L * L, disc = b * b - 4 * a * c;
      if (disc < 0 || a < 1e-12) continue;
      for (const s of [-1, 1]) { const t = (-b + s * Math.sqrt(disc)) / (2 * a); if (t < -1e-9 || t > 1 + 1e-9) continue;
        const x = q1[0] + t * dx, y = q1[1] + t * dy, be = Math.atan2(y - P[1], x - P[0]), d = mod(sgn * (be - beta0), TAU);
        if (d < bestD) { bestD = d; best = { beta: be, tip: [x, y] }; } }
    }
    return best;
  }
  function distToPoly(p, poly) {
    let best = 1e9;
    for (let i = 0; i < poly.length; i++) { const q1 = poly[i], q2 = poly[(i + 1) % poly.length], dx = q2[0] - q1[0], dy = q2[1] - q1[1], l2 = dx * dx + dy * dy;
      const t = l2 ? clamp(((p[0] - q1[0]) * dx + (p[1] - q1[1]) * dy) / l2, 0, 1) : 0; best = Math.min(best, Math.hypot(p[0] - q1[0] - t * dx, p[1] - q1[1] - t * dy)); }
    return best;
  }
  function strap(R, pts, w0, w1, fill) {
    const n = pts.length, L = [], Rt = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rt.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]); }
    R.poly(L.concat(Rt.reverse()), fill, 1.1);
  }
  const stops = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), z = q.z ?? 24, Rw = q.R ?? 20, h = q.h ?? 3.4, step = TAU / z;
    // the wheel: a steep face at each k step (root R - h just clockwise of it), the back rising clockwise to the next tip
    const wheel = []; for (let k = 0; k < z; k++) { const a = k * step; wheel.push([(Rw - h) * Math.cos(a), (Rw - h) * Math.sin(a)], [Rw * Math.cos(a), Rw * Math.sin(a)]);
      for (let j = 1; j < 6; j++) { const u = j / 6, aa = a + step * u, r = Rw - h * u; wheel.push([r * Math.cos(aa), r * Math.sin(aa)]); } }
    // the stops: pivot, and the point (angle on the wheel) where Brown shows the tip; bow of the arm and its width
    const defs = [
      { P: [37.9, 12.7], at: 57, bow: 1.4, w: 3.2, fill: 'iron', name: 'strut' },
      { P: [-22, -1.1], at: 122, bow: 5.0, w: 2.8, fill: 'iron', name: 'hooked arm' },
      { P: [1.2, -21.6], at: 254, bow: 1.6, w: 3.8, fill: 'steel', name: 'click C' }];
    const pw = defs.map(d => { const a = d.at * PI / 180, T = [(Rw - h / 2) * Math.cos(a), (Rw - h / 2) * Math.sin(a)], L = Math.hypot(T[0] - d.P[0], T[1] - d.P[1]), be = Math.atan2(T[1] - d.P[1], T[0] - d.P[0]);
      const tipAt = b => [d.P[0] + L * Math.cos(b), d.P[1] + L * Math.sin(b)], rr = b => Math.hypot(...tipAt(b)), s = rr(be + 0.5) > rr(be - 0.5) ? 1 : -1;
      const yl = -(0 - d.P[0]) * Math.sin(be) + (0 - d.P[1]) * Math.cos(be), sy = yl > 0 ? -1 : 1; // the arm bows to the side away from the wheel's centre
      const line = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 0.88; line.push([t * L, sy * d.bow * Math.sin(PI * t / 0.88) * (1 - 0.4 * t)]); } line.push([0.95 * L, sy * d.bow * 0.15], [L, 0]);
      return Object.assign({}, d, { L, beta0: be + s * 0.5, sgn: -s, line, sy }); });
    m.baseSpeed = q.speed ?? 0.3;
    const W = ph => ph; // the wheel turns anticlockwise, the free way
    const wh = m.kin(0, 0, 0, 1); wh.label = 'ratchet wheel';
    m.draw(wh, R => { R.poly(wheel, 'brass', 1.1); R.circle(0, 0, 5.4, 'brass', 1); R.circle(0, 0, 2.6, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, 2.6, 0, TAU, 20), 0.9); });
    m.script(wh, ph => ({ x: 0, y: 0, a: W(ph) }));
    m.addPin(wh, m.ground, 0, 0);
    const poses = ph => { const poly = wheel.map(p => rot(p, W(ph))); return { poly, r: pw.map(s => restTip(s.P, s.L, s.beta0, s.sgn, poly)) }; };
    const drops = ph => poses(ph).r.map(r => r ? Math.hypot(...r.tip) : 0);
    const Fs = [26, -26]; // the spring's fixed end (on a plate screwed to the frame, as Brown draws it)
    m.drawUnder(R => { R.g.save(); R.g.translate(Fs[0], Fs[1]); R.g.rotate(-0.5); R.poly([[-3, -2.2], [7, -1.4], [8.4, 0], [7, 1.4], [-3, 2.2], [-4.2, 0]], 'steel', 1.1); R.g.restore(); R.pinAt(Fs[0] + 1.8, Fs[1] - 0.9); });
    m.drawOver(R => { const ps = poses(m.phase()), g = R.g;
      pw.forEach((s, i) => { const r = ps.r[i]; if (!r) return; const pts = s.line.map(p => { const v = rot(p, r.beta); return [s.P[0] + v[0], s.P[1] + v[1]]; });
        strap(R, pts, s.w, 0.8, s.fill); g.save(); g.translate(s.P[0], s.P[1]); R.pinDot(0); g.restore();
        if (i === 2) { // the spring: a bent strip from its plate to the back of the click
          const b = rot([s.L * 0.45, s.sy * (s.bow * 0.82 + 1.25)], r.beta), Q = [s.P[0] + b[0], s.P[1] + b[1]], c1 = [Fs[0] - 4, Fs[1] - 3.5], c2 = [Q[0] + 9, Q[1] - 5];
          g.beginPath(); g.moveTo(Fs[0] - 3.4, Fs[1] + 1.2); g.bezierCurveTo(c1[0] - 6, c1[1] + 1, c2[0], c2[1], Q[0], Q[1]); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(2.6); g.stroke(); g.strokeStyle = R.colors.steel; g.lineWidth = R.lw(1.2); g.stroke(); } });
      const c = ps.r[2]; if (c) { const lp = rot([pw[2].L * 0.75, pw[2].sy * 3.6], c.beta); R.text('C', pw[2].P[0] + lp[0] - 1, pw[2].P[1] + lp[1] - 1.2, { size: 10 }); } });
    // checks
    pw.forEach((s, i) => m.touch('the ' + s.name + '\'s tip rests on the teeth', mm => { const ps = poses(mm.phase()), r = ps.r[i]; return r ? distToPoly(r.tip, ps.poly) : 9; }, 1e-6));
    m.touch('each stop goes through the same motion for every tooth that passes (one click per tooth)', mm => { const a = drops(mm.phase()), b = drops(mm.phase() + step); return Math.max(...a.map((v, i) => Math.abs(v - b[i]))); }, 1e-6);
    m.touch('the tips ride the backs of the teeth outward as the wheel turns the free way, and never go below the roots', mm => { const a = drops(mm.phase()), b = drops(mm.phase() + 1e-4); let w = 0;
      a.forEach((v, i) => { if (b[i] < v - 1e-6 && b[i] > Rw - h - 1e-6 && v - b[i] < 1e-3) w = Math.max(w, v - b[i]); if (v < Rw - h - 1e-6) w = 9; }); return w; }, 1e-9);
    m.rel('the wheel turns steadily anticlockwise (the free way)', mm => mm.phase(), wh, 1, 1e-6);
    m.measure('Clicks per turn', () => z + ' from each stop');
    m.analysis = { force: false /* no force block: a stop. The click or detent is lifted by the teeth against its spring and carries no load, so the input does no useful work on it */,
      input: { label: 'Wheel', unit: '°', fn: () => W(m.phase()) * 180 / PI },
      outputs: pw.map((s, i) => ({ label: s.name[0].toUpperCase() + s.name.slice(1), unit: '°', fn: () => { const r = poses(m.phase()).r[i]; return r ? r.beta * 180 / PI : 0; } })),
      keys: ['travel'],
      extra: [{ label: 'Rise of the tips over each tooth', unit: 'mm', reduce: 'value', fn: () => h }],
      cycle: step
    };
    m.setView(-27, -27, 42, 24);
  };
  S[240] = stops();
  S[240].params = [
    { key: 'z', label: 'Teeth on the wheel', min: 12, max: 40, step: 1, value: 24, unit: '' },
    { key: 'h', label: 'Depth of the teeth', min: 1.5, max: 6, step: 0.1, value: 3.4, unit: 'mm' }
  ];
})();
