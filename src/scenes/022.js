/* No. 22: movable pulleys each in its own cord. Parametric (Tune panel): number of movable pulleys, pulley radius. */
(function () {
  'use strict';
  const { S, CEIL, ropes } = window.SceneKit;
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
  // 22: each movable pulley hangs in its own cord from the ceiling, so each one doubles the effect (Brown: 2 x 2 x 2 = 8 with three)
  S[22] = m => { const { n, r } = m.params, el = { A: { x: 12, y: 30, r, fixed: true, hook: CEIL }, h: { x: 12 + r, y: -16, hand: true } }, rp = [];
    for (let i = 1; i <= n; i++) { const x = 4 - 6 * (i - 1), y = 16 - 12 * (i - 1);
      el['P' + i] = Object.assign({ x, y, r }, i === n ? { hangLoad: true, weight: [12, 8] } : {}); el['k' + i] = { x: x - r, y: CEIL, fixed: true };
      rp.push(i === 1 ? ['k1', 'P1:l', 'A:l', 'h'] : ['k' + i, 'P' + i + ':l', 'P' + (i - 1)]); }
    const yLow = 16 - 12 * (n - 1) - r - 22;
    const { lengths } = ropes(m, { ceilings: [[Math.min(-16, 4 - 6 * (n - 1) - r - 4), 2, CEIL], [6, 18, CEIL]], ceiling: true, load: 'P' + n, view: [Math.min(-26, 4 - 6 * (n - 1) - 14), Math.min(-40, yLow), 26, 44], amp: 18, el, ropes: rp });
    ropeCheck(m, 18, 2 ** n, 'Brown: 2 multiplied by itself once for each of the ' + n + ' movable pulleys');
    ropeAnalysis(m, 18);
    m.analysis.extra.push({ label: 'Cord needed in all, load at its lowest', unit: 'mm', reduce: 'value', fn: () => lengths.reduce((a, b) => a + b, 0), digits: 0 });
    // force: about 95% at the fixed pulley and at each movable one: the load is pull × e(1 + e)^n (2^n without friction)
    { const e = 0.95, eff = e * (1 + e) ** n / 2 ** n;
      m.analysis.input.effort = { value: 200, label: 'Hand pull on the rope' }; m.analysis.eff = eff;
      m.analysis.notes.push(`Efficiency allowed for: about 95% at each of the ${n + 1} pulleys, so the load is the pull × ${(e * (1 + e) ** n).toFixed(2)} rather than ${2 ** n}: ${Math.round(eff * 100)}%.`); } };
  S[22].params = [
    { key: 'n', label: 'Movable pulleys', min: 1, max: 4, step: 1, value: 3, unit: '' },
    { key: 'r', label: 'Pulley radius', min: 2.5, max: 5.5, step: 0.5, value: 4.5, unit: 'mm' }
  ];
})();
