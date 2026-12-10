/* No. 134. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU } = window.SceneKit;
  S[134] = m => { // drum and rope: the rope leaves the left of the drum, so turning anticlockwise lets the weight down
    const r = 10, y0 = -8;
    const dr = m.kin(0, 18, 0, 1);
    m.draw(dr, R => { R.circle(0, 0, r, 'wood', 1.2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; R.line(9 * Math.cos(a), 9 * Math.sin(a), 10 * Math.cos(a), 10 * Math.sin(a), 1); } R.arm(16, 2.4, 'iron'); R.circle(0, 0, 1.4, 'paper', 1); });
    m.addPin(dr, m.ground, 0, 18); m.script(dr, ph => ({ x: 0, y: 18, a: ph }));
    m.baseSpeed = 0.8; m.swing = [-1.6, 1.6];
    const yOf = ph => y0 - r * ph;
    m.drawUnder(R => { R.rect(-17, -40, 4, 60, 'wood', 1); R.rect(13, -40, 4, 60, 'wood', 1); R.ground(-24, -40, 24, -40); });
    m.drawOver(R => { const y = yOf(m.phase()); R.rope([[-r, 18], [-r, y]]); R.weight(-r, y, 10, 8); });
    m.rel('rope moves with the drum surface', mm => mm.phase(), mm => yOf(mm.phase()), -r);
    m.setView(-40, -40, 40, 36);
  };
})();
