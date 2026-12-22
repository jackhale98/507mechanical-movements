/* No. 407: instrument for pointed arches: an elastic bar standing on the springing line against the jamb is bent over by a cord to a slide in the horizontal bar; its curve is one side of the arch, the pencil at its top. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the slotted horizontal bar on the springing line, its slide with the pin for the cord's loop; the arch bar of
     elastic wood fixed upright at the left (its back on the jamb, a fulcrum-piece at its foot keeping it tangent to the jamb), bent
     over to the right by the cord, which runs down from its top to the slide. The slide is free in its slot, so the cord hangs
     plumb: the bar is a column bent by a load along its original line, and its shape is Euler's elastica (curvature proportional
     to the distance from the line of the cord), found here by integrating d2phi/ds2 = -k sin(phi) with the tangent upright at the
     foot and no bending at the top. The cord is drawn in and let out; the pencil at the top marks the apex, and the bar's edge is
     the arch's side (the other side drawn by turning the instrument over). The curves are elastica, not the two circular arcs of a
     draughtsman's pointed arch: near enough for a full-size setting-out. */
  const memo = new Map();
  const elastica = (L, ft) => { const key = L.toFixed(3) + ':' + ft.toFixed(4); if (memo.has(key)) return memo.get(key);
    const p = Math.sin(ft / 2); let Kp = 0; const n = 400; for (let i = 0; i < n; i++) { const w = (i + 0.5) / n * PI / 2; Kp += (PI / 2 / n) / Math.sqrt(1 - p * p * Math.sin(w) ** 2); }
    const k = (Kp / L) ** 2, N = 160, h = L / N, f = (ph, w) => [w, -k * Math.sin(ph)];
    let ph = 0, w = 2 * p * Math.sqrt(k), x = 0, y = 0; const pts = [[0, 0]];
    for (let i = 0; i < N; i++) { // RK4 on (phi, phi', x, y)
      const d = (P, W) => [W, -k * Math.sin(P), Math.sin(P), Math.cos(P)];
      const k1 = d(ph, w), k2 = d(ph + h / 2 * k1[0], w + h / 2 * k1[1]), k3 = d(ph + h / 2 * k2[0], w + h / 2 * k2[1]), k4 = d(ph + h * k3[0], w + h * k3[1]);
      x += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); y += h / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
      ph += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); w += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); pts.push([x, y]); }
    const r = { pts, tip: [x, y], phTip: ph, wTip: w, k }; memo.set(key, r); if (memo.size > 400) memo.delete(memo.keys().next().value); return r; };
  S[407] = m => {
    const { L, f0, f1 } = m.params, yS = 0, xJ = 0, wb = 2.2;
    const ft = t => (f0 + (f1 - f0) * (0.5 - 0.5 * Math.cos(t))) * PI / 180;
    const E = t => elastica(L, ft(t));
    m.baseSpeed = 0.5;
    m.drawUnder(R => { R.rect(xJ - 5, yS - 60, 5, L + 70, 'iron', 1.1); R.hatchRect(xJ - 5, yS - 60, 5, L + 70, 1.4); R.text('jamb', xJ + 2, yS + L + 4, { size: 8.5, align: 'left' });
      R.rect(xJ, yS - 5, L * 1.05, 5, 'wood', 1.2); R.rect(xJ + 6, yS - 3.4, L * 1.05 - 10, 1.8, 'paper', 0.8); R.text('springing line', L * 1.05, yS + 2, { size: 8.5, align: 'right' }); });
    m.drawOver(R => { const t = m.phase(), e = E(t), q = e.tip;
      // the bar: its back (left) edge the elastica from the foot, drawn with a little depth
      const n = (i) => { const a = e.pts[Math.max(0, i - 1)], b = e.pts[Math.min(e.pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; };
      const out = e.pts.map(p => [xJ + p[0], yS + p[1]]), inn = e.pts.map((p, i) => { const v = n(i); return [xJ + p[0] + v[0] * wb, yS + p[1] + v[1] * wb]; });
      R.poly(out.concat(inn.reverse()), 'wood', 1.1);
      R.poly([[xJ, yS], [xJ + 5, yS], [xJ + wb, yS + 6]], 'iron', 1);                                       // the fulcrum-piece at the foot
      // the other side of the arch (the instrument turned over), dotted; the cord plumb to the slide; the pencil
      R.g.save(); R.g.setLineDash([R.lw(2), R.lw(2.5)]); R.polyline(e.pts.map(p => [xJ + 2 * q[0] - p[0], yS + p[1]]), 'faint', 0.9); R.g.restore();
      const xs = xJ + q[0] + wb * 0.5; R.line(xs, yS + q[1], xs, yS - 2.5, 0.9, 'accent'); R.rect(xs - 2.5, yS - 3.8, 5, 2.6, 'brass', 1); R.circle(xs, yS - 2.5, 0.6, 'steel', 0.6);
      R.circle(xJ + q[0], yS + q[1], 0.9, 'ink', 0.6); R.text('apex', xJ + q[0] + 3, yS + q[1] + 3, { size: 8.5, align: 'left' });
      R.text('tip ' + (ft(t) * 180 / PI).toFixed(0) + '° from upright', L * 1.05, yS + L + 4, { size: 8.5, align: 'right' }); });
    // ---- what must hold
    m.touch('the bar keeps its length (integrated arc = L)', mm => { const e = E(mm.phase()); let s = 0; for (let i = 1; i < e.pts.length; i++) s += Math.hypot(e.pts[i][0] - e.pts[i - 1][0], e.pts[i][1] - e.pts[i - 1][1]); return s - L; }, 0.02);
    m.touch('no bending at the top (the cord pulls through the tip): curvature there is nil', mm => E(mm.phase()).wTip * L, 0.02);
    m.touch('the tip turns to the angle the cord was drawn to', mm => E(mm.phase()).phTip - ft(mm.phase()), 1e-3);
    m.measure('Span of the arch (twice the bar’s reach)', () => (2 * E(m.phase()).tip[0]).toFixed(1) + ' mm, rise ' + E(m.phase()).tip[1].toFixed(1) + ' mm');
    m.setView(xJ - 8, yS - 8, xJ + L * 1.15, yS + L + 8);
    m.analysis = {
      input: { label: 'Tip’s angle from upright', unit: '°', fn: mm => ft(mm.phase()) * 180 / PI }, cycle: TAU,
      outputs: [{ label: 'Pencil (apex)', kind: 'path', unit: 'mm', x: mm => E(mm.phase()).tip[0], y: mm => E(mm.phase()).tip[1], origin: [0, 0], originLabel: 'x, y in mm from the foot of the bar' }],
      keys: ['travel'],
      notes: ['The more the cord is drawn in, the lower and wider the arch; at a tip angle of 90° the two sides meet level (a round-topped arch), below it they meet in a point.']
    };
  };
  S[407].params = [
    { key: 'L', label: 'Arch bar, length', min: 30, max: 60, step: 1, value: 46, unit: 'mm' },
    { key: 'f0', label: 'Least bend (tip from upright)', min: 10, max: 40, step: 1, value: 25, unit: '°' },
    { key: 'f1', label: 'Greatest bend', min: 45, max: 88, step: 1, value: 75, unit: '°' }
  ];
})();
