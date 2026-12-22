/* No. 141. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pulley radius, distance between the pulleys. */
(function () {
  'use strict';
  const { S, band, mod, PI, TAU } = window.SceneKit;
  S[141] = m => { // band saw: two pulleys, the straight run is the saw blade
    const { r, c } = m.params, yb = -22, yt = yb + c; // Brown's: pulleys of radius 13, 48 apart; the table at y = -4 between them
    const a = m.pulley({ x: 0, y: yb, r }), b = m.pulley({ x: 0, y: yt, r });
    const blade = () => -a.body.getAngle() * r; // travel (+y up) of the straight run on the left, which carries the teeth
    m.drive(a, 1.6); m.belt(a, b, { thick: 0.7 });
    const fx = Math.max(16, r + 3); // the frame's upright, clear of the pulleys
    m.drawUnder(R => { R.rect(-30 - (r - 13 > 0 ? r - 13 : 0), -4, 46 + Math.abs(r - 13), 3, 'wood', 1); R.hatchRect(-30 - Math.max(0, r - 13), -4, 46 + Math.abs(r - 13), 3, 1.3); R.rect(fx, yb - 18, 4, c + 32, 'iron', 1); R.ground(-30 - Math.max(0, r - 13), yb - 20, fx + 10, yb - 20); });
    const t0 = yb + r, t1 = yt - r; // the teeth along the straight run (-9 to 13 at Brown's)
    m.drawOver(R => { const g = R.g; g.save(); for (let y = t0 + mod(blade(), 2.2); y < t1; y += 2.2) R.path([[-r - 0.4, y], [-r - 1.6, y + 0.6], [-r - 0.4, y + 1.2]], false), R.fillStroke(null, 0.6); g.restore(); });
    a.label = 'lower pulley'; b.label = 'upper pulley';
    // checks: equal pulleys, open band: both turn the same way at the same speed; the straight run on the left (the blade) moves down
    // through the table as the lower pulley turns anticlockwise (its left side moves down), at the rim speed
    m.rel('upper pulley turns with the lower at the same speed', a, b, 1);
    m.rel('blade (left run) moves down at the rim speed', a, blade, -r);
    m.setView(Math.min(-40, -r - 27), Math.min(-44, yb - r - 9), Math.max(34, fx + 18), Math.max(44, yt + r + 5));
    m.analysis = {
      input: { label: 'Lower pulley', unit: '°', fn: () => a.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Blade', unit: 'mm', fn: blade }, { label: 'Upper pulley', unit: '°', fn: () => b.body.getAngle() * 180 / PI, force: false /* no force block: the upper pulley is carried round by the blade; it is not a load */ }],
      keys: ['ratio', 'travel'],
      extra: [{ label: 'Length of the band', unit: 'mm', reduce: 'value', fn: () => 2 * c + TAU * r },
        { label: 'Blade travel per turn of the pulleys', unit: 'mm', reduce: 'value', fn: () => TAU * r }],
      notes: r < 10 ? ['A small pulley bends the blade sharply every turn: band saw blades break by fatigue, so pulleys are made as large as the frame allows.'] : []
    };
  };
  S[141].params = [
    { key: 'r', label: 'Pulley radius', min: 5, max: 16.5, step: 0.5, value: 13, unit: 'mm' },
    { key: 'c', label: 'Between the pulley centres', min: 36, max: 80, step: 1, value: 48, unit: 'mm' }
  ];
  S[141].feasible = p => {
    if (-22 + p.r + 1 > -4) return 'The lower pulley would come up through the table: keep its radius under 17 mm.';
    if (-22 + p.c - p.r - 1 < -1) return 'The upper pulley would come down through the table: move the pulleys further apart (at least the radius plus 22 mm).';
    return null;
  };
})();
