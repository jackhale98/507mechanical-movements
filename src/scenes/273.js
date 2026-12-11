/* No. 273: spreading rods: four equal links pinned in a lozenge; bringing the side rods A, B together thrusts the end rods C, D apart, and back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: a lozenge of four equal links pinned at its corners; at each corner a rod runs outward through a fixed guide,
     A and B across, C and D up and down. A and B are worked in and out together (a steady to-and-fro), and C and D follow:
     with half-widths x across and y up, x² + y² = l² for link length l. Everything is placed exactly from that. */
  S[273] = m => {
    const { l, x0, a } = m.params, per = 3.2, gw = 3.2;
    m.baseSpeed = 1 / per;                                    // phase = number of to-and-fro strokes of A and B
    const X = t => x0 + a * Math.cos(TAU * t), Y = t => Math.sqrt(l * l - X(t) ** 2);
    const xMax = x0 + a, yMax = Math.sqrt(l * l - (x0 - a) ** 2), yMin = Math.sqrt(l * l - xMax ** 2);
    const rodX = xMax - (x0 - a) + 5.5 + gw / 2 + 2, rodY = yMax - yMin + 5.5 + gw / 2 + 2;   // long enough to stay in the guides
    // the four rods, each sliding in its own fixed guide
    const rods = [['A', 1, 0], ['B', -1, 0], ['C', 0, 1], ['D', 0, -1]].map(([name, sx, sy], i) => {
      const r = m.kin(0, 0, 0, 1); r.label = 'rod ' + name;
      const horiz = sy === 0, dir = horiz ? (name === 'A' ? -1 : 1) : sy;      // outward direction along its line
      m.draw(r, R => { if (horiz) R.rect(dir < 0 ? -rodX : 0, -1, rodX, 2, 'steel', 1); else R.rect(-1, dir < 0 ? -rodY : 0, 2, rodY, 'steel', 1); R.circle(0, 0, 1.9, 'iron', 1); R.circle(0, 0, 0.7, 'paper', 0.8); });
      m.script(r, t => horiz ? { x: dir * X(t), y: 0, a: 0 } : { x: 0, y: dir * Y(t), a: 0 });
      return { r, horiz, dir, name };
    });
    // the fixed guides: a short block on each rod's line, beyond the corner's furthest reach
    m.drawUnder(R => { R.dash(-xMax - 14, 0, xMax + 14, 0, 0.6); R.dash(0, -yMax - 14, 0, yMax + 14, 0.6); });
    m.drawOver(R => {
      for (const q of rods) { const g = q.horiz ? xMax + 5.5 : yMax + 5.5;
        if (q.horiz) { R.rect(q.dir * g - gw / 2, -2.6, gw, 5.2, 'iron', 1); R.hatchRect(q.dir * g - gw / 2, -2.6, gw, 5.2, 1.2); }
        else { R.rect(-2.6, q.dir * g - gw / 2, 5.2, gw, 'iron', 1); R.hatchRect(-2.6, q.dir * g - gw / 2, 5.2, gw, 1.2); } }
    });
    // the links: A–C, C–B, B–D, D–A
    const corner = (n, t) => n === 'A' ? [-X(t), 0] : n === 'B' ? [X(t), 0] : n === 'C' ? [0, Y(t)] : [0, -Y(t)];
    const links = [['A', 'C'], ['C', 'B'], ['B', 'D'], ['D', 'A']].map(([p, q], i) => {
      const k = m.kin(0, 0, 0, 2 + (i % 2)); k.label = 'link ' + p + q;
      m.draw(k, R => R.link(l, 2.6, i % 2 ? 'brass' : 'steel', [0, l], null, []));
      m.script(k, t => { const P = corner(p, t), Q = corner(q, t); return { x: P[0], y: P[1], a: Math.atan2(Q[1] - P[1], Q[0] - P[0]) }; });
      const P0 = corner(p, 0), Q0 = corner(q, 0); m.addPin(k, rods.find(r => r.name === p).r, P0[0], P0[1]); m.addPin(k, rods.find(r => r.name === q).r, Q0[0], Q0[1]);
      return { k, p, q };
    });
    m.drawOver(R => { const t = m.phase(), x = X(t), y = Y(t);
      R.text('A', -x - 3, 4, { size: 12 }); R.text('B', x + 3, 4, { size: 12 }); R.text('C', 4.5, y + 3, { size: 12 }); R.text('D', 4.5, -y - 3, { size: 12 }); });
    // ---- what must hold
    const pos = q => { const p = q.r.body.getPosition(); return [p.x, p.y]; };
    m.touch('every link keeps its length between its two corner pins', () => Math.max(...links.map(L => { const P = pos(rods.find(r => r.name === L.p)), Q = pos(rods.find(r => r.name === L.q)); return Math.abs(Math.hypot(Q[0] - P[0], Q[1] - P[1]) - l); })), 1e-6);
    m.touch('A and B stay on the cross line, C and D on the upright', () => Math.max(...rods.map(q => Math.abs(q.horiz ? pos(q)[1] : pos(q)[0]))), 1e-9);
    let last = null;
    m.touch('A and B brought together thrust C and D apart, and the reverse', () => { const x = pos(rods[1])[0], y = pos(rods[2])[1], L = last; last = [x, y]; return L ? Math.max(0, (x - L[0]) * (y - L[1])) * 1e3 : 0; }, 1e-9);
    m.measure('A–B apart', () => (2 * X(m.phase())).toFixed(1) + ' mm');
    m.measure('C–D apart', () => (2 * Y(m.phase())).toFixed(1) + ' mm');
    const ext = Math.max(xMax + 2 * a + 12, yMax + yMax - yMin + 12);
    m.setView(-ext, -ext, ext, ext);
    m.analysis = {
      input: { label: 'A–B apart', unit: 'mm', fn: () => 2 * X(m.phase()) },
      outputs: [{ label: 'C–D apart', unit: 'mm', fn: () => 2 * Y(m.phase()) }],
      keys: ['travel', 'ratio'], cycle: 1,
      notes: ['The links keep (half A–B)² + (half C–D)² = l². C–D moves fastest against A–B when the lozenge is nearly flat across; near a square it moves about as much as A–B.']
    };
  };
  S[273].params = [
    { key: 'l', label: 'Link length', min: 10, max: 30, step: 0.5, value: 18, unit: 'mm' },
    { key: 'x0', label: 'Mid half-width A–B', min: 4, max: 25, step: 0.5, value: 12.5, unit: 'mm' },
    { key: 'a', label: 'Stroke of A and B, each way', min: 0.5, max: 10, step: 0.5, value: 4, unit: 'mm' }
  ];
  S[273].feasible = p => p.x0 + p.a >= p.l * 0.97 ? 'At full spread A and B would pull the lozenge flat: the links are too short for that width.' : p.x0 - p.a < 1.5 ? 'A and B would meet in the middle.' : null;
})();
