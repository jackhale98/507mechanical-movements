/* No. 496: drawing and twisting in spinning: the front rolls, turning faster than the back ones, draw the roving out; the throstle's flyer, whirling round the bobbin, twists the yarn and winds it on. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the back pair of drawing-rolls A, the front pair B, the roving passing between them, then down through a guide-eye
     to the flyer on the spindle, which carries the yarn round the bobbin. The front rolls' surfaces go D times as fast as the back's,
     so the roving is drawn out to 1/D of its thickness (the draught). The flyer turns n times a second, so each length of yarn it takes
     receives n/v turns of twist (v the front rolls' delivery); the bobbin, dragged round by the yarn, lags the flyer just enough to wind
     on what is delivered: (n_flyer − n_bobbin)·pi·d = v. The twist's helix, carried down at v and turning at n, stands still in space;
     the dots on the yarn show its travel. The bobbin rises and falls on its rail to lay the yarn along it. */
  S[496] = m => {
    const { D, tw, rr } = m.params, vA = 1.1, vB = vA * D, nf = tw * vB, wF = TAU * nf, rw = 3.4, wB = wF - vB / rw;
    const xA = -34, xB = -16, yN = 22, xs = 10, yTop = 4, yLeg = -20, Rf = 5.5, lift = 4;
    const thA = t => vA * t / rr, thB = t => vB * t / rr, phF = t => wF * t, phB = t => wB * t, yBob = t => -12 + lift * Math.sin(0.5 * t);
    m.baseSpeed = 1;
    const rolls = [];
    for (const [x, th, nm] of [[xA, thA, 'A'], [xB, thB, 'B']]) for (const sg of [1, -1]) { const p = m.kin(x, yN + sg * rr, 0, 2); p.label = 'roll ' + nm + (sg > 0 ? ' (top)' : ' (bottom)');
      m.draw(p, R => { R.circle(0, 0, rr, sg > 0 ? 'wood' : 'steel', 1.1); R.hatchRect(-rr * 0.7, -rr * 0.7, rr * 1.4, rr * 1.4, 1.2); R.circle(0, 0, rr * 0.3, 'iron', 0.9); R.line(rr * 0.3, 0, rr, 0, 1.4); });
      m.script(p, t => ({ x, y: yN + sg * rr, a: -sg * th(t) })); rolls.push(p); }
    const flyer = m.kin(xs, 0, 0, 1); flyer.label = 'flyer'; m.script(flyer, t => ({ x: xs, y: 0, a: phF(t) })); 
    const bob = m.kin(xs, 0, 0, 1); bob.label = 'bobbin'; m.script(bob, t => ({ x: xs, y: yBob(t), a: phB(t) }));
    const pathY = [[xA - 14, yN], [xB, yN], [xs - 0.6, 10], [xs, yTop]];                          // roving and yarn: to the front rolls' nip, the guide-eye, the flyer's top
    m.drawUnder(R => { const t = m.phase(), g = R.g;
      // the roving (thick) to the front rolls, the yarn (thin) after; marks travelling with each
      R.line(xA - 14, yN, xA, yN, 2.4, 'band'); R.line(xA, yN, xB, yN, 1.6, 'band'); R.line(xB, yN, xs - 0.6, 10, 0.8, 'ink'); R.line(xs - 0.6, 10, xs, yTop, 0.8, 'ink');
      g.save(); g.fillStyle = R.col('ink'); for (let k = 0; k < 12; k++) { const x = xA - 14 + K.mod(k * 3 + vA * t, 14); g.fillRect(x, yN - 0.3, 0.4, 0.6); } for (let k = 0; k < 6; k++) { const x = xA + K.mod(k * 3.5 + vA * t * (1 + (D - 1) * 0.5), xB - xA); g.fillRect(x, yN - 0.25, 0.4, 0.5); } g.restore();
      const L1 = Math.hypot(xs - 0.6 - xB, 10 - yN); g.save(); g.fillStyle = R.col('accent'); for (let k = 0; k < 4; k++) { const s = K.mod(k * L1 / 4 + vB * t, L1), f = s / L1; g.beginPath(); g.arc(xB + (xs - 0.6 - xB) * f, yN + (10 - yN) * f, 0.55, 0, TAU); g.fill(); } g.restore();
      // the twist: a still helix on the yarn
      for (let k = 1; k < 8; k++) { const f = k / 8, x = xB + (xs - 0.6 - xB) * f, y = yN + (10 - yN) * f; R.line(x - 0.5, y - 0.3, x + 0.5, y + 0.3, 0.5); }
      R.circle(xs - 0.6, 10, 0.9, 'paper', 0.9); R.line(xs - 0.6, 10.9, xs - 6, 12, 0.9);                        // the guide-eye on its wire
      // spindle, whorl and band, footstep
      R.rect(xs - 0.6, -38, 1.2, 42, 'steel', 0.9); R.rect(xs - 3, -32, 6, 3, 'wood', 1); R.line(xs - 3, -31, xs - 30, -31, 1, 'band'); R.line(xs + 3, -30, xs - 30, -30, 1, 'band'); R.rect(xs - 2, -40, 4, 2, 'iron', 1);
      R.rect(xs - 7, -26 + yBob(t) + 12, 14, 1.6, 'iron', 1); R.text('bobbin rail', xs + 9, -25 + yBob(t) + 12, { size: 7.5, align: 'left' });
      R.text('A', xA, yN + 2 * rr + 4, { size: 11 }); R.text('B', xB, yN + 2 * rr + 4, { size: 11 }); });
    m.drawOver(R => { const t = m.phase(), g = R.g, ph = phF(t), yb = yBob(t), c = Math.cos(ph), sn = Math.sin(ph);
      // the bobbin: its barrel with the wound yarn, turning (marks), between the flyer's legs
      const hb = 11; R.rect(xs - 1.4, yb - hb / 2 - 2, 2.8, hb + 4, 'wood', 1); R.rect(xs - rw, yb - hb / 2, 2 * rw, hb, 'band', 1);
      for (let k = 0; k < 6; k++) { const a = phB(t) + k * TAU / 6; if (Math.sin(a) > 0) R.line(xs + rw * Math.cos(a), yb - hb / 2, xs + rw * Math.cos(a), yb + hb / 2, 0.5); }
      // the flyer: two legs from its boss, seen edge-on as it whirls; the yarn down the near leg and on to the bobbin
      const legs = [[c, sn], [-c, -sn]].sort((a, b) => a[1] - b[1]);
      for (const [cx, z] of legs) { const x = xs + Rf * cx; R.line(xs, yTop, x, yTop - 3, 1.8); R.line(x, yTop - 3, x, yLeg, 1.8); R.circle(x, yLeg, 0.6, 'steel', 0.6); }
      R.circle(xs, yTop, 1.2, 'steel', 1);
      const xl = xs + Rf * c; R.polyline([[xs, yTop], [xl, yTop - 3], [xl, yLeg + 1], [xs + rw * Math.sign(c || 1), yb]], 'accent', 0.7);
      R.text('draught ' + D.toFixed(1) + ': ' + tw.toFixed(2) + ' turns of twist per mm', -6, -44, { size: 9 }); });
    // ---- what must hold
    m.rel('the front rolls deliver D times what the back rolls take in (the draught)', mm => vA * mm.phase(), mm => rr * thB(mm.phase()), D, 1e-9);
    m.rel('each top roll turns the other way to its bottom roll, at the same speed (they nip the roving)', rolls[0], rolls[1], -1, 1e-6);
    m.rel('the bobbin lags the flyer by just what winds on the yarn delivered: (flyer − bobbin)·rw = v', mm => vB * mm.phase(), mm => (phF(mm.phase()) - phB(mm.phase())) * rw, 1, 1e-9);
    m.rel('twist: the flyer makes tw turns for each mm of yarn delivered', mm => vB * mm.phase(), mm => phF(mm.phase()) / TAU, tw, 1e-9);
    m.measure('Flyer, bobbin', () => (wF / TAU).toFixed(2) + ', ' + (wB / TAU).toFixed(2) + ' turns a second');
    m.setView(xA - 16, -46, xs + 26, yN + 2 * rr + 8);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: TAU / wF * 4,
      outputs: [{ label: 'Yarn delivered by the front rolls', unit: 'mm', fn: mm => rr * thB(mm.phase()) }, { label: 'Flyer', unit: 'turns', fn: mm => phF(mm.phase()) / TAU }],
      keys: ['ratio'],
      extra: [{ label: 'Yarn’s thickness ÷ the roving’s (by weight per length)', unit: '', reduce: 'value', fn: () => 1 / D }, { label: 'Bobbin ÷ flyer speed', unit: '', reduce: 'value', fn: () => wB / wF }],
      notes: ['The draught is the ratio of the rolls’ surface speeds; the back pair are set apart a little more than the length of the fibre, so no fibre is held by both pairs at once.', 'As the bobbin fills, its winding radius grows and the lag needed falls; the yarn’s pull on the bobbin (dragging it against its washer) takes care of this by itself.']
    };
  };
  S[496].params = [
    { key: 'D', label: 'Draught (front rolls ÷ back rolls)', min: 2, max: 8, step: 0.5, value: 4, unit: '' },
    { key: 'tw', label: 'Twist', min: 0.08, max: 0.4, step: 0.02, value: 0.2, unit: 'turns/mm' },
    { key: 'rr', label: 'Rolls, radius', min: 2.5, max: 5, step: 0.25, value: 3.5, unit: 'mm' }
  ];
})();
