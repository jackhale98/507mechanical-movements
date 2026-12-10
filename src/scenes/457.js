/* No. 457. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  /* ---------------- 457: well sweep ----------------
     Brown: a long pole pivoted in the fork of an upright post near its butt end, the counterweight lashed to the butt beyond the pivot, the
     bucket hung by a rope from the far end. The counterweight is about half the full bucket's weight (as moments about the pivot), so the
     empty bucket must be pulled down and the full one is helped up. */
  S[457] = m => {
    const P = [32, 4], a = 12, b = 62, Lr = 44, bh = 8, bw = 8, wl = -36, gy = -20;
    const Wfull = 1, Wc = Wfull * b / (2 * a); // counterweight × short arm = ½ × full bucket × long arm
    const hi = deg(38), lo = deg(4), D = [3.2, 1.4, 3.4, 1.6];
    const st = t => K.stages(t, D);
    const beta = t => { const [i, f] = st(t); return i === 0 ? hi + (lo - hi) * smooth(f) : i === 1 ? lo : i === 2 ? lo + (hi - lo) * smooth(f) : hi; };
    const tip = t => [P[0] - b * Math.cos(beta(t)), P[1] + b * Math.sin(beta(t))], cw = t => [P[0] + a * Math.cos(beta(t)), P[1] - a * Math.sin(beta(t))];
    const fill = t => { const [i, f] = st(t), bot = tip(t)[1] - Lr - bh, sub = clamp((wl - bot) / bh, 0, 1);
      if (i === 0) return sub; if (i === 1) { const s0 = clamp((wl - (P[1] + b * Math.sin(lo) - Lr - bh)) / bh, 0, 1); return s0 + (1 - s0) * smooth(f); } if (i === 2) return 1; return 1 - smooth(f); };
    m.baseSpeed = 1;
    const pole = m.kin(P[0], P[1], 0, 2); pole.label = 'pole';
    m.draw(pole, R => { R.poly([[-a - 2, -1.8], [b, -0.9], [b, 0.9], [-a - 2, 1.8]], 'wood', 1.1); });
    m.script(pole, t => ({ x: P[0], y: P[1], a: PI - beta(t) }));
    m.drawUnder(R => { // the well, cut through, and the post
      R.g.fillStyle = R.colors.water; R.g.fillRect(-35, -52, 20, wl + 52);
      for (const x of [-38, -15]) { R.rect(x, -52, 3, gy + 3 + 52, 'iron', 1); R.hatchRect(x, -52, 3, gy + 3 + 52, 1.3); }
      R.ground(-60, gy, -38, gy); R.ground(-12, gy, 60, gy); R.line(-35, -52, -15, -52, 1.2);
      R.poly([[P[0] - 2.4, gy], [P[0] + 2.4, gy], [P[0] + 2, P[1] - 1.5], [P[0] + 4, P[1] + 4], [P[0] + 2.6, P[1] + 4.4], [P[0], P[1] - 0.5], [P[0] - 2.6, P[1] + 4.4], [P[0] - 4, P[1] + 4], [P[0] - 2, P[1] - 1.5]], 'wood', 1.1); });
    m.drawOver(R => { const t = m.phase(), T = tip(t), C = cw(t), f = fill(t), top = T[1] - Lr, gg = R.g;
      R.rope([T, [T[0], top + 1.5]], 0.9);
      gg.beginPath(); gg.arc(T[0], top - 1, bw / 2 - 0.6, 0, PI); gg.strokeStyle = R.colors.ink; gg.lineWidth = R.lw(1.2); gg.stroke();
      R.poly([[T[0] - bw / 2, top - 1], [T[0] + bw / 2, top - 1], [T[0] + bw / 2 - 1, top - 1 - bh], [T[0] - bw / 2 + 1, top - 1 - bh]], 'wood', 1.1);
      if (f > 0.01) { gg.fillStyle = R.colors.water; gg.fillRect(T[0] - bw / 2 + 1.4, top - 1 - bh + 0.6, bw - 2.8, (bh - 1.2) * f); }
      R.line(T[0] - bw / 2 + 0.3, top - 3.5, T[0] + bw / 2 - 0.3, top - 3.5, 0.6); R.line(T[0] - bw / 2 + 0.7, top - 6.5, T[0] + bw / 2 - 0.7, top - 6.5, 0.6);
      R.rope([[C[0], C[1]], [C[0], C[1] - 3]], 0.8); R.rect(C[0] - 4, C[1] - 10, 8, 7, 'iron', 1.1); R.hatchRect(C[0] - 4, C[1] - 10, 8, 7, 1.4);
      R.pinAt(P[0], P[1]);
      const [i] = st(t); R.text(i === 0 ? 'empty bucket pulled down against the counterweight' : i === 1 ? 'bucket fills' : i === 2 ? 'full bucket raised, the counterweight bearing half its weight' : 'bucket emptied', -2, 40, { size: 10 });
    });
    m.touch('counterweight moment = ½ × full bucket moment, at every angle', mm2 => { const pc = wp(pole, -a, 0), pt = wp(pole, b, 0); return (Wc * (pc[0] - P[0])) / (Wfull * (P[0] - pt[0])) - 0.5; }, 0.001);
    m.touch('rope hangs plumb from the pole’s end, length fixed', mm2 => { const pt = wp(pole, b, 0), T = tip(mm2.phase()); return dist(pt, T); }, 0.01);
    m.touch('bucket clears the well walls while below the curb', mm2 => { const T = tip(mm2.phase()), bot = T[1] - Lr - 1 - bh; if (bot > gy + 3) return 0; return Math.max(0, -35 - (T[0] - bw / 2), (T[0] + bw / 2) - (-15)); }, 0.001);
    m.measure('Pivot to counterweight : pivot to bucket', () => '1 : ' + (b / a).toFixed(1));
    m.setView(-60, -54, 56, 46);
  };
})();
