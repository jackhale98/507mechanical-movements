/* No. 328. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[328] = m => { // Cartwright's parallel motion: equal gears, opposed cranks, the cross-head rises and falls in a straight line
    const d = 24, z = 32, mm = d * 2 / z / 2 * 2 / 2;
    const g1 = m.gear({ x: -12, y: -20, z: 24, m: 1, fill: 'brass' });
    const g2 = m.meshGear(g1, { z: 24, fill: 'brass' }, 0);
    const r = 7, L = 30;
    const P1 = [-12 - r, -20], P2 = [12 + r, -20];
    const yh = -20 + Math.sqrt(L * L - (r + 12 - 6) ** 2);
    const head = m.slider({ x: 0, y: yh, a: PI / 2, w: 6, h: 18, travel: 16, fill: 'iron', guides: false });
    const H1 = [-6, yh], H2 = [6, yh];
    const rod1 = m.bar({ x1: P1[0], y1: P1[1], x2: H1[0], y2: H1[1], w: 2.6 }), rod2 = m.bar({ x1: P2[0], y1: P2[1], x2: H2[0], y2: H2[1], w: 2.6 });
    m.pin(g1, rod1, P1[0], P1[1]); m.pin(g2, rod2, P2[0], P2[1]); m.pin(head, rod1, H1[0], H1[1]); m.pin(head, rod2, H2[0], H2[1]);
    rod1.z = rod2.z = 3; head.z = 2;
    m.drawUnder(R => { R.rect(-1.5, yh, 3, 40, 'steel', 1); R.dash(0, -50, 0, 50); R.rect(-8, yh + 36, 16, 14, 'iron', 1.1); });
    m.draw(head, R => R.rect(-9, -3, 18, 6, 'iron', 1.1));
    m.drive(g1, 1.2);
    g1.label = 'left gear'; g2.label = 'right gear'; head.label = 'cross-head';
    // checks: equal gears turn opposite ways at the same speed, so the two cranks are always mirror images and the cross-head, hung from
    // both, stays on the centre line; its height is the crank pin's height plus the rod's rise
    m.rel('equal gears turn opposite ways', g1, g2, -1);
    m.touch('cross-head on the centre line', () => head.body.getPosition().x, 0.02);
    m.touch('cross-head where the rods put it', () => { const a = g1.body.getAngle(), px = -12 + r * Math.cos(PI + a), py = -20 + r * Math.sin(PI + a); return head.body.getPosition().y - (py + Math.sqrt(L * L - (px - H1[0]) ** 2)); }, 0.05);
    m.setView(-40, -40, 40, 52);
  };
})();
