/* No. 134. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): drum radius, handle radius. */
(function () {
  'use strict';
  const { S, TAU, PI } = window.SceneKit;
  S[134] = m => { // drum and rope: the rope leaves the left of the drum, so turning anticlockwise lets the weight down
    const { r, rh } = m.params, y0 = Math.min(-8, 2 - r), sw = 16 / r; // the drum turns through the angle that moves the weight 16 each way, as at Brown's (r 10, 1.6 rad)
    const dr = m.kin(0, 18, 0, 1);
    m.draw(dr, R => { R.circle(0, 0, r, 'wood', 1.2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; R.line((r - 1) * Math.cos(a), (r - 1) * Math.sin(a), r * Math.cos(a), r * Math.sin(a), 1); } R.arm(rh, 2.4, 'iron'); R.circle(0, 0, 1.4, 'paper', 1); });
    m.addPin(dr, m.ground, 0, 18); m.script(dr, ph => ({ x: 0, y: 18, a: ph }));
    const px = Math.max(r + 7, rh + 3), lap = []; for (let i = 0; i <= 48; i++) lap.push([-r * Math.cos(i / 48 * TAU), 18 + r * Math.sin(i / 48 * TAU)]); // the rope’s turns, seen end-on: one ring
    m.baseSpeed = 0.8; m.swing = [-sw, sw];
    const yOf = ph => y0 - r * ph;
    m.drawUnder(R => { R.rect(-px, 16, 2 * px, 4, 'wood', 1); R.rect(-px - 4, -40, 4, 62, 'wood', 1); R.rect(px, -40, 4, 62, 'wood', 1); R.ground(-px - 11, -40, px + 11, -40); }); // the posts stand clear of the weight and the handle; a beam between them carries the shaft
    m.drawOver(R => { const y = yOf(m.phase()); R.rope(lap); R.rope([[-r, 18], [-r, y]]); R.weight(-r, y, 10, 8); });
    m.rel('rope moves with the drum surface', mm => mm.phase(), mm => yOf(mm.phase()), -r);
    m.touch('the weight hangs clear of the post', () => Math.max(0, r + 5 - px), 1e-6);
    const xm = Math.max(40, px + 16);
    m.setView(-xm, -46, xm, Math.max(36, 18 + rh + 4));
    m.analysis = {
      input: { label: 'Drum', unit: '°', fn: mm => mm.phase() * 180 / PI, effort: { force: 200, radius: rh, label: 'Hand on the handle' } },
      outputs: [{ label: 'Weight', unit: 'mm', fn: mm => yOf(mm.phase()) }],
      keys: ['ratio'], // (weight ÷ force on the handle is in the force block)
      cycle: 2 * sw,
      extra: [{ label: 'Rope wound per turn', unit: 'mm', reduce: 'value', fn: () => TAU * r }],
      notes: ['The rope goes right round the drum before it hangs down, so it grips by friction. Its turns lie one behind another here, as we look along the shaft.']
    };
  };
  S[134].params = [
    { key: 'r', label: 'Drum radius', min: 4, max: 18, step: 0.5, value: 10, unit: 'mm' },
    { key: 'rh', label: 'Handle radius', min: 6, max: 30, step: 0.5, value: 16, unit: 'mm' }
  ];
  S[134].feasible = p => p.rh < p.r + 2 ? 'The handle must reach beyond the drum.' : null;
})();
