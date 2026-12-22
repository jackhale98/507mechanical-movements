/* No. 494: stone tongs: a pull on the shackle draws the links' lower ends together, which closes the crossed arms' points on the stone; the heavier the stone, the harder they bite. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the shackle at the top, two links down from it to the upper ends of the two arms, which cross on a pin and
     curve down round the stone to points pressed into its sides. A scissors: drawing the upper ends together (the shackle pulled up
     against the weight hanging on the cross-pin) closes the points. Worked from the geometry: the links (length l) and the arms'
     upper halves (a) make a diamond on the shackle's pin S and the cross-pin P; for each height of S above P the upper ends, and so
     the arms' angle, are fixed; the points close until they meet the stone. By virtual work a pull T on the shackle gives each point a
     grip N = T / (2·|dx/dh|), x the point's travel inward, h the shackle's rise; the stone hangs by friction if mu ≥ |dx/dh| (the points
     biting in do better). The cycle: closing on the stone, lifting it, setting it down, opening. */
  const AD = 32 * PI / 180, Hs = 14, Wd = 34;                                                  // the arm's shape is drawn for this angle and stone
  S[494] = m => {
    const { a, l, W } = m.params, yT = -12;                                              // P at the origin of the tongs; the stone's top 12 below it, room for the arms to arch over its corners
    const Uof = h => K.cc([0, h], l, [0, 0], a, -1), phiOf = h => { const U = Uof(h); return Math.atan2(-U[0], U[1]); };
    // the arm (the one whose upper end is on the left; it grips the stone's right side), in its own frame (x along P→U)
    const toLoc = (pts, ph) => { const c = Math.cos(-(PI / 2 + ph)), s = Math.sin(-(PI / 2 + ph)); return pts.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
    const dW = [AD].map(ph => [-Math.sin(ph), Math.cos(ph)])[0];
    // from the cross-pin each arm arches out over the stone's corner and down its side, a sweep of nearly a quarter-round, to a point turned in
    const J0 = [Wd / 2, yT - Hs + 4], rx = Wd / 2 + 6, ry = -J0[1];
    const curve = []; for (let i = 0; i <= 18; i++) { const f = i / 18 * PI / 2; curve.push([rx * Math.pow(Math.sin(f), 0.9), -ry * (1 - Math.pow(Math.cos(f), 0.72)) + 0.8 * Math.sin(2 * f)]); }
    curve.push([Wd / 2 + 4.5, J0[1] - 1.8], J0);
    const locArm = toLoc([[dW[0] * a, dW[1] * a]].concat(curve), AD), locJ = toLoc([J0], AD)[0];
    const J = (h, sg) => { const ph = phiOf(h), c = Math.cos(PI / 2 + ph), s = Math.sin(PI / 2 + ph); return [sg * (locJ[0] * c - locJ[1] * s), locJ[0] * s + locJ[1] * c]; };
    // the shackle's height at which the points meet the stone
    let lo = 0.2, hi = a + l - 0.05; const gapAt = h => J(h, 1)[0] - W / 2;
    const hOpen = (() => { let best = lo; for (let i = 0; i <= 200; i++) { const h = lo + (hi - lo) * i / 200; if (gapAt(h) > gapAt(best)) best = h; } return best; })();
    let hc = NaN; if (gapAt(hOpen) > 0) { let x0 = hOpen, x1 = hi; if (gapAt(x1) < 0) { for (let k = 0; k < 60; k++) { const xm = (x0 + x1) / 2; if (gapAt(xm) > 0) x0 = xm; else x1 = xm; } hc = (x0 + x1) / 2; } }
    const ok = isFinite(hc), h0 = ok ? hc - Math.min(3, (hc - hOpen) * 0.9) : hOpen, dxdh = ok ? (J(hc + 1e-4, 1)[0] - J(hc - 1e-4, 1)[0]) / 2e-4 : 0;
    m.unworkable = !ok ? 'With these lengths the points can’t close far enough to meet the stone.' : Math.abs(dxdh) > 3 ? 'The links stand too nearly upright at the grip: the points would hardly press.' : null;
    const lens = [0.6, 1.2, 1.5, 0.6, 1.5, 1.2], lift = 12;
    const st = t => { const [i, f] = K.stages(t, lens), s = K.smooth(f); const h = i === 0 ? h0 : i === 1 ? h0 + (hc - h0) * s : i === 5 ? hc - (hc - h0) * s : hc;
      const L = i === 2 ? lift * s : i === 3 ? lift : i === 4 ? lift * (1 - s) : 0; return { i, h, L }; };
    const yP = 34;                                                                                  // the cross-pin's height when the stone is on the ground
    const yTop = yP + lift + hc + 13;
    m.baseSpeed = 1;
    const armPart = sg => { const p = m.kin(0, yP, 0, 3); p.label = sg > 0 ? 'arm (grips the right side)' : 'arm (grips the left side)';
      m.draw(p, R => { const pts = sg > 0 ? locArm : locArm.map(([x, y]) => [x, -y]); R.polyline(pts, 'ink', 4.2); R.polyline(pts, 'iron', 2.8); R.circle(pts[0][0], pts[0][1], 1.6, 'iron', 1); R.circle(pts[0][0], pts[0][1], 0.6, 'paper', 0.6); });
      m.script(p, t => { const s = st(t), ph = phiOf(s.h); return { x: 0, y: yP + s.L, a: sg > 0 ? PI / 2 + ph : -(PI / 2 + ph) + 0 }; }); return p; };
    armPart(1);
    // the other arm is its mirror image in the upright line (drawn in drawOver: a mirror is not a rotation)
    m.drawUnder(R => { const s = st(m.phase()), L = s.L, Hst = yP + yT;
      R.ground(-W / 2 - 22, 0, W / 2 + 22, 0);
      R.rect(-W / 2, L, W, Hst, 'paper', 1.2); R.hatchRect(-W / 2, L, W, Hst, 2.4); R.rect(-W / 2, L, W, Hst, null, 1.2); });
    m.drawOver(R => { const s = st(m.phase()), g = R.g, Py = yP + s.L, ph = phiOf(s.h), U = Uof(s.h);
      g.save(); g.translate(0, Py); g.scale(-1, 1); g.rotate(PI / 2 + ph); R.polyline(locArm, 'ink', 4.2); R.polyline(locArm, 'iron', 2.8); R.circle(locArm[0][0], locArm[0][1], 1.6, 'iron', 1); R.circle(locArm[0][0], locArm[0][1], 0.6, 'paper', 0.6); g.restore();
      const Sy = Py + s.h; for (const ux of [U[0], -U[0]]) { R.line(0, Sy, ux, Py + U[1], 3.2, 'ink'); R.line(0, Sy, ux, Py + U[1], 2, 'steel'); R.circle(ux, Py + U[1], 0.8, 'paper', 0.7); }
      R.circle(0, Py, 1.5, 'steel', 1); R.circle(0, Py, 0.6, 'paper', 0.6);
      g.beginPath(); g.arc(0, Sy + 2.2, 3, -PI * 0.3, PI * 1.3); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(4); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = R.lw(2.6); g.stroke();
      R.circle(0, Sy, 1.1, 'paper', 0.8); R.rope([[0, Sy + 5.4], [0, yTop - 2]], 1.8); R.circle(0, Sy + 5.4, 1, 'ink', 0.5);
      R.text(['open over the stone', 'the pull closes the points on the stone', 'lifting: the weight makes them bite', 'hanging', 'set down', 'opened'][s.i], 0, -8, { size: 9.5 }); });
    // ---- what must hold
    const jx = t => J(st(t).h, 1)[0];
    m.touch('the points meet the stone’s sides (no gap) whenever it is off the ground, and never go into it', mm => { const s = st(mm.phase()), gp = jx(mm.phase()) - W / 2; return gp < -1e-6 ? 1 : s.L > 1e-6 ? gp : 0; }, 1e-6);
    m.touch('links and arms keep their lengths: |S − U| = l, |P − U| = a', mm => { const h = st(mm.phase()).h, U = Uof(h); return Math.abs(Math.hypot(U[0], U[1] - h) - l) + Math.abs(Math.hypot(U[0], U[1]) - a); }, 1e-9);
    m.touch('raising the shackle always closes the points (dx/dh < 0 over the whole closing)', mm => { const h = st(mm.phase()).h; return Math.max(0, (J(h + 1e-4, 1)[0] - J(h - 1e-4, 1)[0]) / 2e-4); }, 1e-9);
    m.measure('Grip of each point', () => ok ? (1 / (2 * Math.abs(dxdh))).toFixed(2) + ' × the weight' : '—');
    // the arms, 1.4 thick either side of their middle line, against the stone's top and sides
    m.touch('the arms arch clear of the stone: only their points touch it', mm => { const s = st(mm.phase()), a = PI / 2 + phiOf(s.h), c = Math.cos(a), q = Math.sin(a); let e = 0;
      for (let i = 1; i < locArm.length - 2; i++) for (const f of [0, 0.5]) { const p = locArm[i], p2 = locArm[i + 1], x0 = p[0] + f * (p2[0] - p[0]), y0 = p[1] + f * (p2[1] - p[1]), x = x0 * c - y0 * q, y = x0 * q + y0 * c;
        const dx = Math.max(0, Math.abs(x) - W / 2), dy = Math.max(0, y - yT); e = Math.max(e, 1.4 - Math.hypot(dx, dy)); } return e; }, 1e-9).why = 'The arms would foul the stone’s corners.';
    m.setView(-W / 2 - 24, -12, W / 2 + 24, yTop);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: lens.reduce((x, y) => x + y, 0),
      outputs: [{ label: 'Opening between the points', unit: 'mm', fn: mm => 2 * jx(mm.phase()) }, { label: 'Stone lifted', unit: 'mm', fn: mm => st(mm.phase()).L }],
      keys: ['travel'],
      extra: [{ label: 'Grip of each point ÷ the weight (N/T)', unit: '', reduce: 'value', fn: () => 1 / (2 * Math.abs(dxdh)) }, { label: 'Friction needed to hold by grip alone (|dx/dh|)', unit: '', reduce: 'value', fn: () => Math.abs(dxdh), warn: v => v > 0.5 ? 'The points would need more friction than they can count on: they must bite into the stone, or the links be made to stand flatter.' : null }],
      notes: ['The grip is in proportion to the weight, so a heavier stone is held harder: the mechanism is self-tightening.', 'The flatter the links stand when the points meet the stone, the greater the grip for the same pull.']
    };
  };
  S[494].params = [
    { key: 'a', label: 'Arms, cross-pin to upper end', min: 7, max: 14, step: 0.5, value: 10, unit: 'mm' },
    { key: 'l', label: 'Links', min: 7, max: 14, step: 0.5, value: 10, unit: 'mm' },
    { key: 'W', label: 'Width of the stone', min: 26, max: 40, step: 1, value: 34, unit: 'mm' }
  ];
  S[494].feasible = p => { try { const m2 = new window.MechKit.Mech(p); S[494](m2, window.MechKit); return m2.unworkable; } catch (e) { return 'These lengths don’t make a pair of tongs.'; } };
})();
