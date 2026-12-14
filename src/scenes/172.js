/* No. 172: a point on the connecting-rod between a crank and a straight-guided end describes an egg-shaped curve. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;

  /* Brown gives no text for this figure. His drawing: a crank at the left (its shaft above, its pin below), a rod from the crank-pin to a pin at
     the right whose end is broken off (it goes on to whatever is driven), and a small pin on the rod near the crank with the egg-shaped curve
     it traces dashed round it. The rod's right end is level with the crank-shaft, as for a cross-head running in a level guide, which is how it
     is built here: a crank and connecting-rod. Every point of the rod goes round a closed curve; one near the crank-pin goes round an oval
     that is fuller on the side towards the crank (the rod's slant adds to the crank's motion there): Brown's egg. Exact, closed form.
     Parameters: r crank, L rod, d the traced point's distance from the crank-pin. */
  const eggPath = (o = {}) => m => {
    const r = o.r ?? 24, L = o.L ?? 110, d = o.d ?? 38;
    m.baseSpeed = o.speed ?? 0.9;
    const B = ph => [r * Math.cos(-PI / 2 - ph), r * Math.sin(-PI / 2 - ph)]; // the crank turns clockwise, its pin below the shaft at the start
    const X = ph => { const b = B(ph); return b[0] + Math.sqrt(L * L - b[1] * b[1]); };
    const pt = ph => { const b = B(ph), x = X(ph); return [b[0] + (x - b[0]) * d / L, b[1] * (1 - d / L)]; };
    const crank = m.kin(0, 0, 0, 2); crank.label = 'crank';
    m.draw(crank, R => { R.link(r, 9, 'paper', [], null, []); R.circle(0, 0, 5.4, 'paper', 1.2); R.circle(0, 0, 3, 'paper', 1); R.circle(r, 0, 5.4, 'paper', 1.2); R.circle(r, 0, 3, 'paper', 1); });
    m.script(crank, ph => ({ x: 0, y: 0, a: -PI / 2 - ph }));
    m.addPin(crank, m.ground, 0, 0);
    const rod = m.kin(0, 0, 0, 3); rod.label = 'connecting-rod';
    m.draw(rod, R => { R.link(L, 4.6, 'paper', [], null, []); R.circle(0, 0, 4.6, 'paper', 1.2); R.circle(0, 0, 2.6, 'paper', 1); R.circle(d, 0, 2, 'paper', 1); R.circle(d, 0, 0.9, 'ink', 0.5); R.circle(L, 0, 4.6, 'paper', 1.2); R.circle(L, 0, 2.6, 'paper', 1); });
    m.script(rod, ph => { const b = B(ph), x = X(ph); return { x: b[0], y: b[1], a: Math.atan2(-b[1], x - b[0]) }; });
    m.trail(rod, d, 0, { max: 1200 });
    const head = m.kin(0, 0, 0, 2); head.label = 'cross-head';
    m.draw(head, R => { R.rect(-6, -4.6, 12, 9.2, 'brass', 1.1); R.rect(6, -1.6, 24, 3.2, 'steel', 1); });
    m.script(head, ph => ({ x: X(ph), y: 0, a: 0 }));
    m.drawUnder(R => { // the egg, dashed, as Brown draws it; the cross-head's guide
      const pts = []; for (let i = 0; i <= 120; i++) pts.push(pt(i / 120 * TAU)); const g = R.g; g.save(); g.setLineDash([R.lw(3), R.lw(3)]); R.polyline(pts, 'ink', 0.9); g.restore();
      R.guide(L - r - 8, 5.4, L + r + 34, 5.4, -1); R.guide(L - r - 8, -5.4, L + r + 34, -5.4, 1); });
    // checks, from the parts' own poses
    const at = (part, l) => { const q = part.body.getPosition(), a = part.body.getAngle(); return [q.x + l * Math.cos(a), q.y + l * Math.sin(a)]; };
    m.touch('the rod joins the crank-pin to the cross-head, which stays on its level guide', () => { const c = at(crank, r), r0 = at(rod, 0), r1 = at(rod, L), h = head.body.getPosition(); return Math.max(Math.hypot(c[0] - r0[0], c[1] - r0[1]), Math.hypot(r1[0] - h.x, r1[1] - h.y), Math.abs(h.y)); }, 1e-3);
    m.touch('the marked point runs round the egg', mm => { const q = at(rod, d), p = pt(mm.phase()); return Math.hypot(q[0] - p[0], q[1] - p[1]); }, 1e-3);
    m.rel('the cross-head makes one double stroke per turn of the crank', mm => mm.phase(), crank, -1, 0.01);
    let w0 = Infinity, w1 = -Infinity, h0 = Infinity, h1 = -Infinity; for (let i = 0; i < 360; i++) { const p = pt(i / 360 * TAU); w0 = Math.min(w0, p[0]); w1 = Math.max(w1, p[0]); h0 = Math.min(h0, p[1]); h1 = Math.max(h1, p[1]); }
    m.measure('Egg', () => (w1 - w0).toFixed(1) + ' wide, ' + (h1 - h0).toFixed(1) + ' high');
    m.analysis = { input: { label: 'Crank', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [
      { label: 'Marked point', kind: 'path', unit: 'mm', x: mm => pt(mm.phase())[0], y: mm => pt(mm.phase())[1], origin: [0, 0], originLabel: 'x, y in mm from the crank shaft' },
      { force: false /* no force block: a traced point's coordinate: a path, not a load */, label: 'Marked point, height', unit: 'mm', fn: mm => pt(mm.phase())[1] }, { force: false /* no force block: a traced point's coordinate: a path, not a load */, label: 'Marked point, along', unit: 'mm', fn: mm => pt(mm.phase())[0] },
      { label: 'Cross-head', unit: 'mm', fn: mm => X(mm.phase()) }], keys: ['travel', 'quickReturn', 'ratio', 'accel'] };
    m.setView(-r - 10, -r - 12, L + r + 34, r + 14);
  };
  S[172] = m => eggPath(m.params)(m);
  S[172].params = [
    { key: 'r', label: 'Crank radius', min: 10, max: 40, step: 1, value: 24, unit: 'mm' },
    { key: 'L', label: 'Connecting-rod', min: 50, max: 160, step: 2, value: 110, unit: 'mm' },
    { key: 'd', label: 'Marked point from the crank-pin', min: 0, max: 100, step: 1, value: 38, unit: 'mm' }
  ];
  S[172].feasible = p => p.r >= p.L - 2 ? 'The crank is as long as the rod: it can’t go round.' : p.d > p.L ? 'The marked point must be on the rod.' : null;
})();
