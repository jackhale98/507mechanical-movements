/* No. 25. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, bevelPair } = window.SceneKit;
  S[25] = m => bevelPair(m, 'bevel');
})();
