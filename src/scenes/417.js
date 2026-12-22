/* No. 417: a shaft bent at its end works a rod B whose other end is socketed in the slide C: each turn of the shaft drives the slide out and back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure (an elevation): the shaft A in its standard D, turned by a handle, its left end bent; the bent end in a socket
     at the top of the rod B, whose foot is in a socket in the slide C on the bed. Dotted: the position half a turn later, the
     bent end up and the slide drawn in. The bent end carries the rod's top round a circle square to the shaft; the rod, of fixed
     length, pulls and pushes the slide along its guide. Both sockets are taken as ball-and-socket joints (the rod's top swings
     round the shaft's axis while its foot stays in the slide's line, so it must turn freely both ends). The view adds a small end
     view (looking along the shaft from the left) to show the bent end going round. */
  S[417] = m => {
    const { Lb, bend, Lr } = m.params, be = bend * PI / 180, xb = -6, rho = Lb * Math.sin(be), Px = xb - Lb * Math.cos(be), yE = 4, yS = Math.min(18, Lr - rho + 2);   // the shaft's height: Brown's, or as low as a short rod needs
    const P = t => [Px, yS + rho * Math.cos(t), rho * Math.sin(t)];                       // the rod's top (x along the shaft, y up, z toward us)
    const xs = t => { const p = P(t); return Px + Math.sqrt(Lr * Lr - (yE - p[1]) ** 2 - p[2] ** 2); };
    m.baseSpeed = 1.0;
    const xLo = xs(0), xHi = xs(PI), dD = Math.max(0, xHi);   // the standard D stands clear of the slide at the end of its stroke
    const slide = m.kin(xs(0), yE, 0, 3); slide.label = 'slide C';
    m.draw(slide, R => { R.rect(-4, -yE + 0.8, 8, 4.5, 'brass', 1.1); R.circle(0, 0, 1.3, 'steel', 1); });
    m.script(slide, t => ({ x: xs(t), y: yE, a: 0 }));
    const rod = m.kin(0, 0, 0, 4); rod.label = 'rod B';
    m.draw(rod, R => { R.link(Lr, 2.2, 'steel', [], null, []); });
    m.script(rod, t => { const p = P(t), x2 = xs(t); return { x: p[0], y: p[1], a: Math.atan2(yE - p[1], x2 - p[0]) }; });   // drawn as its projection: shortened by its slope toward us
    // the rod's projected length changes; draw it instead over the part (the part carries it for picking and the jump check)
    rod.draws.length = 0; m.draw(rod, R => { const t = m.phase(), p = P(t), L = Math.hypot(xs(t) - p[0], yE - p[1]); R.link(L, 2.2, 'steel', [], null, []); });
    m.drawUnder(R => { R.rect(-40, -1, 80 + dD, 1, 'iron', 0.9); R.rect(-40, -6, 80 + dD, 5, 'wood', 1.1); R.rect(xLo - 5, -1, xHi - xLo + 10, 1.8, 'iron', 0.9);
      R.rect(8 + dD, -1, 6, yS - 1 - 2.5, 'iron', 1.1); R.rect(5 + dD, -1, 12, 2, 'iron', 1);                      // the standard D
      R.rect(xb, yS - 2, 32 + dD - xb, 4, 'steel', 1.1); R.rect(7 + dD, yS - 3.5, 8, 7, 'iron', 1.1);              // the shaft in its bearing
      R.text('D', 18 + dD, 9, { size: 11 }); R.text('A', 2, yS + 6, { size: 11 });
      // the dotted half-turn position
      const t2 = m.phase() + PI, p2 = P(t2); R.g.save(); R.g.setLineDash([R.lw(2), R.lw(2)]); R.line(xb, yS, p2[0], p2[1], 0.8, 'faint'); R.line(p2[0], p2[1], xs(t2), yE, 0.8, 'faint'); R.rect(xs(t2) - 4, 0.8, 8, 4.5, null, 0.6); R.g.restore(); });
    m.drawOver(R => { const t = m.phase(), p = P(t), front = p[2] >= 0;
      // the bent end (drawn over the rod when it is toward us), the handle
      const bent = () => { R.line(xb, yS, p[0], p[1], 3.4); R.line(xb, yS, p[0], p[1], 2, 'steel'); R.circle(p[0], p[1], 2.4, 'iron', 1.1); R.circle(p[0], p[1], 1.2, 'steel', 0.8); };
      bent(); if (!front) { R.circle(p[0], p[1], 2.4, 'iron', 1.1); }
      const hx = 32 + dD, hy = yS + 6 * Math.cos(t); R.line(hx, yS, hx, hy, 2); R.circle(hx, hy, 1.2, 'wood', 1);
      R.text('B', (p[0] + xs(t)) / 2 - 3, (p[1] + yE) / 2, { size: 11 }); R.text('C', xs(t) + 6.5, yE + 3, { size: 11 });
      // end view: looking along the shaft from the left
      const ex = -32, ey = yS + 2; R.circle(ex, ey, rho, null, 0.5); R.circle(ex, ey, 1.6, 'steel', 1); R.line(ex - rho - 4, ey - yS + yE, ex + rho + 4, ey - yS + yE, 0.6, 'faint');
      const q = [ex - p[2], ey + p[1] - yS]; R.line(ex, ey, q[0], q[1], 2, 'steel'); R.line(q[0], q[1], ex, ey - yS + yE, 1.2); R.circle(q[0], q[1], 1.4, 'iron', 0.9); R.circle(ex, ey - yS + yE, 1, 'brass', 0.8);
      R.text('end view', ex, ey + rho + 4, { size: 8.5 }); });
    // ---- what must hold
    m.touch('the rod keeps its length (socket to socket, in three dimensions)', mm => { const t = mm.phase(), p = P(t); return Math.hypot(xs(t) - p[0], yE - p[1], p[2]) - Lr; }, 1e-9);
    m.touch('the rod’s top keeps to its circle square to the shaft (radius = bent length × sin(bend))', mm => { const p = P(mm.phase()); return Math.hypot(p[1] - yS, p[2]) - rho + (p[0] - Px); }, 1e-9);
    m.touch('the slide stays in its guide', () => slide.body.getPosition().y - yE, 1e-9);
    m.touch('the slide stays clear of the standard D', mm => Math.max(0, xs(mm.phase()) + 4 - (5 + dD)), 1e-9);
    m.measure('Stroke of the slide', () => (xHi - xLo).toFixed(2) + ' mm');
    m.setView(-40, -12, 36 + dD, yS + rho + 10);
    m.analysis = {
      input: { label: 'Shaft A', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Slide C', unit: 'mm', fn: mm => xs(mm.phase()) }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The bent end is a crank whose throw is its length × sin(bend), working square to the shaft; at the top and bottom of its circle the rod’s top stands ' + (yS + rho - yE).toFixed(1) + ' and ' + (yS - rho - yE).toFixed(1) + ' mm above the slide’s joint. It is the change in the rod’s slope between the two that moves the slide: √(' + Lr.toFixed(1) + '² − ' + (yS - rho - yE).toFixed(1) + '²) − √(' + Lr.toFixed(1) + '² − ' + (yS + rho - yE).toFixed(1) + '²) = ' + (xHi - xLo).toFixed(1) + ' mm. The longer the rod, the more upright it would have to stand to do as much, so the shorter the stroke.']
    };
  };
  S[417].params = [
    { key: 'Lb', label: 'Bent end, length', min: 6, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'bend', label: 'Bend', min: 10, max: 41, step: 1, value: 28, unit: '°' },
    { key: 'Lr', label: 'Rod B, length', min: 17.5, max: 34, step: 0.5, value: 22, unit: 'mm' }
  ];
  S[417].feasible = p => { const rho = p.Lb * Math.sin(p.bend * PI / 180); return p.Lr < 2 * rho + 6 ? 'The rod is too short: the shaft would have to stand so low that the bent end struck the bed.' : null; };
  S[417].note = 'Both of the rod’s sockets are taken as ball-and-socket joints: the rod’s top goes round the shaft’s axis while its foot keeps to the slide’s line, which a plain journal at either end would not allow.';
})();
