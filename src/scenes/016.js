/* No. 16. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, CEIL, ropes } = window.SceneKit;
  // 16: Spanish barton, first form, as Brown draws it (all pulleys radius r, every strand vertical):
  // rope 1 (the hauling rope): from the eye in the ceiling down the left of C, under C, up C's right side to B's left side, over B,
  //   down B's right side to the hand.
  // rope 2: from C's strap up to A's left side, over A (hooked to the ceiling), down A's right side to B's strap: B hangs from it.
  // Strands: rope 2 gives dC + dB = 0 (B falls as C rises); rope 1 gives -2 dC + 2 dB - dh = 0, so dC = -dh / 4:
  // the hand pulls 4 for every 1 the weight rises.
  S[16] = m => {
    const r = 4.5, x0 = -4.5, amp = 18;
    const el = { k: { x: x0 - r, y: CEIL, fixed: true }, A: { x: x0 + r, y: 30, r, fixed: true, hook: CEIL }, B: { x: x0 + 2 * r, y: 16, r },
      C: { x: x0, y: -4, r, hangLoad: true, weight: [12, 9] }, h: { x: x0 + 3 * r, y: -14, hand: true } };
    ropes(m, { ceiling: [-18, 18, CEIL], load: 'C', view: [-26, -36, 26, 44], amp, el,
      ropes: [['k', 'C:l', 'B:l', 'h'], ['C', 'A:l', 'B']] });
    // the solved advantage, as the scene reports it (hand travel per unit of load travel; negative would mean the load falls)
    const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = t => -amp * (0.5 - 0.5 * Math.cos(t)), handY = mm => el.h.y + dh(mm.phase()), loadY = mm => el.C.y - dh(mm.phase()) / ma;
    m.rel('load rises a quarter of the hand travel (4 strands)', handY, loadY, -1 / 4);
    m.touch('B stays clear of C', mm => Math.max(0, 2 * r + 2 - ((el.B.y + dh(mm.phase()) / ma) - loadY(mm))), 0.01);
  };
})();
