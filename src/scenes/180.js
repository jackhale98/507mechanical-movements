/* No. 180: bench-clamp with a single pivoted jaw working against a fixed side-piece: the board pushed in turns the jaw, whose hook presses it against the side-piece. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, pointIn } = K;
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* Brown's view, looking down on the bench: the fixed side-piece screwed down at the left; the jaw on its screw at the right, its upper end
     curling over towards the side-piece (its tail runs under it, dashed), its lower end a hook. The board comes up between them, its end bears on
     the jaw's upper inner edge and turns the jaw (clockwise), so the hook closes on the board's side and presses it against the side-piece;
     then the board can go no further. Drawn back, the jaw opens again (a light spring is assumed). As No. 174: the jaw is Brown's outline,
     its angle the furthest open it can be without overlapping the board, and the board goes in until the hook bites. Parameters: board
     width w (between the side-piece at xs and the jaw), open angle. */
  const JAW = [[-33, 64], [-17, 58], [-1, 42], [11, 22], [16, -2], [14, -24], [7, -42], [-3, -51], [-13, -50], [-18, -44], [-17, -36], [-10, -30], [-6, -22], [-8, -14], [-12, -2], [-13, 16], [-17, 32], [-23, 44], [-33, 55]];
  const TAIL = [[-33, 55], [-40, 57], [-45, 61], [-42, 65], [-33, 64]];
  const singleClamp = (o = {}) => m => {
    const xs = o.xs ?? -33, w = o.w ?? 14, aOpen = o.aOpen ?? 0.09, yLow = o.yLow ?? -75, L = o.L ?? 120;
    const dens = []; for (let i = 0; i < JAW.length; i++) { const a = JAW[i], b = JAW[(i + 1) % JAW.length], nn = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); for (let j = 0; j < nn; j++) dens.push([a[0] + (b[0] - a[0]) * j / nn, a[1] + (b[1] - a[1]) * j / nn]); }
    const x0 = xs, x1 = xs + w;
    const hits = (al, yb) => { for (const q of dens) { const r = rot(q, al); if (r[0] > x0 && r[0] < x1 && r[1] < yb && r[1] > yb - L) return true; }
      for (const c of [[x0, yb], [x1, yb]]) { const l = rot(c, -al); if (pointIn(JAW, l[0], l[1])) return true; } return false; };
    const jawAt = yb => { if (!hits(aOpen, yb)) return aOpen; let a = aOpen; while (a > aOpen - 0.5) { a -= 0.01; if (!hits(a, yb)) { let lo = a, hi = a + 0.01; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (hits(mid, yb)) hi = mid; else lo = mid; } return lo; } } return null; };
    let yMax = 70; { let lo = yLow, hi = 70; for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (jawAt(mid) === null) hi = mid; else lo = mid; } yMax = lo - 1e-4; }
    m.baseSpeed = 1;
    const D = [3, 1.6, 3, 1.4], Tc = D.reduce((a, b) => a + b, 0), sm = v => v * v * (3 - 2 * v);
    const yb = t => { let u = ((t % Tc) + Tc) % Tc; if (u < D[0]) return yLow + (yMax - yLow) * sm(u / D[0]); u -= D[0]; if (u < D[1]) return yMax; u -= D[1]; if (u < D[2]) return yMax + (yLow - yMax) * sm(u / D[2]); return yLow; };
    // the jaw's angle against the board's position, tabled once (it is found by searching), then interpolated
    const NJ = 100, jt = new Float64Array(NJ + 1), j0 = Math.min(yLow, yMax), j1 = Math.max(yLow, yMax); for (let i = 0; i <= NJ; i++) jt[i] = jawAt(j0 + (j1 - j0) * i / NJ);
    // (the table brackets the answer; a short bisection between its neighbours then gives it exactly)
    const jawT = v => { const f = Math.max(0, Math.min(NJ, (v - j0) / (j1 - j0) * NJ)), i = Math.min(NJ - 1, Math.floor(f)); let lo = Math.min(jt[i], jt[i + 1]) - 0.004, hi = Math.min(aOpen, Math.max(jt[i], jt[i + 1]) + 0.004);
      if (!hits(hi, v)) return hi; if (hits(lo, v)) return jawAt(v); for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (hits(mid, v)) hi = mid; else lo = mid; } return lo; };
    const A = t => jawT(yb(t));
    const jaw = m.kin(0, 0, 0, 3); jaw.label = 'jaw';
    m.draw(jaw, R => { const g = R.g; g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.polyline(TAIL, 'ink', 0.9); g.restore(); R.poly(JAW, 'iron', 1.2); R.circle(0, 0, 4.4, 'brass', 1.1); R.line(0, -3.8, 0, 3.8, 1.4); });
    m.script(jaw, t => ({ x: 0, y: 0, a: A(t) }));
    const board = m.kin(0, 0, 0, 2); board.label = 'board';
    m.draw(board, R => { R.rect(x0, -L, w, L, 'wood', 1.2); });
    m.script(board, t => ({ x: 0, y: yb(t), a: 0 }));
    m.drawUnder(R => { R.rect(-60, -75, 100, 150, 'wood', 0.7); });
    m.drawOver(R => { R.rect(xs - 16, -75, 16, 150, 'wood', 1.2); for (const y of [-55, 35]) { R.circle(xs - 8, y, 3, 'brass', 1); R.line(xs - 8 - 2, y - 2, xs - 8 + 2, y + 2, 1.2); }
      const t = m.phase(), y = yb(t); R.text(Math.abs(y - yMax) < 0.05 ? 'pushed home: the hook grips the board' : A(t) < aOpen - 1e-4 ? 'the board turns the jaw' : '', -10, 71, { size: 10 }); });
    // checks
    m.touch('the jaw never cuts into the board', () => hits(jaw.body.getAngle(), board.body.getPosition().y) ? 1 : 0, 0.5);
    m.touch('the board slides along the side-piece', () => Math.abs(board.body.getPosition().x), 1e-9);
    m.touch('pushing the board in closes the jaw (clockwise)', mm => { const t = mm.phase(), d = yb(t + 0.01) - yb(t); return Math.max(0, d * (A(t + 0.01) - A(t))); }, 1e-9);
    m.touch('pushed home, the jaw bears on the board', mm => { const t = mm.phase(); if (Math.abs(yb(t) - yMax) > 1e-6) return 0; return hits(A(t) + 0.003, yMax) ? 0 : 1; }, 0.5);
    m.measure('Jaw turned', () => ((aOpen - A(m.phase())) * 180 / PI).toFixed(1) + '° from open');
    m.analysis = { input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, outputs: [{ label: 'Jaw', unit: '°', fn: mm => (aOpen - A(mm.phase())) * 180 / PI }, { label: 'Board end', unit: 'mm', fn: mm => yb(mm.phase()) }], keys: ['travel', 'dwell'], cycle: Tc };
    m.setView(-60, -78, 40, 76);
  };
  S[180] = m => singleClamp(Object.assign({}, m.params, { aOpen: m.params.aOpen * Math.PI / 180 }))(m);
  S[180].params = [
    { key: 'w', label: 'Board width', min: 10, max: 18, step: 0.5, value: 14, unit: 'mm' },
    { key: 'aOpen', label: 'Jaw open by', min: 3, max: 10, step: 0.5, value: 5, unit: '°' }
  ];
})();
