/* No. 177: crank coupling, disengaged: the ring on the end of the crank is turned so its slot lies along the driving wrist's circle, and the wrist passes through without turning the crank. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 28, x, y), 1); R.circle(x, y, r, null, 1.1); };

  /* Brown's view (Nos. 176 and 177 are one device in its two settings): the crank, fast on its shaft (cut through at the bottom), ends in a
     ring that can be turned in its eye; across the ring is a slot. The wrist (cut through) belongs to a driving crank on the same axis behind
     (its arm is shown dashed), so it goes round on the circle through the ring's centre. Here the slot is turned to lie along the crank: the
     wrist can only move along the crank, and as it goes round it bears on the slot's sides and carries the crank with it.
     Turned a quarter (No. 177) the slot lies along the wrist's circle (it is cut as an arc of that circle) and the wrist passes through it. */
  const ringCoupling = (o = {}) => m => {
    const Rc = o.Rc ?? 57, Rr = o.Rr ?? 12, rp = o.rp ?? 5, rs = o.rs ?? 9, engaged = o.engaged ?? true, b0 = o.b0 ?? PI / 2;
    const ws = rp + 0.35; // the slot's half-width
    m.baseSpeed = o.speed ?? 0.7;
    const wr = t => b0 + t;                         // the driving wrist's angle (anticlockwise)
    const ca = t => engaged ? wr(t) : b0;           // this crank's angle
    const wristP = t => [Rc * Math.cos(wr(t)), Rc * Math.sin(wr(t))];
    // the slot, in the ring's frame (centre at the origin, x along the crank arm outwards): an arc of radius Rc about the shaft
    const slotPts = turn => { const a = [], b = []; for (let i = 0; i <= 24; i++) { const u = -1 + 2 * i / 24, s = Math.asin(u * (Rr + 2.4) / Rc); // cut right through the ring and the crank's eye
        a.push([(Rc + ws) * Math.cos(s) - Rc, (Rc + ws) * Math.sin(s)]); b.push([(Rc - ws) * Math.cos(s) - Rc, (Rc - ws) * Math.sin(s)]); }
      const pts = a.concat(b.reverse()); return turn ? pts.map(([x, y]) => [-y, x]) : pts; };
    const slot = slotPts(engaged); // engaged: the slot turned to lie along the crank
    const crank = m.kin(0, 0, 0, 2); crank.label = 'crank';
    m.draw(crank, R => { const g = R.g; g.beginPath(); g.moveTo(0, rs + 4); g.lineTo(Rc, Rr - 1); g.lineTo(Rc, -Rr + 1); g.lineTo(0, -rs - 4); g.closePath(); R.fillStroke('paper', 1.2);
      R.circle(0, 0, rs + 4, 'paper', 1.2); shaftSection(R, 0, 0, rs);
      g.save(); g.translate(Rc, 0); R.circle(0, 0, Rr + 2.4, 'paper', 1.2); R.circle(0, 0, Rr, 'paper', 1); g.save(); g.beginPath(); g.arc(0, 0, Rr + 2.4, 0, TAU); g.clip(); R.poly(slot, 'paper', 1); g.restore(); g.beginPath(); g.arc(0, 0, Rr + 2.4, 0, TAU); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.2); g.stroke(); g.restore(); });
    m.script(crank, t => ({ x: 0, y: 0, a: ca(t) }));
    m.addPin(crank, m.ground, 0, 0);
    m.drawUnder(R => { const t = m.phase(), a = wr(t), g = R.g; g.save(); g.rotate(a); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); g.moveTo(0, rs + 3); g.lineTo(Rc, rp + 2); g.lineTo(Rc, -rp - 2); g.lineTo(0, -rs - 3); g.closePath(); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.8); g.stroke(); g.restore();
      g.save(); g.setLineDash([R.lw(2), R.lw(3)]); g.beginPath(); g.arc(0, 0, Rc, 0, TAU); g.strokeStyle = R.colors.faint; g.lineWidth = R.lw(0.7); g.stroke(); g.restore(); });
    m.drawOver(R => { const t = m.phase(), p = wristP(t); shaftSection(R, p[0], p[1], rp);
      const inRing = Math.hypot(p[0] - Rc * Math.cos(ca(t)), p[1] - Rc * Math.sin(ca(t))) < Rr + 2.4;
      R.text(engaged ? 'slot along the crank: the wrist carries the crank round' : inRing ? 'slot across: the wrist passes through' : 'slot across: the crank stands', 0, -Rc - 18, { size: 10.5 }); });
    // checks: the wrist never cuts into the ring (when it is within the ring it is within the slot)
    const cut = t => { const p = wristP(t), a = ca(t), c = [Rc * Math.cos(a), Rc * Math.sin(a)], d = [p[0] - c[0], p[1] - c[1]], l = [d[0] * Math.cos(a) + d[1] * Math.sin(a), -d[0] * Math.sin(a) + d[1] * Math.cos(a)];
      if (Math.hypot(l[0], l[1]) > Rr + 2.4 + rp) return 0; // clear of the ring and the eye
      if (engaged) return Math.max(0, Math.abs(l[1]) + rp - ws); // across the crank the slot is ws either side of the centre line
      return Math.max(0, Math.abs(Math.hypot(p[0], p[1]) - Rc) + rp - ws); };
    m.touch('the wrist never cuts into the ring: inside it, it is in the slot', mm => cut(mm.phase()), 1e-6);
    if (engaged) { m.rel('the crank turns with the driving wrist, 1 : 1', mm => wr(mm.phase()), crank, 1, 0.01); m.touch('the wrist bears in the slot at the ring’s centre', mm => { const p = wristP(mm.phase()), a = crank.body.getAngle(); return Math.hypot(p[0] - Rc * Math.cos(a), p[1] - Rc * Math.sin(a)); }, 1e-3); }
    else m.still('the crank stands while the wrist goes round', crank);
    m.analysis = { input: { label: 'Driving wrist', unit: '°', fn: mm => wr(mm.phase()) * 180 / PI }, outputs: [{ label: 'Crank', unit: '°', fn: mm => ca(mm.phase()) * 180 / PI }], keys: ['ratio', 'dwell'] };
    m.setView(-Rc - 10, -Rc - 24, Rc + 10, Rc + 16);
  };
  S[177] = m => ringCoupling(Object.assign({}, m.params, { engaged: false }))(m);
  S[177].params = [
    { key: 'Rc', label: 'Crank radius (shaft to ring)', min: 40, max: 70, step: 1, value: 57, unit: 'mm' },
    { key: 'Rr', label: 'Ring radius', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'rp', label: 'Wrist radius', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' }
  ];
  S[177].feasible = p => p.rp > p.Rr - 3 ? 'The wrist is too big for the ring.' : null;
})();
