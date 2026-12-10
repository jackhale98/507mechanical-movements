/* No. 126. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  // a ring of hatching: a shaft or spindle cut through, as Brown draws it
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };
  /* ---------------- 126: bell crank ----------------
     Brown: a bell-pull wheel with a band over it; the right-hand run of the band comes down to the horizontal arm of a bell crank, whose
     other arm hangs down and pulls a wire off to the right. Pulling the left-hand run down turns the wheel and lifts the right-hand run, so the
     crank turns and the wire is drawn to the left: an up-and-down pull becomes a sideways one. The bell's spring brings everything back. */
  S[126] = m => {
    const W = [-20, 22], rw = 11, rb = rw + 0.7, P = [13.4, -4], a = 22;
    const B0 = [P[0] - a, P[1]];
    const Aw = 1.0; // wheel swing (radians)
    const th = t => Aw * (1 - Math.cos(t)) / 2;
    const Bof = ps => [P[0] - a * Math.cos(ps), P[1] - a * Math.sin(ps)], Qof = ps => [P[0] + a * Math.sin(ps), P[1] - a * Math.cos(ps)];
    const tang = B => { const dx = B[0] - W[0], dy = B[1] - W[1], d = Math.hypot(dx, dy); const g = Math.atan2(dy, dx) + Math.acos(rb / d); return { g, T: [W[0] + rb * Math.cos(g), W[1] + rb * Math.sin(g)], free: Math.sqrt(d * d - rb * rb) }; };
    // band fixed to the wheel at its top; right-hand part: arc from the fixing point clockwise to the tangent point, then straight to the crank
    const lenR = (thv, ps) => { const q = tang(Bof(ps)); return rb * (PI / 2 + thv - q.g) + q.free; };
    const L0 = lenR(Aw / 2, 0);
    const psiOf = thv => { let lo = -1, hi = 1; for (let i = 0; i < 48; i++) { const mid = (lo + hi) / 2; if (lenR(thv, mid) > L0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const yL0 = -6; // the left-hand run's end at mid-swing
    const yL = thv => yL0 - rb * (thv - Aw / 2);
    m.baseSpeed = 1.1;
    const wheel = m.kin(W[0], W[1], 0, 1); wheel.label = 'wheel';
    m.draw(wheel, R => { R.pulley(rw, 'iron', 5); });
    m.script(wheel, t => ({ x: W[0], y: W[1], a: th(t) }));
    const crank = m.kin(P[0], P[1], 0, 3); crank.label = 'bell crank';
    m.draw(crank, R => { R.g.save(); R.g.rotate(PI); R.link(a, 3.4, 'iron', [0, a], null, []); R.g.restore(); R.g.save(); R.g.rotate(-PI / 2); R.link(a, 3.4, 'iron', [a], null, []); R.g.restore(); R.circle(0, 0, 3.4, 'iron', 1.1); });
    m.script(crank, t => ({ x: P[0], y: P[1], a: psiOf(th(t)) }));
    m.drawUnder(R => { R.rect(P[0] + 5, P[1] - 3, 4, 6, 'wood', 1); R.hatchRect(P[0] + 9, P[1] - 7, 3, 14, 1.2); R.line(P[0] + 9, P[1] - 7, P[0] + 9, P[1] + 7, 1.2); R.line(P[0], P[1], P[0] + 5, P[1], 2.2); });
    m.drawOver(R => { const t = m.phase(), thv = th(t), ps = psiOf(thv), B = Bof(ps), Q = Qof(ps), q = tang(B);
      const fix = PI / 2 + thv, left = [[W[0] - rb, yL(thv)]].concat(arcPts(W[0], W[1], rb, PI, q.g, 30), [B]);
      band(R, left, -rb * thv, 1.4);
      R.circle(W[0], W[1], 2.2, 'paper', 1); shaftSection(R, W[0], W[1], 2.2);
      R.rope([Q, [62, Q[1] + (Qof(0)[1] - Q[1]) * 0]], 0.8); // the wire to the bell, off to the right
      const hy = yL(thv); R.rect(W[0] - rb - 2.4, hy - 6, 4.8, 6, 'brass', 1); R.circle(W[0] - rb, hy - 7.6, 1.8, 'brass', 1);
      R.text('pull', W[0] - rb + 7, hy - 5, { size: 10 });
      R.text('to the bell', 36, Q[1] + 4, { size: 10 });
      R.pinAt(P[0], P[1]);
      void fix;
    });
    const By = mm => Bof(psiOf(th(mm.phase())))[1], Qx = mm => Qof(psiOf(th(mm.phase())))[0];
    m.rel('band end rises as the wheel turns: rb per radian', mm => th(mm.phase()), By, rb, 0.03);
    m.rel('equal arms at a right angle: the wire moves left as far as the band end rises', By, Qx, -1, 0.01);
    m.touch('band length constant (no stretch)', mm => lenR(th(mm.phase()), psiOf(th(mm.phase()))) - L0, 0.01);
    m.setView(-40, -32, 46, 40);
  };
})();
