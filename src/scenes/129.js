/* No. 129. */
(function () {
  'use strict';
  const { S } = window.SceneKit;
  S[129] = m => { // Chinese windlass: the rope pays off the large part of the drum as it winds on to the small part, so the pulley in
    // the bight rises by half the difference of the circumferences per turn. Here the crank turns anticlockwise: the load falls.
    const r1 = 9, r2 = 6, rq = (r1 + r2) / 2, xq = (r2 - r1) / 2, y0 = -10;
    const dr = m.kin(0, 20, 0, 1);
    m.draw(dr, R => { R.circle(0, 0, r1, 'wood', 1.2); R.circle(0, 0, r2, 'wood', 1); R.line(0, r2 * 0.4, 0, r1 - 0.8, 1.2); R.arm(17, 2.4, 'iron'); });
    m.addPin(dr, m.ground, 0, 20); m.script(dr, ph => ({ x: 0, y: 20, a: ph }));
    m.baseSpeed = 1; m.swing = [-5, 5];
    const yOf = ph => y0 - ph * (r1 - r2) / 2;
    m.drawOver(R => { const ph = m.phase(), y = yOf(ph); R.rope([[-r1, 20], [-r1, y]]); R.rope([[r2, 20], [r2, y]]);
      const g = R.g; g.save(); g.translate(xq, y); g.rotate(ph); R.pulley(rq - 0.6, 'iron', 0); g.restore(); R.circle(xq, y, rq, null, 1.2); R.line(xq, y, xq, y - rq - 3, 2); R.weight(xq, y - rq - 3, 10, 8); });
    m.drawUnder(R => { R.rect(-15, 12, 3, 30, 'wood', 1); R.rect(12, 12, 3, 30, 'wood', 1); R.ground(-20, 42, 20, 42); });
    m.rel('load moves half the difference of the two radii', mm => mm.phase(), mm => yOf(mm.phase()), -(r1 - r2) / 2);
    m.setView(-34, -44, 34, 44);
    m.measure('Rise per turn', () => 'π × (D − d) ÷ 2');
  };
})();
