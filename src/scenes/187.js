/* No. 187: disengaging the eccentric-rod, a modification of No. 186: a lever on the rod with its handle lying along the rod's top. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  /* Brown's figure: the rod's end with its gab on the valve-arm's pin; a lever pivoted on the rod beside the gab, its curved part
     (dotted) behind the rod over the pin, its handle running to the right along the rod's top. Built with No. 186's movement: the
     lever's blade swings into the gab's mouth and wedges the rod up off the pin; here the handle hangs down while the rod is in gear
     and is laid along the rod's top, under a spring clip, to hold it out of gear. */
  const kind = {
    draw(m, c) {
      const { Lr, hr, rp, ext, lev, rod, E, rodAng } = c, Fp = [Lr - 4.4, -hr + 0.7], k0 = -1.15, k1 = 0;
      const lever = m.kin(0, 0, 0, 4); lever.label = 'lever and handle';
      const blade = [[-0.9, 0.9], [4.4 + rp + 0.5, 0.9], [4.4 + rp + 0.9, -0.2], [4.4 + rp + 0.5, -0.7], [-0.9, -0.7]];
      // the handle: up and over the rod to lie along its top when the blade is in
      const hd = [[-0.6, 0.6], [0.4, 3.6], [3, hr + 2.4 - 0.7 + 1.2], [17, hr + 2.4 - 0.7 + 1.2], [18.2, hr + 2.4 - 0.7 + 0.4], [17, hr + 2.4 - 0.7 - 0.6], [3.4, hr + 2.4 - 0.7 - 0.6], [1.6, 2.6], [0.8, -0.2]];
      m.draw(lever, R => { R.poly(hd, 'steel', 1.1); R.poly(blade, 'steel', 1.1); R.circle(0, 0, 0.9, 'steel', 1); R.circle(0, 0, 0.35, 'paper', 0.8); });
      m.script(lever, th => { const e = E(th), a = rodAng(th), kk = k0 + (k1 - k0) * lev(th); return { x: e[0] + Fp[0] * Math.cos(a) - Fp[1] * Math.sin(a), y: e[1] + Fp[0] * Math.sin(a) + Fp[1] * Math.cos(a), a: a + kk }; });
      // the clip on the rod's top that holds the handle down
      m.draw(rod, R => { const x = Lr + ext - 4; R.rect(x - 0.6, hr, 1.2, 3.6, 'steel', 0.9); R.rect(x - 2.6, hr + 3.0, 2.6, 0.8, 'steel', 0.9); });
    },
    right: 6
  };
  S[187] = m => S[186].make(kind)(m);
  S[187].params = S[186].params;
  S[187].feasible = S[186].feasible;
  S[187].note = 'Brown does not show how the lever lifts the gab. As in No. 186, its blade is taken to swing into the gab’s mouth, wedging the rod up off the pin and closing the mouth so the rod rides over the pin; laying the handle along the rod’s top, under a clip, holds it there.';
})();
