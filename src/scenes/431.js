/* No. 431. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, mod, waterWheel } = window.SceneKit;
  S[431] = m => { // undershot wheel: the stream runs under the wheel and strikes the floats at the bottom
    waterWheel(m, 'under'); const w = m.driver, R0 = 28; w.label = 'wheel';
    // the stream, shown by streaks, runs faster than the floats it drives and the same way: the bottom of a wheel turning anticlockwise
    // moves +x, so the water flows +x at 1.6 times the speed of the float tips
    const vf = (R0 + 4) * m.baseSpeed, vw = 1.6 * vf;
    const water = mm => vw * mm.phase() / m.baseSpeed; // how far the stream has run (+x) while the wheel turned phase
    m.drawOver(R => { const g = R.g; g.save(); g.strokeStyle = R.colors.paper; g.lineWidth = R.lw(1.2);
      for (let k = 0; k < 9; k++) { const x = -46 + mod(water(m) + k * 11, 92), y = -36 + (k % 3) * 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(Math.min(46, x + 5), y); g.stroke(); } g.restore(); });
    // the bottom float tips move +x at (R0 + 4) per radian of anticlockwise turn; the stream must run the same way, faster (here 1.6 x)
    m.rel('the stream runs +x, 1.6 x as fast as the bottom floats', w, water, 1.6 * (R0 + 4));
  };
})();
