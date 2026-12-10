/* No. 211. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, clamp, mod, toothed, wrap } = window.SceneKit;
  S[211] = m => { // a short toothed segment on the large wheel turns the pinion once per revolution; the plain rim locks it the rest of the time
    const z1 = 30, z2 = 10, mm = 2, R1 = mm * z1 / 2, R2 = mm * z2 / 2, d = R1 + R2, A = [-R2, 0], B = [R1, 0];
    const p1 = TAU / z1, p2 = TAU / z2, span = z2 * p1, phiA = PI / 6;
    // driver: teeth only on the segment that reaches the pinion while phi is in [phiA, phiA + span]
    const all = window.MechKit.gearOutline(z1, R1, mm, false), seg = [];
    for (let i = 0; i < all.length; i++) {
      const ti = Math.floor(i / 7), c = ti * p1, ang = wrap(c);
      const on = ang <= -phiA + 0.001 && ang >= -phiA - span + p1 * 0.5;
      const pt = all[i]; if (on) seg.push(pt); else { const t = Math.atan2(pt[1], pt[0]); seg.push([R1 * Math.cos(t), R1 * Math.sin(t)]); }
    }
    const drv = m.body(B[0], B[1], 0); m.hitCircle(drv, R1); m.pivot(drv, B[0], B[1]);
    // the pinion sits to the left of the driver in this layout
    m.draw(drv, R => { R.poly(seg, 'brass', 1.1); R.circle(0, 0, 4, 'iron', 1); R.circle(0, 0, 1.4, 'paper', 1); });
    const pin = m.kin(B[0] - d, 0, 0, 2);
    const po = window.MechKit.gearOutline(z2, R2, mm, false), out = [];
    for (const pt of po) {
      const t = Math.atan2(pt[1], pt[0]);
      if (Math.abs(wrap(t)) < 0.47) { const c = Math.cos(t), s2 = d * d * c * c - d * d + R1 * R1; const sr = d * c - Math.sqrt(Math.max(0, s2)); out.push([sr * Math.cos(t), sr * Math.sin(t)]); }
      else out.push(pt);
    }
    m.draw(pin, R => { R.poly(out, 'steel', 1.1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.addPin(pin, m.ground, B[0] - d, 0); m.mount(B[0] - d, 0);
    m.script(pin, phi => { const k = Math.floor(phi / TAU), f = phi - k * TAU; const sN = clamp((f - PI - phiA) / span, 0, 1); return { x: B[0] - d, y: 0, a: -(k + sN) * TAU }; }); // external gears: opposite ways
    m.rel('pinion turns 3× the wheel, the other way, while the segment is in mesh', drv, pin, -z1 / z2, 0.02, mm => { const f = mod(mm.phase(), TAU); return f > PI + phiA + 0.05 && f < PI + phiA + span - 0.05; });
    m.rel('pinion locked while the plain rim passes', drv, pin, 0, 0.02, mm => { const f = mod(mm.phase(), TAU); return f < PI + phiA - 0.05 || f > PI + phiA + span + 0.05; });
    m.drive(drv, 0.9);
    m.setView(-28, -34, 64, 34);
    m.measure('Pinion turns', () => 'once per turn of the wheel, then locks');
  };
})();
