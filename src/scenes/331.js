/* No. 331: vertical engine with the crank-wrist working in a slotted cross-head, A, that slides between the pillar guides D, D. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the fly-wheel behind the framing; two pillars D, D carry the entablature; the cross-head A (a block with a
     horizontal slot) slides up and down between the pillars; the crank-wrist B works in its slot; the piston-rod C goes down
     from the cross-head to the cylinder under the base. The crank shaft is behind the cross-head, at the middle of the slot.
     Shown: the fly-wheel and crank turn steadily (anticlockwise); the cross-head rises and falls y = r sin(theta), a pure harmonic
     motion (no connecting rod), and the piston with it. */
  S[331] = m => {
    const { r, rw } = m.params, wHalf = r + rw + 2.2, hx = wHalf + 3.2, hh = rw + 3.4, xp = hx + 0.6, yTop = r + hh + 12, yCyl = -r - hh - 12, Lr = r - hh - yCyl + 5;   // the rod just takes the piston up to the cylinder’s cover (yCyl) at the top of the stroke
    const Rf = Math.max(40, xp + 18);
    const crank = m.body(0, 0, 0); m.hitCircle(crank, 3); m.pivot(crank, 0, 0, m.ground, { hidden: true, noMount: true });
    crank.label = 'crank and fly-wheel';
    // the fly-wheel, behind the framing
    m.drawUnder(R => { const g = R.g; g.save(); g.rotate(crank.body.getAngle());
      R.circle(0, 0, Rf, 'iron', 1.3); R.circle(0, 0, Rf - 3.5, 'paper', 0.9);
      for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); R.rect(4, -1.3, Rf - 7, 2.6, 'iron', 0.9); g.restore(); }
      g.restore(); });
    m.draw(crank, R => { R.circle(0, 0, 5.5, 'iron', 1.1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.drive(crank, 1.2);
    const pin = th => [r * Math.cos(th), r * Math.sin(th)];
    // the framing: pillars D, D, the entablature over them, the base
    m.drawUnder(R => {
      for (const s of [-1, 1]) { R.rect(s > 0 ? xp : -xp - 5, yCyl - 2, 5, yTop - yCyl + 2, 'wood', 1.1); R.line(s * xp, yCyl - 2, s * xp, yTop, 1.4); }
      R.poly([[-xp - 9, yTop], [xp + 9, yTop], [xp + 9, yTop + 5], [8, yTop + 10], [-8, yTop + 10], [-xp - 9, yTop + 5]], 'wood', 1.2);
      R.line(-xp, yTop, xp, yCyl + 8, 0.9); R.line(xp, yTop, -xp, yCyl + 8, 0.9);
    });
    // the cross-head A with its slot, the piston-rod C, the piston
    const xh = m.kin(0, 0, 0, 2); xh.label = 'slotted cross-head A';
    m.draw(xh, R => {
      R.rect(-1.4, -hh - Lr, 2.8, Lr, 'steel', 1); R.rect(-9.4, -hh - Lr - 3, 18.8, 3, 'brass', 1);   // the rod C and the piston, seen in the cut cylinder
      R.poly([[-hx, -hh], [hx, -hh], [hx, hh], [-hx, hh]], 'iron', 1.2);
      for (const s of [-1, 1]) R.rect(s > 0 ? hx - 0.2 : -hx - 0.4, -hh - 1, 0.6, 2 * hh + 2, 'brass', 0.9);
      const g = R.g; g.beginPath(); g.arc(-wHalf + rw + 0.4, 0, rw + 0.4, PI / 2, 3 * PI / 2); g.lineTo(wHalf - rw - 0.4, -rw - 0.4); g.arc(wHalf - rw - 0.4, 0, rw + 0.4, -PI / 2, PI / 2); g.closePath(); R.fillStroke('paper', 1.1);
    });
    m.script(xh, th => ({ x: 0, y: pin(th)[1], a: 0 }));
    m.drawUnder(R => { const hc = 2 * r + 9;   // the cylinder takes the stroke and the piston
      R.rect(-11, yCyl - 2 - hc, 22, hc, 'iron', 1.2); R.rect(-9.5, yCyl - 0.5 - hc, 19, hc - 3, 'paper', 0.8); R.rect(-16, yCyl - 2, 32, 2.4, 'iron', 1.1); });
    m.drawOver(R => { const th = crank.body.getAngle(), p = pin(th), y = p[1];
      // the crank arm (behind the cross-head, shown dotted) and the wrist B in the slot
      const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.line(0, 0, p[0], p[1], 1); g.restore();
      R.circle(p[0], p[1], rw, 'steel', 1.1); R.circle(p[0], p[1], rw * 0.35, 'paper', 0.8);
      R.text('A', 0, y + hh + 2.6, { size: 11 }); R.text('B', p[0] + rw + 2.4, p[1], { size: 11 }); R.text('C', 3.6, y - hh - 8, { size: 11 });
      for (const s of [-1, 1]) R.text('D', s * (xp + 2.5), yCyl + 6, { size: 11 });
      R.arrowArc(0, 0, Rf + 3, 0.15 * PI, 0.35 * PI); });
    // ---- what must hold
    const th = () => crank.body.getAngle();
    m.touch('the wrist B stays in the slot (on its centre line, within its ends)', () => { const p = pin(th()), y = xh.body.getPosition().y; return Math.abs(p[1] - y) + Math.max(0, Math.abs(p[0]) + rw - wHalf - 1e-9); }, 1e-6);
    m.touch('the cross-head keeps between the pillar guides', () => Math.abs(xh.body.getPosition().x) + Math.max(0, hx + 0.4 - xp), 1e-9);
    m.rel('the cross-head rises r × d(sin of the crank angle) (harmonic motion)', () => Math.sin(th()), () => xh.body.getPosition().y, r, 1e-3, () => Math.cos(th()) > 0.2);
    m.measure('Cross-head', () => xh.body.getPosition().y.toFixed(1) + ' mm');
    m.touch('the piston stays inside the cylinder', () => { const y = xh.body.getPosition().y - hh - Lr; return Math.max(0, y - (yCyl - 3.5), yCyl - 0.5 - 2 * r - 9 - (y - 3)); }, 0.01);
    m.setView(-Rf - 6, yCyl - 2 * r - 14, Rf + 6, Math.max(Rf, yTop + 10) + 6);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(crank) * 180 / PI },
      outputs: [{ label: 'Cross-head A (height)', unit: 'mm', fn: () => xh.body.getPosition().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'quickReturn', 'accel', 'ma'], ma: { label: 'Thrust on the piston ÷ force at the wrist, least', scale: r },
      notes: ['In the engine the piston drives the crank: the force block takes the thrust on the cross-head (from the piston rod) and gives the torque on the crank, thrust × r × |cos θ| (θ from the horizontal), the steam taken as pushing on both strokes (double-acting).', 'With a slotted cross-head there is no connecting rod, so no angularity: the stroke is 2r and the motion exactly harmonic, and the engine is short.']
    };
  };
  S[331].params = [
    { key: 'r', label: 'Crank radius', min: 5, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'rw', label: 'Wrist radius', min: 1.5, max: 4, step: 0.1, value: 2.6, unit: 'mm' }
  ];
})();
