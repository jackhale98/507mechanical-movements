/* No. 438: Barker's mill: water led down a hollow upright escapes sideways from the ends of its arms, and its reaction turns the arms the other way. */
(function () {
  'use strict';
  const K = window.SceneKit, { S, PI, TAU, mod, clamp } = K;
  /* Brown's figure: a chute pours into a funnel at the head of a hollow upright shaft, held by a collar on a bracket from the wall and
     standing on a step; four hollow arms at its foot, their ends turned square to the arm, from which the water escapes. Seen from the
     side and a little from above, so the arms swing round in a flat oval. */
  S[438] = m => {
    const { La, H, ku } = m.params, kz = 0.3, w = 1.2, rp = 3.2, yF = H + 3, yN = H - 5;    // H: the head, from the arms up to the water in the funnel
    // arm k's end in plan (x across the page, z towards us), and the way its jet leaves it: square to the arm, against its motion
    const ang = (t, k) => 0.35 + w * t + k * PI / 2, tip = (t, k) => [La * Math.cos(ang(t, k)), La * Math.sin(ang(t, k))], jet = (t, k) => [Math.sin(ang(t, k)), -Math.cos(ang(t, k))];
    const P = (x, z, y = 0) => [x, y - kz * z];                          // the page: what is nearer to us is lower
    m.baseSpeed = 1;
    // speeds as shares of the speed the head alone would give: the arms' whirling adds to the pressure at the nozzles
    const vr = Math.sqrt(1 + ku * ku), eff = 2 * ku * (vr - ku), left = (vr - ku) ** 2;
    const arm = (R, t, k) => { const [x, z] = tip(t, k), [jx, jz] = jet(t, k), g = R.g, a = P(0, 0), b = P(x, z), c = P(x + 3.6 * jx, z + 3.6 * jz);
      // the jet: thrown back from the nozzle, slower over the ground than from the arm, and falling
      g.save(); g.fillStyle = R.colors.water; const vj = 9 * (vr - ku) + 1.5; for (let i = 0; i < 16; i++) { const f = mod(i / 16 + t * 1.1, 1), d = vj * f, q = P(x + (3.6 + d) * jx, z + (3.6 + d) * jz, -15 * f * f); if (q[1] < -15.2) continue; g.globalAlpha = 1 - 0.7 * f; g.beginPath(); g.arc(q[0], q[1], 0.55 + 0.5 * f, 0, TAU); g.fill(); } g.restore();
      for (const [c1, wd] of [['ink', 3.6], ['steel', 2.7], ['water', 1.1]]) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.strokeStyle = R.col(c1); g.lineWidth = wd; g.lineJoin = 'round'; g.lineCap = 'butt'; g.stroke(); } };
    const far = t => [0, 1, 2, 3].filter(k => tip(t, k)[1] < 0), near = t => [0, 1, 2, 3].filter(k => tip(t, k)[1] >= 0).sort((a, b) => tip(t, a)[1] - tip(t, b)[1]);
    m.drawUnder(R => { const t = m.phase(), g = R.g;
      // the wall with the bracket and its collar, the step, and the chute
      const xw = La + 10; R.hatchPoly([[xw, -16], [xw + 5, -16], [xw + 5, H + 14], [xw, H + 14]], 1.6);
      R.poly([[rp, yN - 5], [xw, yN - 5], [xw, yN - 9], [xw - 1.6, yN - 9], [xw - 1.6, yN - 6.8], [rp, yN - 6.8]], 'iron', 1);
      R.rect(-5, -16, 10, 5, 'wood', 1.1); R.ground(-La - 8, -16, xw, -16);
      R.poly([[2.5, yF + 5], [xw + 5, yF + 14], [xw + 5, yF + 15.6], [2.5, yF + 6.6]], 'wood', 1); g.fillStyle = R.colors.water; R.path([[2.5, yF + 6.6], [xw + 5, yF + 15.6], [xw + 5, yF + 17.6], [2.5, yF + 8.4]]); g.fill();
      g.beginPath(); g.moveTo(2.5, yF + 8.4); g.quadraticCurveTo(-1.5, yF + 6.4, -2, H); g.lineTo(1.4, H); g.quadraticCurveTo(1.4, yF + 5.4, 2.5, yF + 6.6); g.fill();
      for (const k of far(t)) arm(R, t, k); });
    m.drawOver(R => { const t = m.phase(), g = R.g;
      // the hollow shaft and funnel in section, full of water down to the arms, and a mark on it that shows it turning
      R.poly([[-10, yF], [-rp, yN], [-rp, -5], [0, -11], [rp, -5], [rp, yN], [10, yF]], 'steel', 1.2);
      const xl = rp - 1 + (H - yN) / (yF - yN) * (10 - rp); g.fillStyle = R.colors.water; R.path([[-xl, H], [-rp + 1, yN], [-rp + 1, -3], [rp - 1, -3], [rp - 1, yN], [xl, H]]); g.fill();
      const mk = Math.sin(w * t); if (Math.cos(w * t) > 0) R.line(mk * rp * 0.9, -4, mk * rp * 0.9, yN, 1); R.rect(-rp - 1, yN - 7.2, 2 * rp + 2, 2.6, 'iron', 1);
      for (const k of near(t)) arm(R, t, k);
      R.text('the arms turn against the jets', 0, -20, { size: 9.5 }); });
    // ---- what must hold
    m.touch('each jet points against its arm’s motion', mm => { const t = mm.phase(), e = 1e-3; let d = 0; for (let k = 0; k < 4; k++) { const a = tip(t - e, k), b = tip(t + e, k), j = jet(t, k); d = Math.max(d, Math.abs(((b[0] - a[0]) * j[0] + (b[1] - a[1]) * j[1]) / (2 * e * w * La) + 1)); } return d; }, 0.01);
    m.touch('the work given, and the speed left in the water, make up the energy of the head', () => eff + left - 1, 1e-9);
    m.measure('Arms’ speed at the nozzles ÷ speed due to the head', () => ku.toFixed(2));
    m.setView(-La - 12, -22, La + 15, H + 16);
    // one drop's way from the funnel down the shaft and out along an arm (repeated): the pressure it is under
    const way = mm => mod(mm.phase() / 4, 1), fD = H / (H + La), fN = 0.95, head = f => f < fD ? H * f / fD : f < fN ? H * (1 + (ku * (f - fD) / (fN - fD)) ** 2) : H * (1 + ku * ku) * (1 - ((f - fN) / (1 - fN)) ** 2);   // down the pipe, out along the arm, and through the nozzle, where the pressure is spent in giving the jet its speed
    m.analysis = {
      force: false, // no force block: the reaction of the jets is the effort, worked out in the figures and notes
      input: { label: 'Water’s way, from the funnel to a nozzle', unit: '%', fn: mm => 100 * way(mm) }, cycle: 4,
      outputs: [{ label: 'Pressure in the water, as a head', unit: 'mm', fn: mm => head(way(mm)) }],
      keys: [],
      extra: [{ label: 'Jet’s speed from the nozzle ÷ speed due to the head', unit: '×', reduce: 'value', fn: () => vr }, { label: 'Jet’s speed over the ground ÷ the same', unit: '×', reduce: 'value', fn: () => vr - ku }, { label: 'Water’s energy given to the arms (ideal)', unit: '%', reduce: 'value', fn: () => 100 * eff }],
      notes: ['The pressure grows down the shaft with the depth, and again along the arms, where the whirling throws the water outward. At the nozzle it all turns to speed.', 'The faster the arms run, the less speed the water keeps over the ground, and the more of its energy they get: 2k(√(1 + k²) − k) of it, where k is the nozzles’ speed ÷ the speed due to the head. Standing still they push hardest, and do no work. In practice friction in the arms grows with the speed, and the best is near k = 1.']
    };
  };
  S[438].params = [
    { key: 'La', label: 'Arm length', min: 16, max: 34, step: 1, value: 26, unit: 'mm' },
    { key: 'H', label: 'Head of water above the arms', min: 24, max: 48, step: 1, value: 36, unit: 'mm' },
    { key: 'ku', label: 'Nozzles’ speed ÷ speed due to the head', min: 0, max: 2, step: 0.1, value: 0.8, unit: '' }
  ];
})();
