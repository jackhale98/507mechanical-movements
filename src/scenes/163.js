/* No. 163: a water-wheel governor that shifts a belt among three pulleys (fast, loose, fast) through a cranked lever, to work the gate one way or the other. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, drumSide } = K;

  /* Brown's elevation: the governor (arms from the spindle's head, links from their knees to a collar) above a frame that carries the spindle;
     on the spindle inside the frame three pulleys, the middle one loose, the upper and lower fast. A cranked lever on a bracket at the
     right has its curved arm forked into the groove of the collar and its straight arm joined by a link to the belt fork at the right.
     The speed is made to wander slowly. At the right speed the belt lies on the loose pulley and stands. Faster: the balls fly out, the
     collar rises, the lever's straight arm goes down and the fork pushes the belt onto the lower (fast) pulley: the belt runs and works
     the gearing that closes the gate. Slower: the belt is pushed onto the upper fast pulley, and (Brown: by other gearing) works the gate
     the other way. Ball height from ω²·r = g·tanθ (as No. 161); collar, lever, link and fork are closed-form functions of it. */
  const beltGovernor = (o = {}) => m => {
    const yTop = o.yTop ?? 100, e = 1.5, a = o.a ?? 28, Lb = o.Lb ?? 44, l = o.l ?? 24, e2 = 1.6, rb = 7;
    const w0 = o.w0 ?? 3.4, eps = o.eps ?? 0.037, nu = o.nu ?? 0.2, th0 = 32 * PI / 180;
    const Lf = o.Lf ?? 26, chord = o.chord ?? 35 * PI / 180, Lr = o.Lr ?? 32, rq = 12.5, ph = 3.2, ys = [8.8, 4.4, 0]; // pulleys: upper, loose, lower
    const om = t => w0 * (1 + eps * Math.sin(nu * t)), phi = t => w0 * (t - eps / nu * (Math.cos(nu * t) - 1));
    const g = w0 * w0 * (e + Lb * Math.sin(th0)) / Math.tan(th0);
    const theta = t => { const w2 = om(t) ** 2; let lo = 0.01, hi = 1.45; for (let i = 0; i < 44; i++) { const mid = (lo + hi) / 2; if (g * Math.tan(mid) - w2 * (e + Lb * Math.sin(mid)) > 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const collar = th => { const xk = e + a * Math.sin(th), yk = yTop - a * Math.cos(th); return { xk, yk, yc: yk - Math.sqrt(l * l - (xk - e2) ** 2) }; };
    const dG = 6; // the grooved collar below the links' collar
    // the lever's pivot: its fork arm (pivot to fork) leans up-left at `chord` when the speed is right, its fork at the groove
    const P = o.P ?? [2.5 + Lf * Math.cos(chord), collar(th0).yc - dG - Lf * Math.sin(chord)], Lk = o.Lk ?? P[1] - ys[1] - 3;
    // the lever: its fork (Lf from the pivot, pointing up-left) is held at the groove's height
    const yG0 = collar(th0).yc - dG, f0 = Math.asin((yG0 - P[1]) / Lf); // the fork arm's angle (measured from the -x side, rising)
    const lev = t => { const y = collar(theta(t)).yc - dG, fa = Math.asin(clamp((y - P[1]) / Lf, -1, 1)); return fa - f0; }; // positive: fork up, lever turned clockwise
    const armEnd = t => { const d = lev(t); return [P[0] + Lr * Math.cos(-d), P[1] + Lr * Math.sin(-d)]; };
    const xF = P[0] + Lr; // the belt fork's slide line
    const forkY = t => { const q = armEnd(t); return q[1] - Math.sqrt(Lk * Lk - (q[0] - xF) ** 2); };
    const off = ys[1] - forkY(0); // the fork holds the belt on the loose pulley at the right speed
    const beltY = t => forkY(t) + off;
    const on = t => { const y = beltY(t); return Math.abs(y - ys[2]) < ph / 2 ? 'lower' : Math.abs(y - ys[0]) < ph / 2 ? 'upper' : Math.abs(y - ys[1]) < ph / 2 ? 'loose' : 'between'; };
    // the belt's travel: it runs with the pulleys' rims while it is on a fast pulley (table over one cycle of the speed)
    const Tsp = TAU / nu, N = 4000, run = new Float64Array(N + 1); let s = 0;
    for (let i = 0; i <= N; i++) { const t = i / N * Tsp; run[i] = s; const w = on(t); if (w === 'upper' || w === 'lower') s += om(t) * rq * Tsp / N; }
    const travel = t => { const f = mod(t, Tsp) / Tsp * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return run[i] * (1 - u) + run[i + 1] * u + s * Math.floor(t / Tsp); };
    m.baseSpeed = 1;

    const arm = (R, th, cph) => { const xk = (e + a * Math.sin(th)) * cph, yk = yTop - a * Math.cos(th), xb = (e + Lb * Math.sin(th)) * cph, yb = yTop - Lb * Math.cos(th), yc = collar(th).yc;
      R.line(xk, yk, e2 * cph, yc, 2.4); R.line(xk, yk, e2 * cph, yc, 1.1, 'steel');
      R.line(e * cph, yTop, xb, yb, 3); R.line(e * cph, yTop, xb, yb, 1.5, 'steel');
      R.circle(xb, yb, rb, 'paper', 1.2); R.circle(xk, yk, R.lw(2.8), 'paper', 1); };
    m.drawUnder(R => { // the frame
      R.poly([[-24, 21], [30, 21], [30, -8], [26, -8], [26, 17.5], [-20, 17.5], [-20, -8], [-24, -8]], 'paper', 1.2);
      R.poly([[-17, 14.5], [21, 14.5], [21, -8], [18, -8], [18, 12], [-14, 12], [-14, -8], [-17, -8]], 'paper', 1.1);
      R.poly([[P[0] - 6, 21], [P[0] + 6, 21], [P[0] + 2.6, P[1]], [P[0] - 2.6, P[1]]], 'paper', 1.1); R.ground(-26, -8, 72, -8); });
    m.drawOver(R => { const t = m.phase(), f = phi(t), th = theta(t), q = collar(th), yb = beltY(t), w = on(t), gg = R.g;
      const ks = [0, PI].map(k => ({ c: Math.cos(f + k), s: Math.sin(f + k) })).sort((A, B) => A.s - B.s);
      arm(R, th, ks[0].c);
      R.rect(-1.3, -8, 2.6, yTop + 9, 'steel', 1);
      R.circle(0, yTop + 2.2, 1.6, 'steel', 1); R.rect(-4, yTop - 1.5, 8, 3, 'iron', 1);
      R.rect(-3.6, q.yc - 1.5, 7.2, 3, 'iron', 1); R.rect(-1.8, q.yc - dG, 3.6, dG - 1.5, 'iron', 1); R.rect(-3.6, q.yc - dG - 1.6, 7.2, 1.2, 'iron', 1); R.rect(-3.6, q.yc - dG + 0.8, 7.2, 1.2, 'iron', 1);
      // the pulleys, side on: the fast ones turn with the spindle; the loose one stands unless the belt drives it (it never does here)
      drumSide(R, 0, ys[0], ph, 2 * rq, f, { vertical: true, r: rq, fill: 'iron', shaft: false });
      drumSide(R, 0, ys[1], ph, 2 * rq, 0, { vertical: true, r: rq, fill: 'paper', shaft: false });
      drumSide(R, 0, ys[2], ph, 2 * rq, f, { vertical: true, r: rq, fill: 'iron', shaft: false });
      // the belt, edge on, leaving to the right
      R.rect(rq, yb - 1.3, 70 - rq, 2.6, 'band', 1); { const sh = mod(travel(t), 5); for (let x = rq + sh; x < 70; x += 5) R.line(x, yb - 1.3, x, yb + 1.3, 0.8, 'paper'); }
      // the cranked lever: a curved arm up-left to the fork in the groove, a straight arm right to the link
      const d = lev(t), fa = f0 + d, fk = [P[0] - Lf * Math.cos(fa), P[1] + Lf * Math.sin(fa)], ae = armEnd(t), yF = forkY(t);
      gg.save(); gg.translate(P[0], P[1]); gg.rotate(-d);
      { const F = [-Lf * Math.cos(f0), Lf * Math.sin(f0)]; gg.beginPath(); gg.moveTo(0, 0); gg.bezierCurveTo(-8, 0, F[0] + 6, F[1] - 10, F[0] + 2, F[1]); gg.lineTo(F[0], F[1]); gg.strokeStyle = R.colors.ink; gg.lineWidth = 2.6; gg.stroke(); gg.strokeStyle = R.colors.iron; gg.lineWidth = 2.6 - R.lw(2.2); gg.stroke(); }
      R.link(Lr, 2.6, 'iron', [Lr], null, []); R.circle(0, 0, 3, 'iron', 1.1); gg.restore(); R.pinAt(P[0], P[1]);
      R.rect(fk[0] - 3, fk[1] - 0.6, 3, 1.2, 'iron', 0.9);
      R.line(ae[0], ae[1], xF, yF, 2.2); R.line(ae[0], ae[1], xF, yF, 1, 'steel'); R.circle(ae[0], ae[1], R.lw(3), 'paper', 1);
      R.rect(xF - 2.6, yF - 2.8 + off, 5.2, 5.6, 'brass', 1.1); R.line(xF, yF, xF, yF + off, 1.6);
      R.guide(xF + 3.2, -6, xF + 3.2, 14, -1);
      arm(R, th, ks[1].c);
      R.text(w === 'lower' ? 'too fast: belt on the lower fast pulley, works the gate' : w === 'upper' ? 'too slow: belt on the upper fast pulley, works the gate back' : w === 'loose' ? 'right speed: belt on the loose pulley, stands' : 'the belt is being shifted', 20, -14, { size: 10 });
    });
    // checks
    m.rel('on a fast pulley the belt runs with its rim', mm => phi(mm.phase()) * rq, mm => travel(mm.phase()), 1, 0.01, mm => { const w = on(mm.phase()); return (w === 'upper' || w === 'lower') && on(mm.phase() - 0.05) === w; });
    m.rel('on the loose pulley the belt stands', mm => phi(mm.phase()), mm => travel(mm.phase()), 0, 0.01, mm => on(mm.phase()) === 'loose' && on(mm.phase() - 0.05) === 'loose');
    m.touch('the lever’s fork stays at the groove’s height', mm => { const t = mm.phase(), fa = f0 + lev(t); return P[1] + Lf * Math.sin(fa) - (collar(theta(t)).yc - dG); }, 1e-6);
    m.touch('the link keeps its length', mm => { const t = mm.phase(), q = armEnd(t); return Math.hypot(q[0] - xF, q[1] - forkY(t)) - Lk; }, 1e-6);
    m.touch('faster lifts the collar and lowers the belt', mm => { const t = mm.phase(); return Math.max(0, (theta(t + 0.05) - theta(t)) * (beltY(t + 0.05) - beltY(t))); }, 1e-9);
    m.measure('Speed', () => (om(m.phase()) / w0 * 100).toFixed(0) + '% of the right speed');
    m.analysis = {
      force: false, // no force block: the governor shifts the belt to choose a drive; the belt’s place is a selection, not driven by the spindle
 input: { label: 'Spindle', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI }, outputs: [{ label: 'Belt', unit: 'mm', fn: mm => beltY(mm.phase()) }, { label: 'Speed', unit: '%', fn: mm => om(mm.phase()) / w0 * 100 }], keys: ['travel', 'dwell'], cycle: Tsp };
    m.setView(-30, -20, 70, yTop + 6);
  };
  S[163] = m => beltGovernor(m.params)(m);
  S[163].params = [
    { key: 'eps', label: 'Speed wander, either way', min: 0.02, max: 0.06, step: 0.005, value: 0.037, unit: '' },
    { key: 'Lr', label: 'Lever arm to the belt link', min: 24, max: 40, step: 1, value: 32, unit: 'mm' },
    { key: 'Lf', label: 'Lever arm to the collar', min: 20, max: 32, step: 1, value: 26, unit: 'mm' }
  ];
})();
