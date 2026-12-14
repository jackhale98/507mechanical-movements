/* No. 84: a double rack-frame hung from a rod: raised or lowered, it brings one rack or the other within reach of the turning cam D, which moves the frame left or right. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: the rack-frame B, with a rack along the underside of its top and another along the top of its bottom, ends in rods
     that slide in bearings either side (the bearings let it rise and fall a little); the rod A above carries two pins that run in a
     slot in the frame's top, so A sets the frame's height but not its place along. D turns steadily on a fixed shaft midway between the
     racks. Brown does not give D's form; here it is a disc with two teeth (pegs), opposite each other, and the racks are ratchet-toothed,
     their upright faces toward the teeth that push them. Midway, both racks are out of the teeth's reach. Lowered, the upper rack comes
     within reach: each tooth rises into a space, meets the upright face ahead and pushes the frame right (D turns clockwise, its top
     going right) until it falls away, k rack teeth a push. Raised, the lower rack is pushed left in the same way. Between pushes the frame
     stands. The rod A is shown going down for a turn, back to the middle, up for a turn, and back: its height is what the governor sets.
     Kinematics: the frame's place is worked out from contact: the pushing tooth's foremost point within the rack's depth, 'reach'.
     The rack pitch is chosen so that after a push, the next tooth enters a space just behind an upright face: p = (reach_max - x_entry - d)/k. */
  let memo = null;
  function design(p) {
    const key = [p.k, p.Rc, p.pen].join(','); if (memo && memo.key === key) return memo.D;
    const k = Math.round(p.k), Rc = p.Rc, rpg = 0.11 * Rc + 0.1, h = 0.26 * Rc, yE = Rc + rpg - p.pen, yN = Rc + rpg + 1.0, dY = yN - yE, del = 0.35;
    const reach = b => { const yc = Rc * Math.cos(b), xc = Rc * Math.sin(b); if (yc + rpg <= yE) return -1e9; return yc >= yE ? xc + rpg : xc + Math.sqrt(rpg * rpg - (yE - yc) * (yE - yc)); };
    const bE = -Math.acos((yE - rpg) / Rc), xE = Rc * Math.sin(bE);
    let bM = 0, xM = -1e9; for (let i = 0; i <= 4000; i++) { const b = i / 4000 * 1.5; const r = reach(b); if (r > xM) { xM = r; bM = b; } }
    const pit = (xM - xE - del) / k, f0 = xE + del;
    const push = u => u < bE ? 0 : clamp(reach(Math.min(u, bM)) - f0, 0, k * pit);   // the frame's advance during one push (u: the tooth's angle past the top)
    memo = { key, D: { k, Rc, rpg, h, yE, yN, dY, pit, f0, push, bE, bM, xE, xM } }; return memo.D;
  }
  // the governor's programme over four turns of D: down (upper rack in reach), middle, up (lower rack in reach), middle; each change made
  // while D's teeth stand level, clear of both racks (a quarter turn past each push)
  const yAt = (t, dY) => { const n = mod(Math.floor(t / TAU), 4), b = mod(t, TAU), ch = s => smooth((b - PI * 0.36) / (PI * 0.28));
    const lv = [-1, 0, 1, 0], cur = lv[n], prev = lv[mod(n - 1, 4)]; return dY * (b < PI * 0.36 ? prev : b > PI * 0.64 ? cur : prev + (cur - prev) * ch()); };
  // which half-turn pushes happen, and which way: half-turn j is centred at t = j*PI (a tooth at the top and the other at the bottom)
  const SIGN = (() => { const s = []; for (let j = 0; j < 8; j++) { const n = Math.floor(j / 2), b = (j % 2) * PI, lv = [-1, 0, 1, 0], st = b < PI * 0.5 ? lv[mod(n - 1, 4)] : lv[n]; s.push(st === -1 ? 1 : st === 1 ? -1 : 0); } return s; })();
  S[84] = m => {
    const D = design(m.params), { k, Rc, rpg, h, yE, yN, dY, pit, f0 } = D, yt = yN;   // yt: the racks' tooth points, frame midway
    const Xat = t => { const P = Math.floor(t / (4 * TAU)), tt = t - P * 4 * TAU, j = Math.round(tt / PI); let x = -k * pit; for (let i = 0; i < j; i++) x += SIGN[i % 8] * k * pit; const u = tt - j * PI; return x + SIGN[j % 8] * D.push(u); };
    const travel = (() => { let lo = -k * pit, hi = -k * pit, x = -k * pit; for (let i = 0; i < 8; i++) { x += SIGN[i] * k * pit; lo = Math.min(lo, x); hi = Math.max(hi, x); } return [lo, hi]; })();
    m.baseSpeed = 0.9;
    // the upper rack's tooth line (frame coordinates): from each upright face's point a straight back rises over (1 - FLAT) of the pitch
    // to the root, which runs flat to the next face, so a tooth of D has room in the space (the lower rack is its point-symmetric image)
    const FLAT = 0.45, bU = xi => { const fr = mod((xi - f0) / pit, 1); return yt + h * Math.min(1, fr / (1 - FLAT)); }, bLw = xi => -bU(-xi);
    // rack outlines in the frame's own coordinates: upright faces at f0 + i*pit (upper, facing left) and their point-symmetric images (lower)
    const xL = travel[0] - Rc - 2 * pit - 4, xR = travel[1] + Rc + 2 * pit + 4;   // the frame's inside, so the teeth always meet rack
    const Lr = travel[1] - travel[0] + 14, xbL = travel[0] + xL - 7 - 7, xbR = travel[1] + xR + 7 + 7;   // end rods and their bearings
    const upper = [[xR, yt + h + 1.6], [xL, yt + h + 1.6]], lower = [[xL, -yt - h - 1.6], [xR, -yt - h - 1.6]], nS = Math.ceil((xR - xL) / pit * 240);
    for (let i = 0; i <= nS; i++) { const x = xL + (xR - xL) * i / nS; upper.push([x, bU(x)]); }
    for (let i = nS; i >= 0; i--) { const x = xL + (xR - xL) * i / nS; lower.push([x, bLw(x)]); }
    // the frame, in its own coordinates (origin at D's shaft when midway and before any push)
    const B = m.kin(0, 0, 0, 2); B.label = 'rack-frame B';
    const top = yt + h + 1.6, bot = -top, wall = 2.4, slotY = top + 3.2;
    m.draw(B, R => {
      const outer = [[xL - wall, bot - wall], [xR + wall, bot - wall], [xR + wall + 5, -1.4], [xR + wall + 5 + Lr, -1.4], [xR + wall + 5 + Lr, 1.4], [xR + wall + 5, 1.4], [xR + wall, top + wall + 4.6], [xL - wall, top + wall + 4.6], [xL - wall - 5, 1.4], [xL - wall - 5 - Lr, 1.4], [xL - wall - 5 - Lr, -1.4], [xL - wall - 5, -1.4]];
      R.poly(outer, 'iron', 1.2); R.rect(xL, bot, xR - xL, top - bot, 'paper', 1.1);
      R.poly(upper, 'iron', 1.1); R.poly(lower, 'iron', 1.1);
      R.rect(xL + 2, slotY - 0.8, xR - xL - 4, 1.6, 'paper', 1);   // the slot the rod's pins run in
    });
    m.script(B, t => ({ x: Xat(t), y: yAt(t, dY), a: 0 }));
    // the rod A and its fork, pins in the slot
    const A = m.kin(0, 0, 0, 3); A.label = 'rod A (from the governor)';
    m.draw(A, R => { const g = R.g, w = 6; g.beginPath(); g.moveTo(-w, slotY); g.lineTo(-w, slotY + 3); g.quadraticCurveTo(-w, slotY + 7, 0, slotY + 7); g.quadraticCurveTo(w, slotY + 7, w, slotY + 3); g.lineTo(w, slotY);
      g.strokeStyle = R.col('ink'); g.lineWidth = 1.6 + R.lw(2.2); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = 1.6; g.stroke();
      R.rect(-0.9, slotY + 7, 1.8, 14, 'steel', 1); for (const s of [-1, 1]) { R.circle(s * w, slotY, 1.2, 'steel', 1); R.circle(s * w, slotY, 0.45, 'paper', 0.8); } });
    m.script(A, t => ({ x: 0, y: yAt(t, dY), a: 0 }));
    // D: a disc with spokes and two teeth
    const Dp = m.kin(0, 0, 0, 4); Dp.label = 'D';
    m.draw(Dp, R => { R.circle(0, 0, 0.72 * Rc, 'brass', 1.1); R.circle(0, 0, 0.6 * Rc, 'paper', 0.8); for (let i = 0; i < 4; i++) { R.g.save(); R.g.rotate(i * PI / 2 + PI / 4); R.rect(0, -0.5, 0.6 * Rc, 1, 'brass', 0.8); R.g.restore(); }
      for (const s of [1, -1]) { R.rect(-0.7 * rpg, s * 0.62 * Rc, 1.4 * rpg, s * 0.38 * Rc, 'brass', 1); R.circle(0, s * Rc, rpg, 'brass', 1.1); }
      R.circle(0, 0, 1.5, 'steel', 1); R.circle(0, 0, 0.6, 'paper', 0.8); });
    m.script(Dp, t => ({ x: 0, y: 0, a: -t }));
    // the bearings either side, slotted upright so the end rods can rise and fall with the frame
    m.drawUnder(R => { for (const x of [xbL, xbR]) { R.rect(x - 1.8, -dY - 4, 3.6, 2 * dY + 8, 'paper', 1); R.hatchRect(x - 1.8, -dY - 7, 3.6, 3, 1.3); R.hatchRect(x - 1.8, dY + 4, 3.6, 3, 1.3); } });
    m.drawOver(R => { R.text('A', -9, slotY + 14 + yAt(m.phase(), dY), { size: 12 }); const X = Xat(m.phase()), Y = yAt(m.phase(), dY); R.text('B', X + xL + 6, Y, { size: 12 }); R.text('D', 3.5, 0.9 * Rc, { size: 11 });
      R.arrowArc(0, 0, 0.45 * Rc, PI * 0.8, PI * 0.35); });
    // ---- what must hold
    const pegs = t => [0, 1].map(i => { const a = -t + i * PI; return [Rc * Math.cos(PI / 2 + a), Rc * Math.sin(PI / 2 + a)]; });
    const cut = t => { const X = Xat(t), Y = yAt(t, dY); let d = 0;
      for (const c of pegs(t)) for (let i = 0; i < 24; i++) { const x = c[0] + rpg * Math.cos(i / 24 * TAU) - X, y = c[1] + rpg * Math.sin(i / 24 * TAU) - Y;
        if (y > yt - 0.01 && y < top) d = Math.max(d, y - bU(x - 1e-6)); if (y < -yt + 0.01 && y > bot) d = Math.max(d, bLw(x + 1e-6) - y); }
      return d; };
    m.touch('D’s teeth never cut into either rack', mm => cut(mm.phase()), 0.02);
    m.touch('midway, both racks are clear of D’s teeth', mm => Math.abs(yAt(mm.phase(), dY)) < 1e-9 ? Math.max(0, Rc + rpg + 0.2 - yt) : 0, 1e-9);
    m.touch('while the frame moves, a tooth bears on an upright face', mm => { const t = mm.phase(); if (Math.abs(Xat(t + 0.002) - Xat(t - 0.002)) < 1e-6) return 0; const X = Xat(t), Y = yAt(t, dY); let g = 1e9;
      for (const c of pegs(t)) {
        if (Y < 0 && c[1] > 0) { const tw = yt + Y; if (c[1] + rpg <= tw) continue; const rx = c[1] >= tw ? c[0] + rpg : c[0] + Math.sqrt(rpg * rpg - (tw - c[1]) ** 2); g = Math.min(g, Math.abs(mod(rx - X - f0 + 0.5 * pit, pit) - 0.5 * pit)); }
        if (Y > 0 && c[1] < 0) { const tw = -yt + Y; if (c[1] - rpg >= tw) continue; const rx = c[1] <= tw ? c[0] - rpg : c[0] - Math.sqrt(rpg * rpg - (c[1] - tw) ** 2); g = Math.min(g, Math.abs(mod(rx - X + f0 + 0.5 * pit, pit) - 0.5 * pit)); } }
      return g; }, 0.02);
    m.rel('the frame stands while neither tooth is within a rack’s depth', () => m.phase(), () => Xat(m.phase()), 0, 0.001, mm => { const t = mm.phase(), Y = yAt(t, dY); return pegs(t).every(c => c[1] + rpg <= yt + Y + 1e-9 && c[1] - rpg >= -yt + Y - 1e-9); });
    m.touch('lowered, pushes go right; raised, left', mm => { const t = mm.phase(), Y = yAt(t, dY), v = Xat(t + 0.001) - Xat(t - 0.001); return Y < 0 ? Math.max(0, -v) : Y > 0 ? Math.max(0, v) : Math.abs(v); }, 1e-9);
    m.touch('each push moves the frame exactly ' + k + ' rack teeth', mm => { const t = mm.phase(), j = Math.round(t / PI); return Math.abs(Math.abs(Xat((j + 0.5) * PI) - Xat((j - 0.5) * PI)) - (SIGN[mod(j, 8)] ? k * pit : 0)); }, 1e-9);
    m.touch('the end rods stay in their bearings', mm => { const X = Xat(mm.phase()); return Math.max(0, xbL - (X + xL - 2.4 - 5) + 1.8, (X + xL - 2.4 - 5 - Lr) - xbL + 1.8, (X + xR + 2.4 + 5) - xbR + 1.8, xbR - (X + xR + 2.4 + 5 + Lr) + 1.8); }, 1e-9);
    m.touch('the frame comes back to where it began every four turns', mm => Math.abs(Xat(mm.phase() + 4 * TAU) - Xat(mm.phase())), 1e-9);
    m.measure('Frame', mm => { const Y = yAt(mm.phase(), dY); return Y < -1e-6 ? 'lowered: pushed right' : Y > 1e-6 ? 'raised: pushed left' : 'midway: at rest'; });
    m.setView(xbL - 6, -top - 8, xbR + 6, slotY + 24);
    m.analysis = {
      input: { label: 'D', unit: '°', fn: mm => mm.phase() * 180 / PI }, cycle: 4 * TAU,
      outputs: [{ label: 'Rack-frame', unit: 'mm', fn: mm => Xat(mm.phase()) }, { label: 'Rod A (height)', unit: 'mm', fn: mm => yAt(mm.phase(), dY), force: false /* no force block: the rod is raised or lowered by the governor to choose a rack; the cam does not drive it */ }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Frame’s move per push', unit: 'mm', reduce: 'value', fn: () => k * pit }, { label: 'Rack pitch', unit: 'mm', reduce: 'value', fn: () => pit }],
      notes: ['Two pushes a turn of D while a rack is in reach, none midway: the frame (and the throttle) moves in steps of ' + (k * pit).toFixed(1) + ' mm for as long as the governor holds A off the middle.']
    };
  };
  S[84].note = 'Brown does not show the form of D. Here it is a disc with two teeth, and the racks are ratchet-toothed so each tooth, entering a space, pushes the frame on by a whole number of rack teeth (two as set out here) and then falls away; the end bearings are slotted so the frame can rise and fall with A.';
  S[84].params = [
    { key: 'k', label: 'Rack teeth moved per push', min: 1, max: 3, step: 1, value: 2, unit: '' },
    { key: 'Rc', label: 'Radius of D’s teeth', min: 6, max: 12, step: 0.5, value: 8.5, unit: 'mm' },
    { key: 'pen', label: 'Depth the teeth reach into a rack', min: 1, max: 3, step: 0.1, value: 1.9, unit: 'mm' }
  ];
  S[84].feasible = p => p.pen > 0.26 * p.Rc - 0.2 ? 'The teeth would reach the bottom of the rack’s spaces.' : null;
})();
