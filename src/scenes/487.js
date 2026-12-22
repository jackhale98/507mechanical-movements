/* No. 487: paddle-wheel: its floats press backward on the water and drive the vessel forward. */
(function () {
  'use strict';
  const K = window.SceneKit, { S, PI, TAU, mod } = K;
  /* Brown's figure: the wheel alone, eight floats on eight spokes, bolted to a ring. Turning clockwise, the floats at the bottom press
     backward (-x) on the water and the vessel goes forward (+x); seen from the vessel the water streams backward, more slowly than the
     floats, which slip in it. */
  S[487] = m => {
    const { n, dip, slip } = m.params, ri = 24, Rf = 33, om = 0.8, sea = -Rf + dip, vw = (1 - slip / 100) * Rf;   // the water's speed past the vessel, per radian of the wheel
    const w = K.waterWheel(m, { ri, spokes: n, speed: -om, hit: 27, draw: R => { for (let i = 0; i < n; i++) { R.g.save(); R.g.rotate(i / n * TAU); R.rect(ri - 6, -1, Rf - ri + 6, 2, 'wood', 1); R.g.restore(); } } });
    w.label = 'paddle wheel';
    const water = mm => vw * mm.phase();                                 // the water's travel past the vessel (backward, as the phase falls)
    m.drawUnder(R => { R.g.fillStyle = R.colors.water; R.g.globalAlpha = 0.85; R.g.fillRect(-60, -Rf - 12, 120, sea + Rf + 12); });
    m.drawOver(R => { const g = R.g; g.save(); g.strokeStyle = R.colors.paper; g.lineWidth = R.lw(1.2);
      for (let k = 0; k < 9; k++) { const x = -60 + mod(water(m) + k * 13.3, 120), y = sea - 1.5 - (k % 3) * (sea + Rf + 6) / 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y); g.stroke(); } g.restore();
      R.arrowArc(0, 0, Rf + 3.5, 0.62 * PI, 0.4 * PI); R.line(26, sea + 5, 40, sea + 5, 1.4, 'accent'); R.poly([[42, sea + 5], [39, sea + 6.3], [39, sea + 3.7]], 'accent', 0.1); R.text('vessel', 34, sea + 8.4, { size: 9 }); });
    const ang = i => w.body.getAngle() - PI / 2 + i / n * TAU;             // a float's place, from +x; float 0 starts at the bottom
    const wet = i => { const s = Math.sin(ang(i)); return s < 0 ? Math.max(0, Rf - sea / s) : 0; };   // length of the float under water
    // a float pushes the water back with the square of its speed through it; the thrust is the part of that push along the course
    const push = i => { const L = wet(i); if (!L) return 0; const a = ang(i), r = Rf - L / 2, v = r - vw * -Math.sin(a); return v * Math.abs(v) * L * -Math.sin(a); };
    const v0 = Rf - dip / 2 - vw, ref = Math.max(1e-6, v0 * v0 * dip), thrust = () => { let s = 0; for (let i = 0; i < n; i++) s += push(i); return s / ref; };
    // ---- what must hold
    m.rel('the water streams backward past the vessel, more slowly than the floats by the slip', w, water, vw);
    m.touch('the bottom floats move backward (−x) and faster than the water: they push it back', () => Math.max(0, m.baseSpeed) + Math.max(0, vw - Rf), 0.001);
    m.measure('Vessel’s speed ÷ float-tips’', () => (1 - slip / 100).toFixed(2));
    m.setView(-46, -Rf - 9, 46, Rf + 6);
    m.analysis = {
      force: false, // no force block: the thrust comes from driving the water back, and is the output plotted
      input: { label: 'Wheel (clockwise)', unit: '°', fn: () => -w.body.getAngle() * 180 / PI }, cycle: -TAU,
      outputs: [{ label: 'Thrust of all the floats, ÷ that of one upright at the bottom', unit: '×', fn: thrust }, { label: 'One float, length under water', unit: 'mm', fn: () => wet(0) }, { label: 'One float’s lean from upright in the water', unit: '°', fn: () => wet(0) ? K.wrap(ang(0) + PI / 2) * 180 / PI : 0 }],
      keys: [],
      extra: [{ label: 'Thrust, least (× one float at the bottom)', unit: '×', reduce: 'min', fn: thrust }, { label: 'Thrust, greatest', unit: '×', reduce: 'max', fn: thrust }, { label: 'Floats lean on entering the water by', unit: '°', reduce: 'value', fn: () => Math.acos(-sea / Rf) * 180 / PI }, { label: 'Best share of the wheel’s work that drives the vessel', unit: '%', reduce: 'value', fn: () => 100 - slip }],
      notes: ['A float is of most use upright, at the bottom. Entering and leaving the water it leans, and spends part of its push in striking the water down or lifting it: the deeper the wheel is sunk, the worse. Feathering paddles (No. 488) keep the floats upright.', 'The floats must run faster than the vessel, or they would not press the water back at all; that difference is the slip.']
    };
  };
  S[487].params = [
    { key: 'n', label: 'Floats', min: 6, max: 16, step: 1, value: 8, unit: '' },
    { key: 'dip', label: 'Depth of the lowest float in the water', min: 5, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'slip', label: 'Slip', min: 5, max: 50, step: 5, value: 25, unit: '%' }
  ];
})();
