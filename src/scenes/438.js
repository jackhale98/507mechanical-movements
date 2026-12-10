/* No. 438. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU } = window.SceneKit;
  S[438] = m => { // Barker's mill: reaction jets spin the arms
    const r = m.body(0, 0, 0); m.hitBox(r, 26, 3); m.pivot(r, 0, -40, m.ground, { hidden: true, noMount: true });
    m.drive(r, 1.6);
    m.drawUnder(R => { R.g.fillStyle = R.colors.water; R.g.fillRect(-4, 8, 8, 34); R.rect(-5, 0, 10, 42, null, 1.3); R.rect(-12, 40, 24, 3, 'iron', 1); R.circle(0, 0, 4, 'iron', 1.1); });
    m.drawOver(R => {
      const phi = m.phase(), c = Math.cos(phi); // seen from the side: arms foreshortened
      const L = 26 * c, g = R.g;
      R.rect(Math.min(0, L) - 0, -2, Math.abs(L), 4, 'steel', 1); R.rect(Math.min(0, -L), -2, Math.abs(L), 4, 'steel', 1);
      g.fillStyle = R.colors.water;
      for (const s of [1, -1]) { const x = s * L, sn = Math.sin(phi) * s; g.globalAlpha = 0.5 + 0.5 * Math.abs(sn); g.beginPath(); g.ellipse(x, -2 - 4, 1.4, 4, 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1; R.text('jets react against the water they throw out', 0, -24, { size: 10 });
    });
    m.setView(-40, -30, 40, 46);
  };
})();
