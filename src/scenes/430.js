/* No. 430: overshot water-wheel: water led over the crown fills the buckets, and its weight on the descending side turns the wheel. */
(function () {
  'use strict';
  const K = window.SceneKit, { S, PI, TAU, mod, clamp } = K;
  /* Brown's figure: the flume comes from the left, passes over the top of the wheel and lets the water fall just beyond the crown, into the
     buckets on the right; the wheel turns clockwise (his arrow), the loaded side going down; the buckets spill as they near the bottom, and
     the tail-water runs off to the right. Each bucket is elbowed: a short radial part on the sole, then a slanting part that leans back
     against the turning, so that on the descending side its lip stands higher than its foot and it holds water. */
  S[430] = m => {
    const { n, dep, fill } = m.params, R0 = 28, ri = R0 - dep, pitch = TAU / n, lean = Math.min(1.1 * pitch, 0.5), rm = ri + dep * 0.3;
    const pol = (r, a) => [r * Math.sin(a), r * Math.cos(a)];             // a clockwise from the top
    // the bucket whose foot (the partition under its water) stands at a: its outline, back to the partition of the next one, pitch behind
    const cell = a => { const o = [pol(ri, a), pol(rm, a), pol(R0, a - lean)]; for (let i = 1; i <= 5; i++) o.push(pol(R0, a - lean - pitch * i / 5)); o.push(pol(rm, a - pitch), pol(ri, a - pitch)); for (let i = 1; i < 4; i++) o.push(pol(ri, a - pitch + pitch * i / 4)); return o; };
    const whole = K.polyArea(cell(0)), xF = 6, aF = Math.asin(9.5 / R0), Q = whole * fill / 100;   // the flume's end, and where the stream strikes the rim
    const lip = pts => Math.min(...pts.slice(2, 8).map(p => p[1]));       // the water runs out over the lowest point of the open side
    const gain = a => clamp((a - lean - aF) / pitch, 0, 1);              // filled while its open side passes under the stream
    const load = K.bucketLoad(cell, Q, gain, (a, pts) => a - lean < aF ? whole : K.polyArea(K.below(pts, lip(pts))));
    const w = K.waterWheel(m, { ri, R0, spokes: 6, speed: -0.6, draw: R => { for (let i = 0; i < n; i++) { const a = i * pitch; R.polyline([pol(ri, a), pol(rm, a), pol(R0, a - lean)], 'ink', 1.4); } } });
    const at = i => -w.body.getAngle() + i * pitch, fl = R0 + 2, tail = -R0 - 2;
    m.drawUnder(R => { const g = R.g, bed = [[-46, fl + 3], [-34, fl + 3], [-31, fl - 0.4], [-31, -10], [-27, -21], [-18, -29], [-6, tail - 3], [46, tail - 3.6], [46, tail - 8], [-46, tail - 8]];
      R.hatchPoly(bed, 1.6);
      // the head of water in the leat and flume, the stream from its end on to the rim, and the tail-water
      R.poly([[-46, fl + 3], [-34, fl + 3], [-31, fl - 0.4], [xF, fl - 0.4], [xF, fl + 0.8], [-30.4, fl + 0.8], [-33.4, fl + 4.2], [-46, fl + 4.2]], 'wood', 1);
      g.fillStyle = R.colors.water; g.beginPath(); g.moveTo(-46, fl + 4.2); g.lineTo(-33.4, fl + 4.2); g.lineTo(-30.4, fl + 0.8); g.lineTo(xF, fl + 0.8);
      const e = pol(R0 - 1, aF); g.quadraticCurveTo(xF + 3.4, fl + 0.4, e[0] + 0.6, e[1]); g.lineTo(e[0] + 2.6, e[1] - 0.6); g.quadraticCurveTo(xF + 5.4, fl + 2.6, xF, fl + 3); g.lineTo(-28, fl + 4); g.lineTo(-46, fl + 7.6); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-6, tail - 3); g.lineTo(-2, tail); g.lineTo(46, tail - 0.6); g.lineTo(46, tail - 3.6); g.closePath(); g.fill(); });
    // the water in each bucket, level, and running out over the lip as the bucket turns down
    m.drawOver(R => { const g = R.g, t = m.phase(); g.fillStyle = R.colors.water;
      for (let i = 0; i < n; i++) { const a = mod(at(i), TAU), L = load(a); if (L.A < whole * 0.004) continue; const pts = cell(a); R.path(K.below(pts, K.levelFor(pts, L.A))); g.fill();
        const out = L.A - load(a + 0.06).A; if (a < PI && a > aF + lean + pitch && out > whole * 0.002) { const q = pol(R0, a - lean); g.globalAlpha = 0.8; for (let k = 0; k < 9; k++) { const f = mod(k / 9 + Math.abs(t) * 1.3, 1), y = q[1] + (tail - q[1]) * f; g.beginPath(); g.arc(q[0] + 1 + 2.4 * Math.sqrt(f), y, 0.55, 0, TAU); g.fill(); } g.globalAlpha = 1; } }
      R.arrowArc(0, 0, R0 + 4, 0.2 * PI, 0.02 * PI); });
    const all = f => { let s = 0; for (let i = 0; i < n; i++) s += f(load(at(i))); return s; }, moment = () => all(L => L.A * L.x) / (whole * R0);
    // ---- what must hold
    m.touch('the stream falls beyond the crown, on the side that goes down', () => Math.max(0, R0 * Math.sin(aF) * Math.sign(m.baseSpeed)), 0.001);
    m.touch('the water in the buckets drives the wheel the way it turns (clockwise)', () => moment() > 0 && m.baseSpeed < 0 ? 0 : 1, 0.5);
    m.touch('on the descending side each partition’s lip stands above its foot, so the bucket holds water', () => pol(R0, PI / 2 - lean)[1] - pol(ri, PI / 2)[1] > 0.5 ? 0 : 1, 0.5);
    m.setView(-46, tail - 8, 46, R0 + 12);
    // work: the buckets' mean moment through a turn, against the weight of water let on and its whole fall, from the flume to the tail-water
    let mean = 0; for (let k = 0; k < 24; k++) for (let i = 0; i < n; i++) { const L = load((k / 24 + i) * pitch); mean += L.A * L.x / 24; }
    const eff = 100 * mean * TAU / (n * Q * (fl + 3 - tail));
    m.measure('Water’s weight at work, of its whole fall', () => eff.toFixed(0) + '%');
    m.analysis = {
      force: false, // no force block: the weight of the water is the effort; its moment is the output plotted
      input: { label: 'Wheel (clockwise)', unit: '°', fn: () => -w.body.getAngle() * 180 / PI }, cycle: -TAU,
      outputs: [{ label: 'Water in one bucket, of what the bucket would hold', unit: '%', fn: () => 100 * load(at(0)).A / whole }, { label: 'Turning moment, in full buckets hung at the rim', unit: '', fn: moment }],
      keys: [],
      extra: [{ label: 'Turning moment, least (full buckets at the rim)', unit: '', reduce: 'min', fn: moment }, { label: 'Turning moment, greatest', unit: '', reduce: 'max', fn: moment }, { label: 'Share of the water’s fall that does work', unit: '%', reduce: 'value', fn: () => eff }],
      notes: ['The fall is wasted at two places: above the buckets, and below where they spill. Filling them less full makes them hold their water further down, so more of the fall is used, though each turn then does less work.', 'Friction and the speed of the stream are left out; good overshot wheels gave 70 to 85% of the water’s power.']
    };
  };
  S[430].params = [
    { key: 'n', label: 'Buckets', min: 10, max: 28, step: 1, value: 16, unit: '' },
    { key: 'dep', label: 'Depth of the buckets', min: 3, max: 10, step: 0.5, value: 6, unit: 'mm' },
    { key: 'fill', label: 'Water let into each, of what it would hold', min: 5, max: 60, step: 5, value: 25, unit: '%' }
  ];
})();
