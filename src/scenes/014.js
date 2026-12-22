/* No. 14: blocks and tackle. Parametric (Tune panel): sheaves in each block, sheave radius. */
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
  // 14: blocks and tackle, n sheaves in each block (Brown draws four), shown side by side; the rope runs from the upper block's eye down
  // and up round each pair in turn, so 2n strands hold the lower block
  S[14] = m => { const { n, r } = m.params, sp = 2 * r + 0.4, x0 = -(n - 1) / 2 * sp, top = 30, bot = -8, el = {}, rope = ['a'];
    for (let i = 1; i <= n; i++) { const x = x0 + (i - 1) * sp;
      el['t' + i] = { x, y: top, r, fixed: true }; el['b' + i] = { x, y: bot, r, grp: 'L' };
      rope.push('b' + i + ':l', 't' + i + ':l'); }
    el.a = { x: x0 - r, y: top, fixed: true }; const wl = n * sp + 4, xr = x0 + (n - 1) * sp + r;
    el.load = { x: 0, y: bot - r - 3, grp: 'L', weight: [wl, 9] }; el.h = { x: wl / 2 + 6, y: -18, hand: true }; rope.push('h'); // the fall slants out clear of the load, as Brown draws it
    // the four sheaves of a block turn on one pin in one shell: a strap across them, hung from the ceiling by its middle, or carrying the load
    const strap = (R, y, up) => { const e = r + 2.2, d = up ? 1 : -1; R.line(0, y + d * e, 0, up ? CEIL : y - r - 3, 1.8);
      for (const s of [-1, 1]) R.rect(s * (xr + 0.9) - 0.6, Math.min(y - d * 0.9, y + d * e), 1.2, e + 0.9, 'steel', 0.9);
      R.rect(-xr - 1.5, y + d * e - (up ? 0 : 1.2), 2 * xr + 3, 1.2, 'steel', 0.9); R.rect(-xr - 1.5, y - 0.45, 2 * xr + 3, 0.9, 'steel', 0.8); };
    const w = Math.max(26, el.h.x + 5);
    const { lengths } = ropes(m, { ceiling: [-Math.max(16, n * sp / 2 + 4), Math.max(16, n * sp / 2 + 4), CEIL], amp: 24, load: 'load', over: (R, t, Y) => { strap(R, top, true); strap(R, Y(el.b1, t), false); }, view: [-w, -46, w, 44], el, ropes: [rope] });
    ropeCheck(m, 24, 2 * n, 'Brown: twice the number of pulleys in the lower block');
    ropeAnalysis(m, 24);
    m.touch('the load hangs from the middle of the lower block', () => (el.b1.x + el['b' + n].x) / 2 - el.load.x, 1e-6);
    m.touch('the hauling rope runs down clear of the load', () => Math.max(0, wl / 2 + 2 - el.h.x), 1e-6);
    m.analysis.extra.push({ label: 'Rope in the tackle, load at its lowest', unit: 'mm', reduce: 'value', fn: () => lengths[0], digits: 0 });
    // force: a hand on the hauling end; each of the 2n sheaves passes on about 95% (pins and rope stiffness), so the load is
    // pull × (e + e² + … + e^2n), counting from the sheave the hand's rope leaves
    { const e = 0.95, k = 2 * n, eff = e * (1 - e ** k) / ((1 - e) * k);
      m.analysis.input.effort = { value: 200, label: 'Hand pull on the rope' }; m.analysis.eff = eff;
      m.analysis.notes.push(`Efficiency allowed for: about 95% at each of the ${k} sheaves, so the load is the pull × (0.95 + 0.95² + … + 0.95^${k}) = ${(eff * k).toFixed(2)} times the pull, ${Math.round(eff * 100)}% of the ideal ${k}.`); } };
  S[14].params = [
    { key: 'n', label: 'Sheaves in each block', min: 1, max: 6, step: 1, value: 4, unit: '' },
    { key: 'r', label: 'Sheave radius', min: 1.5, max: 4, step: 0.1, value: 2.3, unit: 'mm' }
  ];
})();
