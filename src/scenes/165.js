/* No. 165: a waved wheel (a drum with a wavy lower edge) on an upright shaft rocks a rod by a roller under the wave, and the rod moves an upright bar up and down. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;

  /* Brown's view: the upright shaft and its waved wheel seen from the side; the roller, seen face on, is under the wave on the near side; the
     rod is pivoted between the roller and the upright bar at its other end. The weight of the bar keeps the roller up against the wave.
     As the wheel turns the waves pass over the roller: a trough pushes it down, a crest lets it rise, and the bar at the far end of the rod rises
     and falls the other way, in the ratio of the rod's arms. The edge seen side on is the wave round the drum (x = R·sin a); the roller rolls on
     the wave as developed in the plane that touches the drum in front, and its height is found exactly (the highest roller centre that keeps
     the roller under the wave, with the roller's sideways drift as the rod swings). Parameters: R drum radius, n waves, h0/A wave, rr roller,
     F rod pivot, arms Lr (to the roller) and Ll (to the bar). */
  const wavedWheel = (o = {}) => m => {
    const R = o.R ?? 39, n = o.n ?? 6, h0 = o.h0 ?? 9.5, A = o.A ?? 5.5, rr = o.rr ?? 7, F = o.F ?? [-45, -13], Ll = o.Ll ?? 33, yTop = o.yTop ?? 24;
    m.baseSpeed = o.speed ?? 0.35;
    const h = a => h0 + A * Math.cos(n * a); // the wave's height at angle a round the drum (drum frame)
    // the roller under the developed wave: centre at (x, y) with y the highest value for which the roller stays under the edge
    const yOf = (x, ph) => { const f = s => h(s / R - ph) - Math.sqrt(Math.max(0, rr * rr - (s - x) ** 2)); let bi = 0, best = Infinity; for (let i = -20; i <= 20; i++) { const v = f(x + rr * i / 20); if (v < best) { best = v; bi = i; } }
      let lo = x + rr * Math.max(-20, bi - 1) / 20, hi = x + rr * Math.min(20, bi + 1) / 20; for (let k = 0; k < 26; k++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (f(a) < f(b)) hi = b; else lo = a; } return Math.min(best, f((lo + hi) / 2)); };
    const Lr0 = o.Lr ?? Math.hypot(-F[0], (h0 - rr) - F[1]);
    // roller centre: on the circle of radius Lr0 round F, at the height the wave allows (two or three passes settle the small drift)
    // roller centre: on the circle of radius Lr0 round F, at the height the wave allows there (secant on x)
    const roller = ph => { const g = x => x - F[0] - Math.sqrt(Math.max(0, Lr0 * Lr0 - (yOf(x, ph) - F[1]) ** 2)); let x0 = 0, x1 = 0.5, g0 = g(x0), g1 = g(x1);
      for (let k = 0; k < 8 && Math.abs(g1) > 1e-9; k++) { const x2 = x1 - g1 * (x1 - x0) / (g1 - g0); x0 = x1; g0 = g1; x1 = x2; g1 = g(x1); } return [x1, yOf(x1, ph)]; };
    const ang = ph => { const q = roller(ph); return Math.atan2(q[1] - F[1], q[0] - F[0]); };
    const barTop = ph => { const a = ang(ph) + PI; return [F[0] + Ll * Math.cos(a), F[1] + Ll * Math.sin(a)]; };
    const xG = F[0] - Ll, G = [xG, F[1] - 34], Lb = 46;
    const barA = ph => { const b = barTop(ph); return Math.atan2(G[1] - b[1], G[0] - b[0]); };

    m.drawUnder(R2 => { // the upright shaft above and its lower end below, and the step it stands in
      R2.rect(-8, yTop + 5, 16, 26, 'steel', 1.2); R2.rect(-12, yTop, 24, 5, 'iron', 1.1);
      R2.rect(-5, -46, 10, yTop + 46, 'steel', 1.2); R2.rect(-9, -50, 18, 6, 'iron', 1.1); R2.ground(-16, -50, 16, -50); // it runs down behind the roller
      R2.mount(F[0], F[1]); R2.mount(G[0], G[1]); });
    m.drawOver(R2 => { const ph = m.phase(), q = roller(ph), g = R2.g;
      // the waved wheel, side on: flat top, the visible half of the wave as its lower edge
      const pts = [[-R, yTop]]; for (let i = 0; i <= 120; i++) { const a = -PI / 2 + PI * i / 120; pts.push([R * Math.sin(a), h(a - ph)]); } pts.push([R, yTop]);
      R2.poly(pts, 'iron', 1.2);
      // the roller, face on
      const ra = -(ph * R) / rr; g.save(); g.translate(q[0], q[1]); g.rotate(ra); R2.circle(0, 0, rr, 'steel', 1.2); R2.line(0, 2, 0, rr - 1, 1.2); g.restore();
      // the rod: from the roller's pin through its fixed pivot to the bar's pin
      const bt = barTop(ph); g.save(); g.translate(bt[0], bt[1]); g.rotate(Math.atan2(q[1] - bt[1], q[0] - bt[0])); R2.link(Math.hypot(q[0] - bt[0], q[1] - bt[1]), 3.4, 'steel', [0], null, []); g.restore();
      R2.circle(q[0], q[1], 2.4, 'steel', 1); R2.circle(q[0], q[1], 1, 'paper', 1); R2.pinAt(F[0], F[1]);
      // the upright bar hanging from the rod's end, through a swivel guide below
      const ba = barA(ph); g.save(); g.translate(bt[0], bt[1]); g.rotate(ba); R2.link(Lb, 3.2, 'steel', [0], null, []); g.restore(); R2.circle(bt[0], bt[1], R2.lw(3.2), 'paper', 1);
      g.save(); g.translate(G[0], G[1]); g.rotate(ba); R2.rect(-3, -3.4, 6, 6.8, 'brass', 1.1); g.restore(); R2.pinAt(G[0], G[1]);
    });
    // checks
    m.touch('the roller touches the wave and never cuts into it', mm => { const ph = mm.phase(), q = roller(ph); let gap = Infinity; for (let i = -60; i <= 60; i++) { const s = q[0] + rr * i / 60; gap = Math.min(gap, h(s / R - ph) - (q[1] + Math.sqrt(Math.max(0, rr * rr - (s - q[0]) ** 2)))); } return gap; }, 0.02);
    m.touch('the rod keeps its arms (roller pin on its circle round the pivot)', mm => { const q = roller(mm.phase()); return Math.hypot(q[0] - F[0], q[1] - F[1]) - Lr0; }, 1e-4);
    m.touch('the bar rises as the roller falls, in the ratio of the arms (the rod is straight through its pivot)', mm => { const q = roller(mm.phase()), b = barTop(mm.phase()); return (b[1] - F[1]) * Math.hypot(q[0] - F[0], q[1] - F[1]) + (q[1] - F[1]) * Ll; }, 1e-6);
    m.measure('Bar strokes', () => n + ' up and down for each turn of the wheel');
    m.analysis = {
 input: { label: 'Waved wheel', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Upright bar', unit: 'mm', fn: mm => barTop(mm.phase())[1], driven: mm => barTop(mm.phase() + 1e-4)[1] > barTop(mm.phase() - 1e-4)[1] /* lifted by a trough; it falls by its weight */ }], keys: ['travel', 'accel'], cycle: TAU / n, samples: 540, // one wave, finely: the bar turns back very sharply where the roller nearly fills a trough
      notes: ['A trough of the wave presses the roller down and lifts the bar; a crest lets the bar fall by its own weight. The force figures are for the lifts alone.', 'The curves run over one wave, which is ' + (360 / n).toFixed(0) + '° of the wheel. The nearer the roller is to filling the trough, the more sharply the bar is turned back at the top of its stroke.'] };
    m.setView(F[0] - Ll - 8, G[1] - 13, R + 4, yTop + 34);
  };
  S[165] = m => wavedWheel(m.params)(m);
  S[165].params = [
    { key: 'n', label: 'Waves round the wheel', min: 3, max: 9, step: 1, value: 6, unit: '' },
    { key: 'A', label: 'Wave height (half)', min: 2, max: 8, step: 0.5, value: 5.5, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 3, max: 10, step: 0.5, value: 7, unit: 'mm' }
  ];
})();
