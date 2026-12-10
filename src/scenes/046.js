/* No. 46. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, drumSide, mod } = window.SceneKit;
  S[46] = m => { // fusee: the chain runs from the large end of the fusee to the small as the spring box unwinds
    m.baseSpeed = 1;
    m.drawOver(R => {
      const t = m.phase(), u = mod(t / 30, 1), turns = t * 2.2, g = R.g;
      // spring box (barrel) on the left, fusee on the right, seen from the side
      drumSide(R, -16, 0, 26, 30, turns / 13, { vertical: true, r: 13, fill: 'brass' });
      const fz = []; const Rf = y => 5 + 8 * (y + 14) / 28; // fusee radius grows downward
      for (let i = 0; i <= 20; i++) { const y = -14 + 28 * i / 20; fz.push([18 + Rf(y), y]); } for (let i = 20; i >= 0; i--) { const y = -14 + 28 * i / 20; fz.push([18 - Rf(y), y]); }
      R.poly(fz, 'brass', 1.1); g.save(); R.path(fz); g.clip(); for (let y = -14; y < 14; y += 2.4) R.line(4, y + mod(-turns, 2.4), 32, y + mod(-turns, 2.4) + 0.8, 0.6); g.restore();
      const cy = 12 - 24 * u, rf = Rf(cy);
      g.save(); g.setLineDash([R.lw(3), R.lw(1.5)]); R.line(-16 + 13, cy - 6, 18 - rf, cy, 2.2); g.restore();
      R.rect(-17, -22, 2, 7, 'steel', 1); R.rect(-17, 15, 2, 7, 'steel', 1); R.rect(17, -22, 2, 8, 'steel', 1); R.rect(17, 14, 2, 8, 'steel', 1);
      R.text('chain on the fusee at radius ' + rf.toFixed(1) + ': weaker spring, longer lever', 0, -28, { size: 10.5 });
    });
    m.setView(-38, -32, 38, 26);
  };
})();
