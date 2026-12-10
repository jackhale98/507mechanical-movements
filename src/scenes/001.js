/* No. 1. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[1] = m => { // two equal pulleys one above the other, as Brown draws them, with an open belt
    const a = m.pulley({ x: 0, y: 24, r: 11, mount: 'up' }), b = m.pulley({ x: 0, y: -24, r: 11 });
    a.label = 'upper pulley'; b.label = 'lower pulley';
    m.drive(a, 1.4); m.belt(a, b, { crossed: false, thick: 1.2 });
    m.rel('open belt: equal pulleys turn the same way at the same speed', a, b, 1);
    m.setView(-30, -42, 30, 42);
    m.measure('Lower pulley turns', () => 'the same way');
  };
})();
