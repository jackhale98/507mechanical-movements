/* No. 22. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, CEIL, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n); };
  // 22: each movable pulley hangs in its own cord from the ceiling, so each one doubles the effect (2 x 2 x 2 = 8)
  S[22] = m => { ropes(m, { ceilings: [[-16, 2, CEIL], [6, 18, CEIL]], ceiling: true, load: 'P3', view: [-26, -40, 26, 44], amp: 18,
    el: { A: { x: 12, y: 30, r: 4.5, fixed: true, hook: CEIL }, P1: { x: 4, y: 16, r: 4.5 }, P2: { x: -2, y: 4, r: 4.5 }, P3: { x: -8, y: -8, r: 4.5, hangLoad: true, weight: [12, 8] },
      k1: { x: -0.5, y: CEIL, fixed: true }, k2: { x: -6.5, y: CEIL, fixed: true }, k3: { x: -12.5, y: CEIL, fixed: true }, h: { x: 16.5, y: -16, hand: true } },
    ropes: [['k1', 'P1:l', 'A:l', 'h'], ['k2', 'P2:l', 'P1'], ['k3', 'P3:l', 'P2']] });
    ropeCheck(m, 18, 8, 'Brown: 2 multiplied by itself once for each of the 3 movable pulleys'); };
})();
