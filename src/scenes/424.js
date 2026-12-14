/* No. 424: Root's double-reciprocating (square piston) engine: a frame B slides to and fro in the oblong cylinder A, a block C slides up and down in B and carries the crank-wrist; together they turn the crank without dead points. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  /* Brown's figure: the oblong "cylinder" A; inside it the piston B, a frame as tall as A that slides horizontally, steam ports
     (black) in A's two ends; inside B the piston C, as wide as B's opening, sliding vertically, its ports (black) in B's top and
     bottom; the wrist a of the crank on the main shaft b is in C. So C's centre is the wrist: B goes x = r cos(theta), C goes
     y = r sin(theta) within B, two double-acting pistons at right angles on one crank, like two slotted cross-heads.
     Each side of each piston takes steam while its space is growing, and exhausts while it shrinks; the changes come at each
     piston's own dead points, which are a quarter-turn apart, so one piston is always at its best when the other is dead. */
  S[424] = m => {
    const { r, s, tB } = m.params, cl = 1.2;
    const Bw = s + 2 * tB, Bih = s + 2 * r + 2 * cl, Bh = Bih + 2 * tB, xA = Bw / 2 + r + cl, yA = Bh / 2, wA = 4;
    const pin = t => [r * Math.cos(t), r * Math.sin(t)];
    const vB = t => -r * Math.sin(t), vC = t => r * Math.cos(t);       // d/dtheta of B's x and C's y
    m.baseSpeed = 0.8;
    const B = m.kin(0, 0, 0, 2); B.label = 'piston B (horizontal)';
    m.draw(B, R => { const sides = [box(-Bw / 2, -Bh / 2, -s / 2, Bh / 2), box(s / 2, -Bh / 2, Bw / 2, Bh / 2), box(-s / 2, -Bh / 2, s / 2, -Bih / 2), box(-s / 2, Bih / 2, s / 2, Bh / 2)];
      for (const q of sides) R.poly(q, 'iron', 0.01); R.poly(box(-Bw / 2, -Bh / 2, Bw / 2, Bh / 2), null, 1.1); R.poly(box(-s / 2, -Bih / 2, s / 2, Bih / 2), null, 1.1);
      for (const sg of [-1, 1]) R.rect(-s * 0.3, sg > 0 ? Bih / 2 : -Bih / 2 - 1.4, s * 0.6, 1.4, 'ink', 0.4);                 // C's ports in B, black
      R.line(-Bw / 2 + 1.2, -Bh / 2 + 1, -Bw / 2 + 1.2, Bh / 2 - 1, 0.6); R.line(Bw / 2 - 1.2, -Bh / 2 + 1, Bw / 2 - 1.2, Bh / 2 - 1, 0.6); });
    m.script(B, t => ({ x: pin(t)[0], y: 0, a: 0 }));
    const C = m.kin(0, 0, 0, 3); C.label = 'piston C (vertical)';
    m.draw(C, R => { R.rect(-s / 2 + 0.15, -s / 2, s - 0.3, s, 'brass', 1.1); R.line(-s / 2 + 1, s / 2 - 1.2, s / 2 - 1, s / 2 - 1.2, 0.6); R.line(-s / 2 + 1, -s / 2 + 1.2, s / 2 - 1, -s / 2 + 1.2, 0.6); R.circle(0, 0, 2, 'paper', 1.1); });
    m.script(C, t => { const p = pin(t); return { x: p[0], y: p[1], a: 0 }; });
    m.drawUnder(R => { const t = m.phase(), p = pin(t), xb = p[0], vb = vB(t), vc = vC(t);
      R.rect(-xA - wA, -yA - wA, 2 * (xA + wA), 2 * (yA + wA), 'iron', 1.2); R.hatchRect(-xA - wA, -yA - wA, 2 * (xA + wA), 2 * (yA + wA), 1.6); R.rect(-xA, -yA, 2 * xA, 2 * yA, 'paper', 1.1);
      R.ground(-xA - wA - 6, -yA - wA, xA + wA + 6, -yA - wA);
      // B's two spaces in A, C's two spaces in B: steam where the space is growing, exhaust where it shrinks
      const st = v => v > 1e-9 ? ['accent', 0.45] : v < -1e-9 ? ['faint', 0.4] : ['paper', 0];
      let q = st(vb); fillA(R, box(-xA, -yA, xb - Bw / 2, yA), q[0], q[1]); q = st(-vb); fillA(R, box(xb + Bw / 2, -yA, xA, yA), q[0], q[1]);
      q = st(vc); fillA(R, box(xb - s / 2, -Bih / 2, xb + s / 2, p[1] - s / 2), q[0], q[1]); q = st(-vc); fillA(R, box(xb - s / 2, p[1] + s / 2, xb + s / 2, Bih / 2), q[0], q[1]);
      for (const sg of [-1, 1]) R.rect(sg > 0 ? xA - 0.2 : -xA - 1.2, -yA * 0.45, 1.4, yA * 0.9, 'ink', 0.4);   // A's ports, black as Brown draws them
    });
    m.drawOver(R => { const t = m.phase(), p = pin(t), g = R.g;
      g.save(); g.setLineDash([R.lw(2), R.lw(2)]); R.circle(0, 0, 2.6, null, 0.9); const n = [-Math.sin(t) * 1.6, Math.cos(t) * 1.6];
      g.beginPath(); g.moveTo(n[0], n[1]); g.lineTo(p[0] + n[0], p[1] + n[1]); g.moveTo(-n[0], -n[1]); g.lineTo(p[0] - n[0], p[1] - n[1]); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(1); g.stroke(); g.restore();
      R.text('A', 0, yA + wA + 3.5, { size: 12 }); R.text('B', p[0] - Bw / 2 + tB / 2, Bh / 2 - 4, { size: 11 }); R.text('C', p[0] + s / 2 - 4, p[1] - s / 2 + 4, { size: 11 });
      R.text('a', p[0] + 2.8, p[1] + 2.2, { size: 10 }); R.text('b', -2.6, -2.4, { size: 10 }); R.text('crank and shaft b in front of the cover (dotted)', 0, -yA - wA - 4.6, { size: 8 });
      R.arrowArc(0, 0, r + 4.5, 0.6 * PI, 0.95 * PI); });
    // ---- what must hold
    m.touch('C carries the wrist: its centre is the crank-pin', mm => { const p = pin(mm.phase()), q = C.body.getPosition(); return Math.hypot(q.x - p[0], q.y - p[1]); }, 1e-9);
    m.touch('C keeps inside B’s opening (same x, within its height)', mm => { const q = C.body.getPosition(), b = B.body.getPosition(); return Math.abs(q.x - b.x) + Math.max(0, Math.abs(q.y) + s / 2 - Bih / 2); }, 1e-9);
    m.touch('B keeps inside A (only horizontal travel)', mm => { const b = B.body.getPosition(); return Math.abs(b.y) + Math.max(0, Math.abs(b.x) + Bw / 2 - xA); }, 1e-9);
    m.rel('B travels the horizontal component of the wrist’s motion (going right)', mm => r * Math.cos(mm.phase()), mm => B.body.getPosition().x, 1, 1e-6, mm => vB(mm.phase()) > 0.05);
    m.rel('C travels the vertical component within B (going up)', mm => r * Math.sin(mm.phase()), mm => C.body.getPosition().y, 1, 1e-6, mm => vC(mm.phase()) > 0.05);
    const torque = t => Bh * Math.abs(Math.sin(t)) + s * Math.abs(Math.cos(t));   // per unit pressure, depth and crank radius (steam always on the growing side)
    let tmin = 1e9, tmax = 0; for (let i = 0; i < 720; i++) { const v = torque(i / 720 * TAU); tmin = Math.min(tmin, v); tmax = Math.max(tmax, v); }
    m.touch('no dead point: the turning effort never falls to nothing', () => tmin > 0.2 * tmax ? 0 : 1, 0.5);
    m.measure('Turning effort, least ÷ greatest', () => (tmin / tmax).toFixed(2));
    m.setView(-xA - wA - 8, -yA - wA - 7.5, xA + wA + 8, yA + wA + 7);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Piston B (horizontal)', unit: 'mm', fn: () => B.body.getPosition().x, reverse: true, effort: { value: 1000, label: 'Thrust on the piston B' } },
        { label: 'Piston C (vertical, in B)', unit: 'mm', fn: () => C.body.getPosition().y, reverse: true, effort: { value: Math.round(1000 * s / Bh), label: 'Thrust on the piston C' } }],
      keys: ['travel', 'accel'],
      extra: [{ label: 'Turning effort, least ÷ greatest', unit: '', reduce: 'min', fn: mm => torque(mm.phase()) / tmax }],
      notes: ['Both pistons are double-acting and both drive the crank: each one’s force block takes the thrust on that piston and gives the torque it puts on the crank; the engine’s torque is the two added. The thrusts first shown are for the same steam pressure on both, in proportion to their faces (B ' + Bh.toFixed(1) + ' mm tall, C ' + s.toFixed(1) + ' mm wide). Each piston has its dead points where the other is at its best.', 'B’s face is as tall as A, C’s as wide as B’s opening; their thrusts act on the wrist at right angles, so the turning effort is p·r·(h_B |sin θ| + w_C |cos θ|) per unit depth: it never falls below ' + Math.round(100 * tmin / tmax) + '% of its greatest.', 'The steam for C has to reach it through ports in B, which slides: B’s frame carries the passages.']
    };
  };
  S[424].params = [
    { key: 'r', label: 'Crank radius', min: 4, max: 12, step: 0.5, value: 7, unit: 'mm' },
    { key: 's', label: 'Piston C, side', min: 16, max: 34, step: 1, value: 24, unit: 'mm' },
    { key: 'tB', label: 'Frame B, thickness', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' }
  ];
  S[424].note = 'Brown shows only the ports; the valve gear is not drawn, and the steam or exhaust in each of the four spaces is shown by shading, each space taking steam while it grows. The crank and its shaft b are in front of the cylinder’s cover and are drawn dotted, as Brown has them.';
})();
