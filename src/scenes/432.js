/* No. 432: breast-wheel: the water enters at about the level of the axle and is carried down between the floats and a curved channel. */
(function () {
  'use strict';
  const K = window.SceneKit, { S, PI, TAU, mod, clamp } = K;
  /* Brown's figure: the water comes from the right, under a sluice, on to the wheel nearly at the level of the axle; the wheel turns
     clockwise (his arrow), so that side goes down. Plain float-boards between two rims, on eight spokes; the spaces between them are made
     into buckets by the breast, a channel curved to the wheel and close to it, from the inlet to the bottom; the water leaves to the left. */
  S[432] = m => {
    const { n, gap, fill } = m.params, R0 = 28, ri = 19, Rb = R0 + gap, pitch = TAU / n, aIn = PI / 2 - 0.05, aOut = PI + 0.1;   // the breast runs from aIn to aOut
    const pol = (r, a) => [r * Math.sin(a), r * Math.cos(a)];             // a clockwise from the top
    // the space between the float at a (under the water) and the next, pitch behind it, closed outside by the breast
    const cell = a => { const o = [pol(ri, a)]; for (let i = 0; i <= 5; i++) o.push(pol(Rb, a - pitch * i / 5)); for (let i = 0; i < 4; i++) o.push(pol(ri, a - pitch + pitch * i / 4)); return o; };
    const whole = K.polyArea(cell(0)), Q = whole * fill / 100, tail = -R0 + 3.5, yIn = Rb * Math.cos(aIn), xIn = Rb * Math.sin(aIn);
    // a space fills as it passes the inlet, and gives its water up to the tail-race as its lower float leaves the end of the breast
    const load = K.bucketLoad(cell, Q, a => clamp((a - aIn) / pitch, 0, 1), a => a < PI ? whole : whole * clamp((aOut + pitch - a) / pitch, 0, 1));
    const w = K.waterWheel(m, { ri, R0, spokes: 8, speed: -0.6, draw: R => { for (let i = 0; i < n; i++) { R.g.save(); R.g.rotate(i * pitch); R.rect(ri - 1.5, -0.7, R0 - ri + 1.5, 1.4, 'wood', 0.9); R.g.restore(); } } });
    const at = i => PI / 2 - w.body.getAngle() + i * pitch, breast = []; for (let i = 0; i <= 40; i++) breast.push(pol(Rb, aIn + (aOut - aIn) * i / 40));
    m.drawUnder(R => { const g = R.g, xe = breast[40][0], ye = breast[40][1];
      R.hatchPoly([[60, yIn]].concat(breast, [[-46, ye - 3], [-46, ye - 8], [60, ye - 8]]), 1.6);
      g.fillStyle = R.colors.water;
      // the head water, running in under the sluice; the tail-water, standing against the breast and running off to the left
      R.path([[60, yIn], [xIn - 0.4, yIn], [xIn - gap - 2, yIn + 0.6], [xIn - gap - 0.5, yIn + 2.4], [xIn + 5, yIn + 3.6], [44, yIn + 5], [44, yIn + 9], [60, yIn + 9]]); g.fill();
      const u = Math.acos(clamp(-tail / Rb, 0, 1)); R.path([[-46, ye - 3], [xe, ye]].concat(K.arcPts(0, 0, Rb, -PI / 2 - 0.1, -PI / 2 + u, 20), [[-46, tail]])); g.fill();
      for (const x of [42, 47]) R.rect(x, x < 45 ? yIn + 5 : yIn, 1.6, x < 45 ? 25 : 30, 'wood', 1); R.rect(43.8, yIn + 5, 3, 36, 'wood', 1.1); });
    m.drawOver(R => { const g = R.g; g.save(); g.fillStyle = R.colors.water; g.globalAlpha = 0.85;
      for (let i = 0; i < n; i++) { const a = mod(at(i), TAU), L = load(a); if (L.A < whole * 0.01) continue; const pts = cell(a); R.path(K.below(pts, K.levelFor(pts, L.A))); g.fill(); }
      g.restore(); R.arrowArc(0, 0, R0 + 4, 0.75 * PI, 0.45 * PI); });
    const moment = () => { let s = 0; for (let i = 0; i < n; i++) { const L = load(at(i)); s += L.A * L.x; } return s / (whole * R0); };
    // ---- what must hold
    m.touch('the water in the spaces drives the wheel the way it turns (clockwise)', () => moment() > 0 && m.baseSpeed < 0 ? 0 : 1, 0.5);
    m.touch('the breast is concentric with the wheel and close outside it', () => Math.max(...breast.map(p => Math.abs(Math.hypot(...p) - R0 - gap))), 0.01);
    m.touch('the water enters nearly at the level of the axle', () => yIn, 3);
    m.setView(-46, breast[40][1] - 8, 60, 38);
    let mean = 0; for (let j = 0; j < 24; j++) for (let i = 0; i < n; i++) { const L = load((j / 24 + i) * pitch); mean += L.A * L.x / 24; }
    const eff = 100 * mean * TAU / (n * Q * (yIn + 9 - tail));
    m.measure('Water’s weight at work, of its whole fall', () => eff.toFixed(0) + '%');
    m.analysis = {
      force: false, // no force block: the weight of the water is the effort; its moment is the output plotted
      input: { label: 'Wheel (clockwise)', unit: '°', fn: () => -w.body.getAngle() * 180 / PI }, cycle: -TAU,
      outputs: [{ label: 'Water between one pair of floats, of what the space would hold', unit: '%', fn: () => 100 * load(at(0)).A / whole }, { label: 'Turning moment, in full spaces at the rim', unit: '', fn: moment }],
      keys: [],
      extra: [{ label: 'Turning moment, least (full spaces at the rim)', unit: '', reduce: 'min', fn: moment }, { label: 'Turning moment, greatest', unit: '', reduce: 'max', fn: moment }, { label: 'Share of the water’s fall that does work', unit: '%', reduce: 'value', fn: () => eff }],
      notes: ['The water works by its weight all the way down the breast, where an undershot wheel has only its blow. The drop from the head water to the wheel, and from the last full space to the tail-water, are lost.', 'No leakage is allowed for. In fact water runs down between the floats’ ends and the breast, the more the wider the gap, which is why the channel is fitted closely to the wheel.']
    };
  };
  S[432].params = [
    { key: 'n', label: 'Floats', min: 8, max: 28, step: 1, value: 16, unit: '' },
    { key: 'gap', label: 'Gap between the floats and the breast', min: 0.5, max: 3, step: 0.25, value: 1, unit: 'mm' },
    { key: 'fill', label: 'Water let into each space, of what it would hold', min: 10, max: 80, step: 5, value: 50, unit: '%' }
  ];
})();
