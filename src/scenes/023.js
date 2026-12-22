/* No. 23: weighted tension pulley keeping a belt tight while the lower pulley moves. Parametric (Tune panel): pulley radii, travel of the lower pulley. */
(function () {
  'use strict';
  const { S, PI, TAU, arcPts, band, loopPath, pulleyAt } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[23] = m => { // the lower pulley D is raised and lowered; tension pulley A, in a frame sliding in upright guides, hangs from a rope
    // over the fixed pulleys B, B to the balance weight C, and rises or falls to keep the belt tight
    const { rL, rD, rA, dD } = m.params, Lc = [-30, 8], xA = 6, xD = 16, B1 = [6, 30], B2 = [24, 30], rB = 2.5;
    const Dy = t => -20 + dD * Math.sin(t * 0.35);
    const loopAt = (yA, dy) => loopPath([{ c: Lc, r: rL, s: 1 }, { c: [xD, dy], r: rD, s: 1 }, { c: [xA, yA], r: rA, s: 1 }]);
    const yA0 = 8, L0 = loopAt(yA0, Dy(0)).len, yC0 = 4;
    // A's height for each height of D (tabulated once: the belt's length fixed)
    const solve = dy => { // the length rises with A's height above the place where A stops bearing on the belt
      let lo = -40, best = Infinity; for (let y = -40; y <= 40; y += 2.5) { const l = loopAt(y, dy).len; if (l < best) { best = l; lo = y; } }
      let hi = 60; for (let i = 0; i < 44; i++) { const mid = (lo + hi) / 2; if (loopAt(mid, dy).len > L0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const NT = 24, tab = Array.from({ length: NT + 1 }, (_, i) => solve(-20 - dD + 2 * dD * i / NT));
    const yAof = t => { if (!dD) return yA0; const f = (Dy(t) + 20 + dD) / (2 * dD) * NT, i = Math.max(0, Math.min(NT - 1, Math.floor(f))), u = f - i; let y = tab[i] * (1 - u) + tab[i + 1] * u;
      for (let k = 0; k < 2; k++) { const l = loopAt(y, Dy(t)).len, s = (loopAt(y + 0.01, Dy(t)).len - l) / 0.01; if (Math.abs(l - L0) < 1e-4 || s < 0.02) break; y += Math.max(-0.5, Math.min(0.5, (L0 - l) / s)); } // the table is coarse: bring the belt to its true length
      return y; };
    const gLo = Math.min(-2, Math.min(...tab) - 7), gHi = Math.max(22, Math.max(...tab) + 7);
    m.baseSpeed = 1.3;
    m.drawOver(R => { const t = m.phase(), yA = yAof(t), dy = Dy(t), sv = t * rL, lp = loopAt(yA, dy), yC = yC0 - (yA - yA0);
      R.line(xA - 6, gLo, xA - 6, gHi, 1.4); R.line(xA + 6, gLo, xA + 6, gHi, 1.4); // the guides for A's frame, long enough for its travel
      R.rect(xA - 5, yA - 5, 10, 10, null, 1.2);
      band(R, lp.pts.concat([lp.pts[0]]), sv);
      pulleyAt(R, Lc[0], Lc[1], rL, t, 'iron', 4); pulleyAt(R, xD, dy, rD, sv / rD, 'iron', 4); pulleyAt(R, xA, yA, rA, sv / rA, 'steel', 0);
      // the weight's rope: from A's frame up over B, across to B, down to C
      const rope = [[xA, yA + 5], [xA, B1[1]]].concat(arcPts(B1[0], B1[1], rB, PI, PI / 2, 6), arcPts(B2[0], B2[1], rB, PI / 2, 0, 6), [[B2[0] + rB, yC]]);
      R.rope(rope, 1); pulleyAt(R, B1[0], B1[1], rB, (yA - yA0) / rB, 'steel', 0); pulleyAt(R, B2[0], B2[1], rB, (yA - yA0) / rB, 'steel', 0);
      R.line(B1[0], B1[1], B1[0], 36, 1.2); R.line(B2[0], B2[1], B2[0], 36, 1.2); R.ground(0, 36, 30, 36);
      R.weight(B2[0] + rB, yC, 7, 6);
      R.text('A', xA - 9, yA + 3, { size: 11 }); R.text('B', B1[0] - 5, 34, { size: 10 }); R.text('B', B2[0] + 4, 34, { size: 10 }); R.text('C', B2[0] + 9, yC - 3, { size: 11 });
    });
    m.touch('belt length stays constant: A takes up the slack over the whole travel of D', mm => { const t = mm.phase(); return loopAt(yAof(t), Dy(t)).len - L0; }, 0.05).why = 'D moves down too far for this belt: it is pulled straight and the tension pulley A no longer bears on it. Move D less.';
    m.touch('A clears the fixed pulleys B above it', mm => Math.max(0, yAof(mm.phase()) + 5 - (B1[1] - rB - 1)), 0.001).why = 'The tension pulley A would be drawn up into the fixed pulleys B: move D less.';
    m.setView(...grow([-42, -32, 36, 40], [Lc[0] - rL - 3, Math.min(-20 - dD - rD - 1, gLo - 4), 36, 40]));
    m.analysis = {
      force: false, // no force block: the weight C draws A up to take up the slack; moving D only lets it, so no power passes from D to A

      input: { label: 'Lower pulley D raised', unit: 'mm', fn: mm => Dy(mm.phase()) + 20 },
      outputs: [{ label: 'Tension pulley A raised', unit: 'mm', fn: mm => yAof(mm.phase()) - yA0 }],
      keys: ['travel', 'ratio'], cycle: TAU / 0.35,
      extra: [{ label: 'Belt length (held constant)', unit: 'mm', reduce: 'value', fn: () => L0 }]
    };
  };
  S[23].params = [
    { key: 'rL', label: 'Upper pulley radius', min: 4, max: 14, step: 0.5, value: 9, unit: 'mm' },
    { key: 'rD', label: 'Lower pulley D radius', min: 3, max: 10, step: 0.5, value: 6, unit: 'mm' },
    { key: 'rA', label: 'Tension pulley A radius', min: 2, max: 6, step: 0.5, value: 4, unit: 'mm' },
    { key: 'dD', label: 'Rise and fall of D, each way', min: 0, max: 7, step: 0.5, value: 5, unit: 'mm' }
  ];
})();
