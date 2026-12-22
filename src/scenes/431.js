/* No. 431: undershot water-wheel: the stream let out under a sluice strikes the floats at the bottom of the wheel. */
(function () {
  'use strict';
  const K = window.SceneKit, { S, PI, TAU, mod, clamp } = K;
  /* Brown's figure: on the left the head of water, held back by a sluice between two posts and lifted by a screw with a cross-handle; the
     stream runs out under the gate, down a short apron and under the wheel, to the right; sixteen floats on the rim, on eight spokes. The
     bottom of the wheel goes with the stream, so the wheel turns anticlockwise (his arrow). The stream runs faster than the floats. */
  S[431] = m => {
    const { n, d, k } = m.params, ri = 22, Rf = 32, bed = -Rf - 1.4, top = bed + d, om = 0.6, vf = Rf * om, vw = vf / k;   // the float-tips' speed, and the stream's
    const xG = -45, bedL = bed + 6, head = bedL + 22;                       // the gate, the bed above it and the level of the head water
    const w = K.waterWheel(m, { ri, spokes: 8, speed: om, hit: 26, draw: R => { for (let i = 0; i < n; i++) { R.g.save(); R.g.rotate(i / n * TAU); R.rect(ri - 5, -0.9, Rf - ri + 5, 1.8, 'wood', 1); R.g.restore(); } } });
    const water = mm => vw * mm.phase() / om;                              // how far the stream has run (+x) while the wheel turned
    m.drawUnder(R => { const g = R.g;
      R.hatchPoly([[-66, bedL], [xG + 6, bedL], [xG + 14, bed], [48, bed], [48, bed - 5], [-66, bed - 5]], 1.6);
      g.fillStyle = R.colors.water; g.fillRect(-66, bedL, 66 + xG - 1.5, head - bedL);
      R.path([[xG - 1.5, bedL], [xG + 6, bedL], [xG + 14, bed], [48, bed], [48, top], [xG + 15, top], [xG + 7, bedL + d * 0.8], [xG + 1.5, bedL + d * 0.8], [xG - 1.5, bedL + d]]); g.fill();
      // the sluice: two posts, the gate raised by the stream's depth, its screw and the cross-handle over the head-piece
      for (const s of [-1, 1]) R.rect(xG + s * 3 - 1, s < 0 ? head - 1 : bedL + d * 0.8, 2, s < 0 ? 26 : head + 25 - bedL - d * 0.8, 'wood', 1);
      R.rect(xG - 1.5, bedL + d * 0.8, 3, 24, 'wood', 1.1); R.rect(xG - 0.7, bedL + d * 0.8 + 24, 1.4, 25, 'iron', 0.9);
      R.rect(xG - 5, head + 25, 10, 2.4, 'iron', 1); for (const s of [-1, 1]) R.polyline([[xG + s * 2, head + 28], [xG + s * 6, head + 29], [xG + s * 9, head + 31.5], [xG + s * 12, head + 31]], 'ink', 2.6); });
    m.drawOver(R => { const g = R.g; g.save(); g.strokeStyle = R.colors.paper; g.lineWidth = R.lw(1.2);
      for (let i = 0; i < 9; i++) { const span = 48 - xG - 16, x = xG + 16 + mod(water(m) + i * 11, span), y = bed + d * (0.2 + 0.3 * (i % 3)); g.beginPath(); g.moveTo(x, y); g.lineTo(Math.min(48, x + 5), y); g.stroke(); } g.restore();
      R.arrowArc(0, 0, Rf + 3.5, 0.42 * PI, 0.62 * PI); });
    const dip = i => Math.max(0, top - Rf * Math.sin(w.body.getAngle() + i / n * TAU)), wet = () => { let c = 0; for (let i = 0; i < n; i++) if (dip(i) > 0) c++; return c; };
    // ---- what must hold
    m.rel('the stream runs +x, the way the bottom floats go, and faster (floats’ speed ÷ stream’s as set)', w, water, Rf / k);
    m.touch('the floats clear the bed', () => Math.max(0, bed + 0.5 + Rf), 0.001);
    m.touch('there is always a float in the stream', () => wet() ? 0 : 1, 0.5).why = 'With so few floats in so shallow a stream there are times when none is in the water.';
    m.measure('Stream’s speed ÷ floats’', () => (1 / k).toFixed(2) + ' : 1');
    m.setView(-62, bed - 5, 48, 40);
    m.analysis = {
      force: false, // no force block: the stream drives the wheel by its blow, worked out in the figures and notes
      input: { label: 'Wheel (anticlockwise)', unit: '°', fn: () => w.body.getAngle() * 180 / PI },
      outputs: [{ label: 'A float, depth in the stream', unit: 'mm', fn: () => dip(0) }, { label: 'All the floats, depth in the stream together', unit: 'mm', fn: () => { let s = 0; for (let i = 0; i < n; i++) s += dip(i); return s; } }],
      keys: ['dwell'],
      extra: [{ label: 'Floats in the stream at once, least', unit: '', digits: 0, reduce: 'min', fn: wet }, { label: 'Stream’s energy given to the floats (ideal)', unit: '%', reduce: 'value', fn: () => 200 * k * (1 - k) }],
      notes: ['The blow falls with the difference of the two speeds and the work rises with the floats’ own, so the wheel takes 2k(1 − k) of the stream’s energy, where k is floats’ speed ÷ stream’s: at most a half, at k = 0.5. The rest is lost in the shock and in the water that runs on.', 'In practice water also slips round and between the floats, and such wheels gave about 30%.']
    };
  };
  S[431].params = [
    { key: 'n', label: 'Floats', min: 8, max: 32, step: 1, value: 16, unit: '' },
    { key: 'd', label: 'Depth of the stream', min: 4, max: 11, step: 0.5, value: 8, unit: 'mm' },
    { key: 'k', label: 'Floats’ speed ÷ stream’s speed', min: 0.2, max: 0.9, step: 0.05, value: 0.5, unit: '' }
  ];
})();
