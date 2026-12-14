/* No. 359: the pump drill: pressing the cross-bar down unwinds the cords from the spindle and spins it; the heavy disk carries it on, winding the cords the other way and lifting the bar again. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the spindle with the drill at its foot and a heavy disk (fly-wheel) on it; the cross-bar, with a hole for the
     spindle, hangs from the spindle's top by two cords tied to its ends; the cords are shown wound round the spindle.
     The spindle turns to and fro (here a steady oscillation of so many turns each way); the cords wind on it together, coil
     under coil going down the spindle, so the bar is lowest when they are fully unwound and rises as they wind either way. The
     bar is held by the hands and does not turn. Exact: free cord = cord − spindle radius × angle wound (along the helix);
     the bar hangs where the free cords reach from the coils' end to its ends. */
  S[359] = m => {
    const { turns, Lc, w } = m.params, rs = 2.2, pc = 3.2, yA = 52, Phi = turns * TAU, helix = Math.hypot(rs, pc / TAU);
    m.baseSpeed = 0.9;
    const ang = t => Phi * Math.sin(t);
    const pose = t => { const a = ang(t), A = Math.abs(a), hw = pc * A / TAU, Lf = Lc - helix * A, yw = yA - 3 - hw; return { a, hw, Lf, yw, yb: yw - Math.sqrt(Lf * Lf - (w - rs) ** 2) }; };
    const ybMin = pose(0).yb, yDisk = ybMin - 16, yFoot = yDisk - 26;
    const spindle = m.kin(0, 0, 0, 1); spindle.label = 'spindle with its fly-wheel';
    m.script(spindle, t => ({ x: 0, y: 0, a: ang(t) }));
    const bar = m.kin(0, 0, 0, 3); bar.label = 'cross-bar';
    m.draw(bar, R => { R.rect(-w - 2, -1.6, 2 * w + 4, 3.2, 'wood', 1.1); for (const s of [-1, 1]) { R.circle(s * w, -2.6, 1.1, 'iron', 0.9); } R.rect(-rs - 0.8, -1.6, 2 * rs + 1.6, 3.2, 'paper', 0.8); });
    m.script(bar, t => ({ x: 0, y: pose(t).yb, a: 0 }));
    m.drawUnder(R => { R.ground(-w - 8, yFoot - 6, w + 8, yFoot - 6); R.rect(-10, yFoot - 6, 20, 2.4, 'wood', 1); });
    m.drawOver(R => { const t = m.phase(), q = pose(t), g = R.g;
      // the spindle (its surface marks running round with it), the fly-wheel seen edgewise, the drill
      K.drumSide(R, 0, (yA + yFoot + 6) / 2, yA - yFoot - 6, 2 * rs, q.a, { vertical: true, r: rs, fill: 'wood', pitch: 1.6, shaft: false });
      K.drumSide(R, 0, yDisk, 6, 2 * (w + 3), q.a, { vertical: true, r: w + 3, fill: 'iron', pitch: 3.2, shaft: false });
      R.rect(-3, yFoot + 2, 6, 4.5, 'iron', 1); R.poly([[-1.6, yFoot + 2], [1.6, yFoot + 2], [0.9, yFoot - 3], [0, yFoot - 5.5], [-0.9, yFoot - 3]], 'steel', 1);
      // the coils: two cords side by side, one coil per turn wound, going down the spindle
      const nC = q.hw / pc; for (let i = 0; i < Math.ceil(nC) * 2; i++) { const y0 = yA - 3 - i * pc / 2; if (y0 < q.yw - 0.01) break; R.line(-rs, y0 - pc / 4 * Math.sign(q.a || 1), rs, y0 + pc / 4 * Math.sign(q.a || 1), 2.2, 'band'); R.line(-rs, y0 - pc / 4 * Math.sign(q.a || 1), rs, y0 + pc / 4 * Math.sign(q.a || 1), 0.4); }
      // the free cords, from the coils' end to the bar's ends
      for (const s of [-1, 1]) R.rope([[s * rs, q.yw], [s * w, q.yb]], 0.9);
      R.circle(0, yA - 3, 0.9, 'ink', 0.5); });
    // ---- what must hold
    const at = () => pose(m.phase());
    m.touch('each cord keeps its length: wound part (along the helix) + free part', () => { const q = at(); return helix * Math.abs(q.a) + Math.hypot(w - rs, q.yw - q.yb) - Lc; }, 1e-9);
    m.touch('the bar is lowest when the cords are fully unwound', () => Math.max(0, ybMin - at().yb), 1e-9);
    m.touch('the bar never runs into the fly-wheel or up to the coils', () => Math.max(0, yDisk + 4 - at().yb) + Math.max(0, at().yb + 2 - at().yw), 1e-9);
    m.rel('the bar goes down while the cords unwind (spindle running toward unwound)', () => Math.abs(ang(m.phase())), () => at().yb, rs * 1.05, 0.6, () => Math.abs(Math.sin(m.phase())) > 0.25 && Math.sin(2 * m.phase()) < 0);
    m.setView(-w - 10, yFoot - 9, w + 10, yA + 3);
    m.analysis = {
      force: false, // no force block: the input is time through the cycle, not an effort: the hand on the bar drives the spindle on the down-push only, and the fly-wheel drives the rest
      input: { label: 'Cycle', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Spindle', unit: '°', fn: () => ang(m.phase()) * 180 / PI }, { label: 'Cross-bar (height)', unit: 'mm', fn: () => at().yb }],
      keys: ['travel'],
      notes: ['The bar comes down twice for each to-and-fro of the spindle: once as it unwinds one way, again as it unwinds the other. The fly-wheel stores the energy of each push and gives it back winding the cords the other way.']
    };
  };
  S[359].params = [
    { key: 'turns', label: 'Spindle’s turns each way', min: 0.5, max: 3, step: 0.1, value: 1.5, unit: '' },
    { key: 'Lc', label: 'Cords, spindle top to bar end', min: 25, max: 60, step: 0.5, value: 46, unit: 'mm' },
    { key: 'w', label: 'Half the cross-bar', min: 10, max: 30, step: 0.5, value: 17, unit: 'mm' }
  ];
  S[359].feasible = p => { const rs = 2.2, Lf = p.Lc - Math.hypot(rs, 3.2 / (2 * Math.PI)) * p.turns * 2 * Math.PI; return Lf < (p.w - rs) * 1.05 ? 'The cords would be wound up too far: the bar would be pulled up against the spindle top. Fewer turns or longer cords.' : null; };
})();
