/* No. 40. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, drumSide } = window.SceneKit;
  S[40] = m => { // double-helical (chevron) gears, seen edge-on, one above the other, as Brown draws them.
    // Equal gears, pitch radius 13: they turn opposite ways at the same speed. The two must be of opposite hand, so on the near faces
    // the upper gear's teeth slant one way and the lower's the other, and they meet tooth to tooth at the pitch line between them.
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 1);
    const rP = 13, sl = 3, slU = sl, slL = -sl;
    // near-face travel (+y) of each gear: upper turning positively, its near face rises; the lower turns the other way and its near face falls
    const upAng = ph => ph, loAng = ph => -ph, nearU = ph => upAng(ph) * rP, nearL = ph => loAng(ph) * rP;
    m.drawOver(R => { const a = m.phase(); const o = { r: 6, fill: 'brass', teeth: true, pitch: 2.4, pattern: 'chevron' };
      drumSide(R, 0, rP, 12, 2 * rP, nearU(a) / 6, Object.assign({}, o, { slant: slU, shaft: true })); drumSide(R, 0, -rP, 12, 2 * rP, nearL(a) / 6, Object.assign({}, o, { slant: slL }));
      for (const y of [rP, -rP]) { R.rect(-22, y - 1.6, 10, 3.2, 'steel', 1); R.rect(12, y - 1.6, 10, 3.2, 'steel', 1); } });
    const ph = mm => mm.phase();
    m.rel('the lower gear turns the other way at the same speed', mm => upAng(ph(mm)), mm => loAng(ph(mm)), -1);
    // at the pitch line the upper's surface comes toward us from behind and so must the lower's: their near faces move apart equally
    m.rel('pitch surfaces move together at the mesh', mm => nearU(ph(mm)), mm => -nearL(ph(mm)), 1);
    m.touch('opposite hands: the slants mirror at the pitch line', () => slU + slL, 0.001);
    m.setView(-30, -30, 30, 30);
  };
})();
