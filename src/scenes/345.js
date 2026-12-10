/* No. 345. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  S[345] = m => { // inverted pendulum engine: the cylinder hangs from a pivot at its top and swings, the crank is below
    const c = m.crank({ x: 0, y: -22, r: 10, disc: 13 });
    const T = [0, 30], pin = [10, -22], ang = Math.atan2(pin[1] - T[1], pin[0] - T[0]);
    const cyl = m.body(T[0], T[1], ang); m.hitBox(cyl, 12, 7, 11, 0); m.pivot(cyl, T[0], T[1], m.ground, { mount: 'up' });
    m.draw(cyl, R => { R.rect(-3, -8, 28, 16, 'iron', 1.2); R.rect(-1, -6.4, 24, 12.8, 'paper', 0.8); R.hatchRect(-3, -8, 2, 16); R.rect(23, -2, 3, 4, 'iron', 1); });
    const rod = m.body(pin[0], pin[1], ang + PI); m.hitBox(rod, 20, 1, 20, 0);
    m.draw(rod, R => { R.rect(0, -1, 40, 2, 'steel', 1); R.rect(38, -6, 4, 12, 'brass', 1.1); });
    m.pin(c, rod, pin[0], pin[1]);
    m.slide(rod, pin[0], pin[1], Math.cos(ang), Math.sin(ang), cyl);
    rod.z = 2; cyl.z = 3; c.z = 1;
    m.drive(c, 1.4);
    c.label = 'crank'; cyl.label = 'cylinder'; rod.label = 'piston rod';
    // checks: the cylinder swings from its upper trunnions so that its axis always points at the crank pin below, and the piston rod
    // slides along that axis (no guides)
    const C = [0, -22], r = 10, pinAt = () => { const a = c.body.getAngle(); return [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)]; };
    m.touch('cylinder axis points at the crank pin', () => { const p = pinAt(); return wrap(cyl.body.getAngle() - Math.atan2(p[1] - T[1], p[0] - T[0])); }, 0.01);
    m.touch('piston rod along the cylinder axis', () => wrap(rod.body.getAngle() - cyl.body.getAngle() - PI), 0.01);
    m.touch('piston stays inside the cylinder', () => { const p = pinAt(), d = Math.hypot(p[0] - T[0], p[1] - T[1]); return Math.max(0, d - 40 - 25, 40 + 0 - d - 0); }, 0.001);
    m.setView(-36, -40, 36, 42);
  };
})();
