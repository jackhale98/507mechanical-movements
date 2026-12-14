/* No. 113. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pinion teeth, module. */
(function () {
  'use strict';
  const { S, PI, TAU, wrap, mod } = window.SceneKit;
  S[113] = m => { // rack and pinion (Brown puts the rack above the pinion; here it lies below it, teeth up: the same motion)
    const { z, mo } = m.params, rp = mo * z / 2, yc = rp - 12; // the rack's pitch line stays at y = -12 (Brown's 20 teeth of module 2 sit at y = 8)
    const p = m.gear({ x: 0, y: yc, z, m: mo, fill: 'brass' }); p.label = 'pinion';
    const trv = 1.5 * rp, hl = Math.max(55, trv + rp + 4 * mo + 6);
    const rk = m.rack({ pinion: p, len: 2 * hl, travel: Math.max(70, hl + trv + 4) }); rk.label = 'rack';
    m.drive(p, 0.9); m.swing = [-1.5, 1.5];
    // checks: the pinion's lowest point moves +x as it turns anticlockwise, and the rack moves with it, r per radian; the rack's
    // pitch line is tangent to the pinion's pitch circle
    m.rel('rack moves +x at the pinion pitch radius per radian', p, mm => rk.body.getPosition().x, p.r);
    m.touch('rack pitch line tangent to the pinion pitch circle', () => p.body.getPosition().y - p.r - rk.body.getPosition().y, 0.02);
    m.touch('rack stays level', () => rk.body.getAngle(), 0.002);
    const xm = Math.max(60, hl + trv + 4);
    m.setView(-xm, Math.min(-24, -12 - 5 * mo - 3), xm, Math.max(34, yc + rp + mo + 4));
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: () => p.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Rack', unit: 'mm', fn: () => rk.body.getPosition().x }],
      keys: ['ratio'], // (rack force ÷ torque on the pinion is in the force block: the equivalent arm is the pitch radius)
      cycle: 3,
      extra: [{ label: 'Rack travel per turn of the pinion (π × module × teeth)', unit: 'mm', reduce: 'value', fn: () => PI * mo * z },
        { label: 'Pinion pitch radius', unit: 'mm', reduce: 'value', fn: () => rp }],
      notes: z < 17 ? [`With ${z} teeth a 20° pinion is undercut by the rack’s teeth (17 or more avoids it): weaker roots.`] : []
    };
  };
  S[113].params = [
    { key: 'z', label: 'Teeth on the pinion', min: 8, max: 40, step: 1, value: 20, unit: '' },
    { key: 'mo', label: 'Module (pitch diameter ÷ teeth)', min: 1, max: 3, step: 0.25, value: 2, unit: 'mm' }
  ];
})();
