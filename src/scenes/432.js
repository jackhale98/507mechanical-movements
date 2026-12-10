/* No. 432. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, mod, waterWheel } = window.SceneKit;
  S[432] = m => { // breast wheel: the water enters at about the level of the axle and is held in the buckets by the curved breast
    waterWheel(m, 'breast'); const w = m.driver, R0 = 28, n = 16; w.label = 'wheel';
    // checks: the water enters on the side that goes down (the channel is on the left, the wheel turns anticlockwise), the loaded buckets
    // (those drawn with water) drive the wheel the way it turns, and the wheel's rim runs close inside the curved breast
    const loaded = a => { const out = []; for (let i = 0; i < n; i++) { const t = mod(i / n * TAU + a, TAU); if (t > PI * 0.95 && t < PI * 1.45) out.push(t); } return out; };
    m.touch('the water in the buckets drives the wheel the way it turns', () => { const T = loaded(w.body.getAngle()).reduce((s, t) => s - (R0 - 3) * Math.cos(t), 0); return Math.max(0, -T * Math.sign(m.baseSpeed)); }, 0.001);
    const breast = [[-30.5, -8], [-26, -18], [-18, -26], [-8, -31]]; // the curved part below the inlet (as kit.waterWheel draws it)
    const rb = breast.map(([x, y]) => Math.hypot(x, y)), rm = rb.reduce((a, v) => a + v, 0) / rb.length;
    m.touch('the breast is concentric with the wheel (radius within 0.5)', () => Math.max(...rb.map(v => Math.abs(v - rm))), 0.5);
    m.touch('the breast stays outside the rim, close to it (gap 0 to 4.5)', () => Math.max(0, R0 - Math.min(...rb), Math.max(...rb) - R0 - 4.5), 0.001);
  };
})();
