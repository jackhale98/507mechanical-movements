/* No. 169: No. 168 with a link from the pitman's end to an ordinary main crank in place of the slot. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;

  /* Brown's view (the mirror of No. 168): the moving power at the left, the intermediate crank in the middle, the main shaft at the right with
     an ordinary crank, and a short link from the pitman's end (which runs round the dashed oval) to the main crank's pin. The link does the
     slot's work: the pitman's end may come nearer to the shaft or go further from it while still turning the crank. The moving power is
     again a piston rod in a level guide. The intermediate crank turns uniformly (the phase); everything else is closed form: the main crank's
     pin is where the circle of the crank meets the circle of the link round the pitman's end. Parameters as No. 168, plus r1 and Lk. */
  const linkedEllipticCrank = (o = {}) => m => {
    const C2 = o.C2 ?? [0, 0], r2 = o.r2 ?? 12, d1 = o.d1 ?? 46, d2 = o.d2 ?? 50, yR = o.yR ?? -5, a0 = o.a0 ?? 1.8, r1 = o.r1 ?? 20, Lk = o.Lk ?? 18;
    m.baseSpeed = o.speed ?? 0.8;
    const Pm = ph => [C2[0] + r2 * Math.cos(a0 + ph), C2[1] + r2 * Math.sin(a0 + ph)];
    const Pr = ph => { const p = Pm(ph); return [p[0] - Math.sqrt(d2 * d2 - (yR - p[1]) ** 2), yR]; }; // the cross-head, to the left
    const Pl = ph => { const p = Pm(ph), q = Pr(ph); return [p[0] + (p[0] - q[0]) * d1 / d2, p[1] + (p[1] - q[1]) * d1 / d2]; };
    // the main shaft at the middle of the pin's path
    let sx = 0, sy = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; const N = 720, path = [];
    for (let i = 0; i < N; i++) { const q = Pl(i / N * TAU); path.push(q); sx += q[0]; sy += q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const C1 = o.C1 ?? [(x0 + x1) / 2, (y0 + y1) / 2];
    let rMin = Infinity, rMax = 0; for (const q of path) { const d = Math.hypot(q[0] - C1[0], q[1] - C1[1]); rMin = Math.min(rMin, d); rMax = Math.max(rMax, d); }
    const B = ph => K.cc(C1, r1, Pl(ph), Lk, 1); // the main crank's pin
    const th1 = ph => { const b = B(ph); return Math.atan2(b[1] - C1[1], b[0] - C1[0]); };
    if (Math.abs(r1 - Lk) > rMin || r1 + Lk < rMax) console.warn('169: the link cannot reach');
    const xr0 = Math.min(...path.map((_, i) => Pr(i / N * TAU)[0])), xr1 = Math.max(...path.map((_, i) => Pr(i / N * TAU)[0])); // cross-head travel

    m.drawUnder(R => { const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.polyline(path.concat([path[0]]), 'ink', 0.8); g.beginPath(); g.arc(C2[0], C2[1], r2, 0, TAU); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.8); g.stroke();
      g.beginPath(); g.arc(C1[0], C1[1], r1, 0, TAU); g.stroke(); g.restore();
      R.guide(xr0 - 34, yR + 3.4, xr1 + 4, yR + 3.4, -1); R.guide(xr0 - 34, yR - 3.4, xr1 + 4, yR - 3.4, 1); });
    const main = m.kin(C1[0], C1[1], 0, 1); main.label = 'main crank';
    m.draw(main, R => { R.arm(r1, 5.4, 'iron'); R.circle(0, 0, 4.4, 'iron', 1.2); R.circle(0, 0, 2.6, 'steel', 1); R.circle(r1, 0, 1.6, 'steel', 1); });
    const link = m.kin(0, 0, 0, 4); link.label = 'link';
    m.draw(link, R => R.link(Lk, 3.4, 'steel', [0, Lk], null, []));
    m.script(link, ph => { const b = B(ph), p = Pl(ph); return { x: b[0], y: b[1], a: Math.atan2(p[1] - b[1], p[0] - b[0]) }; });
    m.script(main, ph => ({ x: C1[0], y: C1[1], a: th1(ph) }));
    const crank2 = m.kin(C2[0], C2[1], 0, 1); crank2.label = 'intermediate crank';
    m.draw(crank2, R => { R.arm(r2, 4.4, 'iron'); });
    m.script(crank2, ph => ({ x: C2[0], y: C2[1], a: a0 + ph }));
    m.addPin(main, m.ground, C1[0], C1[1]); m.addPin(crank2, m.ground, C2[0], C2[1]);
    const pit = m.kin(0, 0, 0, 3); pit.label = 'pitman';
    m.draw(pit, R => { const g = R.g, L = d1 + d2; g.beginPath(); g.moveTo(0, 2.4); g.lineTo(d1, 3.6); g.lineTo(L, 2.4); g.arc(L, 0, 2.4, PI / 2, -PI / 2, true); g.lineTo(d1, -3.6); g.lineTo(0, -2.4); g.arc(0, 0, 2.4, -PI / 2, PI / 2, true); g.closePath(); R.fillStroke('paper', 1.2);
      R.circle(0, 0, 1.6, 'steel', 1); R.circle(d1, 0, 1.6, 'steel', 1); R.circle(L, 0, 1.6, 'steel', 1); });
    m.script(pit, ph => { const l = Pl(ph), r = Pr(ph); return { x: l[0], y: l[1], a: Math.atan2(r[1] - l[1], r[0] - l[0]) }; }); // drawn from its end at the link
    const head = m.kin(0, yR, 0, 2); head.label = 'cross-head';
    m.draw(head, R => { R.rect(-3, -3, 6, 6, 'brass', 1.1); R.rect(-33, -1.4, 30, 2.8, 'steel', 1); });
    m.script(head, ph => ({ x: Pr(ph)[0], y: yR, a: 0 }));
    // checks, from the parts' own poses
    const at = (part, l) => { const q = part.body.getPosition(), a = part.body.getAngle(); return [q.x + l * Math.cos(a), q.y + l * Math.sin(a)]; };
    m.touch('the link joins the pitman’s end to the main crank’s pin', () => { const p = at(pit, 0), b = at(main, r1), l0 = at(link, 0), l1 = at(link, Lk); return Math.max(Math.hypot(b[0] - l0[0], b[1] - l0[1]), Math.hypot(p[0] - l1[0], p[1] - l1[1])); }, 1e-3);
    m.touch('the pitman is pinned to the intermediate crank and to the cross-head', () => { const c = at(crank2, r2), p = at(pit, d1), q = at(pit, d1 + d2), h = head.body.getPosition(); return Math.max(Math.hypot(c[0] - p[0], c[1] - p[1]), Math.hypot(q[0] - h.x, q[1] - h.y)); }, 1e-3);
    m.touch('the main crank always turns the same way, once per turn of the other', mm => { const ph = mm.phase(); let d = th1(ph + 0.01) - th1(ph); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.max(0, -d); }, 1e-9);
    m.measure('Pitman end’s distance from the main shaft', () => { const q = Pl(m.phase()); return Math.hypot(q[0] - C1[0], q[1] - C1[1]).toFixed(1) + ' (from ' + rMin.toFixed(1) + ' to ' + rMax.toFixed(1) + ' mm)'; });
    m.analysis = {
      // against the main crank, which the engine drives (the intermediate crank only guides the pitman)
      input: { label: 'Main crank, from the opening position', unit: '°', fn: mm => th1(mm.phase()) * 180 / PI }, outputs: [
      { label: 'Pitman’s end', kind: 'path', unit: 'mm', x: mm => Pl(mm.phase())[0], y: mm => Pl(mm.phase())[1], origin: C1, originLabel: 'x, y in mm from the main shaft' },
      { label: 'Cross-head', unit: 'mm', fn: mm => Pr(mm.phase())[0] - (xr0 + xr1) / 2, reverse: true, effort: { value: 1000, label: 'Thrust on the cross-head' } },
      { label: 'Intermediate crank', force: false /* it only guides the pitman: no work passes through it */, unit: '°', fn: mm => mm.phase() * 180 / PI },
      { label: 'Pitman’s end from the main shaft', force: false /* a length, not a load */, unit: 'mm', fn: mm => { const q = Pl(mm.phase()); return Math.hypot(q[0] - C1[0], q[1] - C1[1]); } }], keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      notes: ['The engine’s cross-head drives the main crank through the pitman, on both strokes; the intermediate crank only guides the pitman. The force block for the cross-head takes the thrust on it and gives the torque on the main crank.',
        'Angles of the main crank are counted from where it stands in the opening picture, ' + mod(th1(0) * 180 / PI, 360).toFixed(0) + '° round from pointing to the right.'] };
    m.setView(xr0 - 36, Math.min(y0, C1[1] - r1) - 8, C1[0] + Math.max(r1, x1 - C1[0]) + 10, Math.max(y1, C1[1] + r1) + 8);
  };
  S[169] = m => linkedEllipticCrank(m.params)(m);
  S[169].params = [
    { key: 'r2', label: 'Intermediate crank radius', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'r1', label: 'Main crank radius', min: 12, max: 28, step: 1, value: 20, unit: 'mm' },
    { key: 'Lk', label: 'Link', min: 10, max: 28, step: 1, value: 18, unit: 'mm' }
  ];
})();
