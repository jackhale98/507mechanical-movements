/* No. 363. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, deg } = window.SceneKit;
  S[363] = m => { const b = m.bar({ x1: -40, y1: 0, x2: 40, y2: 0, w: 3, fill: 'wood', holes: [] }); m.pivot(b, 0, 0); m.drive(b, 0.7); m.swing = [-deg(12), deg(12)]; m.draw(b, R => { R.weight(4, 1.5, 8, -8); R.weight(76, 1.5, 8, -8); }); m.setView(-50, -18, 50, 18); };
})();
