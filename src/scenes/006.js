/* No. 6: a rocking segment drives two pulleys back and forth by one belt. Parametric (Tune panel): segment and pulley radii, pulley spacing, swing. */
(function () {
  'use strict';
  const { S, PI, TAU, band, tangentLine, arcPts, pulleyAt } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  // where the belt leaves the segment's arc toward each pulley (true tangents), as angles on the segment
  const geom = p => { const C = [0, 24], PL = [-p.xs, -16], PR = [p.xs, -16];
    const t1 = tangentLine(C, p.rs, PR, -p.rp), t2 = tangentLine(C, -p.rs, PL, p.rp);
    const a1 = Math.atan2(t1[0][1] - C[1], t1[0][0] - C[0]) + TAU, a2 = Math.atan2(t2[0][1] - C[1], t2[0][0] - C[0]) + TAU;
    return { C, PL, PR, t1, t2, a1, a2 }; };
  S[6] = m => { // a segment rocked by a lever drives two pulleys back and forth: one belt, fastened at both ends of the segment's arc,
    // crosses down to the outer side of each pulley, and the two pulleys are joined by an open run underneath. The segment's angle is
    // a function of the phase (it rocks at a steady speed between the ends of its swing); the pulleys follow from the belt.
    const { rs, rp, xs, swing } = m.params, G = geom(m.params), { C, PL, PR, t1, t2, a1, a2 } = G, sw = swing / deg;
    m.baseSpeed = 0.9 * PI / (2 * sw);
    const segA = t => sw * 2 / PI * Math.asin(Math.sin(t)); // rocks at a steady speed between -sw and sw
    const seg = m.kin(C[0], C[1], 0, 1); seg.label = 'segment';
    m.draw(seg, R => { const g = R.g; g.beginPath(); g.arc(0, 0, rs, PI, TAU); g.closePath(); R.fillStroke('wood', 1.1); for (const a of [PI * 1.25, PI * 1.5, PI * 1.75]) R.line(0, 0, (rs - 2) * Math.cos(a), (rs - 2) * Math.sin(a), 1.6);
      const L = rs + 16; R.rect(-L, -1.6, 2 * L, 3.2, 'iron', 1.1); R.circle(-L, 0, 2.6, 'iron', 1); R.circle(L, 0, 2.6, 'iron', 1); R.circle(0, 0, 4, 'iron', 1); });
    m.addPin(seg, m.ground, C[0], C[1]);
    // the segment turning anticlockwise pays the belt out at its left end and winds it in at its right: both pulleys turn clockwise
    const pA = t => -segA(t) * rs / rp;
    const L = m.kin(PL[0], PL[1], 0, 1), Rr = m.kin(PR[0], PR[1], 0, 1); L.label = 'left pulley'; Rr.label = 'right pulley';
    for (const [q, P] of [[L, PL], [Rr, PR]]) { m.draw(q, R => R.pulley(rp, 'iron', rp > 7 ? 4 : 0)); m.addPin(q, m.ground, P[0], P[1]); m.mount(P[0], P[1]); m.script(q, t => ({ x: P[0], y: P[1], a: pA(t) })); }
    m.script(seg, t => ({ x: C[0], y: C[1], a: segA(t) }));
    m.drawUnder(R => { const a = segA(m.phase()), tr = a * rs;
      band(R, arcPts(C[0], C[1], rs, PI + a, a1, 10).concat([t1[1]]), tr);
      band(R, arcPts(C[0], C[1], rs, TAU + a, a2, 10).concat([t2[1]]), -tr);
      band(R, [[PR[0], PR[1] - rp], [PL[0], PL[1] - rp]], tr); });
    // (checked on the stroke in which the segment turns anticlockwise; the return is the same motion reversed)
    const fwd = mm => Math.cos(mm.phase()) > 0.05;
    m.rel('left pulley turns against the segment, rs/rp as fast', seg, L, -rs / rp, 0.03, fwd);
    m.rel('right pulley turns against the segment, rs/rp as fast', seg, Rr, -rs / rp, 0.03, fwd);
    m.touch('belt wraps the arc at both ends through the whole swing', mm => { const a = seg.body.getAngle(); return Math.max(0, PI + a - a1 + 0.05) + Math.max(0, a2 - TAU - a + 0.05); }, 0.001);
    // the belt's length with the segment in the middle: half its arc and one run each side, the way round the outside of each pulley, the run below
    const side = (t, P, dir, a) => { let w = dir * (-PI / 2 - Math.atan2(t[1][1] - P[1], t[1][0] - P[0])); while (w < 0) w += TAU; return a * rs + Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1]) + w * rp; };
    const beltL = side(t1, PR, -1, a1 - PI) + side(t2, PL, 1, TAU - a2) + 2 * xs;
    m.setView(...grow([-38, -30, 38, 34], [-xs - rp - 6, -16 - rp - 6, xs + rp + 6, 24 + 4 + 6]));
    m.analysis = {
      input: { label: 'Segment', unit: '°', fn: () => seg.body.getAngle() * deg },
      outputs: [{ label: 'Left pulley', unit: '°', fn: () => L.body.getAngle() * deg }, { label: 'Right pulley', unit: '°', fn: () => Rr.body.getAngle() * deg }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Pulley turns per swing of the segment', unit: '°', reduce: 'value', fn: () => 2 * swing * rs / rp, digits: 0 },
        { label: 'Belt length', unit: 'mm', reduce: 'value', fn: () => beltL, digits: 0 }]
    };
  };
  S[6].params = [
    { key: 'rs', label: 'Segment radius', min: 8, max: 24, step: 0.5, value: 14, unit: 'mm' },
    { key: 'rp', label: 'Pulley radius', min: 3, max: 14, step: 0.5, value: 8, unit: 'mm' },
    { key: 'xs', label: 'Pulleys’ distance from the centre line', min: 10, max: 34, step: 0.5, value: 18, unit: 'mm' },
    { key: 'swing', label: 'Swing of the segment, each way', min: 5, max: 60, step: 1, value: 29, unit: '°' }
  ];
  S[6].feasible = p => {
    if (p.xs < p.rp + 2) return 'The two pulleys would touch each other: set them further from the centre line.';
    const G = geom(p), sw = p.swing / deg;
    if (sw > G.a1 - PI - 0.05 || sw > TAU - G.a2 - 0.05) return 'At the end of its swing the belt would run off the end of the segment’s arc: swing it less, or set the pulleys further apart.';
    return null;
  };
})();
