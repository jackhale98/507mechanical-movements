/* No. 113. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, wrap, mod } = window.SceneKit;
  S[113] = m => { // rack and pinion (Brown puts the rack above the pinion; here it lies below it, teeth up: the same motion)
    const p = m.gear({ x: 0, y: 8, z: 20, m: 2, fill: 'brass' }); p.label = 'pinion';
    const rk = m.rack({ pinion: p, len: 110, travel: 70 }); rk.label = 'rack';
    m.drive(p, 0.9); m.swing = [-1.5, 1.5];
    // checks: the pinion's lowest point moves +x as it turns anticlockwise, and the rack moves with it, r per radian; the rack's
    // pitch line is tangent to the pinion's pitch circle
    m.rel('rack moves +x at the pinion pitch radius per radian', p, mm => rk.body.getPosition().x, p.r);
    m.touch('rack pitch line tangent to the pinion pitch circle', () => p.body.getPosition().y - p.r - rk.body.getPosition().y, 0.02);
    m.touch('rack stays level', () => rk.body.getAngle(), 0.002);
    m.setView(-60, -24, 60, 34);
  };
})();
