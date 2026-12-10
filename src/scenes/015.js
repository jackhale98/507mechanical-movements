/* No. 15. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, CEIL, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n); };
  // 15: White's pulleys: each block is one solid piece with grooves of radius 2, 4, 6 (top) and 1, 3, 5 (bottom), in proportion
  // to the speeds of the strands, so every groove of a block turns at the same rate and nothing slips
  S[15] = m => { const u = 1.4, top = 30, bot = -6;
    ropes(m, { ceiling: [-14, 14, CEIL], amp: 12, load: 'b1', view: [-26, -40, 24, 44],
      el: { t3: { x: 0, y: top, r: 6 * u, fixed: true, hook: CEIL }, t2: { x: 0, y: top, r: 4 * u, fixed: true }, t1: { x: 0, y: top, r: 2 * u, fixed: true },
        b3: { x: 0, y: bot, r: 5 * u, grp: 'L' }, b2: { x: 0, y: bot, r: 3 * u, grp: 'L' }, b1: { x: 0, y: bot, r: 1 * u, grp: 'L', hangLoad: true, weight: [12, 8] },
        k: { x: -u, y: top, fixed: true }, h: { x: -6 * u - 6, y: -20, hand: true } },
      ropes: [['k', 'b1:l', 't1:r', 'b2:l', 't2:r', 'b3:l', 't3:r', 'h']] });
    ropeCheck(m, 12, 6, 'six strands hold the lower block');
  };
})();
