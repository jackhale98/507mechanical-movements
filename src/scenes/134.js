/* No. 134. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): drum radius, handle radius. */
(function () {
  'use strict';
  const { S, TAU, PI } = window.SceneKit;
  S[134] = m => { // drum and rope: the rope leaves the left of the drum, so turning anticlockwise lets the weight down
    const { r, rh } = m.params, y0 = Math.min(-8, 2 - r), sw = 16 / r; // the drum turns through the angle that moves the weight 16 each way, as at Brown's (r 10, 1.6 rad)
    const dr = m.kin(0, 18, 0, 1);
    m.draw(dr, R => { R.circle(0, 0, r, 'wood', 1.2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; R.line((r - 1) * Math.cos(a), (r - 1) * Math.sin(a), r * Math.cos(a), r * Math.sin(a), 1); } R.arm(rh, 2.4, 'iron'); R.circle(0, 0, 1.4, 'paper', 1); });
    m.addPin(dr, m.ground, 0, 18); m.script(dr, ph => ({ x: 0, y: 18, a: ph }));
    m.baseSpeed = 0.8; m.swing = [-sw, sw];
    const yOf = ph => y0 - r * ph;
    m.drawUnder(R => { const px = Math.max(0, r - 10, rh - 16); R.rect(-17 - px, -40, 4, 60, 'wood', 1); R.rect(13 + px, -40, 4, 60, 'wood', 1); R.ground(-24, -40, 24, -40); });
    m.drawOver(R => { const y = yOf(m.phase()); R.rope([[-r, 18], [-r, y]]); R.weight(-r, y, 10, 8); });
    m.rel('rope moves with the drum surface', mm => mm.phase(), mm => yOf(mm.phase()), -r);
    const xm = Math.max(40, rh + 22, r + 30);
    m.setView(-xm, -40, xm, Math.max(36, 18 + rh + 4));
    m.analysis = {
      input: { label: 'Drum', unit: '°', fn: mm => mm.phase() * 180 / PI, effort: { force: 200, radius: rh, label: 'Hand on the handle' } },
      outputs: [{ label: 'Weight', unit: 'mm', fn: mm => yOf(mm.phase()) }],
      keys: ['ratio'], // (weight ÷ force on the handle is in the force block)
      cycle: 2 * sw,
      extra: [{ label: 'Rope wound per turn', unit: 'mm', reduce: 'value', fn: () => TAU * r }]
    };
  };
  S[134].params = [
    { key: 'r', label: 'Drum radius', min: 4, max: 18, step: 0.5, value: 10, unit: 'mm' },
    { key: 'rh', label: 'Handle radius', min: 6, max: 30, step: 0.5, value: 16, unit: 'mm' }
  ];
  S[134].feasible = p => p.rh < p.r + 2 ? 'The handle must reach beyond the drum.' : null;
})();
