/* No. 33: elliptical gears turning on their centres. Parametric (Tune panel): eccentricity, size, teeth. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, cc } = K;
  /* ---------- helpers for this file ---------- */
  // F(t) = integral of a periodic f from 0 to t (period T), tabulated once; exact to O(h^3) inside a cell
  function periodicIntegral(f, T, N = 4096) {
    const h = T / N, tab = new Float64Array(N + 1); let acc = 0;
    for (let i = 0; i < N; i++) { tab[i] = acc; const t0 = i * h; acc += (f(t0) + 4 * f(t0 + h / 2) + f(t0 + h)) / 6 * h; }
    tab[N] = acc; const per = acc;
    return t => { const k = Math.floor(t / T), v = t - k * T, i = Math.min(N - 1, Math.floor(v / h)), t0 = i * h, dt = v - t0; return k * per + tab[i] + dt * f(t0 + dt / 2); };
  }
  // a strap (pawl, lever) along a polyline, its width tapering from w0 to w1
  function strap(R, pts, w0, w1, fill) {
    const n = pts.length, L = [], Rt = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rt.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
    }
    R.poly(L.concat(Rt.reverse()), fill, 1.1);
  }
  const xf = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a); return [P[0] + p[0] * c - p[1] * s, P[1] + p[0] * s + p[1] * c]; };
  const toLocal = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - P[0], dy = p[1] - P[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  function drawPawl(R, pw, P, beta, fill = 'iron', w = 2.2) { strap(R, pw.line.map(p => xf(p, P, beta)), w, 0.7, fill); }
  /* ================= 33: elliptical gears =================
     Brown's plate shows each gear on a shaft at its centre, one standing upright while the other lies across. A true ellipse turning on its
     centre has no ellipse for a partner (r1 + r2 would not stay constant), and two ellipses only roll together when pivoted at a focus each.
     The centre-pivoted pair Brown draws is the "elliptical gear of the second order", r = p / (1 - e cos 2psi): an ellipse-like oval
     (major/minor = (1 + e)/(1 - e)) that rolls on an identical oval at the distance 2p/(1 - e^2), the long axis of one meeting the short axis of the
     other. Speed ratio from (1-e)/(1+e) to (1+e)/(1-e), twice a turn, set by the ratio of the axes as Brown says. The follower's angle comes from
     rolling (K.rollingTable); teeth are laid off at equal arc lengths along both pitch curves, a tooth of one meeting a gap of the other. */
  S[33] = m => {
    const { e, p, z } = m.params, f = psi => p / (1 - e * Math.cos(2 * psi)), d = 2 * p / (1 - e * e), A = [-d / 2, 0], B = [d / 2, 0];
    const g1 = psi => f(psi + PI / 2); // driver: long axis upright at the start
    const map = K.rollingTable(g1, r1 => d - r1, 4096);
    const N = 1440, c1 = [], c2 = [];
    for (let i = 0; i < N; i++) { const ph = i / N * TAU, r1 = g1(-ph), a2 = PI - map(ph), r2 = d - r1; c1.push([r1 * Math.cos(-ph), r1 * Math.sin(-ph)]); c2.push([r2 * Math.cos(a2), r2 * Math.sin(a2)]); }
    const arc = c => { const s = [0]; for (let i = 1; i <= c.length; i++) { const a = c[i - 1], b = c[i % c.length]; s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return s; };
    const s1 = arc(c1), per = s1[N], pitch = per / z, mm = pitch / PI;
    const prof = s => { const fr = s / pitch, dd = Math.abs(fr - Math.round(fr)) * pitch, tip = 0.155 * pitch, mid = 0.25 * pitch, rt = 0.305 * pitch;
      return dd < tip ? mm : dd < mid ? mm * (mid - dd) / (mid - tip) : dd < rt ? -1.25 * mm * (dd - mid) / (rt - mid) : -1.25 * mm; };
    const teeth = (c, off) => c.map((q, i) => { const a = c[(i + N - 1) % N], b = c[(i + 1) % N]; let nx = b[1] - a[1], ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny); nx /= l; ny /= l;
      if (nx * q[0] + ny * q[1] < 0) { nx = -nx; ny = -ny; } const hh = prof(s1[i] - off); return [q[0] + hh * nx, q[1] + hh * ny]; });
    const o1 = teeth(c1, 0), o2 = teeth(c2, pitch / 2);
    const inner = c => c.filter((_, i) => i % 6 === 0).map(q => [q[0] * 0.6, q[1] * 0.6]);
    const drawG = (o, c, fill) => R => { R.poly(o, fill, 1.0); R.polyline(inner(c).concat([inner(c)[0]]), 'ink', 0.7); R.circle(0, 0, 4.2, 'steel', 1); R.circle(0, 0, 1.6, 'paper', 1); R.rect(-0.45, 1.6, 0.9, 1.6, 'ink', 0.3); };
    m.baseSpeed = 0.8;
    const drv = m.kin(A[0], A[1], 0, 1); drv.label = 'driver'; m.draw(drv, drawG(o1, c1, 'brass')); m.script(drv, ph => ({ x: A[0], y: A[1], a: ph }));
    const fol = m.kin(B[0], B[1], 0, 2); fol.label = 'follower'; m.draw(fol, drawG(o2, c2, 'steel')); m.script(fol, ph => ({ x: B[0], y: B[1], a: map(ph) }));
    for (const P of [A, B]) { m.addPin(drv, m.ground, P[0], P[1]); m.mount(P[0], P[1]); }
    m.touch('follower pitch curve is the same oval, turned a quarter turn', mm2 => { const ph = mm2.phase(); return (d - g1(-ph)) - f(PI - map(ph)); }, 0.01);
    m.touch('pitch curves roll without slip (r1 w1 = -r2 w2)', mm2 => { const ph = mm2.phase(), ee = 1e-3, w2 = (map(ph + ee) - map(ph - ee)) / (2 * ee), r1 = g1(-ph); return (r1 + (d - r1) * w2) / r1; }, 0.01);
    m.touch('one turn of the follower for each turn of the driver', () => map(TAU) + TAU, 1e-3);
    const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], rM = p / (1 - e) + 2, deg = 180 / PI;
    m.setView(...grow([-36, -22, 36, 22], [-d / 2 - rM, -rM, d / 2 + rM, rM]));
    m.analysis = {
      input: { label: 'Driver', unit: '°', fn: () => drv.body.getAngle() * deg },
      outputs: [{ label: 'Follower', unit: '°', fn: () => fol.body.getAngle() * deg }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Follower speed, least', unit: '× the driver', reduce: 'value', fn: () => (1 - e) / (1 + e), digits: 2 }, { label: 'most', unit: '× the driver', reduce: 'value', fn: () => (1 + e) / (1 - e), digits: 2 },
        { label: 'Long axis ÷ short axis of each gear', unit: '', reduce: 'value', fn: () => (1 + e) / (1 - e), digits: 2 }, { label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => d },
        { label: 'Tooth pitch, along the oval', unit: 'mm', reduce: 'value', fn: () => pitch, digits: 2 }]
    };
    m.measure('Follower speed', () => { const ph = m.phase(), r1 = g1(-ph); return (r1 / (d - r1)).toFixed(2) + ' × the driver (from ' + ((1 - e) / (1 + e)).toFixed(2) + ' to ' + ((1 + e) / (1 - e)).toFixed(2) + ')'; });
  };
  S[33].params = [
    { key: 'e', label: 'Eccentricity (how oval)', min: 0.02, max: 0.4, step: 0.01, value: 0.22, unit: '' },
    { key: 'p', label: 'Size (mean radius)', min: 8, max: 22, step: 0.5, value: 14, unit: 'mm' },
    { key: 'z', label: 'Teeth on each gear', min: 12, max: 48, step: 2, value: 24, unit: '' }
  ];
  // the sharpest bend of the pitch oval is at the ends of its long axis, radius of curvature p / (1 + 3e); the teeth's roots must not fold there
  S[33].feasible = p => { const mm = 2 * p.p / p.z * (1 + p.e * p.e / 2), rho = p.p / (1 + 3 * p.e); return 1.25 * mm > 0.4 * rho ? 'The teeth are too coarse for the sharp ends of the oval: use more teeth, a larger gear or a rounder one.' : null; };
})();
