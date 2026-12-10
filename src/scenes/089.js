/* No. 89. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU } = window.SceneKit;
  S[89] = m => { // eccentric and strap
    const ex = 7, c = m.body(-24, 0, 0); m.hitCircle(c, 11, ex, 0); m.pivot(c, -24, 0);
    m.draw(c, R => { R.circle(ex, 0, 11, 'iron', 1.2); R.circle(0, 0, 2.6, 'steel', 1); });
    const rodL = 46;
    const rod = m.body(-24 + ex, 0, 0); m.hitBox(rod, rodL / 2, 2, rodL / 2, 0, 0, 0.5);
    m.draw(rod, R => { const g = R.g; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.arc(0, 0, 11.3, 0, TAU, true); R.fillStroke('steel', 1.1); R.rect(13.5, -1.8, rodL - 13.5, 3.6, 'steel', 1.1); });
    m.pin(c, rod, -24 + ex, 0, { hidden: true });
    const sl = m.slider({ x: -24 + ex + rodL, y: 0, w: 10, h: 6, travel: 14 });
    m.pin(rod, sl, -24 + ex + rodL, 0);
    m.drive(c, 1.5); c.label = 'eccentric'; rod.label = 'rod'; sl.label = 'slide';
    // checks: the strap stays concentric with the eccentric (centre ex from the shaft), and the slide is where the equivalent crank of
    // radius ex and rod rodL puts it: x = ex cos(a) + sqrt(rodL^2 - (ex sin(a))^2) from the shaft
    m.touch('strap concentric with the eccentric', () => { const a = c.body.getAngle(), q = rod.body.getPosition(); return Math.hypot(q.x - (-24 + ex * Math.cos(a)), q.y - ex * Math.sin(a)); }, 0.05);
    m.touch('slide at the crank-and-rod position', () => { const a = c.body.getAngle(), s = sl.body.getPosition(); return s.x - (-24 + ex * Math.cos(a) + Math.sqrt(rodL * rodL - (ex * Math.sin(a)) ** 2)); }, 0.05);
    m.setView(-42, -22, 46, 22);
  };
})();
