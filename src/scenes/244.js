/* No. 244: brake dynamometer (Prony brake). The blocks gripping the turning pulley A drag the lever D round; the weights in the scale B hold it level between the stops C, C. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  /* Brown's arrangement, in his side view: the pulley A on its shaft, a block of wood on top of it fast under the lever D, and below
     it a band of blocks whose two ends rise as screws through D, with nuts on top. The scale B hangs from the end of D; the stops
     C (below) and C (above) keep D nearly level. The weights pull D's end down (clockwise about the shaft), so the pulley turns
     anticlockwise, the friction dragging the lever up. The cycle: nuts slack, D lies on the lower stop; the nuts are screwed down
     until the friction lifts D clear of the stop and holds it level (the reading is taken: the friction's moment = W × L); then
     slackened again. D turns about the shaft's centre, as it must, the blocks being clamped round the pulley. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), Rp = P.Rp, yB = Rp + 3.2, th = 2.4, Lh = P.L, xs = P.xs, W = P.W, rpm = P.n, w = o.w ?? 0.8, T = o.period ?? 10, drop = o.drop ?? 0.035;
    const hang = 36, panW = 30;
    // height of D's underside (or top) at horizontal position x when D is turned by a about the shaft
    const lineAt = (y0, x, a) => { const u = (x + y0 * Math.sin(a)) / Math.cos(a); return u * Math.sin(a) + y0 * Math.cos(a); };
    const yC = lineAt(yB, xs, -drop), yC2 = lineAt(yB + th, xs, drop);   // the stops' faces: D rests on C when turned down by `drop`
    const grip = t => { const u = mod(t, T); return smooth((u - 1.5) / 2.5) * (1 - smooth((u - 8) / 1.2)); };   // how hard the nuts are screwed down (0..1)
    // D lies on the lower stop until the friction's moment reaches the weights' moment (grip = 0.8), then rises to level
    const lev = t => -drop * (1 - smooth((grip(t) - 0.8) / 0.2));
    const floating = t => grip(t) > 0.999 && mod(t, T) > 4.2 && mod(t, T) < 7.9;
    m.baseSpeed = 1;
    const pul = m.kin(0, 0, 0, 1); pul.label = 'pulley A';
    m.draw(pul, R => { R.pulley(Rp, 'iron', 5); R.circle(0, 0, 1.6, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(1.6, 20), 0.6); });
    m.script(pul, t => ({ x: 0, y: 0, a: w * t }));
    const lever = m.kin(0, 0, 0, 2); lever.label = 'lever D';
    const nBlk = 7, bth = 2, a0 = deg2(-8), a1 = deg2(-172);
    function deg2(d) { return d * PI / 180; }
    m.draw(lever, R => { const g = R.g;
      // the band of blocks under the pulley, and its two ends rising as screws through D
      const strap = K.arcPts(0, 0, Rp + bth + 0.4, 0, -PI, 40); R.polyline([[Rp + bth + 0.4, yB]].concat(strap, [[-Rp - bth - 0.4, yB]]), 'ink', 2.4); R.polyline([[Rp + bth + 0.4, yB]].concat(strap, [[-Rp - bth - 0.4, yB]]), 'steel', 1);
      for (let i = 0; i < nBlk; i++) { const a = a0 + (a1 - a0) * i / (nBlk - 1); g.save(); g.rotate(a); R.rect(Rp, -1.6, bth, 3.2, 'wood', 0.9); g.restore(); }
      for (const sx of [-1, 1]) { const x = sx * (Rp + bth + 0.4); R.rect(x - 0.5, yB - 2, 1, th + 4.2, 'steel', 0.9); R.rect(x - 1.4, yB + th, 2.8, 1.5, 'iron', 1); }
      // the top block, hollowed to the pulley, fast under D
      const top = [[-Rp - 0.2, yB]].concat(K.arcPts(0, 0, Rp, PI - 0.5, 0.5, 20), [[Rp + 0.2, yB]]); R.poly(top, 'wood', 1); R.hatchPoly(top, 1.2);
      R.rect(-Rp - 6, yB, Lh + Rp + 8, th, 'wood', 1.1);
      R.circle(Lh, yB - 0.9, 0.9, null, 1); });
    m.script(lever, t => ({ x: 0, y: 0, a: lev(t) }));
    const hook = t => rotP([Lh, yB - 1.8], lev(t));
    const pan = m.kin(Lh, yB - 1.8 - hang, 0, 3); pan.label = 'scale B';
    m.draw(pan, R => { R.line(0, hang, -panW / 2, 0, 0.8); R.line(0, hang, panW / 2, 0, 0.8); R.line(0, hang, 0, 0, 0.6);
      R.rect(-panW / 2 - 1, -1.2, panW + 2, 1.2, 'wood', 1); R.rect(-9, 0, 6, 3.6, 'iron', 1); R.rect(1, 0, 4, 2.6, 'iron', 1); R.poly([[7, 0], [11, 0], [10, 3.4], [8, 3.4]], 'iron', 1); R.circle(9, 4.1, 0.7, null, 0.8); });
    m.script(pan, t => { const h = hook(t); return { x: h[0], y: h[1] - hang, a: 0 }; });
    m.drawUnder(R => { R.rect(xs - 2.5, yC - 4, 5, 4, 'iron', 1); R.hatchRect(xs - 2.5, yC - 4, 5, 4, 1); R.rect(xs - 2.5, yC2, 5, 4, 'iron', 1); R.hatchRect(xs - 2.5, yC2, 5, 4, 1); });
    m.drawOver(R => { const t = m.phase(), u = mod(t, T);
      R.text('A', 0, Rp * 0.6, { size: 9 }); R.text('D', (xs + Rp) / 2, yB + th + 3.4, { size: 11 }); R.text('C', xs + 5, yC - 2, { size: 10 }); R.text('C', xs + 5, yC2 + 2, { size: 10 }); R.text('B', Lh - 9, hook(t)[1] - hang + 7, { size: 11 });
      R.arrowArc(0, 0, Rp - 1.6, -0.9, 0.2);
      R.text(floating(t) ? 'D floats level: friction moment = W × L' : grip(t) > 0.01 && u < 6 ? 'nuts screwed down: the friction drags D up' : grip(t) > 0.01 ? 'nuts slackened' : 'nuts slack: D lies on the lower stop', Lh / 2, yB - hang - 6, { size: 10 });
    });
    m.rel('the pulley turns steadily, anticlockwise', mm => mm.phase(), pul, w, 0.01);
    m.rel('D stands level while the reading is taken', mm => mm.phase(), lever, 0, 0.01, mm => floating(mm.phase()));
    m.touch('D never passes the stops', mm => { const a = lever.body.getAngle(); return Math.max(0, yC - lineAt(yB, xs, a)) + Math.max(0, lineAt(yB + th, xs, a) - yC2); }, 1e-6);
    m.touch('with the nuts slack, D rests on the lower stop', mm => grip(mm.phase()) < 0.01 ? lineAt(yB, xs, lever.body.getAngle()) - yC : 0, 1e-6);
    m.touch('the scale hangs plumb from the end of D', mm => { const h = hook(mm.phase()), p = pan.body.getPosition(); return Math.abs(p.x - h[0]) + Math.abs(h[1] - p.y - hang); }, 1e-6);
    const moment = W * 9.81 * Lh / 1000, power = moment * rpm * TAU / 60;
    m.measure('Useful effect, D level', () => power.toFixed(1) + ' W (W × 2πL × revolutions)');
    m.setView(...(o.view || [-14, yB - hang - 9, Math.max(86, Lh + panW / 2 + 4), Math.max(20, yB + th + 9)]));
    m.analysis = { cycle: T, input: { label: 'Time in the cycle', unit: 's', fn: mm => mod(mm.phase(), T) }, outputs: [{ label: 'Lever D', unit: '°', fn: () => lever.body.getAngle() * 180 / PI }],
      keys: ['travel', 'dwell'], extra: [{ label: 'Lever arm L (shaft to the scale)', unit: 'mm', reduce: 'value', fn: () => Lh }, { label: 'Friction’s moment, D level (W × L)', unit: 'N·m', reduce: 'value', fn: () => moment },
        { label: 'Work taken up per turn (W × 2πL)', unit: 'J', reduce: 'value', fn: () => moment * TAU }, { label: 'Useful effect, at ' + rpm + ' turns a minute', unit: 'W', reduce: 'value', fn: () => power }],
      notes: ['While D floats level the friction\u2019s moment equals W × L; the work absorbed per turn is W × 2πL.'] };
  };
  S[244] = fn();
  S[244].note = "The lever's lifting off the lower stop as the nuts are screwed down is shown as a smooth change; the balance of friction and weight is not computed.";
  S[244].params = [
    { key: 'Rp', label: 'Pulley A radius', min: 4, max: 10, step: 0.1, value: 6, unit: 'mm' },
    { key: 'L', label: 'Lever arm, shaft to the scale', min: 40, max: 90, step: 0.5, value: 67.5, unit: 'mm' },
    { key: 'xs', label: 'Stops, from the shaft', min: 20, max: 60, step: 0.5, value: 45, unit: 'mm' },
    { key: 'W', label: 'Weight in the scale', min: 1, max: 50, step: 1, value: 10, unit: 'kg' },
    { key: 'n', label: 'Speed of the shaft, turns a minute', min: 20, max: 600, step: 10, value: 120, unit: '' }
  ];
  S[244].feasible = p => p.xs > p.L - 4 ? 'The stops must stand between the pulley and the scale.' : p.xs < p.Rp + 10 ? 'The stops are too near the pulley.' : null;
})();
