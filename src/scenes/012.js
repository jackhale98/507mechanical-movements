/* No. 12. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n); };
  S[12] = m => { ropes(m, { ceiling: [-12, 12, 40], load: 'W', view: [-30, -40, 30, 44], amp: 16,
    el: { A: { x: 0, y: 28, r: 7, fixed: true, hook: 40 }, W: { x: -7, y: -4, weight: [10, 9] }, h: { x: 7, y: -12, hand: true } },
    ropes: [['W', 'A:l', 'h']] });
    ropeCheck(m, 16, 1, 'one strand: a fixed pulley only turns the pull'); };
})();
