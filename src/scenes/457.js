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
    const { a, b, sh } = m.params, P = [32, 4], Lr = 44, bh = 8, bw = 8, wl = -36, gy = -20;
    const Wfull = 1, Wc = sh / 100 * Wfull * b / a; // counterweight × short arm = its share of the full bucket × long arm
    const hi = deg(38), lo = deg(4), D = [3.2, 1.4, 3.4, 1.6];
    const st = t => K.stages(t, D);
    const wL = P[0] - b * Math.cos(lo) - bw / 2 - 3, wR = P[0] - b * Math.cos(Math.asin((Lr + bh + 1 + gy + 3 - P[1]) / b)) + bw / 2 + 3, xc = (wL + wR) / 2; // the well: room for the bucket where the pole’s swing carries it
    const beta = t => { const [i, f] = st(t); return i === 0 ? hi + (lo - hi) * smooth(f) : i === 1 ? lo : i === 2 ? lo + (hi - lo) * smooth(f) : hi; };
    const tip = t => [P[0] - b * Math.cos(beta(t)), P[1] + b * Math.sin(beta(t))], cw = t => [P[0] + a * Math.cos(beta(t)), P[1] - a * Math.sin(beta(t))];
    const fill = t => { const [i, f] = st(t), bot = tip(t)[1] - Lr - bh, sub = clamp((wl - bot) / bh, 0, 1);
      if (i === 0) return sub; if (i === 1) { const s0 = clamp((wl - (P[1] + b * Math.sin(lo) - Lr - bh)) / bh, 0, 1); return s0 + (1 - s0) * smooth(f); } if (i === 2) return 1; return 1 - smooth(f); };
    m.baseSpeed = 1;
    const pole = m.kin(P[0], P[1], 0, 2); pole.label = 'pole';
    m.draw(pole, R => { R.poly([[-a - 2, -1.8], [b, -0.9], [b, 0.9], [-a - 2, 1.8]], 'wood', 1.1); });
    m.script(pole, t => ({ x: P[0], y: P[1], a: PI - beta(t) }));
    m.drawUnder(R => { // the well, cut through, and the post
      R.g.fillStyle = R.colors.water; R.g.fillRect(wL, -52, wR - wL, wl + 52);
      for (const x of [wL - 3, wR]) { R.rect(x, -52, 3, gy + 3 + 52, 'iron', 1); R.hatchRect(x, -52, 3, gy + 3 + 52, 1.3); }
      R.ground(-60, gy, wL - 3, gy); R.ground(wR + 3, gy, 60, gy); R.line(wL, -52, wR, -52, 1.2);
      R.poly([[P[0] - 2.4, gy], [P[0] + 2.4, gy], [P[0] + 2, P[1] - 1.5], [P[0] + 4, P[1] + 4], [P[0] + 2.6, P[1] + 4.4], [P[0], P[1] - 0.5], [P[0] - 2.6, P[1] + 4.4], [P[0] - 4, P[1] + 4], [P[0] - 2, P[1] - 1.5]], 'wood', 1.1); });
    m.drawOver(R => { const t = m.phase(), T = tip(t), C = cw(t), f = fill(t), top = T[1] - Lr, gg = R.g;
      R.rope([T, [T[0], top + 1.5]], 0.9);
      gg.beginPath(); gg.arc(T[0], top - 1, bw / 2 - 0.6, 0, PI); gg.strokeStyle = R.colors.ink; gg.lineWidth = R.lw(1.2); gg.stroke();
      R.poly([[T[0] - bw / 2, top - 1], [T[0] + bw / 2, top - 1], [T[0] + bw / 2 - 1, top - 1 - bh], [T[0] - bw / 2 + 1, top - 1 - bh]], 'wood', 1.1);
      if (f > 0.01) { gg.fillStyle = R.colors.water; gg.fillRect(T[0] - bw / 2 + 1.4, top - 1 - bh + 0.6, bw - 2.8, (bh - 1.2) * f); }
      R.line(T[0] - bw / 2 + 0.3, top - 3.5, T[0] + bw / 2 - 0.3, top - 3.5, 0.6); R.line(T[0] - bw / 2 + 0.7, top - 6.5, T[0] + bw / 2 - 0.7, top - 6.5, 0.6);
      R.rope([[C[0], C[1]], [C[0], C[1] - 3]], 0.8); const q = 7.4 * Math.sqrt(Wc / 2.6); R.rect(C[0] - q / 2, C[1] - 3 - q, q, q, 'iron', 1.1); R.hatchRect(C[0] - q / 2, C[1] - 3 - q, q, q, 1.4);
      R.pinAt(P[0], P[1]);
      const [i] = st(t); R.text(i === 0 ? 'empty bucket pulled down against the counterweight' : i === 1 ? 'bucket fills' : i === 2 ? 'full bucket raised, the counterweight bearing ' + sh + '% of its weight' : 'bucket emptied', -2, -58, { size: 10 });
    });
    m.touch('counterweight’s moment ÷ full bucket’s is the same at every angle', mm2 => { const pc = wp(pole, -a, 0), pt = wp(pole, b, 0); return (Wc * (pc[0] - P[0])) / (Wfull * (P[0] - pt[0])) - sh / 100; }, 0.001);
    m.touch('rope hangs plumb from the pole’s end, length fixed', mm2 => { const pt = wp(pole, b, 0), T = tip(mm2.phase()); return dist(pt, T); }, 0.01);
    m.touch('bucket clears the well walls while below the curb', mm2 => { const T = tip(mm2.phase()), bot = T[1] - Lr - 1 - bh; if (bot > gy + 3) return 0; return Math.max(0, wL + 1.5 - (T[0] - bw / 2), T[0] + bw / 2 - (wR - 1.5)); }, 0.001);
    m.measure('Pivot to counterweight : pivot to bucket', () => '1 : ' + (b / a).toFixed(1));
    m.touch('the bucket comes up clear of the curb', () => Math.max(0, gy + 3.5 - (P[1] + b * Math.sin(hi) - Lr - bh - 1)), 1e-9);
    m.setView(-60, -62, 56, 46);
    const Tc = D.reduce((s, d) => s + d, 0);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mod(mm.phase(), Tc) }, cycle: Tc,
      outputs: [{ label: 'Bucket', unit: 'mm', fn: mm => tip(mm.phase())[1] - Lr - bh }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Pull down needed on the empty bucket ÷ weight of the water', unit: '%', reduce: 'value', fn: () => sh }, { label: 'Pull up needed on the full bucket ÷ weight of the water', unit: '%', reduce: 'value', fn: () => 100 - sh }, { label: 'Counterweight ÷ weight of the water', unit: '×', reduce: 'value', fn: () => Wc }],
      notes: ['With the pole itself and the empty bucket balanced, the counterweight takes its share of the water’s weight at every angle, since the two arms swing together. At one half, the pull is the same both ways, and half of what it would be with a bare rope.', 'A pull down is also easier to give than a pull up.']
    };
  };
  S[457].params = [
    { key: 'a', label: 'Pivot to counterweight', min: 8, max: 18, step: 1, value: 12, unit: 'mm' },
    { key: 'b', label: 'Pivot to bucket', min: 56, max: 66, step: 1, value: 62, unit: 'mm' },
    { key: 'sh', label: 'Counterweight’s share of the full bucket', min: 20, max: 80, step: 5, value: 50, unit: '%' }
  ];
})();
