/* No. 443. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, deg, mod } = window.SceneKit;
  S[443] = m => { // Archimedean screw, side view: helix scrolls as it turns
    const shaft = m.body(-60, -60, 0); m.pivot(shaft, -60, -60, m.ground, { hidden: true, noMount: true }); m.hitCircle(shaft, 0.5);
    m.drive(shaft, 1.6);
    const ang = deg(30), L = 90, Rr = 8;
    m.drawUnder(R => { const g = R.g; g.save(); g.fillStyle = R.colors.water; g.fillRect(-60, -40, 40, 8); g.fillRect(28, 12, 30, 6); g.restore(); R.ground(-60, -40, -18, -40); R.ground(26, 12, 60, 12); });
    m.drawOver(R => {
      const g = R.g, phi = m.phase(); g.save(); g.translate(-38, -32); g.rotate(ang);
      R.rect(0, -Rr, L, Rr * 2, 'paper', 1.2);
      // helix: visible front strands
      const p = 12; g.beginPath(); g.rect(0, -Rr, L, Rr * 2); g.save(); g.clip();
      for (let x = -p + mod(phi / TAU * p, p); x < L + p; x += p) { R.line(x, -Rr, x + p / 2, Rr, 1.4); }
      // water pockets in the lower parts of each turn
      g.fillStyle = R.colors.water; g.globalAlpha = 0.85;
      for (let x = -p + mod(phi / TAU * p, p); x < L; x += p) { g.beginPath(); g.moveTo(x + 1, -Rr); g.lineTo(x + p / 2 - 2, -Rr); g.lineTo(x + p * 0.3, -Rr + 4); g.closePath(); g.fill(); }
      g.restore(); R.rect(-6, -1.2, L + 12, 2.4, 'iron', 1); g.restore();
      const wx = -38 - 7 * Math.cos(ang), wy = -32 - 7 * Math.sin(ang); g.save(); g.translate(wx, wy); g.rotate(-phi); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * PI / 4); R.rect(4, -1, 7, 2, 'wood', 0.9); g.restore(); } R.circle(0, 0, 4.5, 'wood', 1.1); g.restore();
    });
    m.setView(-62, -46, 62, 40);
  };
})();
