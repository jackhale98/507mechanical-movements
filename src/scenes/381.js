/* No. 381: Bowery's joiner's clamp: two wedges slide in dovetails along the converging faces of two cheeks at the end of the bed and grip the board to be planed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: in plan, the oblong bed with, at its left end, two cheeks whose inner faces close toward the end at an angle; in
     each face a dovetail in which a wedge slides; and a transverse section through a cheek and wedge. Each wedge's back lies on its
     cheek's face and its front is parallel to the bed, so as a wedge is driven toward the narrow end its front closes on the board by
     tan(alpha) for each unit it goes; the plane's thrust, toward the cheeks, only drives the wedges tighter. Cycle: the board is slid
     in, the wedges driven up to it, a stroke of the plane, the wedges knocked back and the board drawn out. */
  S[381] = m => {
    const { alpha, b } = m.params, ta = Math.tan(alpha * PI / 180), xA = -40, xC = -10, wC = 11, Lw = 10, e = 1.2;
    const yFace = x => wC - (xC - x) * ta;                     // the upper cheek's face (the lower is its mirror)
    const xClamp = (b / 2 + e - wC) / ta + xC, xOpen = xClamp + 5;   // the wedge's narrow end: where its front meets the board
    const Tc = 12, st = [2, 1.5, 4.5, 1.5, 2.5];
    const stage = t => K.stages(t, st);
    const x0 = t => { const [i, f] = stage(t); return i === 0 ? xOpen : i === 1 ? xOpen + (xClamp - xOpen) * smooth(f) : i === 2 ? xClamp : i === 3 ? xClamp + (xOpen - xClamp) * smooth(f) : xOpen; };
    const xBoard = t => { const [i, f] = stage(t), xin = xClamp - 2, xout = 14; return i === 0 ? xout + (xin - xout) * smooth(f) : i === 4 ? xin + (xout - xin) * smooth(f) : xin; };
    const yIn = t => yFace(x0(t)) - e;
    m.baseSpeed = 1;
    const wedge = (x, s) => { const p = [[x, s * yFace(x)], [x + Lw, s * yFace(x + Lw)], [x + Lw, s * (yFace(x) - e)], [x, s * (yFace(x) - e)]]; return p; };
    m.drawUnder(R => {
      R.rect(xA, -wC - 8, 90, 2 * wC + 16, 'wood', 1.2);
      for (const s of [1, -1]) R.poly([[xA, s * (wC + 8)], [xC + 6, s * (wC + 8)], [xC + 6, s * wC], [xC, s * wC], [xA + 1, s * yFace(xA + 1)], [xA, s * yFace(xA + 1)]], 'iron', 1.2);
      R.poly([[xA, -yFace(xA + 1)], [xA + 1, -yFace(xA + 1)], [xA + 1, yFace(xA + 1)], [xA, yFace(xA + 1)]], 'iron', 1);
      // the section (above): bed, cheek, and a wedge held down in the cheek's dovetail
      const sx = 30, sy = 28; R.rect(sx - 12, sy - 4, 24, 4, 'wood', 1.1); R.hatchRect(sx - 12, sy - 4, 24, 4, 1.4);
      R.poly([[sx - 12, sy], [sx - 2, sy], [sx - 2, sy + 2], [sx - 4, sy + 6], [sx - 2, sy + 9], [sx - 12, sy + 9]], 'iron', 1.1); R.hatchPoly([[sx - 12, sy], [sx - 2, sy], [sx - 2, sy + 2], [sx - 4, sy + 6], [sx - 2, sy + 9], [sx - 12, sy + 9]], 1.3);
      R.poly([[sx - 2, sy + 2], [sx - 4, sy + 6], [sx - 2, sy + 9], [sx + 2, sy + 9], [sx + 2, sy + 2]], 'brass', 1); R.rect(sx + 2, sy, 9, 6, 'paper', 1); R.text('section: cheek, wedge, board', sx, sy + 13, { size: 9 });
    });
    m.drawOver(R => {
      const t = m.phase(), [i, f] = stage(t), xb = xBoard(t), x = x0(t);
      R.rect(xb, -b / 2, 110, b, 'paper', 1.2); for (let k = 0; k < 5; k++) R.line(xb + 2, -b / 2 + (k + 0.5) * b / 5, xb + 108, -b / 2 + (k + 0.5) * b / 5 + 0.6 * Math.sin(k), 0.4);
      for (const s of [1, -1]) R.poly(wedge(x, s), 'brass', 1.1);
      if (i === 2) { const px = 40 - 34 * smooth(f / 0.8); R.rect(px - 7, -b / 2 + 0.6, 14, b - 1.2, 'wood', 1.1); R.rect(px - 1.2, -1.2, 2.4, 2.4, 'iron', 0.8); R.text('plane', px, b / 2 + 2.5, { size: 9 }); }
      R.text(['board slid in', 'wedges driven up', 'gripped: planing toward the cheeks', 'wedges knocked back', 'board drawn out'][i], 0, -wC - 12, { size: 10 });
    });
    // ---- what must hold
    for (const s of [1, -1]) m.touch((s > 0 ? 'upper' : 'lower') + ' wedge’s back stays on its cheek’s face (in the dovetail)', mm => { const w = wedge(x0(mm.phase()), s); return Math.abs(w[1][1] - s * yFace(w[1][0])) + Math.abs(w[0][1] - s * yFace(w[0][0])); }, 1e-9);
    m.touch('the wedges never cut into the board', mm => { const t = mm.phase(); return xBoard(t) < x0(t) + Lw ? Math.max(0, b / 2 - yIn(t)) : 0; }, 1e-9);
    m.touch('while planing, the wedges bear on the board’s sides', mm => { const t = mm.phase(); return stage(t)[0] === 2 ? yIn(t) - b / 2 : 0; }, 1e-9);
    m.rel('driven in, a wedge’s front closes tan(alpha) per unit it goes along', mm => -x0(mm.phase()), mm => -yIn(mm.phase()), ta, 1e-9, mm => stage(mm.phase())[0] === 1);
    m.touch('the board’s end clears the cheeks’ throat', mm => Math.max(0, b / 2 - yFace(xBoard(mm.phase())) + 0.01), 1e-9);
    m.measure('Wedges', () => 'close ' + ta.toFixed(3) + ' mm for each mm driven');
    m.analysis = { cycle: Tc, input: { label: 'Wedge driven in', unit: 'mm', fn: mm => xOpen - x0(mm.phase()) }, outputs: [{ label: 'Gap between the wedges', unit: 'mm', fn: mm => 2 * yIn(mm.phase()) }],
      keys: ['travel', 'ratio'], extra: [{ label: 'Grip ÷ push along the cheek (frictionless)', unit: '', reduce: 'value', fn: () => 1 / ta }],
      notes: ['The flatter the cheeks (small alpha), the harder the grip for a given push, and the more surely the wedges stay put (they lock when tan(alpha) is less than the friction coefficient).', 'The force figures are for the push on the two wedges together and are ideal; friction on both faces of each wedge takes much of it: with μ ≈ 0.3 (wood) the grip is only about tan α / (tan(α + φ) + μ) = ' + (100 * ta / (Math.tan(Math.atan(ta) + Math.atan(0.3)) + 0.3)).toFixed(0) + '% of the ideal. The wedges are usually knocked in, so the push is a blow.'] };
    m.setView(xA - 3, -wC - 15, 50, 44);
  };
  S[381].params = [
    { key: 'alpha', label: 'Angle of the cheeks’ faces to the bed', min: 8, max: 20, step: 0.5, value: 15, unit: '°' },
    { key: 'b', label: 'Width of the board', min: 6, max: 12, step: 0.5, value: 10, unit: 'mm' }
  ];
  S[381].feasible = p => { const ta = Math.tan(p.alpha * Math.PI / 180), xc = (p.b / 2 + 1.2 - 11) / ta - 10; return xc < -37 ? 'The board is too narrow: the wedges would run out of their cheeks before gripping it.' : xc > -22 ? 'The board is too wide for these cheeks.' : null; };
})();
