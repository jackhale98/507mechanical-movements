/* No. 430. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, mod } = window.SceneKit;
  S[430] = m => { // overshot wheel
    const R0 = 28, n = 16;
    const w = m.body(0, 0, 0); m.hitCircle(w, R0); m.pivot(w, 0, 0);
    m.draw(w, R => {
      R.circle(0, 0, R0, null, 1.3); R.circle(0, 0, R0 - 6, null, 1.1);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; R.line(0, 0, (R0 - 6) * Math.cos(a), (R0 - 6) * Math.sin(a), 1.8); }
      for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); R.line((R0 - 6) * c, (R0 - 6) * s, R0 * Math.cos(a + 0.12), R0 * Math.sin(a + 0.12), 1.2); }
      R.circle(0, 0, 3.5, 'iron', 1);
    });
    m.drive(w, 0.6);
    m.drawUnder(R => { R.rect(-30, R0 + 2, 26, 4, 'wood', 1); R.ground(-40, -R0 - 4, 40, -R0 - 4); });
    m.drawOver(R => {
      const a = w.body.getAngle(), g = R.g; g.fillStyle = R.colors.water;
      for (let i = 0; i < n; i++) { const t = i / n * TAU + a, c = Math.cos(t), s = Math.sin(t); const ang = mod(t, TAU); if (ang > PI / 2 - 0.1 && ang < PI * 1.35) { const x = (R0 - 3) * c, y = (R0 - 3) * s; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); } }
      g.fillRect(-28, R0 + 2.8, 24, 2.4);
      const ph = m.phase(); for (let k = 0; k < 4; k++) { const y = R0 + 1 - mod(ph * 6 + k * 3, 12); g.beginPath(); g.arc(-4, y, 1.4, 0, TAU); g.fill(); }
    });
    w.label = 'wheel';
    // checks: the stream falls on the side that is going down, and the filled buckets (the ones drawn with water) are on that side, so the
    // weight of the water turns the wheel the way it goes: torque of the loaded buckets has the sign of the turning
    const loaded = a => { const out = []; for (let i = 0; i < n; i++) { const t = mod(i / n * TAU + a, TAU); if (t > PI / 2 - 0.1 && t < PI * 1.35) out.push(t); } return out; };
    const xStream = -4; // where the water leaves the flume
    m.touch('the stream falls on the descending side (x < 0 for an anticlockwise wheel)', () => Math.max(0, xStream * Math.sign(m.baseSpeed)), 0.001);
    m.touch('the water in the buckets drives the wheel the way it turns', () => { const T = loaded(w.body.getAngle()).reduce((s, t) => s - (R0 - 3) * Math.cos(t), 0); return Math.max(0, -T * Math.sign(m.baseSpeed)); }, 0.001);
    m.setView(-42, -36, 42, 38);
  };
})();
