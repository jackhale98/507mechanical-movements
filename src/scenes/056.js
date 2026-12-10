/* No. 56. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, clamp, deg, smooth } = window.SceneKit;
  S[56] = m => { // lathe back gear: the large wheel's shaft runs in a slot cut eccentric to the lever's fulcrum. Pressing the lever down
    // draws the shaft back along a horizontal guide, out of gear with the pinion on the spindle; raising it puts it back in.
    const zP = 10, zW = 34, mm = 1.2, rP = zP * mm / 2, rW = zW * mm / 2, F = [-14, 0], rho0 = 14, e = 8, lamOut = -0.5, ang = deg(20);
    const Pc = [(rW + rP) * Math.cos(ang), (rW + rP) * Math.sin(ang)];
    const u = 0.8, w = 5 * TAU / zP / (3.5 * u); // the pinion turns a whole number of teeth while the wheel stands, so they mesh again
    const oP = window.MechKit.gearOutline(zP, rP, mm, false), oW = window.MechKit.gearOutline(zW, rW, mm, false);
    const st = t => { const C = 7 * u, c = Math.floor(t / C), v = t - c * C, out = v < 3 * u ? 0 : v < 4 * u ? smooth((v - 3 * u) / u) : v < 6 * u ? 1 : 1 - smooth((v - 6 * u) / u);
      const stopped = c * 3.5 * u + clamp(v - 3.5 * u, 0, 3.5 * u); return { out, psi: w * t, run: w * (t - stopped) }; };
    // pinion phase: a pinion tooth faces a wheel gap along the line of centres at the start
    const thP0 = ang + PI - (PI - zW * (ang - 0)) / zP;
    m.baseSpeed = 1;
    m.drawUnder(R => { R.poly([[-30, -36], [36, -36], [36, -31], [8, -31], [5, -4], [-17, -4], [-20, -31], [-30, -31]], 'iron', 1.1); R.ground(-34, -36, 40, -36);
      R.poly([[Pc[0] - 3.4, -31], [Pc[0] + 3.4, -31], [Pc[0] + 2.2, Pc[1]], [Pc[0] - 2.2, Pc[1]]], 'iron', 1.1);
      R.rect(-14, -1.2, 18, 2.4, 'paper', 0.9); }); // the horizontal guide in which the wheel's shaft slides
    m.drawOver(R => { const q = st(m.phase()), lam = lamOut * q.out, d = rho0 + e * lam, S = [F[0] + d, 0], g = R.g;
      // wheel turns against the pinion while in gear: thW = -run * zP / zW
      g.save(); g.translate(S[0], S[1]); g.rotate(-q.run * zP / zW); R.gearBody(oW, rW, mm, 'brass', 'holes', 1.6); g.restore();
      g.save(); g.translate(Pc[0], Pc[1]); g.rotate(thP0 + q.psi); R.gearBody(oP, rP, mm, 'steel', 'solid', 1); g.restore();
      // the lever: a plate about the fulcrum with the eccentric slot, and the handle rising from it
      g.save(); g.translate(F[0], F[1]); g.rotate(lam);
      const slot = []; for (let i = 0; i <= 16; i++) { const al = -0.08 + 0.66 * i / 16, r = rho0 - e * al; slot.push([r * Math.cos(al), r * Math.sin(al)]); }
      R.poly([[-4, -4], [4, -5], [17, -3], [17, 5], [6, 7], [2, 30], [-2, 30], [-4, 6]], 'iron', 1.1);
      R.polyline(slot, 'ink', 3.4); R.polyline(slot, 'paper', 2.2); R.circle(0, 30, 2, 'iron', 1); g.restore();
      R.pinAt(F[0], F[1]); R.circle(S[0], S[1], 1.4, 'paper', 1); R.circle(Pc[0], Pc[1], 1.4, 'paper', 1);
      R.text(q.out > 0.95 ? 'lever down: wheel drawn back, out of gear' : q.out < 0.05 ? 'lever up: in gear' : '', 6, 36, { size: 11 }); });
    m.touch('in gear, the wheel sits at the meshing distance', mm2 => { const q = st(mm2.phase()); if (q.out > 0) return 0; const S = [F[0] + rho0, 0]; return Math.hypot(Pc[0] - S[0], Pc[1] - S[1]) - (rW + rP); }, 0.01);
    m.setView(-36, -40, 40, 40);
  };
})();
