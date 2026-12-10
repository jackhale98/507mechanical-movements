/* No. 487. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, waterWheel } = window.SceneKit;
  S[487] = m => { // paddle wheel: turning clockwise, the floats at the bottom press backward (-x) on the water and the vessel goes
    // forward (+x); the water, seen from the vessel, streams backward, more slowly than the floats (the floats slip in the water)
    waterWheel(m, 'paddle'); const w = m.driver, R0 = 28; w.label = 'paddle wheel';
    const water = mm => 10 * mm.phase(); // the streak marks' x travel (kit.waterWheel moves them 10 per radian of the wheel)
    m.rel('the water streams backward relative to the vessel, 10 per radian', w, water, 10);
    m.touch('the bottom floats move backward (-x) and faster than the water: they push it back', () => { const om = Math.sign(m.baseSpeed), vFloat = om * (R0 + 4), vWater = om * 10;
      return Math.max(0, vFloat) + Math.max(0, Math.abs(vWater) - Math.abs(vFloat)); }, 0.001);
  };
})();
