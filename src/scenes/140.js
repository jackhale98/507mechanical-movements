/* No. 140. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[140] = m => { // toggle-joint punch: the hand lever on the right pulls the joint straight through a horizontal link
    const L = 22, J = [4, 30 - L];
    const top = m.bar({ x1: 0, y1: 30, x2: J[0], y2: J[1], w: 4, fill: 'steel' }); m.pivot(top, 0, 30, m.ground, { mount: 'up' });
    const low = m.bar({ x1: J[0], y1: J[1], x2: 0, y2: 30 - 2 * L, w: 4, fill: 'steel' }); m.pin(top, low, J[0], J[1]);
    const punch = m.slider({ x: 0, y: 30 - 2 * L - 6, a: PI / 2, w: 12, h: 10, travel: 8, fill: 'iron' }); m.pin(low, punch, 0, 30 - 2 * L);
    const Q = [36, -12], hl = 40, Lk = [36, J[1]];
    const lever = m.bar({ x1: Q[0], y1: Q[1], x2: Q[0], y2: Q[1] + hl, w: 3.4, fill: 'wood' }); m.pivot(lever, Q[0], Q[1]);
    const link = m.bar({ x1: J[0], y1: J[1], x2: Lk[0], y2: Lk[1], w: 2.4 }); m.pin(low, link, J[0], J[1]); m.pin(lever, link, Lk[0], Lk[1]);
    link.z = 3;
    m.drive(lever, 0.5); m.swing = [-0.32, 0.1];
    m.drawUnder(R => { R.rect(-12, -40, 24, 4, 'iron', 1); R.hatchRect(-12, -40, 24, 4); R.rect(-8, -36, 16, 2, 'brass', 1); });
    top.label = 'upper toggle link'; low.label = 'lower toggle link'; punch.label = 'punch'; lever.label = 'hand lever';
    // checks: the punch hangs from the toggle exactly (punch pin = joint - sqrt(L^2 - joint x^2) below it, on the centre line), so as the
    // lever pulls the joint toward the straight line the punch goes down, ever more slowly; the link stays horizontal-ish and full length
    const joint = () => { const a = top.body.getAngle(); return [L * Math.cos(a), 30 + L * Math.sin(a)]; };
    m.touch('punch hangs from the toggle joint', () => { const [jx, jy] = joint(), q = punch.body.getPosition(); return (q.y + 6) - (jy - Math.sqrt(L * L - jx * jx)); }, 0.05);
    m.touch('punch stays on its centre line', () => punch.body.getPosition().x, 0.02);
    m.rel('joint moves toward straight: punch descends', mm => -Math.abs(joint()[0]), mm => -(punch.body.getPosition().y), 0.3, 0.9);
    m.setView(-30, -44, 52, 36);
  };
})();
