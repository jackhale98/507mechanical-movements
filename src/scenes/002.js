/* No. 2. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[2] = m => { // two equal pulleys one above the other, as Brown draws them, with a crossed belt
    const a = m.pulley({ x: 0, y: 24, r: 11, mount: 'up' }), b = m.pulley({ x: 0, y: -24, r: 11 });
    a.label = 'upper pulley'; b.label = 'lower pulley';
    m.drive(a, 1.4); m.belt(a, b, { crossed: true, thick: 1.2 });
    m.rel('crossed belt: equal pulleys turn opposite ways at the same speed', a, b, -1);
    m.setView(-30, -42, 30, 42);
    m.measure('Lower pulley turns', () => 'the opposite way');
  };
})();
