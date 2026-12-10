/* No. 144. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, deg } = window.SceneKit;
  S[144] = m => { // lazy tongs: a short movement of the slider at the left opens the whole chain of crossed levers
    const n = 4, l = 11, rows = [];
    const ang = t => deg(34) + deg(22) * Math.sin(t);
    const bars = [];
    for (let i = 0; i < n; i++) for (const up of [true, false]) { const b = m.kin(0, 0, 0, up ? 2 : 1); m.draw(b, R => R.link(2 * l, 2.4, up ? 'brass' : 'steel', [0, l, 2 * l], null, [])); bars.push({ b, i, up }); }
    const pose = (t, i, up) => { const a = ang(t), dx = 2 * l * Math.cos(a), H = 2 * l * Math.sin(a), x0 = i * dx; return up ? { x: x0, y: 0, a: Math.atan2(H, dx) } : { x: x0, y: H, a: Math.atan2(-H, dx) }; };
    for (const { b, i, up } of bars) m.script(b, t => pose(t, i, up));
    m.baseSpeed = 1;
    m.mount(0, 0); (m.groundPins = m.groundPins || []).push([0, 0]);
    m.drawUnder(R => { R.guide(-2.2, -4, -2.2, 34, -1); R.dash(-10, 0, 100, 0); });
    m.drawOver(R => { const t = m.phase(), a = ang(t), H = 2 * l * Math.sin(a), dx = 2 * l * Math.cos(a);
      R.rect(-1.6, H - 2, 3.2, 4, 'brass', 1); // the slider worked by hand
      for (let i = 1; i <= n; i++) { R.circle(i * dx, 0, R.lw(3.2), 'paper', 1); R.circle(i * dx, H, R.lw(3.2), 'paper', 1); }
      for (let i = 0; i < n; i++) R.circle(i * dx + dx / 2, H / 2, R.lw(3.2), 'paper', 1);
      R.circle(n * dx, H / 2, 1.4, 'accent', 1); R.line(n * dx, 0, n * dx, H, 0.4, 'accent');
    });
    m.trail(bars[2 * (n - 1)].b, 2 * l, 0, { max: 2 });
    m.setView(-10, -8, 90, 34);
    m.measure('Slider moves', () => 'about 8 units; the far end moves about 30');
  };
})();
