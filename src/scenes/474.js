/* No. 474. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU } = window.SceneKit;
  S[474] = m => { // aeolipile: the ball turns on the two side pivots, a horizontal axis across the page; the bent arms on its top and
    // bottom jet steam tangentially, so in this view they swing up and down through the page
    m.baseSpeed = 2;
    m.drawUnder(R => { R.rect(-22, -30, 44, 14, 'iron', 1.2); R.rect(-20, -16, 3, 22, 'iron', 1); R.rect(17, -16, 3, 22, 'iron', 1); R.line(-17, 6, -12, 6, 2.4); R.line(17, 6, 12, 6, 2.4); });
    m.drawOver(R => { const phi = m.phase(), g = R.g;
      const arm = (a, front) => { const c = Math.cos(a), sn = Math.sin(a), y1 = 6 + 12 * c, y2 = 6 + 17 * c, yt = y2 - 4 * sn; // radial stub, then the nozzle bent along the turning direction
        if ((sn > 0) !== front) return; R.line(0, y1, 0, y2, 2.4); R.line(0, y2, 0, yt, 2.4);
        g.save(); g.globalAlpha = 0.35; g.fillStyle = R.colors.faint; g.beginPath(); g.ellipse(0, yt - 3 * sn, 2.2, 2.6 + 2 * Math.abs(sn), 0, 0, TAU); g.fill(); g.restore(); };
      for (const k of [0, PI]) arm(phi + k, false);
      R.circle(0, 6, 12, 'brass', 1.2); R.dash(-14, 6, 14, 6);
      for (let i = 0; i < 6; i++) { const a = phi + i * PI / 3, y = 6 + 12 * Math.cos(a); if (Math.sin(a) > 0) R.line(-Math.sqrt(Math.max(0, 144 - (y - 6) ** 2)), y, Math.sqrt(Math.max(0, 144 - (y - 6) ** 2)), y, 0.5); }
      for (const k of [0, PI]) arm(phi + k, true);
    });
    m.setView(-34, -34, 34, 32);
  };
})();
