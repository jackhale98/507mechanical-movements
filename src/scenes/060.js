/* No. 60. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, band, drumSide, shiftScene, stages } = window.SceneKit;
  S[60] = m => { // two speeds by belts: on the upper (driving) shaft a large and a small drum; on the lower shaft, for each band, a fast and a
    // loose pulley. One band always runs on a fast pulley, the other on its loose one; shifting both changes which drum drives.
    const w0 = 0.9, rL = 9, rS = 6, rp = 7, yU = 24, yD = -6;
    const st = (quick, label) => { const w = { up: w0, out: w0 * (quick ? rL : rS) / rp }; w.looseL = quick ? 0 : w0 * rL / rp; w.looseR = quick ? w0 * rS / rp : 0; return { w, band: quick ? [-16, 24] : [-24, 16], label }; };
    shiftScene(m, { view: [-40, -24, 40, 40], labelY: -20,
      stages: [st(false, 'small drum drives: slow'), st(true, 'large drum drives: quick')],
      checks: [['slow: 6 : 7', 'up', 'out', rS / rp, s2 => s2 === 0], ['quick: 9 : 7', 'up', 'out', rL / rp, s2 => s2 === 1]],
      draw: (R, t, A, st2, pv, f) => {
        R.rect(-38, yU - 1.2, 76, 2.4, 'steel', 0.9); R.rect(-38, yD - 1.2, 76, 2.4, 'steel', 0.9);
        drumSide(R, -20, yU, 18, 2 * rL, -A('up'), { r: rL, shaft: false }); drumSide(R, 20, yU, 18, 2 * rS, -A('up'), { r: rS, shaft: false });
        drumSide(R, -24, yD, 7.6, 2 * rp, -A('looseL'), { r: rp, shaft: false, fill: 'steel' }); drumSide(R, -16, yD, 7.6, 2 * rp, -A('out'), { r: rp, shaft: false });
        drumSide(R, 16, yD, 7.6, 2 * rp, -A('out'), { r: rp, shaft: false }); drumSide(R, 24, yD, 7.6, 2 * rp, -A('looseR'), { r: rp, shaft: false, fill: 'steel' });
        const bl = pv.band[0] + (st2.band[0] - pv.band[0]) * f, br = pv.band[1] + (st2.band[1] - pv.band[1]) * f;
        R.rect(bl - 2.6, yD + rp, 5.2, yU - rL - yD - rp, 'band', 1); R.rect(br - 2.6, yD + rp, 5.2, yU - rS - yD - rp, 'band', 1);
        R.text('loose', -24, yD - 11, { size: 9 }); R.text('fast', -16, yD - 11, { size: 9 }); R.text('fast', 16, yD - 11, { size: 9 }); R.text('loose', 24, yD - 11, { size: 9 }); }
    });
  };
})();
