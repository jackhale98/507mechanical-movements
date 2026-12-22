/* No. 490: ordinary ship's steering gear (plan): the wheel's barrel winds one tiller rope on as it lets the other off; the ropes lead round guide-pulleys to the tiller. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure, a plan: the wheel (edge-on) on the left, its shaft with the barrel in bearings, two guide-pulleys above and below,
     and the tiller on the rudder-head at the right, pointing back towards them, the two ropes made fast to it. One rope leaves the top of
     the barrel and one the bottom (so in plan they come off its middle line, the lower one from under it): turning the wheel winds one
     on and lets the other off by the same amount, rb per radian. With the ropes made fast at the end of a straight tiller the side let
     off would need more rope than the barrel gives (here about 4 % at 30° of helm), so the ropes are led instead onto a sweep on the
     tiller, an arc struck from the rudder-head, the guide-pulleys standing over its edge; the upper rope comes down onto the sweep
     and is made fast below the tiller, the lower one comes up and is made fast above it (in two grooves); each wraps onto or off it, so take-up and let-off are exactly equal and the tiller
     turns rb/rs radians per radian of the wheel. The wheel is put over to one side and back to the other. */
  S[490] = m => {
    const { rb, rs, h } = m.params, xw = -44, xc = -14, rg = 3.2, Sx = 40, Lr = 20, Rw = 20, xg = Sx - rs - rg;
    const bmax = 32 * PI / 180, A = bmax * rs / rb;
    const psi = t => A * Math.sin(t), dpsi = t => Math.cos(t), beta = t => psi(t) * rb / rs;          // wheel; tiller (end towards +y for beta > 0)
    const B1 = [xc, 0], G1 = [xg, h], G2 = [xg, -h], Sc = [Sx, 0];
    const lead1 = K.loopPath([{ c: B1, r: 0 }, { c: G1, r: rg, s: -1 }, { c: Sc, r: rs, s: 1 }], false), lead2 = K.loopPath([{ c: B1, r: 0 }, { c: G2, r: rg, s: 1 }, { c: Sc, r: rs, s: -1 }], false);
    const T1 = lead1.pts[lead1.pts.length - 1], T2 = lead2.pts[lead2.pts.length - 1], g1 = K.mod(Math.atan2(T1[1], T1[0] - Sx), TAU), g2 = K.mod(Math.atan2(T2[1], T2[0] - Sx), TAU), cf = bmax + 0.14;
    const fast1 = t => PI - beta(t) + cf, fast2 = t => PI - beta(t) - cf;                                                                     // where both ropes are made fast on the sweep
    const L1 = t => lead1.len + rs * (fast1(t) - g1), L2 = t => lead2.len + rs * (g2 - fast2(t));
    m.baseSpeed = 0.55;
    const tiller = m.kin(Sx, 0, PI, 3); tiller.label = 'tiller with its sweep';
    const span = cf + 0.2;
    m.draw(tiller, R => { R.rect(0, -1.6, rs - 1, 3.2, 'wood', 1.1); const g = R.g; g.beginPath(); g.arc(0, 0, rs, -span, span); g.arc(0, 0, rs - 2.2, span, -span, true); g.closePath(); R.fillStroke('wood', 1.1);
      for (const a of [-span * 0.8, span * 0.8]) R.line(3, 0, (rs - 2) * Math.cos(a), (rs - 2) * Math.sin(a), 1.4);
      g.save(); g.rotate(PI); R.rect(0, -1.2, Lr, 2.4, 'iron', 1.1); g.restore(); R.rect(-2.5, -2.5, 5, 5, 'iron', 1.2); R.rect(-1.2, -1.2, 2.4, 2.4, 'steel', 1); });
    m.script(tiller, t => ({ x: Sx, y: 0, a: PI - beta(t) }));
    const wheel = m.kin(xw, 0, 0, 2); wheel.label = 'wheel and barrel';
    m.script(wheel, t => ({ x: xw, y: 0, a: psi(t) }));
    m.drawUnder(R => { const t = m.phase(), a = psi(t), g = R.g;
      // rope 2 first: it comes from under the barrel
      R.rope(lead2.pts.concat(K.arcPts(Sx, 0, rs + 0.4, g2, fast2(t), 16)), 1.2);
      for (const G of [G1, G2]) { R.line(G[0], G[1], G[0] + (G[1] > 0 ? 7 : 7), G[1] + (G[1] > 0 ? 5 : -5), 2.2); R.mount(G[0] + 7, G[1] + (G[1] > 0 ? 5 : -5), G[1] > 0 ? 'up' : 'down'); }
      // shaft, bearings, barrel with its turns
      R.rect(xw, -1.2, xc + 12 - xw, 2.4, 'steel', 1); for (const x of [xw + 10, xc + 10]) { R.rect(x - 2, -3.4, 4, 6.8, 'iron', 1); }
      R.rect(xc - 7, -rb, 14, 2 * rb, 'wood', 1.1);
      g.save(); R.path([[xc - 7, -rb], [xc + 7, -rb], [xc + 7, rb], [xc - 7, rb]]); g.clip(); for (let k = 0; k < 12; k++) { const ang = k * TAU / 12 - a; if (Math.cos(ang) > 0) R.line(xc - 7, rb * Math.sin(ang), xc + 7, rb * Math.sin(ang), 0.5); }
      for (let k = -5; k <= 5; k++) R.line(xc + k * 1.2 - 0.4, -rb, xc + k * 1.2 + 0.4, rb, 0.9, 'band'); g.restore();
      // the wheel, edge-on: its rim, spokes' ends and handles
      R.rect(xw - 1.6, -Rw, 3.2, 2 * Rw, 'wood', 1.1);
      for (let k = 0; k < 8; k++) { const b = a + k * TAU / 8, y0 = Rw * Math.sin(b), y1 = (Rw + 5) * Math.sin(b); if (Math.cos(b) > 0) { R.rect(xw - 0.7, Math.min(y0, y1), 1.4, Math.abs(y1 - y0) + 0.01, 'wood', 0.8); R.circle(xw, y1, 1.3, 'wood', 0.9); } }
      R.text('rudder', Sx + 14, -17, { size: 8.5 }); R.text('wheel', xw, -Rw - 8, { size: 9 });
    });
    m.drawOver(R => { const t = m.phase();
      R.rope(lead1.pts.concat(K.arcPts(Sx, 0, rs + 0.4, g1, fast1(t), 16)), 1.2);
      for (const [G, sg] of [[G1, -1], [G2, 1]]) { R.g.save(); R.g.translate(G[0], G[1]); R.g.rotate(sg * (L1(t) - L1(0)) / rg); R.pulley(rg, 'iron', 0); R.g.restore(); }
      for (const ang of [fast1(t), fast2(t)]) R.circle(Sx + rs * Math.cos(ang), rs * Math.sin(ang), 0.8, 'iron', 0.8);
      const b = beta(t); R.text(Math.abs(b) < 0.03 ? 'helm amidships' : 'tiller ' + (b * 180 / PI).toFixed(0) + '°', xc + 8, -h - 10, { size: 9 }); });
    // ---- what must hold
    m.touch('the rope wound on the barrel is exactly what the upper rope’s lead loses', mm => L1(mm.phase()) + rb * psi(mm.phase()) - L1(0), 1e-9);
    m.touch('the rope let off the barrel is exactly what the lower rope’s lead takes (no slack, no stretch)', mm => L2(mm.phase()) - rb * psi(mm.phase()) - L2(0), 1e-9);
    m.rel('the tiller turns rb/rs radians per radian of the wheel', wheel, tiller, -rb / rs, 1e-6, mm => dpsi(mm.phase()) > 0.05);
    m.touch('both ropes stay wrapped on the sweep, within its arc, and lead off it at its edge', mm => { const t = mm.phase(), b = PI - beta(t); return Math.max(0, g1 - fast1(t) + 0.02, fast2(t) - g2 + 0.02, fast1(t) - (b + span), (b - span) - fast2(t)) + Math.abs(g1 - PI) + Math.abs(g2 - PI); }, 1e-6);
    m.measure('Wheel turns, hard over to hard over', () => (2 * A / TAU).toFixed(2));
    m.setView(xw - 8, -h - 14, Sx + Lr + 6, h + 12);
    m.analysis = {
      input: { label: 'Wheel', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI, effort: { value: 200 * Rw / 1000, label: 'Hand on the wheel’s rim, 200 N at ' + Rw + ' mm' } }, eff: 0.95,
      outputs: [{ label: 'Tiller (rudder)', unit: '°', fn: mm => beta(mm.phase()) * 180 / PI }],
      keys: ['ratio'],
      notes: ['Friction: about 95% for the guide-pulley each rope runs round; the rudder-head’s own friction is not counted.', 'With the sweep the tiller turns in exact proportion to the wheel, rb/rs: a larger sweep or a smaller barrel gives more purchase and more turns of the wheel from hard over to hard over.', 'Ropes made fast to the end of a plain straight tiller, as Brown draws it, slacken on one side and would have to stretch on the other as the helm goes over; in practice such ropes were set up a little slack or with springs.']
    };
  };
  S[490].params = [
    { key: 'rb', label: 'Barrel radius', min: 2.5, max: 6, step: 0.25, value: 4, unit: 'mm' },
    { key: 'rs', label: 'Sweep radius (from the rudder-head)', min: 10, max: 18, step: 0.5, value: 14, unit: 'mm' },
    { key: 'h', label: 'Guide-pulleys either side of the shaft', min: 18, max: 30, step: 1, value: 24, unit: 'mm' }
  ];
  S[490].note = 'Brown has the ropes made fast to the end of a straight tiller, which cannot work with a plain barrel: the rope let off falls short of what the other side needs. The ropes here lead onto a sweep on the tiller, struck from the rudder-head, which makes the take-up and let-off equal.';
})();
