/* No. 19: third system of pulleys. Parametric (Tune panel): number of pulleys. */
(function () {
  'use strict';
  const { S, thirdSystem } = window.SceneKit;
  // the load's travel, from the advantage the scene solved for (hand travel per unit of load travel; negative = the load falls)
  const ropeCheck = (m, amp, n, why) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]());
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.rel('hand pulls down, load rises 1/' + n + ' as far (' + why + ')', dh, mm => -dh(mm) / ma, -1 / n, 0.03, mm => Math.sin(mm.phase()) > 0.05); }; // checked while the hand pulls
  // for the Tune panel: the hand's pull (in and out over the cycle) against the load's rise, and the advantage the rope solution gives
  const ropeAnalysis = (m, amp, extraNotes) => { const ma = parseFloat(m.measures.find(q => q[0] === 'Hand travel per unit of load travel')[1]()), deg = 180 / Math.PI;
    const dh = mm => -amp * (0.5 - 0.5 * Math.cos(mm.phase()));
    m.analysis = {
      input: { label: 'Hand pulled down', unit: 'mm', fn: mm => -dh(mm) },
      outputs: [{ label: 'Load raised', unit: 'mm', fn: mm => -dh(mm) / ma }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Hand travel per unit of load travel', unit: '', reduce: 'value', fn: () => ma, digits: 2 },
        { label: 'Pull at the hand to hold 100 N, without friction', unit: 'N', reduce: 'value', fn: () => 100 / ma, digits: 1 }],
      notes: extraNotes || []
    }; };
  // each cord passes round a small pulley on the weight, so pulley i (from the top) gives 2 x 3^(i-1): the advantage is 3^k - 1
  S[19] = m => { const k = m.params.k, n = 3 ** k - 1; thirdSystem(k, true)(m);
    ropeCheck(m, 22, n, 'each small pulley on the weight takes twice its cord: ' + [...Array(k)].map((_, i) => 2 * 3 ** i).join(' + '));
    ropeAnalysis(m, 22);
    // force: each cord's two bends (its small pulley on the weight, its own pulley) pass on about 95% each; working down from the
    // hand, the weight gets pull × (s^k − 1) with s = 1 + e + e² (s = 3 without friction)
    { const e = 0.95, s = 1 + e + e * e, eff = (s ** k - 1) / n;
      m.analysis.input.effort = { value: 200, label: 'Hand pull on the rope' }; m.analysis.eff = eff;
      m.analysis.notes.push(`Efficiency allowed for: about 95% at each pulley, so the weight is the pull × ${(s ** k - 1).toFixed(1)} rather than ${n}: ${Math.round(eff * 100)}%.`); } };
  S[19].params = [{ key: 'k', label: 'Pulleys (cords)', min: 1, max: 3, step: 1, value: 3, unit: '' }];
})();
