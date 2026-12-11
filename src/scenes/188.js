/* No. 188: disengaging the eccentric-rod, a modification of No. 186: the handle is a long spring bow fixed to the rod, caught in the notch a. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  /* Brown's figure: a long bow of spring steel fixed to the rod by a bolt well back from the gab, rising in a loop and coming down to a
     lever by the gab; the notch a on the bow's inner edge. Built with No. 186's movement: the lever's blade swings into the gab's
     mouth and wedges the rod up off the pin; the bow, pressed down and let spring back under the notch a, holds the lever there. */
  const kind = {
    draw(m, c) {
      const { Lr, hr, rp, ext, lev, rod, E, rodAng } = c, Fp = [Lr - 4.4, -hr + 0.7], k0 = -0.9, k1 = 0;
      const lever = m.kin(0, 0, 0, 4); lever.label = 'lever';
      const blade = [[-0.9, 0.9], [4.4 + rp + 0.5, 0.9], [4.4 + rp + 0.9, -0.2], [4.4 + rp + 0.5, -0.7], [-0.9, -0.7]];
      // the lever's arm, up and back to where the bow takes hold of it
      m.draw(lever, R => { R.poly([[-0.7, 0.6], [-6.5, 5.5], [-7.6, 4.4], [0.4, -0.6]], 'steel', 1); R.poly(blade, 'steel', 1.1); R.circle(0, 0, 0.9, 'steel', 1); R.circle(0, 0, 0.35, 'paper', 0.8); R.circle(-7, 5, 0.9, 'steel', 1); });
      const pose = th => { const e = E(th), a = rodAng(th), kk = k0 + (k1 - k0) * lev(th); return { x: e[0] + Fp[0] * Math.cos(a) - Fp[1] * Math.sin(a), y: e[1] + Fp[0] * Math.sin(a) + Fp[1] * Math.cos(a), a: a + kk }; };
      m.script(lever, pose);
      // the bow: fixed by a bolt on the rod, a loop up and back, its end following the lever's arm (in the rod's frame)
      m.drawOver(R => { const th = m.phase(), e = E(th), a = rodAng(th), q = pose(th), g = R.g, end = [q.x + (-7) * Math.cos(q.a) - 5 * Math.sin(q.a), q.y + (-7) * Math.sin(q.a) + 5 * Math.cos(q.a)];
        g.save(); g.translate(e[0], e[1]); g.rotate(a); const ex = Math.cos(-a) * (end[0] - e[0]) - Math.sin(-a) * (end[1] - e[1]), ey = Math.sin(-a) * (end[0] - e[0]) + Math.cos(-a) * (end[1] - e[1]), b = 14;
        g.beginPath(); g.moveTo(b, hr); g.bezierCurveTo(b - 12, hr + 18, b + 2, hr + 26, b + 16, hr + 16); g.bezierCurveTo(b + 22, hr + 12, ex + 2, ey + 10, ex, ey);
        g.strokeStyle = R.col('ink'); g.lineWidth = 1.4 + R.lw(2.2); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = 1.4; g.stroke();
        R.rect(b - 1.4, hr, 2.8, 1.2, 'iron', 0.9); R.circle(b, hr + 0.6, 0.5, 'paper', 0.7);
        R.text('a', b + 20, hr + 9, { size: 10 }); g.restore(); });
    },
    top: 12, right: 4
  };
  S[188] = m => S[186].make(kind)(m);
  S[188].params = S[186].params;
  S[188].feasible = S[186].feasible;
  S[188].note = 'Brown does not show how the bow lifts the gab. As in No. 186, a blade on a lever by the gab is taken to swing into the gab’s mouth, wedging the rod up off the pin and closing the mouth; the spring bow, caught in its notch a, holds the lever over.';
})();
