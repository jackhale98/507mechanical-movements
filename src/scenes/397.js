/* No. 397: a crank working in a curved slot of a lever gives the lever, and the bar it drives, a to-and-fro motion with a rest at each end (as used to drive sewing-machine shuttles). */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the lever pivoted at the bottom, its middle a long curved slot; the crank (on its shaft to the right) has its
     pin in the slot; the lever's top drives the horizontal bar by a short link. The slot's shape makes the rests: where part of
     the slot lies on the crank pin's own circle (with the lever at one end of its swing) the pin runs along it without moving the
     lever. Brown gives no proportions or curve; the slot is laid out here so that the lever rests at one end while the pin runs
     out along the lower part of the slot and at the other end while it runs back along the upper part, and moves between: with
     the lever's angle psi, the pin's angle alpha and distance rho from the lever's pivot, the slot is the curve g(rho) = alpha - psi
     in the lever, blended between those two rests. */
  const memo = new Map();
  S[397] = m => {
    const { r, d, rest } = m.params, P = [0, 0], dir = 71.6 * PI / 180, C = [d * Math.cos(dir), d * Math.sin(dir)];
    const pin = th => [C[0] + r * Math.cos(th), C[1] + r * Math.sin(th)];
    const rhoA = th => { const p = pin(th); return [Math.hypot(p[0], p[1]), Math.atan2(p[1], p[0])]; };
    // the crank turns anticlockwise; rho rises from its least (pin nearest P, th = dir + pi) to its greatest (th = dir): going out over th in (dir - pi, dir)
    const rMin = d - r, rMax = d + r, out = rh => { const c = (rh * rh - d * d - r * r) / (2 * d * r), th = dir - Math.acos(Math.max(-1, Math.min(1, c))); return rhoA(th)[1]; },
      ret = rh => { const c = (rh * rh - d * d - r * r) / (2 * d * r), th = dir + Math.acos(Math.max(-1, Math.min(1, c))); return rhoA(th)[1]; };
    const r2 = rMin + rest * (rMax - rMin), r3 = rMax - rest * (rMax - rMin);
    const Dm = Math.max(Math.abs(out(r2) - ret(r2)), Math.abs(out(r3) - ret(r3))), sg = Math.sign(out((r2 + r3) / 2) - ret((r2 + r3) / 2));
    const dPsi = -sg * Dm * 1.08, psiL = PI / 2 - dPsi / 2, psiR = PI / 2 + dPsi / 2;          // the lever's two rests (90° = upright)
    const wgt = rh => K.smooth((rh - r2) / (r3 - r2));
    const g = rh => (1 - wgt(rh)) * (out(rh) - psiL) + wgt(rh) * (ret(rh) - psiR);           // the slot: angle off the lever's axis at distance rho
    const psi = th => { const [rh, a] = rhoA(th); return a - g(rh); };
    // the slot's outline in the lever (axis along +x)
    const key = [r, d, rest].join(); if (!memo.has(key)) { const c = []; for (let i = 0; i <= 80; i++) { const rh = rMin + (rMax - rMin) * i / 80; c.push([rh * Math.cos(g(rh)), rh * Math.sin(g(rh))]); } memo.set(key, c); }
    const slot = memo.get(key), sE = slot[slot.length - 1], sE1 = slot[slot.length - 2], tl = Math.hypot(sE[0] - sE1[0], sE[1] - sE1[1]);
    const Tl = [sE[0] + 8 * (sE[0] - sE1[0]) / tl, sE[1] + 8 * (sE[1] - sE1[1]) / tl];            // the lever's top: carried on beyond the slot's upper end
    const top = th => { const s = psi(th); return [Tl[0] * Math.cos(s) - Tl[1] * Math.sin(s), Tl[0] * Math.sin(s) + Tl[1] * Math.cos(s)]; };
    const wS = 2.9, wN = 1.7;                                                                    // half the lever's width along the slot, and at its shank and neck
    let H = -1e9, yLo = 1e9; for (let i = 0; i < 180; i++) { const th = i / 180 * TAU, y = top(th)[1], s = psi(th); H = Math.max(H, y + 3); yLo = Math.min(yLo, y); for (let j = 0; j <= 80; j += 4) H = Math.max(H, slot[j][0] * Math.sin(s) + slot[j][1] * Math.cos(s) + wS + 0.6); }   // the bar clears the lever's top and its slotted part all round
    const Lk = H - yLo + 8;
    const barX = th => { const T = top(th); return T[0] - Math.sqrt(Lk * Lk - (H - T[1]) ** 2); };
    const th0 = dir + PI;                                                                       // start with the pin nearest the pivot
    const th = t => th0 + t;
    m.baseSpeed = 0.9;
    const crank = m.kin(C[0], C[1], 0, 3); crank.label = 'crank';
    m.draw(crank, R => { R.circle(0, 0, 4.5, 'iron', 1.1); R.arm(r, 3.2, 'steel'); R.circle(0, 0, 1.4, 'paper', 0.9); });
    m.script(crank, t => ({ x: C[0], y: C[1], a: th(t) }));
    m.addPin(crank, m.ground, C[0], C[1]);
    const lever = m.kin(0, 0, 0, 2); lever.label = 'slotted lever';
    m.draw(lever, R => { // each part a thick round-ended stroke, edged by a wider one under it, so that a sharp bend cannot turn the outline inside out
      const bar = (pts, w, col) => R.polyline(pts, col, 2 * w / R.lw(1)), e = R.lw(1.1), parts = [[[[0, 0], slot[0]], wN], [slot, wS], [[sE, Tl], wN]];
      for (const [pts, w] of parts) bar(pts, w + e / 2, 'ink'); for (const [pts, w] of parts) bar(pts, w - e / 2, 'iron');
      bar(slot, 1.1 + e, 'ink'); bar(slot, 1.1, 'paper');
      R.circle(0, 0, 2.2, 'iron', 1); R.circle(0, 0, 0.9, 'paper', 0.8); R.circle(Tl[0], Tl[1], 1.9, 'iron', 1); R.circle(Tl[0], Tl[1], 0.9, 'paper', 0.8); });
    m.script(lever, t => ({ x: 0, y: 0, a: psi(th(t)) }));
    m.addPin(lever, m.ground, 0, 0);
    const link = m.kin(0, 0, 0, 3); link.label = 'link';
    m.draw(link, R => R.link(Lk, 2.2, 'steel', [0, Lk], null, []));
    m.script(link, t => { const T = top(th(t)), x = barX(th(t)); return { x: T[0], y: T[1], a: Math.atan2(H - T[1], x - T[0]) }; });
    const bar = m.kin(0, H, 0, 1); bar.label = 'bar (to the shuttle)';
    m.draw(bar, R => { R.rect(-12, 1.2, 60, 2.6, 'steel', 1.1); R.rect(-1.5, -1, 3, 2.4, 'steel', 1); });
    m.script(bar, t => ({ x: barX(th(t)), y: H, a: 0 }));
    m.drawUnder(R => { R.ground(-8, -3, 8, -3); R.rect(-2.5, -3, 5, 3, 'iron', 1); R.guide(-40, H + 3.9, 50, H + 3.9, 1); });
    m.drawOver(R => { const p = pin(th(m.phase())); R.circle(p[0], p[1], 1.1, 'steel', 1); R.arrowArc(C[0], C[1], 6.5, -0.4, 0.5); });
    // ---- what must hold
    m.touch('the crank pin stays in the slot', mm => { const t = th(mm.phase()), [rh, a] = rhoA(t); return rh * K.wrap(a - psi(t) - g(rh)) + Math.max(0, rMin - rh - 1e-9, rh - rMax - 1e-9); }, 1e-9);
    const lowRest = mm => { const t = th(mm.phase()), [rh] = rhoA(t), out_ = K.mod(t - (dir - PI), TAU) < PI; return out_ && rh < r2 - 0.05; };
    const upRest = mm => { const t = th(mm.phase()), [rh] = rhoA(t), out_ = K.mod(t - (dir - PI), TAU) < PI; return !out_ && rh > r3 + 0.05; };
    m.rel('the lever rests while the pin runs out along the lower part of the slot', mm => mm.phase(), mm => psi(th(mm.phase())), 0, 1e-6, lowRest);
    m.rel('and rests again while it runs back along the upper part', mm => mm.phase(), mm => psi(th(mm.phase())), 0, 1e-6, upRest);
    let rev = 0; { let last = 0; for (let i = 0; i <= 2000; i++) { const a = psi(i / 2000 * TAU), b = psi((i + 1) / 2000 * TAU), s = Math.abs(b - a) < 1e-9 ? 0 : Math.sign(b - a); if (s && last && s !== last) rev++; if (s) last = s; } }
    m.touch('the lever goes over and back once a turn, never turning back part way', () => Math.abs(rev - 2), 1e-9);
    m.touch('the link keeps its length (lever’s top to the bar)', mm => { const T = top(th(mm.phase())); return Math.hypot(barX(th(mm.phase())) - T[0], H - T[1]) - Lk; }, 1e-9);
    m.touch('the lever’s top and its slotted part keep below the bar', mm => { const t = th(mm.phase()), s = psi(t); let y = top(t)[1] + 1.9; for (const q of slot) y = Math.max(y, q[0] * Math.sin(s) + q[1] * Math.cos(s) + wS); return Math.max(0, y - H - 1.2); }, 1e-9);
    m.measure('Lever’s swing', () => (Math.abs(dPsi) * 180 / PI).toFixed(1) + '°, resting at each end');
    let xl = 1e9, xh = -1e9; for (let i = 0; i < 90; i++) { const t = i / 90 * TAU; xl = Math.min(xl, barX(t)); xh = Math.max(xh, top(t)[0]); }
    m.setView(Math.min(-14, xl - 14), -6, Math.max(C[0] + r + 8, xh + 6), H + 8);
    m.analysis = {
      input: { label: 'Crank', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Bar', unit: 'mm', fn: mm => barX(th(mm.phase())) }, { label: 'Lever', force: false /* an intermediate part: the load is on the bar (the shuttle) */, unit: '°', fn: mm => (psi(th(mm.phase())) - PI / 2) * 180 / PI }],
      keys: ['travel', 'dwell', 'accel'],
      notes: ['Whatever the slot\u2019s shape, the lever must swing at least twice asin(r/d) (here ' + (2 * Math.asin(r / d) * 180 / PI).toFixed(0) + '°): at any distance from the pivot the pin passes once going out and once coming back, at angles that differ by up to that much. The rests come from the parts of the slot that lie, at the lever’s end positions, on the circle of the crank pin; the longer those parts, the longer the rests and the quicker the moves between.']
    };
  };
  S[397].params = [
    { key: 'r', label: 'Crank radius', min: 5, max: 11, step: 0.5, value: 7, unit: 'mm' },
    { key: 'd', label: 'Lever pivot to crank shaft', min: 22, max: 36, step: 0.5, value: 30, unit: 'mm' },
    { key: 'rest', label: 'Share of the slot for each rest', min: 0.3, max: 0.4, step: 0.01, value: 0.3, unit: '' }
  ];
  S[397].feasible = p => p.r > p.d - 6 ? 'The crank is too long for the lever’s pivot distance.' : null;
})();
