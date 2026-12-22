/* No. 168: a pitman guided by a second crank of fixed radius drives the main shaft's slotted crank; its end pin runs round an ellipse, sliding in the slot. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;

  /* Brown's view: the main shaft at the left with its slotted crank, the intermediate shaft in the middle with an ordinary crank, the pitman
     running from the pin in the slot, through the intermediate crank's pin, to the moving power at the right. Here the moving power is a piston
     rod working in a level guide (Brown draws only its end). The intermediate crank turns uniformly (taken as the phase) and fixes the
     pitman with the cross-head; the pitman's far end then runs round the dashed oval, and the main crank, whose slot it slides in, is turned by
     it, with its effective radius (the pin's distance from the shaft) changing as it goes: longest near the top and bottom, where Brown says
     the leverage is most useful. Exact, closed form. Parameters: C2 and r2 the intermediate crank, d1/d2 pitman lengths, yR the guide. */
  const ellipticCrank = (o = {}) => m => {
    const C2 = o.C2 ?? [56, 2], r2 = o.r2 ?? 12.5, d1 = o.d1 ?? 51, d2 = o.d2 ?? 44, yR = o.yR ?? 4, a0 = o.a0 ?? 1.2;
    m.baseSpeed = o.speed ?? 0.8;
    const Pm = ph => [C2[0] + r2 * Math.cos(a0 + ph), C2[1] + r2 * Math.sin(a0 + ph)];
    const Pr = ph => { const p = Pm(ph); return [p[0] + Math.sqrt(d2 * d2 - (yR - p[1]) ** 2), yR]; };
    const Pl = ph => { const p = Pm(ph), q = Pr(ph); return [p[0] + (p[0] - q[0]) * d1 / d2, p[1] + (p[1] - q[1]) * d1 / d2]; };
    // the main shaft at the middle of the pin's path
    let sx = 0, sy = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; const N = 720, path = [];
    for (let i = 0; i < N; i++) { const q = Pl(i / N * TAU); path.push(q); sx += q[0]; sy += q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const C1 = o.C1 ?? [(x0 + x1) / 2, (y0 + y1) / 2];
    let rMin = Infinity, rMax = 0; for (const q of path) { const d = Math.hypot(q[0] - C1[0], q[1] - C1[1]); rMin = Math.min(rMin, d); rMax = Math.max(rMax, d); }
    const th1 = ph => { const q = Pl(ph); return Math.atan2(q[1] - C1[1], q[0] - C1[0]); };
    const xr0 = Math.min(...path.map((_, i) => Pr(i / N * TAU)[0])), xr1 = Math.max(...path.map((_, i) => Pr(i / N * TAU)[0]));

    m.drawUnder(R => { const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.polyline(path.concat([path[0]]), 'ink', 0.8); g.beginPath(); g.arc(C2[0], C2[1], r2, 0, TAU); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.8); g.stroke();
      g.beginPath(); g.arc(C1[0], C1[1], rMin, 0, TAU); g.stroke(); g.restore();
      R.guide(xr0 - 4, yR + 3.4, xr1 + 34, yR + 3.4, -1); R.guide(xr0 - 4, yR - 3.4, xr1 + 34, yR - 3.4, 1); });
    const main = m.kin(C1[0], C1[1], 0, 1); main.label = 'slotted crank';
    m.draw(main, R => { const g = R.g, L = rMax + 4; g.beginPath(); g.arc(0, 0, 6, PI / 2, 3 * PI / 2); g.lineTo(L, -4.2); g.arc(L, 0, 4.2, -PI / 2, PI / 2); g.closePath(); R.fillStroke('iron', 1.2);
      g.beginPath(); g.moveTo(rMin - 1.8, 2); g.lineTo(rMax + 1.8, 2); g.lineTo(rMax + 1.8, -2); g.lineTo(rMin - 1.8, -2); g.closePath(); R.fillStroke('paper', 1); R.circle(0, 0, 3.4, 'steel', 1); R.circle(0, 0, 1.2, 'paper', 1); });
    m.script(main, ph => ({ x: C1[0], y: C1[1], a: th1(ph) }));
    const crank2 = m.kin(C2[0], C2[1], 0, 1); crank2.label = 'intermediate crank';
    m.draw(crank2, R => { R.arm(r2, 4.4, 'iron'); });
    m.script(crank2, ph => ({ x: C2[0], y: C2[1], a: a0 + ph }));
    m.addPin(main, m.ground, C1[0], C1[1]); m.addPin(crank2, m.ground, C2[0], C2[1]);
    const pit = m.kin(0, 0, 0, 3); pit.label = 'pitman';
    m.draw(pit, R => { const g = R.g, L = d1 + d2; g.beginPath(); g.moveTo(0, 2.4); g.lineTo(d1, 3.6); g.lineTo(L, 2.4); g.arc(L, 0, 2.4, PI / 2, -PI / 2, true); g.lineTo(d1, -3.6); g.lineTo(0, -2.4); g.arc(0, 0, 2.4, -PI / 2, PI / 2, true); g.closePath(); R.fillStroke('paper', 1.2);
      R.circle(0, 0, 1.6, 'steel', 1); R.circle(d1, 0, 1.6, 'steel', 1); R.circle(L, 0, 1.6, 'steel', 1); });
    m.script(pit, ph => { const l = Pl(ph), r = Pr(ph); return { x: l[0], y: l[1], a: Math.atan2(r[1] - l[1], r[0] - l[0]) }; });
    const head = m.kin(0, yR, 0, 2); head.label = 'cross-head';
    m.draw(head, R => { R.rect(-3, -3, 6, 6, 'brass', 1.1); R.rect(3, -1.4, 30, 2.8, 'steel', 1); });
    m.script(head, ph => ({ x: Pr(ph)[0], y: yR, a: 0 }));
    // checks, from the parts' own poses
    const at = (part, l) => { const q = part.body.getPosition(), a = part.body.getAngle(); return [q.x + l * Math.cos(a), q.y + l * Math.sin(a)]; };
    m.touch('the pitman’s end pin lies in the slot of the main crank', () => { const p = at(pit, 0), a = main.body.getAngle(), dx = p[0] - C1[0], dy = p[1] - C1[1], along = dx * Math.cos(a) + dy * Math.sin(a), off = -dx * Math.sin(a) + dy * Math.cos(a);
      return Math.max(Math.abs(off), rMin - along - 1e-9, along - rMax - 1e-9, 0); }, 1e-3);
    m.touch('the pitman is pinned to the intermediate crank and to the cross-head', () => { const c = at(crank2, r2), p = at(pit, d1), q = at(pit, d1 + d2), h = head.body.getPosition(); return Math.max(Math.hypot(c[0] - p[0], c[1] - p[1]), Math.hypot(q[0] - h.x, q[1] - h.y)); }, 1e-3);
    m.touch('the main crank always turns the same way, once per turn of the other', mm => { const ph = mm.phase(); let d = th1(ph + 0.01) - th1(ph); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.max(0, -d); }, 1e-9);
    m.measure('Main crank’s effective radius', () => { const q = Pl(m.phase()); return Math.hypot(q[0] - C1[0], q[1] - C1[1]).toFixed(1) + ' (from ' + rMin.toFixed(1) + ' to ' + rMax.toFixed(1) + ' mm)'; });
    m.analysis = {
      // against the main crank, which the engine drives (the intermediate crank only guides the pitman)
      input: { label: 'Main crank, from the opening position', unit: '°', fn: mm => th1(mm.phase()) * 180 / PI }, outputs: [
      { label: 'Pitman’s pin', kind: 'path', unit: 'mm', x: mm => Pl(mm.phase())[0], y: mm => Pl(mm.phase())[1], origin: C1, originLabel: 'x, y in mm from the main shaft' },
      { label: 'Cross-head', unit: 'mm', fn: mm => Pr(mm.phase())[0] - (xr0 + xr1) / 2, reverse: true, effort: { value: 1000, label: 'Thrust on the cross-head' } },
      { label: 'Intermediate crank', force: false /* it only guides the pitman: no work passes through it */, unit: '°', fn: mm => mm.phase() * 180 / PI },
      { label: 'Pin from the main shaft', force: false /* a length, not a load */, unit: 'mm', fn: mm => { const q = Pl(mm.phase()); return Math.hypot(q[0] - C1[0], q[1] - C1[1]); } }], keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      notes: ['The engine’s cross-head drives the main crank through the pitman, on both strokes; the intermediate crank only guides the pitman. The force block for the cross-head takes the thrust on it and gives the torque on the main crank.',
        'Angles of the main crank are counted from where it stands in the opening picture, ' + mod(th1(0) * 180 / PI, 360).toFixed(0) + '° round from pointing to the right.'] };
    m.setView(C1[0] - rMax - 10, Math.min(y0, C1[1] - rMax) - 8, xr1 + 36, Math.max(y1, C1[1] + rMax) + 8);
  };
  S[168] = m => ellipticCrank(m.params)(m);
  S[168].params = [
    { key: 'r2', label: 'Intermediate crank radius', min: 8, max: 18, step: 0.5, value: 12.5, unit: 'mm' },
    { key: 'd1', label: 'Pitman, end pin to intermediate pin', min: 36, max: 64, step: 1, value: 51, unit: 'mm' },
    { key: 'd2', label: 'Pitman, intermediate pin to cross-head', min: 34, max: 56, step: 1, value: 44, unit: 'mm' }
  ];
  S[168].feasible = p => p.d2 < p.r2 + 4 ? 'The pitman is too short to reach the cross-head’s guide.' : null;
})();
