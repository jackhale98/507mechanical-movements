/* No. 212. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, geneva } = window.SceneKit;
  S[212] = m => { geneva(m, 5, { stop: true }); m.measure('Turns allowed before the stop', () => '4'); };
})();
