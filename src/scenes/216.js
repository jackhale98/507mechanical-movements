/* No. 216: an internal and an external mutilated wheel, fast together, gear alternately with one pinion: slow motion one way, quick motion back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;

  /* Brown's figure: a large ring toothed inside for the upper half of its round, and within it, on the same centre and fast with it, a small
     spur wheel toothed for the lower half; the pinion below gears with the small wheel's teeth, then with the ring's. The small wheel turns
     the pinion the opposite way at its own (low) ratio; the ring, an internal gear, turns it the same way at a ratio three times higher.
     As he draws them the pinion has 18 teeth, the small wheel 9 of a round of 18 and the ring 27 of a round of 54. In each turn, then, the
     pinion goes half a turn slowly one way and a turn and a half quickly the other: one whole turn gained, whatever the numbers of teeth,
     since (zi - ze) / 2 = zp. The plain parts are cut to the roots, so the pinion's tips clear them. */
  const num = x => +x.toFixed(2);
  const mutilated = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), ze = q.ze ?? 18, zp = q.zp ?? 18, zi = ze + 2 * zp, mo = q.module ?? 1.6, re = mo * ze / 2, rp = mo * zp / 2, ri = mo * zi / 2;
    if (ze % 2) throw new Error('216: half the small wheel would not hold whole teeth');
    const Ae = PI, O = [0, 0], P = [0, -(re + rp)], ang = -PI / 2; // the external arc's span; the pinion below the centre
    const pe = TAU / ze, pi_ = TAU / zi, pp = TAU / zp;
    // contact is at world angle ang; turning anticlockwise by phi it meets local angle ang - phi. The small wheel is in gear for phi in
    // [0, Ae] (local arc [ang - Ae, ang]), the ring for phi in [Ae, TAU] (local arc [ang, ang + TAU - Ae]); teeth sit half a pitch in from the ends
    const de = ang - Ae + pe / 2;
    // pinion angles that interleave with each wheel (mesh() in mech.js); the ring's teeth are set round (di) so both agree at each change
    const thExt = phi => ang + PI - (PI - ze * (ang - phi - de)) / zp, thRingD = (phi, d) => ang - (PI + zi * (ang - phi - d)) / zp;
    const wrapP = x => mod(x + pp / 2, pp) - pp / 2;
    const di = wrapP(thExt(Ae) - thRingD(Ae, 0)) * zp / zi, thRing = phi => thRingD(phi, di);
    const th0 = thExt(0);
    const pin = phi => { const c = Math.floor(phi / TAU), f = phi - c * TAU; return th0 + c * TAU + (f < Ae ? -ze / zp * f : -ze / zp * Ae + zi / zp * (f - Ae)); };
    const engagedExt = phi => mod(phi, TAU) < Ae;
    m.baseSpeed = o.speed ?? 0.55;
    // outlines: the cut-away teeth turned into plain root circle
    const keep = (z, d, a0, span) => i => mod(d + i * TAU / z - a0, TAU) < span;
    const count = (z, ok) => { let c = 0; for (let i = 0; i < z; i++) if (ok(i)) c++; return c; };
    const keepE = keep(ze, de, ang - Ae, Ae), keepI = keep(zi, di, ang, TAU - Ae), extTeeth = count(ze, keepE), ringTeeth = count(zi, keepI);
    const cut = (z, r, internal, d, ok) => { const all = window.MechKit.gearOutline(z, r, mo, internal), rr = internal ? r + 1.25 * mo : r - 1.25 * mo, out = [];
      for (let i = 0; i < all.length; i++) { const ti = Math.floor(i / 7), q = all[i], cs = Math.cos(d), sn = Math.sin(d), x = q[0] * cs - q[1] * sn, y = q[0] * sn + q[1] * cs;
        if (ok(ti)) out.push([x, y]); else { const t = Math.atan2(y, x); out.push([rr * Math.cos(t), rr * Math.sin(t)]); } } return out; };
    const extPts = cut(ze, re, false, de, keepE);
    const ringPts = cut(zi, ri, true, di, keepI), ro = ri + 4 * mo;
    const drv = m.kin(0, 0, 0, 1); drv.label = 'ring and wheel';
    m.draw(drv, R => { const g = R.g; g.beginPath(); g.arc(0, 0, ro, 0, TAU); g.moveTo(ringPts[0][0], ringPts[0][1]); for (const q of ringPts) g.lineTo(q[0], q[1]); g.closePath(); R.fillStroke('iron', 1.2);
      R.poly(extPts, 'brass', 1.15); R.circle(0, 0, re * 0.42, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, re * 0.32, 0, TAU, 24), 1.2); });
    m.script(drv, ph => ({ x: 0, y: 0, a: ph }));
    m.addPin(drv, m.ground, 0, 0);
    const pn = m.kin(P[0], P[1], pin(0), 2); pn.label = 'pinion';
    const po = window.MechKit.gearOutline(zp, rp, mo, false);
    m.draw(pn, R => { R.poly(po, 'steel', 1.15); R.circle(0, 0, rp * 0.45, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, rp * 0.35, 0, TAU, 24), 1.2); R.line(rp * 0.45, 0, rp - 1.25 * mo, 0, 1.6); });
    m.script(pn, ph => ({ x: P[0], y: P[1], a: pin(ph) }));
    m.addPin(pn, m.ground, P[0], P[1]);
    // motion cues: the driver's steady arrow, the pinion's arrow (it flips at each change, longer for the quick return) and a caption
    m.drawOver(R => { const ph = m.phase(), ext = engagedExt(ph), c = PI, h = ext ? 0.35 : 0.8, rA = rp + mo + 2.5;
      R.arrowArc(0, 0, re + mo + 3, PI / 2 - 0.5, PI / 2 + 0.5, 'accent'); R.text('driver', (re + mo + 3) * Math.cos(PI / 2 - 0.5) + 2, (re + mo + 3) * Math.sin(PI / 2 - 0.5) + 1, { size: 9.5, align: 'left', color: 'accent' });
      R.arrowArc(P[0], P[1], rA, ext ? c + h : c - h, ext ? c - h : c + h, 'accent');
      const y = re + mo + 10; R.text(ext ? 'small wheel in gear:' : 'ring in gear:', 0, y + 6, { size: 11 }); R.text(ext ? 'pinion slow, the other way' : 'pinion quick, the same way', 0, y, { size: 11 }); });
    // checks
    const inner = (lo, hi) => mm => { const f = mod(mm.phase(), TAU); return f > lo + 0.05 && f < hi - 0.05; };
    m.rel('small wheel in gear: pinion turns ' + num(ze / zp) + '× the wheel, the other way (slow)', drv, pn, -ze / zp, 0.01, inner(0, Ae));
    m.rel('ring in gear: pinion turns ' + num(zi / zp) + '× the ring, the same way (quick)', drv, pn, zi / zp, 0.01, inner(Ae, TAU));
    m.touch('pinion teeth interleave with whichever wheel is in gear', mm => { const ph = mm.phase(); return Math.abs(wrapP(pin(ph) - (engagedExt(ph) ? thExt(ph) : thRing(ph)))); }, 1e-6);
    m.touch('pinion gains one whole turn for each turn of the wheels', mm => Math.abs(pin(mm.phase() + TAU) - pin(mm.phase()) - TAU), 1e-9);
    m.touch('half the round of teeth on each wheel', () => Math.abs(extTeeth - ze / 2) + Math.abs(ringTeeth - zi / 2), 0);
    m.measure('Pinion', () => engagedExt(m.phase()) ? 'slow, against the wheel (' + num(ze / zp) + ' : 1)' : 'quick, with the ring (' + num(zi / zp) + ' : 1)');
    m.analysis = {
      input: { label: 'Ring and wheel', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Pinion', unit: '°', fn: () => pin(m.phase()) * 180 / PI }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Slow one way, per turn', unit: '°', reduce: 'value', fn: () => ze / zp * 180, digits: 0 },
        { label: 'Quick the other way, per turn', unit: '°', reduce: 'value', fn: () => zi / zp * 180, digits: 0 },
        { label: 'Quick motion ÷ slow', unit: '×', reduce: 'value', fn: () => zi / ze, digits: 2 },
        { label: 'Teeth on the small wheel', unit: '', reduce: 'value', fn: () => extTeeth, digits: 0 }, { label: 'Teeth in the ring', unit: '', reduce: 'value', fn: () => ringTeeth, digits: 0 }]
    };
    m.setView(-ro - 3, -ro - 3, ro + 3, ro + 3);
  };
  S[216] = mutilated();
  S[216].params = [
    { key: 'ze', label: 'Teeth, small wheel (whole circle)', min: 8, max: 30, step: 2, value: 18, unit: '' },
    { key: 'zp', label: 'Teeth, pinion', min: 8, max: 24, step: 1, value: 18, unit: '' }
  ];
})();
