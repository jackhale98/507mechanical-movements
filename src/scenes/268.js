/* No. 268: crank and oscillating rod. A rod pinned to a crank lies over a fixed roller; its free end goes to and fro (and rocks). */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's side view: the crank on its disc at the right, the long rod pinned to the crank pin and lying by its weight on the roller
     at the left, its far end free. As the crank turns the rod slides to and fro over the roller and rocks on it, so its end goes to and
     fro along a flat loop. The rod's place is exact: it passes through the crank pin and its underside touches the roller (a tangent
     from the pin to the roller's circle, enlarged by half the rod's thickness). */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), rc = P.rc, Rd = 8.5, F = [-P.dist, -0.5], rf = 3.8, h = 2, L = P.L, w = o.w ?? 1.2, d = rf + h / 2;
    const pin = a => [rc * Math.cos(a), rc * Math.sin(a)];
    const rodAt = a => { const Q = pin(a), v = [F[0] - Q[0], F[1] - Q[1]], D = Math.hypot(v[0], v[1]), al = Math.asin(d / D), c = Math.cos(-al), s = Math.sin(-al), u = [(v[0] * c - v[1] * s) / D, (v[0] * s + v[1] * c) / D];
      return { Q, u, E: [Q[0] + L * u[0], Q[1] + L * u[1]] }; };
    const ang = t => w * t + 1.0;                                  // starts near Brown's position (pin up and to the right)
    m.baseSpeed = 1;
    const disc = m.kin(0, 0, 0, 1); disc.label = 'crank';
    m.draw(disc, R => { R.circle(0, 0, Rd, 'iron', 1.2); R.g.save(); R.link(rc, 1.6, 'steel', [0, rc], null, []); R.g.restore(); R.circle(0, 0, 1, 'paper', 1); });
    m.script(disc, t => ({ x: 0, y: 0, a: ang(t) }));
    const rod = m.kin(0, 0, 0, 2); rod.label = 'rod';
    m.draw(rod, R => { R.rect(0, -h / 2, L, h, 'wood', 1.1); R.circle(0, 0, 0.7, 'paper', 1); });
    m.script(rod, t => { const r = rodAt(ang(t)); return { x: r.Q[0], y: r.Q[1], a: Math.atan2(r.u[1], r.u[0]) }; });
    m.drawUnder(R => { R.circle(F[0], F[1], rf, 'iron', 1.1); R.circle(F[0], F[1], 1, 'paper', 1); });
    m.trail(rod, L, 0, { max: 600 });
    m.drawOver(R => { R.arrowArc(0, 0, Rd + 2, -0.5, 0.5); const E = rodAt(ang(m.phase())).E; R.text('rod end', E[0] + 4, E[1] + 2.4, { size: 9 }); });
    m.touch('the rod lies on the roller', mm => { const a = ang(mm.phase()), r = rodAt(a), v = [F[0] - r.Q[0], F[1] - r.Q[1]]; return (r.u[0] * v[1] - r.u[1] * v[0]) - d; }, 1e-9);
    m.touch('the roller stays under the rod (between its ends)', mm => { const r = rodAt(ang(mm.phase())), v = [F[0] - r.Q[0], F[1] - r.Q[1]], s = r.u[0] * v[0] + r.u[1] * v[1]; return Math.max(0, -s, s - L + 1); }, 1e-9);
    m.touch('the rod hangs on the crank pin', () => { const a = disc.body.getAngle(), q = rod.body.getPosition(); return Math.hypot(q.x - rc * Math.cos(a), q.y - rc * Math.sin(a)); }, 1e-6);
    m.analysis = { cycle: TAU / w, input: { label: 'Crank', unit: '°', fn: () => mod(disc.body.getAngle(), TAU) * 180 / PI }, outputs: [{ label: 'Rod end, along', unit: 'mm', fn: mm => rodAt(ang(mm.phase())).E[0] }, { force: false /* no force block: the rod's rocking as it slides over the roller: not a load */, label: 'Rod end, height', unit: 'mm', fn: mm => rodAt(ang(mm.phase())).E[1] }], keys: ['travel', 'quickReturn'] };
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let i = 0; i < 360; i++) { const E = rodAt(i / 360 * TAU).E; x0 = Math.min(x0, E[0]); x1 = Math.max(x1, E[0]); y0 = Math.min(y0, E[1]); y1 = Math.max(y1, E[1]); }
    m.measure('Rod end', () => 'goes to and fro ' + (x1 - x0).toFixed(1) + ' mm and rises and falls ' + (y1 - y0).toFixed(1) + ' mm');
    m.setView(...(o.view || [-L - rc - 4, -Rd - 8, Rd + 4, Rd + 12]));
  };
  S[268] = fn();
  S[268].params = [
    { key: 'rc', label: 'Crank radius', min: 2, max: 8, step: 0.1, value: 6.5, unit: 'mm' },
    { key: 'dist', label: 'Roller from the crank shaft', min: 20, max: 52, step: 0.5, value: 42.7, unit: 'mm' },
    { key: 'L', label: 'Rod length', min: 52, max: 75, step: 0.5, value: 58.5, unit: 'mm' }
  ];
  S[268].feasible = p => p.L < p.dist + p.rc + 4 ? 'The rod is too short: it would slide off the roller.' : null;
})();
