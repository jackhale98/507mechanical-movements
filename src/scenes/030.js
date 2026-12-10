/* No. 30. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, rollingTable, toothed, wrap } = window.SceneKit;
  // distance from the origin to a star-shaped closed outline along the ray at angle a
  const rayR = (pts, a) => { const c = Math.cos(a), s = Math.sin(a); let best = 0;
    for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], ex = x2 - x1, ey = y2 - y1, den = c * ey - s * ex;
      if (Math.abs(den) < 1e-12) continue; const t = (x1 * ey - y1 * ex) / den, u = (x1 * s - y1 * c) / den; if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t); }
    return best; };
  S[30] = m => { // rectangular gears: two rounded squares rolling on each other, so the driven gear's speed rises and falls four times a turn.
    // The centre distance is solved so that the follower turns exactly once per turn of the driver (its outline closes).
    const R0 = 10, p = 5, sq = psi => R0 / Math.pow(Math.pow(Math.abs(Math.cos(psi)), p) + Math.pow(Math.abs(Math.sin(psi)), p), 1 / p);
    const turns = d => { let s = 0; const n = 4096; for (let i = 0; i < n; i++) { const r = sq((i + 0.5) / n * TAU); s += r / (d - r) / n; } return s; };
    let lo = sq(0) + sq(PI / 4) * 0.8, hi = 2 * (sq(0) + sq(PI / 4)); for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (turns(mid) > 1) lo = mid; else hi = mid; }
    const d = (lo + hi) / 2, f1 = sq, N = 720, A = [-d / 2, 0], B = [d / 2, 0];
    const map = rollingTable(psi => f1(psi), r1 => d - r1);
    const o1 = [], o2 = [];
    for (let i = 0; i < N; i++) { const t = i / N * TAU; o1.push([f1(t) * Math.cos(t), f1(t) * Math.sin(t)]); }
    for (let i = 0; i < N; i++) { const ph = i / N * TAU, th2 = map(ph), r2 = d - f1(-ph), la = PI - th2; o2.push([r2 * Math.cos(la), r2 * Math.sin(la)]); }
    const drv = m.body(A[0], A[1], 0); m.hitCircle(drv, d / 2.4); m.pivot(drv, A[0], A[1]); drv.label = 'driver';
    m.draw(drv, R => { toothed(R, o1, 'brass', 2.2); R.circle(0, 0, 3, 'steel', 1); });
    const fol = m.kin(B[0], B[1], 0, 1); fol.label = 'follower';
    m.draw(fol, R => { toothed(R, o2, 'steel', 2.2); R.circle(0, 0, 3, 'iron', 1); });
    m.script(fol, ph => ({ x: B[0], y: B[1], a: map(ph) }));
    m.addPin(fol, m.ground, B[0], B[1]); m.mount(B[0], B[1]);
    m.drive(drv, 0.8);
    // checks: the two pitch outlines meet on the line of centres; they roll without slipping (follower's speed = -r1/r2 of the
    // driver's, r measured to the contact); and the follower makes one turn per turn of the driver
    m.touch('pitch outlines touch on the line of centres', () => rayR(o1, -drv.body.getAngle()) + rayR(o2, PI - fol.body.getAngle()) - d, 0.05);
    let prev = null;
    m.touch('roll without slipping', () => { const a1 = drv.body.getAngle(), a2 = fol.body.getAngle(); const pv = prev; prev = [a1, a2]; if (!pv || Math.abs(a1 - pv[0]) < 1e-5) return 0;
      const r1 = rayR(o1, -(a1 + pv[0]) / 2), r2 = rayR(o2, PI - (pv[1] + wrap(a2 - pv[1]) / 2)); return (wrap(a2 - pv[1]) / (a1 - pv[0]) + r1 / r2) * r2 / r1; }, 0.04);
    m.touch('the follower closes: one turn per turn of the driver', () => map(TAU) + TAU, 0.002);
    m.setView(-34, -22, 34, 22); m.measure('Driven speed', () => 'rises and falls four times a turn');
  };
})();
