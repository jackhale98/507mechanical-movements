/* No. 215: a Geneva stop of another form: the pin stands on a disc behind the star wheel, the locking disc is hollowed in a crescent, and one slot of the six is left uncut as the stop. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, wrap, mod } = K;

  /* Brown's figure: on the left arbor a large plain disc carrying the driving pin near its edge, and on it a smaller raised locking disc
     with a deep crescent-shaped hollow facing the pin; on the right a six-slotted star whose lobes are hollowed to fit the locking disc.
     The large disc runs behind the star (Brown dots its edge where the star covers it). Brown gives only "compare with 212": here, as in
     212, one of the six slots is left uncut, so the arbor can make five turns and is then stopped by the pin meeting the uncut rim.
     Proportions are those of a true Geneva wheel (centre distance = pin radius / sin(180°/6), so the pin enters and leaves its slot
     radially, without shock); Brown's star is drawn rather smaller than that. The crescent in the locking disc is cut, here, as the space
     the star's lobes sweep through while the pin indexes it, so the lobes just clear it. The arbor is wound to and fro between the stops. */
  const genevaStop = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), n = q.n ?? 6, a = q.a ?? 16, d = a / Math.sin(PI / n), Rw = Math.sqrt(d * d - a * a), Rl = q.lock ?? 12, sw = 2.2, rp = 1.8;
    const al = PI / 2 - PI / n, O = [-d / 2, 0], W = [d / 2, 0], Rb = q.disc ?? a + 4.5, stop = n - 1;
    // star outline (polar about W): rim Rw, hollowed by the locking circle (Rl + 0.6 about the driver's centre) between the slots
    const pts = [];
    for (let i = 0; i <= 720; i++) { const t = i / 720 * TAU; let r = Rw;
      for (let j = 0; j < n; j++) { const c = (j + 0.5) / n * TAU + PI, dd = wrap(t - c), proj = d * Math.cos(dd), perp2 = d * d - proj * proj, rr = (Rl + 0.6) ** 2;
        if (perp2 < rr) { const ent = proj - Math.sqrt(rr - perp2); if (ent > 0) r = Math.min(r, ent); } }
      pts.push([r * Math.cos(t), r * Math.sin(t)]); }
    const slotIn = d - a - 2.2;
    // the wheel's angle for driver angle phi (0 when the pin is at the bottom of the slot at local angle PI)
    const wheelAngle = phi => { const c = Math.floor((phi + PI) / TAU), f = phi - c * TAU; let w;
      if (f < -al) w = PI / n; else if (f > al) w = -PI / n; else { const px = a * Math.cos(f) - d, py = a * Math.sin(f); w = wrap(Math.atan2(py, px) - PI); }
      return -c * TAU / n + w; };
    // which slot the pin is in during turn c (pin inside at phi = c TAU): its local index
    const slotOf = c => { const w = wheelAngle(c * TAU); return mod(Math.round((PI - w - PI) * n / TAU), n); };
    let cmin = 0, cmax = 0; while (slotOf(cmin - 1) !== stop && cmin > -n) cmin--; while (slotOf(cmax + 1) !== stop && cmax < n) cmax++;
    // the pin (radius rp) meets the uncut rim when its centre is Rw + rp from the wheel's centre
    const fc = Math.acos((a * a + d * d - (Rw + rp) ** 2) / (2 * a * d));
    const phLo = (cmin - 1) * TAU + fc, phHi = (cmax + 1) * TAU - fc, span = phHi - phLo;
    const drvA = ph => { const u = mod(ph + span / 2, 2 * span); return phLo + (u < span ? u : 2 * span - u); };
    // the crescent in the locking disc: the space the star's outline sweeps through, in the driver's frame, while the pin is in a slot
    const NB = 360, rMin = new Array(NB).fill(Rl), NF = 80;
    for (let k = 0; k <= NF; k++) { const f = -al - 0.05 + (2 * al + 0.1) * k / NF, w = wheelAngle(f), cw = Math.cos(w - f), sw2 = Math.sin(w - f), Wl = [d * Math.cos(-f), d * Math.sin(-f)];
      for (const p1 of pts) { const x = Wl[0] + p1[0] * cw - p1[1] * sw2, y = Wl[1] + p1[0] * sw2 + p1[1] * cw, r = Math.hypot(x, y); if (r >= Rl) continue;
        const bi = Math.floor(mod(Math.atan2(y, x), TAU) / TAU * NB); for (const j of [bi - 1, bi, bi + 1]) { const jj = mod(j, NB); if (r < rMin[jj]) rMin[jj] = r; } } }
    const lockPts = rMin.map((r, i) => { const th = (i + 0.5) / NB * TAU; return [(r - 0.5) * Math.cos(th), (r - 0.5) * Math.sin(th)]; });
    m.baseSpeed = o.speed ?? 2.2;
    const drv = m.kin(O[0], O[1], 0, 0); drv.label = 'driving arbor';
    m.draw(drv, R => { R.circle(0, 0, Rb, 'iron', 1.2); });
    m.script(drv, ph => ({ x: O[0], y: O[1], a: drvA(ph) }));
    const wh = m.kin(W[0], W[1], 0, 1); wh.label = 'star wheel';
    m.draw(wh, R => { R.poly(pts, 'brass', 1.2); R.g.save(); R.path(pts); R.g.clip(); // the slots, cut only within the star's outline
      for (let j = 0; j < n; j++) { if (j === stop) continue; const c = j / n * TAU + PI, g = R.g; g.save(); g.rotate(c); g.beginPath(); g.moveTo(Rw + 1, -sw); g.lineTo(slotIn, -sw); g.arc(slotIn, 0, sw, -PI / 2, PI / 2, true); g.lineTo(Rw + 1, sw); g.fillStyle = R.colors.paper; g.fill(); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.1); g.stroke(); g.restore(); }
      R.g.restore(); R.circle(0, 0, 1.4, 'iron', 1); });
    m.script(wh, ph => ({ x: W[0], y: W[1], a: wheelAngle(drvA(ph)) }));
    m.addPin(wh, m.ground, W[0], W[1]);
    // the locking disc and the pin stand up from the large disc into the plane of the star
    m.drawOver(R => { const t = drvA(m.phase()), g = R.g; g.save(); g.translate(O[0], O[1]); g.rotate(t);
      R.g.save(); g.setLineDash([R.lw(3), R.lw(2.5)]); g.beginPath(); g.arc(0, 0, Rb, -0.75, 0.75); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.9); g.stroke(); g.restore(); // the large disc's edge, under the star
      R.poly(lockPts, 'steel', 1.2); R.rect(-1.8, -1.8, 3.6, 3.6, 'iron', 1); R.circle(a, 0, rp, 'steel', 1.1); g.restore(); });
    // checks
    const pinAt = () => { const t = drvA(m.phase()); return [O[0] + a * Math.cos(t), O[1] + a * Math.sin(t)]; };
    const inside = () => { const p = pinAt(); return Math.hypot(p[0] - W[0], p[1] - W[1]) < Rw - 0.3; };
    m.touch('pin rides on the axis of a cut slot while it is in the wheel', () => { if (!inside()) return 0; const p = pinAt(), dx = p[0] - W[0], dy = p[1] - W[1], wa = wheelAngle(drvA(m.phase()));
      let best = 1e9; for (let j = 0; j < n; j++) { if (j === stop) continue; const c = wa + j / n * TAU + PI; if (dx * Math.cos(c) + dy * Math.sin(c) > 0) best = Math.min(best, Math.abs(-dx * Math.sin(c) + dy * Math.cos(c))); } return best; }, 0.02);
    m.rel('star locked while the pin is out of the slots', mm => drvA(mm.phase()), mm => wheelAngle(drvA(mm.phase())), 0, 0.001, mm => !inside() && mod(mm.phase() + span / 2, 2 * span) < span - 0.05);
    m.touch('star turns the other way to the arbor, at the Geneva rate', () => { const t = drvA(m.phase()), e = 1e-4, r = (wheelAngle(t + e) - wheelAngle(t - e)) / (2 * e);
      if (!inside()) return 0; const f = mod(t + PI, TAU) - PI, gr = (a * a - a * d * Math.cos(f)) / (a * a + d * d - 2 * a * d * Math.cos(f)); return Math.max(0, r) + Math.abs(r - gr); }, 1e-3);
    m.touch('one indexing step per turn: ' + (n - 1) + ' steps in all between the stops', () => Math.abs(wheelAngle(phHi) - wheelAngle(phLo)) - (cmax - cmin + 1) * TAU / n, 1e-6);
    m.touch('the arbor makes ' + (n - 1) + ' turns and a fraction between the stops', () => cmax - cmin + 1 - (n - 1), 0);
    m.touch('at each stop the pin bears on the uncut rim', mm => { const t = drvA(mm.phase()), e = Math.min(t - phLo, phHi - t); if (e > 0.02) return 0; const p = pinAt(); return Math.max(0, Math.abs(Math.hypot(p[0] - W[0], p[1] - W[1]) - Rw - rp) - 2 * a * e); }, 0.01);
    m.touch('the star\'s lobes clear the locking disc', () => { const t = drvA(m.phase()), w = wheelAngle(t); let worst = 0;
      for (let i = 0; i < lockPts.length; i += 4) { const q = lockPts[i], x = O[0] + q[0] * Math.cos(t) - q[1] * Math.sin(t) - W[0], y = O[1] + q[0] * Math.sin(t) + q[1] * Math.cos(t) - W[1], r = Math.hypot(x, y);
        if (r >= Rw) continue; const lt = mod(Math.atan2(y, x) - w, TAU), k = Math.round(lt / TAU * 720) % 720, rs = Math.hypot(pts[k][0], pts[k][1]); if (r < rs - 0.3) worst = Math.max(worst, rs - r); } return worst; }, 0.01);
    m.measure('Turns of the arbor between the stops', () => (span / TAU).toFixed(2));
    m.analysis = {
      input: { label: 'Driving arbor', unit: '°', fn: () => drvA(m.phase()) * 180 / PI },
      outputs: [{ label: 'Star wheel', unit: '°', fn: () => wheelAngle(drvA(m.phase())) * 180 / PI }],
      keys: ['dwell', 'ratio', 'accel'],
      extra: [{ label: 'Index per turn of the arbor', unit: '°', reduce: 'value', fn: () => 360 / n, digits: 1 },
        { label: 'Turns of the arbor between the stops', unit: '', reduce: 'value', fn: () => span / TAU, digits: 2 },
        { label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => d }],
      cycle: 2 * span
    };
    m.setView(O[0] - Rb - 4, -Rw - 4, W[0] + Rw + 4, Rw + 4);
  };
  S[215] = genevaStop();
  S[215].params = [
    { key: 'n', label: 'Slots in the star (one left uncut)', min: 4, max: 10, step: 1, value: 6, unit: '' },
    { key: 'a', label: 'Pin radius', min: 8, max: 24, step: 0.5, value: 16, unit: 'mm' },
    { key: 'lock', label: 'Locking disc radius', min: 5, max: 20, step: 0.5, value: 12, unit: 'mm' }
  ];
  S[215].feasible = p => { const d = p.a / Math.sin(Math.PI / p.n);
    if (d - p.a - 2.2 < 3.5) return `With ${p.n} slots the pin runs in to within ${(d - p.a).toFixed(1)} mm of the star’s centre, so the slots would cut through its boss. Use more slots or a longer pin radius.`;
    if (p.lock > p.a - 3) return 'The locking disc reaches out past the pin, so the pin could not enter the slots. Make it smaller than the pin radius less the pin.';
    if (p.lock < 0.45 * p.a) return 'The locking disc is too small: the star’s hollows would not hold it between steps. Make it at least about half the pin radius.';
    return null; };
})();
