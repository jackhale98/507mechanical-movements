/* No. 17. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, CEIL, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n); };
  S[17] = m => { ropes(m, { ceiling: [-18, 18, CEIL], load: 'C', view: [-26, -36, 26, 44],
    el: { k: { x: -12, y: CEIL, fixed: true }, A: { x: 1, y: 31, r: 4.5, fixed: true, hook: CEIL }, B: { x: 12, y: 14, r: 4.5 }, C: { x: -7.5, y: -4, r: 4.5, hangLoad: true, weight: [13, 9] }, h: { x: 16.5, y: -12, hand: true } },
    ropes: [['k', 'C:l', 'A:l', 'B'], ['C', 'B:l', 'h']] });
    ropeCheck(m, 18, 5, 'C on 2 strands of the hauling rope and 1 from B; B on 2 strands of the hauling rope'); };
})();
