/* No. 93. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): crank radius. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[93] = m => { // scotch yoke: the crank-wrist, with a sliding block, works in the upright slot of the yoke, whose rod runs in fixed guides.
    // Kinematic: the yoke is exactly the pin's horizontal travel, x = 12 cos(angle) (simple harmonic motion).
    const { r } = m.params, O = [-22, 0], hs = Math.max(15, r + 3), hy = hs + 2, L = 2 * r + 28, gx = O[0] + r + 7; // slot half length 15, yoke 17 at Brown's; the guides start clear of the yoke, and the rod reaches through them at both ends of the stroke
    const c = m.crank({ x: O[0], y: O[1], r, disc: r + 3 }); c.label = 'crank';
    const yoke = m.kin(O[0] + r, 0, 0, 2); yoke.label = 'yoke';
    m.draw(yoke, R => {
      R.poly([[-4, -hy], [4, -hy], [4, -2.2], [L, -2.2], [L, 2.2], [4, 2.2], [4, hy], [-4, hy]], 'steel');
      R.rect(-1.6, -hs, 3.2, 2 * hs, 'paper', 1);
    });
    m.script(yoke, ph => ({ x: O[0] + r * Math.cos(ph), y: 0, a: 0 }));
    m.drawUnder(R => { R.guide(gx, -3, gx + 18, -3, 1); R.guide(gx, 3, gx + 18, 3, -1); R.centre(O[0], O[1], r + 6); });
    m.drawOver(R => { const a = c.body.getAngle(), px = O[0] + r * Math.cos(a), py = O[1] + r * Math.sin(a); R.rect(px - 1.4, py - 2, 2.8, 4, 'brass', 1); R.circle(px, py, 0.8, 'paper', 0.8); });
    m.drive(c, 1.5);
    // checks: the crank pin (from the crank's own angle) stays in the slot: on the slot's centre line and within its length
    m.touch('crank pin on the slot centre line', () => { const a = c.body.getAngle(); return O[0] + r * Math.cos(a) - yoke.body.getPosition().x; }, 0.02);
    m.touch('pin within the slot length', () => { const a = c.body.getAngle(); return Math.max(0, Math.abs(r * Math.sin(a)) + 2 - hs); }, 0.001);
    m.touch('the rod never leaves its guides', () => Math.max(0, gx + 18 - (yoke.body.getPosition().x + L)), 0.001);
    m.rel('yoke travel = crank pin travel (x = r cos a)', mm => r * Math.cos(mm.phase()), mm => yoke.body.getPosition().x, 1, 0.02, mm => Math.sin(mm.phase()) > 0.05); // over the forward half: over a whole turn both sum to nothing
    const ym = Math.max(24, hy + 5);
    m.setView(Math.min(-44, O[0] - r - 8), -ym, Math.max(50, O[0] + r + L + 4), ym);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => c.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Yoke', unit: 'mm', fn: () => yoke.body.getPosition().x - O[0] }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel', 'ma'],
      ma: { label: 'Thrust ÷ crank-pin force, least', scale: r },
      extra: [{ label: 'Slot length needed', unit: 'mm', reduce: 'value', fn: () => 2 * r + 4 }]
    };
  };
  S[93].params = [
    { key: 'r', label: 'Crank radius', min: 4, max: 24, step: 0.5, value: 12, unit: 'mm' }
  ];
})();
