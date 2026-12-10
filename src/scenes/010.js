/* No. 10. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, cones } = window.SceneKit;
  S[10] = m => cones(m, 'curve');
})();
