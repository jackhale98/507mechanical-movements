/* No. 460: Fairbairn's bailing-scoop: a long trough hinged at the upper channel, rocked by a rod from an engine beam, lifts water a short height. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, deg = K.deg;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  // a polygon cut by the level y = Y (the part below), and its area
  const below = (P, Y) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = a[1] <= Y, ib = b[1] <= Y; if (ia) o.push(a); if (ia !== ib) { const u = (Y - a[1]) / (b[1] - a[1]); o.push([a[0] + u * (b[0] - a[0]), Y]); } } return o; };
  const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  /* Brown's figure: the scoop, a long trough hinged at its upper end on the edge of the higher channel, its lower end (with a flap valve
     opening inward) dipping into the water to be raised; a rod (the oval link) from near its lower end up to a notched lever (or the
     beam of a single-acting engine) pivoted on the far bank. Going down, the valve opens and the trough fills to the outside level;
     going up, the valve shuts, and as the trough comes towards level its water runs down to the hinged end and pours over into the
     higher channel. The notches set the rod nearer or farther from the lever's pivot, and so the length of the stroke. Here the water in
     the trough is worked out exactly: what was taken in at the bottom, less what the trough can no longer hold below its open end. */
  S[460] = m => {
    const { notch, top, amp } = m.params, H = [-28, 8], Ls = 52, dd = 4.5, ds = 40, Pb = [46, 28], dn = 28 + 4 * notch, wlow = -12, chan = H[1] - 1.6, floor = -34;
    const gam = t => PI + 0.30 + amp * PI / 180 * Math.sin(t);                // the lever's arm (pointing left, down a little)
    const Npt = t => [Pb[0] + dn * Math.cos(gam(t)), Pb[1] + dn * Math.sin(gam(t))];
    // the rod's length: such that at the top of the stroke the scoop comes up past level by the angle set, and empties itself
    const Lp = (() => { const n = Npt(-PI / 2), h = deg(top); return Math.hypot(n[0] - H[0] - ds * Math.cos(h), n[1] - H[1] - ds * Math.sin(h)); })();
    const Q = t => K.cc(H, ds, Npt(t), Lp, -1);
    const al = t => { const q = Q(t); return Math.atan2(q[1] - H[1], q[0] - H[0]); };
    const trough = a => { const c = Math.cos(a), s = Math.sin(a), n = [-s, c]; return [[H[0], H[1]], [H[0] + Ls * c, H[1] + Ls * s], [H[0] + Ls * c + dd * n[0], H[1] + Ls * s + dd * n[1]], [H[0] + dd * n[0], H[1] + dd * n[1]]]; };
    const cap = (a, Y) => area(below(trough(a), Y));
    // the stroke's turning points: the trough lowest at the lever's lowest
    const aMin = (() => { let lo = 1e9; for (let i = 0; i < 360; i++) lo = Math.min(lo, al(i / 360 * TAU)); return lo; })();
    const down = t => al(t + 1e-3) < al(t - 1e-3);
    const Vb = cap(aMin, Math.min(wlow, H[1]));
    const V = t => down(t) ? cap(al(t), wlow) : Math.min(Vb, cap(al(t), H[1]));
    const level = (a, v) => { if (v <= 1e-9) return null; let lo = -60, hi = H[1]; for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (cap(a, md) < v) lo = md; else hi = md; } return hi; };
    const tip = t => { const a = al(t); return [H[0] + Ls * Math.cos(a), H[1] + Ls * Math.sin(a)]; };
    const valveOpen = t => down(t) && tip(t)[1] < wlow;
    const spill = t => !down(t) && cap(al(t), H[1]) < Vb - 1e-9;
    m.baseSpeed = 0.9;
    const scoop = m.kin(H[0], H[1], 0, 3); scoop.label = 'scoop';
    m.draw(scoop, R => { R.g.save(); R.g.globalAlpha = 0.3; R.rect(0, 0, Ls, dd, 'wood', 0.1); R.g.restore(); R.rect(0, -0.8, Ls, 0.8, 'wood', 1); R.rect(Ls - 0.8, -0.8, 0.8, dd + 0.8, 'wood', 1); R.line(0, dd, Ls, dd, 0.6); R.circle(0, 0, 1.6, 'iron', 1); R.circle(ds, -1.6, 1.1, 'iron', 0.8); });
    m.script(scoop, t => ({ x: H[0], y: H[1], a: al(t) }));
    const lever = m.kin(Pb[0], Pb[1], 0, 4); lever.label = 'notched lever (engine beam)';
    m.draw(lever, R => { R.poly([[-14, -2.2], [50, -2.2], [50, 2.2], [-14, 2.2]], 'wood', 1.1); for (let k = 1; k <= 4; k++) { const x = 28 + 4 * k; R.poly([[x - 1.2, 2.2], [x, 0.4], [x + 1.2, 2.2]], 'paper', 0.8); } });
    m.script(lever, t => ({ x: Pb[0], y: Pb[1], a: gam(t) }));
    const rod = m.kin(0, 0, 0, 5); rod.label = 'rod';
    m.draw(rod, R => { R.link(Lp, 2.6, null, [0, Lp], null, []); R.g.save(); R.g.beginPath(); R.g.ellipse(Lp / 2, 0, Lp / 2 + 1.3, 2.2, 0, 0, TAU); R.g.strokeStyle = R.colors.ink; R.g.lineWidth = R.lw(1.6); R.g.stroke(); R.g.restore(); });
    m.script(rod, t => { const q = Q(t), n = Npt(t); return { x: q[0], y: q[1], a: Math.atan2(n[1] - q[1], n[0] - q[0]) }; });
    m.drawUnder(R => { const g = R.g;
      // the lower water in its pit, the upper channel, the banks
      g.fillStyle = R.colors.water; g.fillRect(-26, floor, 60, wlow - floor); g.fillRect(-70, H[1] - 8, 40, chan - H[1] + 8);
      R.poly([[-70, H[1] - 8], [-31, H[1] - 8], [-31, H[1] - 2], [-26, H[1] - 2], [-24, floor], [34, floor], [38, 14], [70, 14], [70, floor - 6], [-70, floor - 6]], 'paper', 1.1);
      R.hatchPoly([[-70, H[1] - 8], [-31, H[1] - 8], [-31, H[1] - 2], [-26, H[1] - 2], [-24, floor], [34, floor], [38, 14], [70, 14], [70, floor - 6], [-70, floor - 6]], 2.4);
      R.rect(-31, H[1] - 2, 6, 2, 'wood', 1); R.line(-70, chan, -31, chan, 0.7); R.line(-24, wlow, 34, wlow, 0.7);
      R.rect(Pb[0] - 4, 14, 8, Pb[1] - 14 - 2, 'wood', 1); R.text('to the engine', Pb[0] + 7, 18, { size: 8.5, align: 'left' }); });
    m.drawOver(R => { const t = m.phase(), a = al(t), v = V(t), g = R.g, tr = trough(a), lv = level(a, v);
      if (lv != null) { const P = below(tr, lv); if (P.length > 2) { R.path(P); g.fillStyle = R.colors.water; g.fill(); } }
      // the flap valve in the trough's lower end
      const T = tip(t), c = Math.cos(a), s = Math.sin(a), n = [-s, c], op = valveOpen(t) ? 0.8 : 0;
      g.save(); g.translate(T[0] - 0.8 * c + dd * n[0], T[1] - 0.8 * s + dd * n[1]); g.rotate(a - PI / 2 - op); R.rect(0, -0.4, dd - 0.6, 0.8, 'iron', 0.8); g.restore();
      if (op) arrow(R, T[0] + 4 * c, T[1] + 4 * s - 0.5, T[0] - 1.5 * c, T[1] - 1.5 * s + 1.5);
      if (spill(t)) { g.save(); g.strokeStyle = R.colors.water; g.lineWidth = R.lw(3); g.beginPath(); g.moveTo(H[0] + 0.5, H[1] + 1); g.quadraticCurveTo(H[0] - 4, H[1] + 1, H[0] - 6, chan); g.stroke(); g.restore(); arrow(R, H[0] - 8, chan + 4, H[0] - 16, chan + 4); }
      R.pinAt(H[0], H[1]); R.pinAt(Pb[0], Pb[1]);
      R.text(down(t) ? (op ? 'going down: the valve opens, the scoop fills' : 'going down') : spill(t) ? 'coming up: the water runs out at the hinge' : 'coming up: the valve shut', 0, floor - 10, { size: 9.5 }); });
    // ---- what must hold
    m.touch('the rod keeps its length', mm => { const t = mm.phase(), q = Q(t), n = Npt(t); return Math.hypot(q[0] - n[0], q[1] - n[1]) - Lp; }, 1e-6);
    m.touch('the valve is open only going down with the end under water (outside level above the inside)', mm => { const t = mm.phase(); if (!valveOpen(t)) return 0; const lv = level(al(t), V(t)); return lv == null ? 0 : Math.max(0, lv - wlow - 1e-6); }, 1e-4);
    m.touch('the water in the scoop never stands above its open end', mm => { const t = mm.phase(), lv = level(al(t), V(t)); return lv == null ? 0 : Math.max(0, lv - H[1]); }, 1e-6);
    m.touch('the scoop dips below the water and clears the pit’s floor', mm => { const lo = (() => { let y = 1e9; for (let i = 0; i < 90; i++) y = Math.min(y, tip(i / 90 * TAU)[1]); return y; })(); return Math.max(0, lo - (wlow - 0.6)) + Math.max(0, floor + 1 - lo); }, 1e-9).why = 'The stroke at the scoop is too short to dip it into the water, or so long that it strikes the bottom of the pit.';
    m.touch('all it took in is poured out each stroke (the scoop comes up past level)', () => (() => { let hi = -1e9; for (let i = 0; i < 90; i++) hi = Math.max(hi, al(i / 90 * TAU)); return cap(hi, H[1]); })(), 0.05);
    m.measure('Water per stroke (section)', () => Vb.toFixed(0) + ' mm²');
    m.setView(-70, floor - 16, 76, 46);
    m.analysis = {
      input: { label: 'Engine beam’s lever', unit: '°', fn: mm => gam(mm.phase()) * 180 / PI }, cycle: TAU, // the lever's own angle (was the cycle's phase, which is no effort)
      outputs: [{ label: 'Scoop angle', unit: '°', fn: mm => al(mm.phase()) * 180 / PI }, { label: 'Water in the scoop (section)', unit: 'mm²', fn: mm => V(mm.phase()) }],
      keys: ['travel'],
      extra: [{ label: 'Rod length', unit: 'mm', reduce: 'value', fn: () => Lp }, { label: 'Lift (lower level to the hinge)', unit: 'mm', reduce: 'value', fn: () => H[1] - wlow }],
      notes: ['A notch nearer the lever’s pivot gives a shorter stroke: the scoop then does not dip so deep, and takes in less each stroke.']
    };
  };
  S[460].params = [
    { key: 'notch', label: 'Notch used (1 nearest the pivot)', min: 1, max: 4, step: 1, value: 3, unit: '' },
    { key: 'top', label: 'Scoop raised past level, at the top of the stroke', min: 1, max: 16, step: 1, value: 6, unit: '°' },
    { key: 'amp', label: 'Lever swing each way', min: 20, max: 34, step: 1, value: 26, unit: '°' }
  ];
})();
