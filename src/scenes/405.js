/* No. 405: describing a hyperbola with a rule turning on one focus and a thread from the other focus to the rule's end, the pencil held in the bight against the rule. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the two opposite hyperbolas on a vertical axis, the foci on it; the rule turns on the upper focus and reaches
     down past the lower; a thread looped on a pin at the lower focus goes to the pencil and up along the rule's edge to its far end.
     Keeping the thread tight with the pencil against the rule: rule from the pivot to the pencil + pencil to the end = rule's
     length, and thread = pencil to the lower focus + pencil to the end, so (distance to the upper focus) - (distance to the lower
     focus) = rule - thread = 2a, constant: the lower branch. The rule is swung out to one side and back, then turned over and
     swung out to the other side. */
  S[405] = m => {
    const { a, f, Lr } = m.params, Fu = [0, f], Fl = [0, -f], Lt = Lr - 2 * a, w = 3.2;
    const thMax = Math.min(Math.acos(a / f) * 0.8, (() => { let lo = 0, hi = Math.acos(a / f); for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if ((f * f - a * a) / (f * Math.cos(mid) - a) > Lr - 4) hi = mid; else lo = mid; } return lo; })());
    const th = t => thMax * Math.sin(t);                                          // the rule's swing off the axis (+ to the right)
    const rho = t => (f * f - a * a) / (f * Math.cos(th(t)) - a);                 // the pencil's distance from the pivot along the rule's edge
    const u = t => [Math.sin(th(t)), -Math.cos(th(t))], P = t => { const q = u(t), r = rho(t); return [Fu[0] + r * q[0], Fu[1] + r * q[1]]; };
    m.baseSpeed = 0.45;
    const hyp = (s, lo, hi) => { const pts = [], b = Math.sqrt(f * f - a * a); for (let i = 0; i <= 60; i++) { const x = lo + (hi - lo) * i / 60; pts.push([x, s * a * Math.sqrt(1 + x * x / (b * b))]); } return pts; };
    const X = 34;
    m.drawUnder(R => { R.dash(0, -40, 0, 40); R.dash(-X, 0, X, 0);
      R.g.save(); R.g.setLineDash([R.lw(2), R.lw(2.5)]); R.polyline(hyp(1, -X, X), 'faint', 0.8); R.polyline(hyp(-1, -X, X), 'faint', 0.8); R.g.restore();
      // what the pencil has drawn this swing
      const t = m.phase(), cyc = Math.floor(t / PI), pts = [], t0 = cyc * PI; for (let i = 0; i <= 40; i++) pts.push(P(t0 + (t - t0) * i / 40)); R.polyline(pts, 'accent', 1.5);
      const t1 = t0 - PI, prev = []; for (let i = 0; i <= 40; i++) prev.push(P(t1 + PI * i / 40)); R.polyline(prev, 'accent', 1.1, false, 0.5); });
    m.drawOver(R => { const t = m.phase(), q = u(t), p = P(t), s = Math.sin(t) >= 0 ? 1 : -1, n = [-q[1] * s, q[0] * s], E = [Fu[0] + Lr * q[0], Fu[1] + Lr * q[1]];
      // the rule: its working edge on the line through the pivot; turned over for the other side, so its body is always away from the thread
      R.poly([[Fu[0] - q[0] * 4, Fu[1] - q[1] * 4], [E[0], E[1]], [E[0] + n[0] * w, E[1] + n[1] * w], [Fu[0] - q[0] * 4 + n[0] * w, Fu[1] - q[1] * 4 + n[1] * w]], 'wood', 1.1);
      R.circle(Fu[0], Fu[1], 1.3, 'steel', 1);
      R.line(Fl[0], Fl[1], p[0], p[1], 0.9, 'accent'); R.line(p[0], p[1], E[0] - n[0] * 0.3, E[1] - n[1] * 0.3, 0.9, 'accent');   // the thread
      R.circle(Fl[0], Fl[1], 1.1, 'steel', 1); R.circle(p[0], p[1], 0.9, 'ink', 0.6);
      R.text('F', -4 * s, f - 0.5, { size: 10 }); R.text('F′', -3 * s, -f - 2.5, { size: 10 });
      R.text(s > 0 ? 'rule swung to the right' : 'rule turned over: the left half', -X + 1, 38, { size: 9, align: 'left' }); });
    // ---- what must hold
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    m.touch('the pencil is on the hyperbola: (distance to F) - (distance to F′) = 2a', mm => { const p = P(mm.phase()); return d(p, Fu) - d(p, Fl) - 2 * a; }, 1e-9);
    m.touch('the thread keeps its length (F′ to the pencil, then along the rule to its end)', mm => { const p = P(mm.phase()); return d(p, Fl) + (Lr - d(p, Fu)) - Lt; }, 1e-9);
    m.touch('the pencil stays on the rule’s edge, within its length', mm => Math.max(0, rho(mm.phase()) - Lr + 2), 1e-9);
    m.measure('Thread', () => 'rule less ' + (2 * a).toFixed(1) + ' mm (= 2a)');
    m.setView(-X - 2, -42, X + 2, 42);
    m.analysis = {
      input: { label: 'Rule (off the axis)', unit: '°', fn: mm => th(mm.phase()) * 180 / PI }, cycle: TAU,
      outputs: [{ label: 'Pencil', kind: 'path', unit: 'mm', x: mm => P(mm.phase())[0], y: mm => P(mm.phase())[1], origin: [0, 0], originLabel: 'x, y in mm from the centre (between the foci)' }],
      keys: ['travel'],
      notes: ['The thread must be shorter than the rule by the distance between the vertices (2a). Its far reach is set by the rule’s length; the curve can never pass the asymptotes, which the rule reaches when it is turned ' + (Math.acos(a / f) * 180 / PI).toFixed(0) + '° off the axis.']
    };
  };
  S[405].params = [
    { key: 'a', label: 'Centre to vertex (a)', min: 3, max: 12, step: 0.5, value: 7, unit: 'mm' },
    { key: 'f', label: 'Centre to focus', min: 8, max: 20, step: 0.5, value: 13, unit: 'mm' },
    { key: 'Lr', label: 'Length of the rule', min: 40, max: 70, step: 1, value: 58, unit: 'mm' }
  ];
  S[405].feasible = p => p.a >= p.f - 1 ? 'The foci must lie beyond the vertices.' : p.Lr < p.a + p.f + 6 ? 'The rule must reach past the lower vertex.' : null;
  S[405].note = 'Brown’s text says the pencil describes "one-half of parabola"; it is a hyperbola (his "vortex" is the vertex). The rule is pivoted on the upper focus, so the pencil draws the lower curve.';
})();
