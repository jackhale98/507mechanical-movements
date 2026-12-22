/* No. 400: Wilson's four-motion feed: the cam C lifts the feed-bar B (pivoted in the forked bar A) and carries both forward; a spring brings them back and B drops by its weight: up, forward, down, back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure (a side view): the forked bar A, with a screw and spring at its left end, the bar B pivoted in the fork and
     carrying the spur (feed teeth) at its right end; under them the cam C on its shaft. The cam does two things: a radial
     projection on it comes up under a toe on B and lifts it, and its end face (a face cam) bears on a lug of A and pushes A, with
     B, forward. A spring returns A; B falls back on the cam by its weight. Timed here: lift; feed forward (B held up); drop;
     return (B down). The teeth so go round a rectangle: the four motions. A small end view of C (right) shows the projection
     coming round under B's toe. */
  S[400] = m => {
    const { H, F, Rc } = m.params, hT = 3, dT = 20, xP0 = -14, lenB = 36;     // B's toe depth and its distance from B's pivot; B's pivot (on A); B's length
    const yA = Rc + hT;                                                        // A's line: B lies level when its toe is on the cam's plain part
    const g = th => K.mod(th, TAU) / TAU;
    const lift = th => { const u = g(th); return u < 0.14 ? H * K.smooth(u / 0.14) : u < 0.47 ? H : u < 0.58 ? H * (1 - K.smooth((u - 0.47) / 0.11)) : 0; };
    const fwd = th => { const u = g(th); return u < 0.14 ? 0 : u < 0.47 ? F * K.smooth((u - 0.14) / 0.33) : u < 0.58 ? F : u < 0.94 ? F * (1 - K.smooth((u - 0.58) / 0.36)) : 0; };
    // B's toe (local (dT, -hT) from its pivot) must stand on the cam's top: dT sin b - hT cos b = Rc + lift - yA
    const bet = th => { const C = Rc + lift(th) - yA, R = Math.hypot(dT, hT), ph = Math.atan2(-hT, dT); return Math.asin(C / R) - ph; };
    const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    const piv = th => [xP0 + fwd(th), yA];
    const feed = th => { const p = piv(th), q = rot([lenB, 2.2], bet(th)); return [p[0] + q[0], p[1] + q[1]]; };
    const toe = th => { const p = piv(th), q = rot([dT, -hT], bet(th)); return [p[0] + q[0], p[1] + q[1]]; };
    m.baseSpeed = 1.0;
    const barA = m.kin(0, yA, 0, 2); barA.label = 'bar A (forked)';
    m.draw(barA, R => { R.rect(xP0 - 18, 1.5, lenB + 16, 2.2, 'iron', 1.1); R.rect(xP0 - 18, -3.7, lenB + 16, 2.2, 'iron', 1.1); R.rect(xP0 - 18, -3.7, 3, 7.4, 'iron', 1.1);   // the fork's two cheeks (B lies between)
      R.rect(dT + xP0 + 6, -yA + Rc - 0.2 + 2, 2.4, yA - Rc - 2 + 1.5, 'iron', 1);                                                             // the lug that bears on C's face
      R.circle(xP0, 0, 1, 'steel', 0.8); });
    m.script(barA, t => ({ x: fwd(t), y: yA, a: 0 }));
    const barB = m.kin(0, 0, 0, 3); barB.label = 'feed-bar B';
    m.draw(barB, R => { R.poly([[-2, -1.3], [lenB - 2, -1.3], [lenB - 2, 0.9], [-2, 1.3]], 'steel', 1.1);
      R.poly([[dT - 2, -1.3], [dT + 2, -1.3], [dT + 1.2, -hT], [dT - 1.2, -hT]], 'steel', 1);                                                  // the toe
      const tp = []; for (let k = 0; k < 4; k++) tp.push([lenB - 5 + k * 1.6, 0.9], [lenB - 4.2 + k * 1.6, 2.4]); tp.push([lenB - 5 + 4 * 1.6, 0.9]); R.polyline(tp, 'ink', 1);
      R.circle(0, 0, 1.1, 'paper', 0.8); });
    m.script(barB, t => { const p = piv(t); return { x: p[0], y: p[1], a: bet(t) }; });
    const xC0 = xP0 + dT - 4, xC1 = xP0 + dT + 6 + F * 0;             // the cam's length under the toe (toe travels F along it)
    m.drawUnder(R => { const t = m.phase();
      R.rect(-40, -1.2, 100, 2.4, 'steel', 1); R.text('shaft', -38, -4, { size: 8.5, align: 'left' });
      // C seen from the side: the drum, its top raised by the projection while it is up, its end face (a face cam) at the lug
      const xe = xC1 + fwd(t), xeB = xC1 + fwd(t + PI);
      R.poly([[xC0 - 5, -Rc], [xC0 - 5, Rc], [xe, Rc], [xeB, -Rc]], 'brass', 1.1);
      if (lift(t) > 0.01) R.rect(xC0 - 3, Rc, xC1 - xC0 + 3 + fwd(t) - 0.3, lift(t), 'brass', 1);
      R.text('C', xC0 - 8, -5, { size: 11 });
      // the frame: the screw and spring at A's left end, the throat plate over the teeth
      const xa = xP0 - 18 + fwd(t); R.rect(-46, yA - 4, 3, 8, 'iron', 1); const sp = []; for (let i = 0; i <= 16; i++) sp.push([-43 + (xa - -43) * i / 16, yA + (i % 2 ? 1.6 : -1.6)]); R.polyline(sp, 'ink', 0.9);
      R.rect(xP0 + lenB - 16, yA + 3.2, 30, 1.6, 'iron', 1); R.text('A', xP0 - 10 + fwd(t), yA + 6, { size: 11 });
      R.text('B', xP0 + lenB + 1 + fwd(t), yA - 4, { size: 11 }); });
    // end view of C: the projection comes up under B's toe
    const xE = -28, yE = -Rc - H - 10, prof = th => { const pts = []; for (let i = 0; i < 120; i++) { const psi = i / 120 * TAU, r = Rc + lift(PI / 2 - psi + 0); pts.push([r * Math.cos(psi), r * Math.sin(psi)]); } return pts; };
    const camEnd = m.kin(xE, yE, 0, 1); camEnd.label = 'cam C (end view)';
    const P0 = prof(0); m.draw(camEnd, R => { R.poly(P0, 'brass', 1.1); R.circle(0, 0, 1.4, 'paper', 0.9); });
    m.script(camEnd, t => ({ x: xE, y: yE, a: t }));
    m.drawOver(R => { const t = m.phase(), y = yE + Rc + lift(t); R.rect(xE - 2, y, 4, 2.4, 'steel', 1); R.line(xE, y + 2.4, xE, y + 8, 1.2); R.text('B’s toe', xE + 3, y + 5, { size: 8.5, align: 'left' }); R.text('C, end view', xE, yE - Rc - H - 4, { size: 8.5 });
      R.arrowArc(xE, yE, Rc + H + 2.5, -0.3, 0.5);
      const u = g(t), lbl = u < 0.14 ? 'up' : u < 0.47 ? 'forward (feeding)' : u < 0.58 ? 'down' : u < 0.94 ? 'back (spring)' : '';
      R.text(lbl, xP0 + lenB + fwd(t), yA + 9, { size: 9.5 });
      const pts = []; for (let i = 0; i <= 100; i++) pts.push(feed(i / 100 * TAU)); R.polyline(pts, 'accent', 0.8, true); });
    // ---- what must hold
    const prA = th => fwd(th);
    m.touch('B’s toe stands on the cam (on the projection when it is up)', mm => toe(mm.phase())[1] - (Rc + lift(mm.phase())), 1e-9);
    m.touch('A’s lug is kept against C’s face by the spring', mm => { const t = mm.phase(); return (dT + xP0 + 6 + fwd(t)) - (xC1 + fwd(t)); }, 1e-9);
    m.rel('while B rises and falls, A stands still lengthwise', mm => mm.phase(), mm => fwd(mm.phase()), 0, 0.02, mm => { const u = g(mm.phase()); return (u > 0.005 && u < 0.135) || (u > 0.475 && u < 0.575); });
    m.rel('while feeding, the teeth move only lengthwise (held up)', mm => feed(mm.phase())[0], mm => feed(mm.phase())[1], 0, 1e-3, mm => { const u = g(mm.phase()); return u > 0.145 && u < 0.465; });
    const yf = [1e9, -1e9]; for (let i = 0; i < 180; i++) { const y = feed(i / 180 * TAU)[1]; yf[0] = Math.min(yf[0], y); yf[1] = Math.max(yf[1], y); }
    m.measure('Feed', () => F.toFixed(1) + ' mm a stitch; teeth rise ' + (yf[1] - yf[0]).toFixed(1) + ' mm');
    m.setView(-48, yE - Rc - H - 7, xP0 + lenB + F + 10, yA + 14);
    m.analysis = {
      input: { label: 'Cam C', unit: '°', fn: mm => g(mm.phase()) * 360 }, cycle: TAU,
      outputs: [{ label: 'Feed teeth', kind: 'path', unit: 'mm', x: mm => feed(mm.phase())[0], y: mm => feed(mm.phase())[1], origin: feed(0), originLabel: 'x, y in mm from the teeth at rest' }, { label: 'Bar A (forward)', unit: 'mm', fn: mm => prA(mm.phase()) }],
      keys: ['travel', 'dwell'],
      notes: ['The four motions: up (the projection), forward (the face, with B held up), down (B falls off the projection), back (the spring). The length of stitch is set by how far the face carries A.']
    };
  };
  S[400].params = [
    { key: 'H', label: 'Lift of the projection', min: 1, max: 3, step: 0.1, value: 1.8, unit: 'mm' },
    { key: 'F', label: 'Feed (forward stroke)', min: 1.5, max: 6, step: 0.5, value: 4, unit: 'mm' },
    { key: 'Rc', label: 'Cam radius', min: 5, max: 9, step: 0.5, value: 7, unit: 'mm' }
  ];
})();
