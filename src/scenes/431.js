/* No. 431. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, waterWheel } = window.SceneKit;
  S[431] = m => waterWheel(m, 'under');
})();
