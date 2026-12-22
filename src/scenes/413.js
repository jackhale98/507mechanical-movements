/* No. 413: Howlett's adjustable friction gearing: a V-edged rubber disc clamped between plates runs in a V-grooved wheel; screwing up the nut spreads the rubber outward and increases the grip. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the upper wheel A in section (the rubber disc with its V-edge between two metal plates, held by the nut B on
     the shaft's screwed end), the lower wheel seen edge on, its V-groove taking A's edge; the lower wheel is turned by a handle.
     The two shafts are parallel and fixed; squeezing the rubber between the plates makes it spread outward, so its edge is pressed
     harder into the groove: more grip for the same shafts. Shown: Brown's view (left, the faces' marks moving as the wheels turn),
     and the two wheels seen end on (right) so their turning can be followed. The nut's setting is a Tune dimension. */
  S[413] = m => {
    const { RA, RL, sq } = m.params, hg = 3.2, hv0 = 2.0, ga = 30 * PI / 180, hv = hv0 + sq * 0.5;   // groove depth; edge's depth into it (grows as the nut is screwed up)
    const C = RA + RL - hv0, rA = RA - hv0 / 2, rL = RL - hv0 / 2;                    // fixed centre distance; rolling radii at the middle of the flanks
    const yA = 0, yL = -C, tA = 2 * hg * Math.tan(ga), tP = 1.6, Rp = RA - 3;             // rubber thickness at the flanks, plate thickness, plate radius
    const thL = t => t, thA = t => -rL / rA * t;
    m.baseSpeed = 1.2;
    m.drawUnder(R => { const t = m.phase();
      // ---- the lower wheel, edge on, its groove at the top and bottom of the rim
      const wL = tA + 4;
      K.drumSide(R, 0, yL, wL, 2 * RL, -thL(t), { vertical: false, r: RL, fill: 'iron', pitch: 2.4, shaft: false });
      for (const s of [-1, 1]) R.poly([[-tA / 2, yL + s * RL], [0, yL + s * (RL - hg)], [tA / 2, yL + s * RL]], 'paper', 1);
      R.rect(wL / 2, yL - 1.4, 18, 2.8, 'steel', 1); R.rect(-wL / 2 - 6, yL - 1.4, 6, 2.8, 'steel', 1);
      R.poly([[-wL / 2 - 6, yL], [-wL / 2 - 6 - 8 * Math.cos(t), yL - 8 * Math.sin(t)]], null, 2); R.line(-wL / 2 - 6, yL, -wL / 2 - 6 - 8 * Math.cos(t), yL - 8 * Math.sin(t), 2.4); R.circle(-wL / 2 - 6 - 8 * Math.cos(t), yL - 8 * Math.sin(t), 1.4, 'wood', 1);
      // ---- the upper wheel A in section: the plates, the rubber (its edge reaching hv into the groove), the shaft and the nut B
      const rim = RA - hv0, w0 = tA / 2, wt = tA / 2 * (1 - hv / hg);   // the rubber fills the groove's flanks down to hv; flat beyond (clear of the bottom)
      for (const s of [-1, 1]) { const pts = [[-w0 + 0.3, yA + s * (Rp - 1)], [-w0, yA + s * rim], [-wt, yA + s * (rim + hv)], [wt, yA + s * (rim + hv)], [w0, yA + s * rim], [w0 - 0.3, yA + s * (Rp - 1)]];
        R.poly(pts, 'paper', 1); R.hatchPoly(pts, 0.9); }
      for (const sx of [-1, 1]) R.rect(sx > 0 ? tA / 2 - 0.3 : -tA / 2 + 0.3 - tP, yA - Rp, tP, 2 * Rp, 'steel', 1.1);
      R.rect(-tA / 2 + 0.3, yA - 3, tA - 0.6, 6, 'steel', 0.8);
      R.rect(tA / 2 - 0.3 + tP, yA - 1.4, 18, 2.8, 'steel', 1); R.rect(-tA / 2 - tP - 7, yA - 1, 7, 2, 'steel', 0.9);
      for (let x = -tA / 2 - tP - 7; x < -tA / 2 - tP; x += 0.8) R.line(x, yA - 1, x + 0.4, yA + 1, 0.4);
      R.rect(-tA / 2 - tP - 3.2 - sq * 0.3, yA - 3, 3.2, 6, 'iron', 1.1); R.text('B', -tA / 2 - tP - 8, yA + 5, { size: 11 }); R.text('A', tA / 2 + 6, yA + RA - 1, { size: 11 });
      // ---- end view
      const xe = 48; K.pulleyAt(R, xe, yA, RA, thA(t), 'band', 5); K.pulleyAt(R, xe, yL, RL, thL(t), 'iron', 5);
      R.circle(xe, yA, rA, null, 0.4); R.circle(xe, yL, rL, null, 0.4);
      R.arrowArc(xe, yL, RL + 3, PI * 1.05, PI * 1.4); R.arrowArc(xe, yA, RA + 3, PI * 0.95, PI * 0.6);
      R.text('seen end on', xe, yA + RA + 6, { size: 9 }); });
    // ---- what must hold
    const tA_ = m.kin(48, yA, 0, 0), tL_ = m.kin(48, yL, 0, 0); tA_.label = 'wheel A'; tL_.label = 'grooved wheel'; tA_.mini = tL_.mini = false;
    m.script(tA_, t => ({ x: 48, y: yA, a: thA(t) })); m.script(tL_, t => ({ x: 48, y: yL, a: thL(t) }));
    m.rel('A turns the other way, rL/rA as fast (rolling at the middle of the flanks)', tL_, tA_, -rL / rA, 1e-6);
    m.touch('the rolling circles touch: centre distance = rA + rL', () => Math.abs(C - rA - rL), 1e-9);
    m.touch('A’s edge never bottoms in the groove (it must bear on the flanks only)', () => Math.max(0, hv + 0.2 - hg), 1e-9);
    m.measure('Rubber spread by the nut', () => (sq * 0.5).toFixed(2) + ' mm: ' + (hv / Math.cos(ga)).toFixed(2) + ' mm of it bears on each flank of the groove');
    m.setView(-tA / 2 - 20, yL - RL - 6, 48 + RL + 6, yA + RA + 9);
    m.analysis = {
      input: { label: 'Grooved wheel', unit: '°', fn: mm => thL(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Wheel A', unit: '°', fn: mm => thA(mm.phase()) * 180 / PI }],
      keys: ['ratio'],
      extra: [{ label: 'Rubber’s edge into the groove', unit: 'mm', reduce: 'value', fn: () => hv }, { label: 'Rubber bearing on each flank, breadth', unit: 'mm', reduce: 'value', fn: () => hv / Math.cos(ga) }],
      notes: ['A V-edge in a V-groove of half-angle ' + (ga * 180 / PI).toFixed(0) + '° multiplies the grip by 1/sin(' + (ga * 180 / PI).toFixed(0) + '°) = ' + (1 / Math.sin(ga)).toFixed(1) + ' for the same pressure between the shafts. Screwing up B adds pressure without moving the shafts, and brings more of the edge to bear; the speed ratio barely changes.']
    };
  };
  S[413].params = [
    { key: 'RA', label: 'Wheel A, radius', min: 7, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'RL', label: 'Grooved wheel, radius', min: 9, max: 20, step: 0.5, value: 14, unit: 'mm' },
    { key: 'sq', label: 'Nut B screwed up', min: 0, max: 2, step: 0.1, value: 0.8, unit: 'mm' }
  ];
  S[413].feasible = p => p.sq * 0.5 + 2.2 > 3.2 ? 'The rubber would reach the bottom of the groove.' : null;
})();
