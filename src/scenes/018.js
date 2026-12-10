/* No. 18. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, CEIL, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n); };
  // 18: two fixed pulleys and one movable
  S[18] = m => { ropes(m, { ceiling: [-16, 16, CEIL], load: 'C', view: [-24, -36, 24, 44],
    el: { A: { x: 0, y: 31, r: 4.5, fixed: true, hook: CEIL }, B: { x: 0, y: 21, r: 3.6, fixed: true }, C: { x: 0, y: -4, r: 4.5, hangLoad: true, weight: [10, 8] }, h: { x: -12, y: 12, hand: true } },
    ropes: [['h', 'A:l', 'C:r', 'B:l', 'C']], over: (R, t, Y) => R.line(0, 26.5, 0, 24.6, 2) });
    ropeCheck(m, 18, 3, 'three strands hold C'); };
})();
