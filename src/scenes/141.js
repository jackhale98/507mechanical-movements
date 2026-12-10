/* No. 141. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, band, mod } = window.SceneKit;
  S[141] = m => { // band saw: two pulleys, the straight run is the saw blade
    const a = m.pulley({ x: 0, y: -22, r: 13 }), b = m.pulley({ x: 0, y: 26, r: 13 });
    const blade = () => -a.body.getAngle() * 13; // travel (+y up) of the straight run on the left, which carries the teeth
    m.drive(a, 1.6); m.belt(a, b, { thick: 0.7 });
    m.drawUnder(R => { R.rect(-30, -4, 46, 3, 'wood', 1); R.hatchRect(-30, -4, 46, 3, 1.3); R.rect(16, -40, 4, 80, 'iron', 1); R.ground(-30, -42, 26, -42); });
    m.drawOver(R => { const g = R.g; g.save(); for (let y = -9 + mod(blade(), 2.2); y < 13; y += 2.2) R.path([[-13.4, y], [-14.6, y + 0.6], [-13.4, y + 1.2]], false), R.fillStroke(null, 0.6); g.restore(); });
    a.label = 'lower pulley'; b.label = 'upper pulley';
    // checks: equal pulleys, open band: both turn the same way at the same speed; the straight run on the left (the blade) moves down
    // through the table as the lower pulley turns anticlockwise (its left side moves down), at the rim speed
    m.rel('upper pulley turns with the lower at the same speed', a, b, 1);
    m.rel('blade (left run) moves down at the rim speed', a, blade, -13);
    m.setView(-40, -44, 34, 44);
  };
})();
