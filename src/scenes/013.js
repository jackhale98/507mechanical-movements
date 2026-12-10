/* No. 13. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n); };
  S[13] = m => { ropes(m, { ceiling: [-16, 16, 40], load: 'B', view: [-30, -40, 30, 44], amp: 18,
    el: { A: { x: -6, y: 28, r: 6, fixed: true, hook: 40 }, B: { x: 6, y: 0, r: 6, hangLoad: true, weight: [10, 9] }, k: { x: 12, y: 40, fixed: true }, h: { x: -12, y: -10, hand: true } },
    ropes: [['h', 'A:l', 'B:l', 'k']] });
    ropeCheck(m, 18, 2, 'two strands hold the movable pulley'); };
})();
