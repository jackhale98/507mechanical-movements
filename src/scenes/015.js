/* No. 15: White's pulleys. Parametric (Tune panel): grooves in each block, groove radius unit. */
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
  // 15: White's pulleys: each block is one solid piece with grooves of radius 2, 4, .. 2n units (top) and 1, 3, .. 2n - 1 (bottom), in
  // proportion to the speeds of the strands, so every groove of a block turns at the same rate and nothing slips (Brown: three grooves each)
  S[15] = m => { const { n, u } = m.params, top = 30, bot = -6, el = {}, rope = ['k'];
    for (let i = 1; i <= n; i++) { el['t' + i] = Object.assign({ x: 0, y: top, r: 2 * i * u, fixed: true }, i === n ? { hook: CEIL } : {});
      el['b' + i] = Object.assign({ x: 0, y: bot, r: (2 * i - 1) * u, grp: 'L' }, i === n ? { hangLoad: true, weight: [12, 8] } : {});
      rope.push('b' + i + ':l', 't' + i + ':r'); }
    el.k = { x: -u, y: top, fixed: true }; el.h = { x: -2 * n * u - 6, y: -20, hand: true }; rope.push('h');
    const R = 2 * n * u, w = Math.max(26, R + 12);
    const { lengths } = ropes(m, { ceiling: [-Math.max(14, R + 2), Math.max(14, R + 2), CEIL], amp: 12, load: 'b1', view: [-w, Math.min(-40, bot - (2 * n - 1) * u - 22), Math.max(24, R + 6), 44], el, ropes: [rope] });
    ropeCheck(m, 12, 2 * n, 2 * n + ' strands hold the lower block');
    ropeAnalysis(m, 12);
    m.analysis.extra.push({ label: 'Largest groove, across', unit: 'mm', reduce: 'value', fn: () => 4 * n * u }, { label: 'Rope in the tackle, load at its lowest', unit: 'mm', reduce: 'value', fn: () => lengths[0], digits: 0 });
    m.analysis.input.effort = { value: 200, label: 'Hand pull on the rope' };
    m.analysis.notes.push('Each block turns as one piece on a single pin, so it loses less than a common tackle of six sheaves; no friction is allowed for here.');
  };
  S[15].params = [
    { key: 'n', label: 'Grooves in each block', min: 1, max: 5, step: 1, value: 3, unit: '' },
    { key: 'u', label: 'Groove radius unit', min: 0.8, max: 2.4, step: 0.1, value: 1.4, unit: 'mm' }
  ];
  S[15].feasible = p => 2 * p.n * p.u + (2 * p.n - 1) * p.u > 32 ? 'The two blocks would meet: use fewer grooves or a smaller unit.' : null;
})();
