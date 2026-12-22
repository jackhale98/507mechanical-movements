/* No. 177 (shown with No. 176): crank coupling, engaged: the wrist of the driving crank lies in the slot of a ring on the end of this crank, the slot set along the crank, so the crank is carried round. */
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
  // Both settings in turn: the ring's slot along the crank (No. 176, the wrist carries the crank round for a turn); the engine is
  // stopped with the wrist at the ring's centre and the ring is turned a quarter (No. 177): the wrist now passes through the slot for a
  // turn while the crank stands; it is stopped at the centre again and the ring is turned back.
  const ringCoupling = (o = {}) => m => {
    const Rc = o.Rc ?? 57, Rr = o.Rr ?? 12, rp = o.rp ?? 5, rs = o.rs ?? 9, b0 = o.b0 ?? PI / 2, Tsw = 1.4, C = 2 * TAU + 2 * Tsw;
    const ws = rp + 0.35; // the slot's half-width
    m.baseSpeed = o.speed ?? 0.8;
    const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    // timeline: wrist travel w, the ring's turn (0: slot along the crank, 1: across) and the crank's travel c, all from the phase
    const tl = t0 => { const t = t0 + (o.start === 'off' ? TAU + Tsw : 0), k = Math.floor(t / C), u = t - k * C;
      if (u < TAU) return { w: 2 * TAU * k + u, turn: 0, c: TAU * k + u, mode: 'on' };
      if (u < TAU + Tsw) return { w: 2 * TAU * k + TAU, turn: sm((u - TAU) / Tsw), c: TAU * (k + 1), mode: 'switch' };
      if (u < 2 * TAU + Tsw) return { w: 2 * TAU * k + TAU + (u - TAU - Tsw), turn: 1, c: TAU * (k + 1), mode: 'off' };
      return { w: 2 * TAU * (k + 1), turn: 1 - sm((u - 2 * TAU - Tsw) / Tsw), c: TAU * (k + 1), mode: 'switch' }; };
    const wr = t => b0 + tl(t).w, ca = t => b0 + tl(t).c;
    const wristP = t => [Rc * Math.cos(wr(t)), Rc * Math.sin(wr(t))];
    // the slot, in the ring's frame (centre at the origin, x along the crank arm outwards): an arc of radius Rc about the shaft (No. 177's
    // setting); No. 176's setting is the same slot turned a quarter, so it lies along the crank
    const slot0 = (() => { const a = [], b = []; for (let i = 0; i <= 24; i++) { const u = -1 + 2 * i / 24, s = Math.asin(u * (Rr + 2.4) / Rc);
      a.push([(Rc + ws) * Math.cos(s) - Rc, (Rc + ws) * Math.sin(s)]); b.push([(Rc - ws) * Math.cos(s) - Rc, (Rc - ws) * Math.sin(s)]); } return a.concat(b.reverse()); })();
    const crank = m.kin(0, 0, 0, 2); crank.label = 'crank';
    m.draw(crank, R => { const g = R.g, turn = tl(m.phase()).turn, ra = (1 - turn) * PI / 2; // ring angle in the crank's frame
      g.beginPath(); g.moveTo(0, rs + 4); g.lineTo(Rc, Rr - 1); g.lineTo(Rc, -Rr + 1); g.lineTo(0, -rs - 4); g.closePath(); R.fillStroke('paper', 1.2);
      R.circle(0, 0, rs + 4, 'paper', 1.2); shaftSection(R, 0, 0, rs);
      g.save(); g.translate(Rc, 0); R.circle(0, 0, Rr + 2.4, 'paper', 1.2); g.save(); g.rotate(ra); R.circle(0, 0, Rr, 'brass', 1); R.line(0, Rr - 3, 0, Rr, 1.6); // the ring, with a mark so its turning shows
      g.beginPath(); g.arc(0, 0, Rr + 2.4, 0, TAU); g.clip(); R.poly(slot0, 'paper', 1); g.restore(); g.beginPath(); g.arc(0, 0, Rr + 2.4, 0, TAU); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.2); g.stroke(); g.restore(); });
    m.script(crank, t => ({ x: 0, y: 0, a: ca(t) }));
    m.addPin(crank, m.ground, 0, 0);
    m.drawUnder(R => { const t = m.phase(), a = wr(t), g = R.g; g.save(); g.rotate(a); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); g.moveTo(0, rs + 3); g.lineTo(Rc, rp + 2); g.lineTo(Rc, -rp - 2); g.lineTo(0, -rs - 3); g.closePath(); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.8); g.stroke(); g.restore();
      g.save(); g.setLineDash([R.lw(2), R.lw(3)]); g.beginPath(); g.arc(0, 0, Rc, 0, TAU); g.strokeStyle = R.colors.faint; g.lineWidth = R.lw(0.7); g.stroke(); g.restore(); });
    m.drawOver(R => { const t = m.phase(), p = wristP(t), s = tl(t); shaftSection(R, p[0], p[1], rp);
      R.text(s.mode === 'on' ? 'No. 176: slot along the crank, the wrist carries it round' : s.mode === 'off' ? 'No. 177: slot across, the wrist passes through; the crank stands' : 'engine stopped: the ring is turned a quarter', 0, -Rc - 18, { size: 10.5 }); });
    // checks: the wrist never cuts into the ring (inside it, it is in the slot); the crank turns 1:1 with the wrist while coupled, stands while not
    const cut = t => { const s = tl(t); if (s.mode === 'switch') return 0; const p = wristP(t), a = ca(t), c = [Rc * Math.cos(a), Rc * Math.sin(a)], d = [p[0] - c[0], p[1] - c[1]], l = [d[0] * Math.cos(a) + d[1] * Math.sin(a), -d[0] * Math.sin(a) + d[1] * Math.cos(a)];
      if (Math.hypot(l[0], l[1]) > Rr + 2.4 + rp) return 0;
      if (s.mode === 'on') return Math.max(0, Math.abs(l[1]) + rp - ws);
      return Math.max(0, Math.abs(Math.hypot(p[0], p[1]) - Rc) + rp - ws); };
    m.touch('the wrist never cuts into the ring: inside it, it is in the slot', mm => cut(mm.phase()), 1e-6);
    m.rel('coupled: the crank turns with the driving wrist, 1 : 1', mm => tl(mm.phase()).w, mm => tl(mm.phase()).c, 1, 0.01, mm => tl(mm.phase()).mode === 'on');
    m.rel('uncoupled: the crank stands while the wrist goes round', mm => tl(mm.phase()).w, mm => tl(mm.phase()).c, 0, 0.01, mm => tl(mm.phase()).mode === 'off');
    m.touch('the ring is only turned with the wrist at its centre', mm => { const t = mm.phase(), s = tl(t); if (s.mode !== 'switch') return 0; const p = wristP(t), a = ca(t); return Math.hypot(p[0] - Rc * Math.cos(a), p[1] - Rc * Math.sin(a)); }, 1e-6);
    m.analysis = { input: { label: 'Driving wrist', unit: '°', fn: () => wr(m.phase()) * 180 / PI }, outputs: [{ label: 'Crank', unit: '°', fn: () => ca(m.phase()) * 180 / PI }], keys: ['dwell'], cycle: C,
      extra: [{ label: 'Wrist lies within the ring for, each turn', unit: '°', reduce: 'value', fn: () => 4 * Math.asin((Rr + 2.4 + rp) / 2 / Rc) * 180 / PI, digits: 0 }, { label: 'Ring left on each side of the slot', unit: 'mm', reduce: 'value', fn: () => Rr - ws, digits: 1 }] };
    m.setView(-Rc - 10, -Rc - 24, Rc + 10, Rc + 16);
  };
  S[177] = m => ringCoupling(Object.assign({}, m.params, { start: 'off' }))(m);
  S[177].params = [
    { key: 'Rc', label: 'Crank radius (shaft to ring)', min: 40, max: 70, step: 1, value: 57, unit: 'mm' },
    { key: 'Rr', label: 'Ring radius', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'rp', label: 'Wrist radius', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' }
  ];
  S[177].feasible = p => p.rp > p.Rr - 3 ? 'The wrist is too big for the ring.' : null;
})();
