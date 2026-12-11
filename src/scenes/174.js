/* No. 174: carpenter's bench-clamp: a board pushed in between two hooked jaws turns them on their screws so that their hooks grip its sides. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, pointIn } = K;
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* Brown's view, looking down on the bench: two curved jaws, each turning on a screw, their tails crossing at the left, their hooked ends
     reaching towards each other at the right; the board lies between them. Pushed in, the board's end bears on the narrowing throat of the
     jaws behind the screws and turns them (the upper one clockwise, the lower one anticlockwise), so the hooks close on the board's sides;
     when they bite, the board can go no further and is held. Drawn back, the jaws open again (a light spring is assumed to keep them on the
     board). The jaws are Brown's outlines; each jaw's angle is found from contact (the furthest open it can be without overlapping the
     board), and the board's furthest point is where the hooks touch its sides. Parameter: w board width, P screw position, open angle. */
  // the upper jaw's outline, relative to its screw, as Brown draws it (x right, y up), with the board gripped
  const JAW = [[46, 1], [43, 7], [31, 12], [15, 13.4], [-3, 12], [-19, 8], [-37, 0], [-51, -10], [-59, -19], [-61, -26], [-60, -31], [-54, -27], [-47, -21], [-37, -16.5], [-19, -14], [-1, -15], [15, -11.5], [25, -13.5], [30, -17], [35, -17.4], [42, -15], [47, -8]];
  const benchClamp = (o = {}) => m => {
    const w = o.w ?? 16, Py = o.Py ?? 25.5, aOpen = o.aOpen ?? 0.12, xFar = o.xFar ?? 58, L = o.L ?? 110;
    const dens = []; for (let i = 0; i < JAW.length; i++) { const a = JAW[i], b = JAW[(i + 1) % JAW.length], nn = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)); for (let j = 0; j < nn; j++) dens.push([a[0] + (b[0] - a[0]) * j / nn, a[1] + (b[1] - a[1]) * j / nn]); }
    const P = [0, Py];
    const hits = (al, xb) => { // the upper jaw at angle al against the board [xb, xb + L] × [-w/2, w/2]
      for (const q of dens) { const r = rot(q, al), x = P[0] + r[0], y = P[1] + r[1]; if (x > xb && x < xb + L && y < w / 2 && y > -w / 2) return true; }
      for (const c of [[xb, w / 2], [xb, -w / 2]]) { const l = rot([c[0] - P[0], c[1] - P[1]], -al); if (pointIn(JAW, l[0], l[1])) return true; }
      return false; };
    // the jaw stays as far open as it can: from the open angle turn it clockwise (in small steps, then finely) until it is clear of the board
    const jawAt = xb => { if (!hits(aOpen, xb)) return aOpen; let a = aOpen; while (a > aOpen - 0.5) { a -= 0.01; if (!hits(a, xb)) { let lo = a, hi = a + 0.01; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (hits(mid, xb)) hi = mid; else lo = mid; } return lo; } } return null; };
    // how far the board can be pushed: until the jaw can no longer get out of its way (its hooks are on the board's sides)
    let xbMin = -80; { let lo = -80, hi = xFar; for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2, al = jawAt(mid); if (al === null) lo = mid; else hi = mid; } xbMin = hi + 1e-4; }
    m.baseSpeed = 1;
    // the board: in from the right, pushed home, held, drawn back
    const D = [3, 1.6, 3, 1.4], Tc = D.reduce((a, b) => a + b, 0);
    const xb = t => { let u = ((t % Tc) + Tc) % Tc; const sm = v => v * v * (3 - 2 * v); if (u < D[0]) return xFar + (xbMin - xFar) * sm(u / D[0]); u -= D[0]; if (u < D[1]) return xbMin; u -= D[1]; if (u < D[2]) return xbMin + (xFar - xbMin) * sm(u / D[2]); return xFar; };
    // the jaw's angle against the board's position, tabled once (it is found by searching), then interpolated
    const NJ = 100, jt = new Float64Array(NJ + 1), j0 = Math.min(xbMin, xFar), j1 = Math.max(xbMin, xFar); for (let i = 0; i <= NJ; i++) jt[i] = jawAt(j0 + (j1 - j0) * i / NJ);
    // (the table brackets the answer; a short bisection between its neighbours then gives it exactly)
    const jawT = v => { const f = Math.max(0, Math.min(NJ, (v - j0) / (j1 - j0) * NJ)), i = Math.min(NJ - 1, Math.floor(f)); let lo = Math.min(jt[i], jt[i + 1]) - 0.004, hi = Math.min(aOpen, Math.max(jt[i], jt[i + 1]) + 0.004);
      if (!hits(hi, v)) return hi; if (hits(lo, v)) return jawAt(v); for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (hits(mid, v)) hi = mid; else lo = mid; } return lo; };
    const A = t => jawT(xb(t));
    const up = m.kin(P[0], P[1], 0, 3), dn = m.kin(P[0], -P[1], 0, 3); up.label = 'upper jaw'; dn.label = 'lower jaw';
    const drawJaw = sgn => R => { R.poly(JAW.map(q => [q[0], sgn * q[1]]), 'iron', 1.2); R.circle(0, 0, 4, 'brass', 1.1); R.g.save(); R.g.rotate(0.5); R.line(-3.6, 0, 3.6, 0, 1.4); R.g.restore(); };
    m.draw(up, drawJaw(1)); m.draw(dn, drawJaw(-1));
    m.script(up, t => ({ x: P[0], y: P[1], a: A(t) })); m.script(dn, t => ({ x: P[0], y: -P[1], a: -A(t) }));
    const board = m.kin(0, 0, 0, 2); board.label = 'board';
    m.draw(board, R => { R.rect(0, -w / 2, L, w, 'wood', 1.2); });
    m.script(board, t => ({ x: xb(t), y: 0, a: 0 }));
    m.drawUnder(R => { R.rect(-68, -46, 140, 92, 'wood', 0.8); R.line(-10, -46, -10, 46, 0.9); R.line(16, -46, 16, 46, 0.9); });
    m.drawOver(R => { const t = m.phase(), x = xb(t); R.text(Math.abs(x - xbMin) < 0.05 ? 'pushed home: the hooks grip the board' : A(t) < aOpen - 1e-4 ? 'the board bears on the jaws and turns them' : '', 0, -52, { size: 10.5 }); });
    // checks
    m.touch('the jaws never cut into the board', () => hits(up.body.getAngle(), board.body.getPosition().x) ? 1 : 0, 0.5);
    m.touch('the two jaws turn equally, opposite ways', () => up.body.getAngle() + dn.body.getAngle(), 1e-9);
    m.touch('pushing the board in closes the jaws (the upper one turns clockwise)', mm => { const t = mm.phase(), d = xb(t + 0.01) - xb(t); return Math.max(0, d * -(A(t + 0.01) - A(t))); }, 1e-9);
    m.touch('pushed home, the jaws bear on the board', mm => { const t = mm.phase(); if (Math.abs(xb(t) - xbMin) > 1e-6) return 0; return hits(A(t) + 0.003, xbMin) ? 0 : 1; }, 0.5);
    m.measure('Jaw turned', () => ((aOpen - A(m.phase())) * 180 / PI).toFixed(1) + '° from open');
    m.analysis = { input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, outputs: [{ label: 'Upper jaw', unit: '°', fn: mm => (aOpen - A(mm.phase())) * 180 / PI }, { label: 'Board end', unit: 'mm', fn: mm => xb(mm.phase()) }], keys: ['travel', 'dwell'], cycle: Tc };
    m.setView(-70, -58, 72, 48);
  };
  S[174] = m => benchClamp(Object.assign({}, m.params, { aOpen: m.params.aOpen * Math.PI / 180 }))(m);
  S[174].params = [
    { key: 'w', label: 'Board width', min: 12, max: 20, step: 0.5, value: 16, unit: 'mm' },
    { key: 'aOpen', label: 'Jaws open by', min: 3, max: 12, step: 0.5, value: 7, unit: '°' }
  ];
})();
