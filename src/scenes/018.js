/* No. 18: analysed in the Tune panel. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, CEIL, ropes } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n, 0.03, mm => Math.sin(mm.phase()) > 0.05); }; // checked while the hand pulls
  // 18: two fixed pulleys and one movable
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
  S[18] = m => { ropes(m, { ceiling: [-16, 16, CEIL], load: 'C', view: [-24, -36, 24, 44],
    el: { A: { x: 0, y: 31, r: 4.5, fixed: true, hook: CEIL }, B: { x: 0, y: 21, r: 3.6, fixed: true }, C: { x: 0, y: -4, r: 4.5, hangLoad: true, weight: [10, 8] }, h: { x: -12, y: 12, hand: true } },
    ropes: [['h', 'A:l', 'C:r', 'B:l', 'C']], over: (R, t, Y) => R.line(0, 26.5, 0, 24.6, 2) });
    ropeCheck(m, 18, 3, 'three strands hold C');
    ropeAnalysis(m, 18, E + E ** 2 + E ** 3, '(0.95 + 0.95² + 0.95³)'); };
})();
