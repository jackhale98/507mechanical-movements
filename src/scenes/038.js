/* No. 38. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, mod, rollingTable, smooth, toothed, wrap } = window.SceneKit;
  // distance from the origin to a star-shaped closed outline along the ray at angle a
  const rayR = (pts, a) => { const c = Math.cos(a), s = Math.sin(a); let best = 0;
    for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], ex = x2 - x1, ey = y2 - y1, den = c * ey - s * ex;
      if (Math.abs(den) < 1e-12) continue; const t = (x1 * ey - y1 * ex) / den, u = (x1 * s - y1 * c) / den; if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t); }
    return best; };
  S[38] = m => { // gearing with sectors of two radii: the driven wheel runs at one steady speed while the driver's large sector is in
    // gear, at another while its small sector is, with short eased changes between. Brown's wheels change radius abruptly; the
    // pitch curves here are eased over e so they can roll. The large sector's angle is solved so that the follower makes exactly one
    // turn per turn of the driver, which is what lets its outline close.
    const rA = 15, rB = 10.5, d = rA + rB, e = 0.45;
    const shape = al => psi => { const u = mod(psi, TAU); let w; if (u < al - e) w = 1; else if (u < al) w = 1 - smooth((u - al + e) / e); else if (u < TAU - e) w = 0; else w = smooth((u - TAU + e) / e); return rB + (rA - rB) * w; };
    const turns = al => { const f = shape(al); let s = 0; const n = 8192; for (let i = 0; i < n; i++) { const r = f((i + 0.5) / n * TAU); s += r / (d - r) / n; } return s; };
    let lo = e + 0.01, hi = TAU - e - 0.01; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (turns(mid) > 1) hi = mid; else lo = mid; }
    const al = (lo + hi) / 2, f1 = shape(al), N = 720, A = [-d / 2, 0], B = [d / 2, 0];
    const map = rollingTable(psi => f1(psi), r1 => d - r1);
    const o1 = [], o2 = [];
    for (let i = 0; i < N; i++) { const t = i / N * TAU; o1.push([f1(t) * Math.cos(t), f1(t) * Math.sin(t)]); }
    for (let i = 0; i < N; i++) { const ph = i / N * TAU, th2 = map(ph), r2 = d - f1(-ph), la = PI - th2; o2.push([r2 * Math.cos(la), r2 * Math.sin(la)]); }
    const drv = m.body(A[0], A[1], 0); m.hitCircle(drv, d / 2.4); m.pivot(drv, A[0], A[1]); drv.label = 'driver';
    m.draw(drv, R => { toothed(R, o1, 'brass', 2.4); R.circle(0, 0, 3, 'steel', 1); });
    const fol = m.kin(B[0], B[1], 0, 1); fol.label = 'follower';
    m.draw(fol, R => { toothed(R, o2, 'steel', 2.4); R.circle(0, 0, 3, 'iron', 1); });
    m.script(fol, ph => ({ x: B[0], y: B[1], a: map(ph) }));
    m.addPin(fol, m.ground, B[0], B[1]); m.mount(B[0], B[1]);
    m.drive(drv, 0.8);
    // contact on the driver at local angle -phase: the large sector is in gear while that lies in [0, al - e)
    const inA = mm => mod(-mm.phase(), TAU) < al - e, inB = mm => { const u = mod(-mm.phase(), TAU); return u > al && u < TAU - e; };
    m.rel('large sector in gear: follower turns the other way at rA/rB', drv, fol, -rA / rB, 0.02, inA);
    m.rel('small sector in gear: follower turns the other way at rB/rA', drv, fol, -rB / rA, 0.02, inB);
    m.touch('pitch outlines touch on the line of centres', () => rayR(o1, -drv.body.getAngle()) + rayR(o2, PI - fol.body.getAngle()) - d, 0.05);
    m.touch('the follower closes: one turn per turn of the driver', () => map(TAU) + TAU, 0.002);
    m.setView(-36, -22, 36, 22);
    m.measure('Driven speed', () => inA(m) ? (rA / rB).toFixed(2) + '× the driver' : inB(m) ? (rB / rA).toFixed(2) + '× the driver' : 'changing');
  };
})();
