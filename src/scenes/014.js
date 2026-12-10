/* No. 14. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, CEIL, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n); };
  // 14: blocks and tackle, three sheaves in each block (shown side by side)
  S[14] = m => { ropes(m, { ceiling: [-14, 14, CEIL], amp: 24, load: 'b2', view: [-24, -46, 24, 44],
    el: { t1: { x: -6, y: 30, r: 2.6, fixed: true, hook: CEIL }, t2: { x: 0, y: 30, r: 2.6, fixed: true }, t3: { x: 6, y: 30, r: 2.6, fixed: true },
      b1: { x: -6, y: -8, r: 2.6, grp: 'L' }, b2: { x: 0, y: -8, r: 2.6, grp: 'L', hangLoad: true, weight: [12, 9] }, b3: { x: 6, y: -8, r: 2.6, grp: 'L' },
      a: { x: -8.6, y: 30, fixed: true }, h: { x: 8.6, y: -18, hand: true } },
    ropes: [['a', 'b1:l', 't1:l', 'b2:l', 't2:l', 'b3:l', 't3:l', 'h']] });
    ropeCheck(m, 24, 6, 'Brown: twice the number of pulleys in the lower block'); };
})();
