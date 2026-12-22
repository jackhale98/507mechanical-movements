/* No. 13: analysed in the Tune panel. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n, 0.03, mm => Math.sin(mm.phase()) > 0.05); }; // checked while the hand pulls
  // for the Tune panel: the hand's pull (in and out over the cycle) against the load's rise, and the advantage the rope solution gives.
  // The pulleys pass on about 95% each (pins and rope stiffness); `gain` is the load for a unit pull with that allowed for
  const ropeAnalysis = (m, amp, gain, how) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]()), dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase())), eff = gain / ma;
    m.analysis = {
      input: { label: 'Hand pulled down', unit: 'mm', fn: mm => -dh(mm), effort: { value: 200, label: 'Hand pull on the rope' } },
      outputs: [{ label: 'Load raised', unit: 'mm', fn: mm => -dh(mm) / ma }],
      keys: ['travel', 'ratio'], eff,
      extra: [{ label: 'Hand travel per unit of load travel', unit: '', reduce: 'value', fn: () => ma, digits: 2 },
        { label: 'Pull at the hand to hold 100 N, without friction', unit: 'N', reduce: 'value', fn: () => 100 / ma, digits: 1 }],
      notes: [`Efficiency allowed for: about 95% at each pulley, so the load is the pull × ${how} = ${gain.toFixed(2)} times the pull, ${Math.round(eff * 100)}% of the ideal ${ma}.`]
    }; };
  const E = 0.95;
  S[13] = m => { ropes(m, { ceiling: [-16, 16, 40], load: 'B', view: [-30, -40, 30, 44], amp: 18,
    el: { A: { x: -6, y: 28, r: 6, fixed: true, hook: 40 }, B: { x: 6, y: 0, r: 6, hangLoad: true, weight: [10, 9] }, k: { x: 12, y: 40, fixed: true }, h: { x: -12, y: -10, hand: true } },
    ropes: [['h', 'A:l', 'B:l', 'k']] });
    ropeCheck(m, 18, 2, 'two strands hold the movable pulley');
    ropeAnalysis(m, 18, E + E ** 2, '(0.95 + 0.95²)'); };
})();
