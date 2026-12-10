/* No. 9. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, cones } = window.SceneKit;
  S[9] = m => cones(m, 'straight');
})();
