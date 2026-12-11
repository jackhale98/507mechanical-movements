/* No. 350: traverse motion: a lever with a slot at each end, pivoted at its middle on an upright of the bar; the pin in the upper slot is fixed, the pin in the lower slot is moved to and fro, and the bar traverses in its guides a, a. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown's figure: the bar runs in its guides a, a; an upright on it carries the lever's centre pin; the lever has a long slot
     in each arm. The pin in the upper slot is fixed; the pin in the lower slot is moved along the horizontal dotted line. The
     lever must pass through both pins, so its line is the line through them, and its centre (on the bar, at a fixed height)
     is where that line crosses that height: the bar goes the same way as the lower pin, by the fraction
     (fixed pin's height above the centre) / (height between the pins). His dotted lines show the other end of the traverse.
     Here the lower pin is worked to and fro steadily by a slide in a guide of its own. */
  S[350] = m => {
    const { hU, hL, S2 } = m.params, U = [0, hU], yL = -hL, yBar = -hL * 0.66, k = hU / (hU + hL), half = S2 / 2;
    m.baseSpeed = 0.7;
    const xL = t => half * Math.sin(t), xC = t => k * xL(t);
    const ang = t => Math.atan2(U[1] - yL, U[0] - xL(t));          // the lever's direction, lower pin to upper pin
    // slots: the extreme distances of each pin from the centre
    const dU = t => Math.hypot(U[0] - xC(t), U[1]), dL = t => Math.hypot(xL(t) - xC(t), yL);
    const uMax = Math.hypot(k * half, hU), lMax = Math.hypot((1 - k) * half, hL);
    const lever = m.kin(0, 0, PI / 2, 2); lever.label = 'lever';
    const slotU = [hU - 2.2, uMax + 2.2], slotL = [hL - 2.2, lMax + 2.2], w = 6.2;
    m.draw(lever, R => { const g = R.g;
      for (const [r0, r1, s] of [[slotU[0], slotU[1], 1], [slotL[0], slotL[1], -1]]) { g.save(); if (s < 0) g.rotate(PI);
        R.poly(K.arcPts(r1, 0, w / 2 + 1.6, -PI / 2, PI / 2, 10).concat(K.arcPts(r0, 0, w / 2 + 1.6, PI / 2, 1.5 * PI, 10)), 'iron', 1.2);
        R.poly(K.arcPts(r1, 0, w / 2 - 1.6, -PI / 2, PI / 2, 10).concat(K.arcPts(r0, 0, w / 2 - 1.6, PI / 2, 1.5 * PI, 10)), 'paper', 1);
        g.restore(); }
      R.rect(-slotL[0] + 1, -2.2, slotU[0] + slotL[0] - 2, 4.4, 'iron', 1.1); R.circle(0, 0, 4.2, 'iron', 1.2); R.circle(0, 0, 2, 'steel', 1); });
    m.script(lever, t => ({ x: xC(t), y: 0, a: ang(t) }));
    const barP = m.kin(0, yBar, 0, 1); barP.label = 'traversing bar';
    const gx = k * half + 22, bl = 2 * (gx + k * half) + 10;
    m.draw(barP, R => { R.rect(-bl / 2, -1.8, bl, 3.6, 'iron', 1.2); R.poly([[-3.5, 1.8], [3.5, 1.8], [2.2, -yBar - 3], [-2.2, -yBar - 3]], 'iron', 1.1); });
    m.script(barP, t => ({ x: xC(t), y: yBar, a: 0 }));
    const slide = m.kin(0, yL, 0, 3); slide.label = 'slide with the lower pin';
    m.draw(slide, R => { R.rect(-3.2, -2, 6.4, 4, 'brass', 1); R.circle(0, 0, 1.4, 'steel', 1); });
    m.script(slide, t => ({ x: xL(t), y: yL, a: 0 }));
    m.drawUnder(R => { for (const s of [-1, 1]) { R.rect(s * gx - 2, yBar - 4.5, 4, 9, 'wood', 1.1); R.rect(s * gx - 2.8, yBar - 2.2, 5.6, 4.4, null, 0.8); }
      R.guide(-half - 6, yL - 2, half + 6, yL - 2, 1); R.guide(-half - 6, yL + 2, half + 6, yL + 2, -1);
      R.rect(U[0] - 2, U[1], 4, 9, 'wood', 1); R.ground(U[0] - 5, U[1] + 9, U[0] + 5, U[1] + 9);
      const g = R.g; g.save(); g.setLineDash([R.lw(3), R.lw(3)]); R.line(-half, yL - 4.5, half, yL - 4.5, 0.7, 'faint'); g.restore(); });
    m.drawOver(R => { R.circle(U[0], U[1], 1.5, 'steel', 1); R.text('a', -gx, yBar + 8, { size: 12 }); R.text('a', gx, yBar + 8, { size: 12 }); });
    // ---- what must hold
    const t = () => m.phase();
    m.touch('the lever lies through both pins and its centre (all three in line)', () => { const a = lever.body.getAngle(), c = lever.body.getPosition(); return Math.abs((U[0] - c.x) * Math.sin(a) - (U[1] - c.y) * Math.cos(a)) + Math.abs((xL(t()) - c.x) * Math.sin(a) - (yL - c.y) * Math.cos(a)); }, 1e-9);
    m.touch('each pin stays within its slot', () => Math.max(0, dU(t()) - slotU[1], slotU[0] - dU(t()), dL(t()) - slotL[1], slotL[0] - dL(t())), 1e-9);
    m.touch('the lever’s centre is on the bar’s upright and the bar keeps to its guides', () => Math.abs(barP.body.getPosition().x - lever.body.getPosition().x) + Math.abs(barP.body.getPosition().y - yBar) + Math.abs(lever.body.getPosition().y), 1e-9);
    m.rel('the bar traverses the same way as the lower pin, hU/(hU + hL) as far', () => slide.body.getPosition().x, () => barP.body.getPosition().x, k, 1e-6, () => Math.cos(m.phase()) > 0.1);
    const vx = Math.max(bl / 2 + k * half, half + 6) + 3; m.setView(-vx, yL - 8, vx, Math.max(hU + uMax * 0.2, uMax) + 12);
    m.analysis = {
      input: { label: 'Lower pin', unit: 'mm', fn: () => xL(m.phase()) }, cycle: 2 * PI,
      outputs: [{ label: 'Bar', unit: 'mm', fn: () => barP.body.getPosition().x }],
      keys: ['travel', 'ratio'],
      notes: ['The bar’s traverse is the lower pin’s × ' + k.toFixed(3) + ', a constant ratio: the motion is reduced in proportion.']
    };
  };
  S[350].params = [
    { key: 'hU', label: 'Fixed pin above the lever’s centre', min: 8, max: 30, step: 0.5, value: 15.4, unit: 'mm' },
    { key: 'hL', label: 'Lower pin below the lever’s centre', min: 15, max: 40, step: 0.5, value: 28.6, unit: 'mm' },
    { key: 'S2', label: 'Travel of the lower pin', min: 20, max: 90, step: 1, value: 76, unit: 'mm' }
  ];
  S[350].feasible = p => Math.atan2(p.S2 / 2, p.hL + p.hU) > 1.0 ? 'The lever would lie too nearly flat at the ends of the stroke.' : null;
})();
