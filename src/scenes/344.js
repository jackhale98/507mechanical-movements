/* No. 344. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  S[344] = m => { // oscillating engine: trunnions at the middle of the cylinder, piston rod works the crank directly, no guides
    const T = [0, -20], C = [0, 26], r = 10, L = 44;
    const c = m.crank({ x: C[0], y: C[1], r, disc: 13, mount: 'up' });
    const P = [C[0] + r, C[1]], ang = Math.atan2(P[1] - T[1], P[0] - T[0]);
    const cyl = m.body(T[0], T[1], ang); m.hitBox(cyl, 15, 8, 0, 0); m.pivot(cyl, T[0], T[1], m.ground, { hidden: true, noMount: true });
    m.draw(cyl, R => { R.rect(-16, -8, 32, 16, 'iron', 1.2); R.rect(-14, -6.4, 28, 12.8, 'paper', 0.8); R.rect(-3, -10, 6, 2, 'steel', 1); R.rect(-3, 8, 6, 2, 'steel', 1); });
    m.drawOver(R => { const b = cyl.body, q = b.getPosition(); R.g.save(); R.g.translate(q.x, q.y); R.g.rotate(b.getAngle()); R.rect(-16, -8, 32, 1.6, 'iron', 1); R.rect(-16, 6.4, 32, 1.6, 'iron', 1); R.rect(-16, -8, 2, 16, 'iron', 1); R.rect(14, -8, 2, 6.2, 'iron', 1); R.rect(14, 1.8, 2, 6.2, 'iron', 1); R.g.restore(); });
    const rod = m.body(P[0], P[1], ang + PI); m.hitBox(rod, L / 2, 1, L / 2, 0);
    m.draw(rod, R => { R.rect(0, -1, L, 2, 'steel', 1); R.rect(L - 2, -6, 4, 12, 'brass', 1.1); });
    m.pin(c, rod, P[0], P[1]);
    m.slide(rod, P[0], P[1], Math.cos(ang), Math.sin(ang), cyl);
    rod.z = 2; cyl.z = 1; c.z = 3;
    m.drawUnder(R => { for (const s of [-1, 1]) { R.rect(s * 13 - 3, T[1] - 2, 6, 4, 'wood', 1); R.line(s * 13, T[1] - 2, s * 13, -44, 1.6); } R.ground(-22, -44, 22, -44); });
    m.drawOver(R => { R.circle(T[0], T[1], 2.4, 'steel', 1.1); R.circle(T[0], T[1], R.lw(1.4), 'ink', .5); R.text('trunnion', T[0] + 23, T[1] + 6, { size: 10, align: 'left' }); });
    m.drive(c, 1.4);
    c.label = 'crank'; cyl.label = 'cylinder'; rod.label = 'piston rod';
    // checks: no guides: the cylinder swings on its trunnions so that its axis always points at the crank pin, and the piston rod slides
    // along that axis
    const pin = () => { const a = c.body.getAngle(); return [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]; };
    m.touch('cylinder axis points at the crank pin', () => { const p = pin(); return wrap(cyl.body.getAngle() - Math.atan2(p[1] - T[1], p[0] - T[0])); }, 0.01);
    m.touch('piston rod along the cylinder axis', () => wrap(rod.body.getAngle() - cyl.body.getAngle() - PI), 0.01);
    m.setView(-40, -46, 46, 44);
  };
})();
