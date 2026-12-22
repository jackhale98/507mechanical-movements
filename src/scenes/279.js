/* No. 279: crank and slotted cross-head, with Clayton's sliding journal-box on the crank-wrist: taper linings and gibs, set up by screws, take up wear. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown's figure: the slotted cross-head (its rods going off either side), the crank behind it (dotted), and in the slot the
     box on the crank-wrist: two taper lining pieces round the wrist and two taper gibs outside them, with a screw over each
     gib. Screwing a gib down wedges its lining in, tightening the box on the wrist, and at the same time sets the box out to the
     sides of the slot. Here the crank turns steadily: the box rides up and down the slot with the wrist, the cross-head goes to
     and fro (x = r cos theta, a pure harmonic motion), and the gibs are shown set down a little, the screws turning to follow. */
  S[279] = m => {
    const { r, rw, take } = m.params, li = 2.2, gb = 1.8, W = 2 * (rw + li + gb), Hb = 2 * rw + 4.4, top = Hb / 2 + 8, hs = r + top + 0.6;   // slot half-length: room for the screws over the box
    const fx = W / 2 + 7, fy = hs + 5;
    const crank = m.body(0, 0, 0, 'dynamic', { z: 0 }); crank.label = 'crank';
    m.hitCircle(crank, 3);
    m.pivot(crank, 0, 0, m.ground, { noMount: true });
    m.drive(crank, 1.1);
    const pinAt = th => [r * Math.cos(th), r * Math.sin(th)];
    // the cross-head
    const xh = m.kin(r, 0, 0, 1); xh.label = 'slotted cross-head';
    const frame = [[-fx + 4, -fy], [fx - 4, -fy], [fx + 3, -9], [fx + 3, 9], [fx - 4, fy], [-fx + 4, fy], [-fx - 3, 9], [-fx - 3, -9]];
    m.draw(xh, R => {
      for (const s of [-1, 1]) R.rect(s > 0 ? fx + 2 : -fx - 2 - 70, -3, 70, 6, 'steel', 1.1);
      R.poly(frame, 'iron', 1.2); R.rect(-W / 2, -hs, W, 2 * hs, 'paper', 1.1);
    });
    m.script(xh, th => ({ x: pinAt(th)[0], y: 0, a: 0 }));
    m.drawUnder(R => { for (const x of [-fx - r - 22, fx + r + 22]) for (const s of [-1, 1]) R.guide(x - 6, s * 3.6, x + 6, s * 3.6, -s); });
    // the box: linings (tapered, thicker at the top) and gibs (tapered the other way) between the wrist and the slot's sides
    const box = m.kin(r, 0, 0, 2); box.label = 'journal-box';
    const tp = 0.5;                                                                 // taper of each piece across its height
    m.draw(box, R => {
      for (const s of [-1, 1]) {
        const xo = s * (rw + li), arc = [];
        for (let i = 0; i <= 16; i++) { const a = -PI / 2 + i / 16 * PI; arc.push([s * rw * Math.cos(a), rw * Math.sin(a)]); }
        const lining = [[s * 0, Hb / 2 - 0.4], [xo + s * tp / 2, Hb / 2 - 0.4], [xo - s * tp / 2, -Hb / 2 + 0.4], [0, -Hb / 2 + 0.4], [0, -rw]].concat(arc.reverse()).concat([[0, rw]]);
        R.poly(lining, 'brass', 1);
        // the gib: wedge between the lining's sloped back and the slot wall, set down by `take`
        const gib = [[xo + s * tp / 2, Hb / 2 - 0.4 + 2.4 - take], [s * W / 2, Hb / 2 - 0.4 + 2.4 - take], [s * W / 2, -Hb / 2 + 0.4], [xo - s * tp / 2, -Hb / 2 + 0.4]];
        R.poly(gib, 'steel', 1);
        // its screw, through a lug on the lining
        const sx = s * (rw + li + gb / 2) - s * 0.2, sy = Hb / 2 - 0.4 + 2.4 - take;
        R.rect(sx - 0.6, sy, 1.2, 4.5 + take, 'steel', 0.8); R.rect(sx - 1.5, sy + 3.2 + take, 3, 1.6, 'iron', 0.9); R.rect(sx - 1.1, sy + 4.8 + take, 2.2, 1.2, 'steel', 0.8);
      }
      R.rect(-W / 2 + 0.2, Hb / 2 - 0.4, W - 0.4, 1.2, 'brass', 0.8);
    });
    m.script(box, th => { const p = pinAt(th); return { x: p[0], y: p[1], a: 0 }; });
    m.addPin(box, crank, r, 0);
    // the crank behind, dotted; the wrist (cut) in the box
    m.drawOver(R => { const th = crank.body.getAngle(), p = pinAt(th), g = R.g;
      g.save(); g.setLineDash([R.lw(5), R.lw(3)]); g.beginPath(); g.arc(0, 0, 5, 0, 2 * PI); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(1); g.stroke();
      const n = [-Math.sin(th), Math.cos(th)]; g.beginPath(); g.moveTo(5 * n[0], 5 * n[1]); g.lineTo(p[0] + rw * n[0], p[1] + rw * n[1]); g.moveTo(-5 * n[0], -5 * n[1]); g.lineTo(p[0] - rw * n[0], p[1] - rw * n[1]); g.stroke(); g.restore();
      const c = []; for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI; c.push([p[0] + rw * Math.cos(a), p[1] + rw * Math.sin(a)]); }
      R.poly(c, 'steel', 1.1); R.hatchPoly(c, 1.2);
      R.centre(0, 0, 4); R.text('crank (behind)', 0, -fy - 6, { size: 9.5 });
    });
    // ---- what must hold
    const pin = () => pinAt(crank.body.getAngle());
    m.touch('the box stays on the crank-wrist (box centre = wrist centre)', () => { const p = pin(), b = box.body.getPosition(); return Math.hypot(b.x - p[0], b.y - p[1]); }, 1e-9);
    m.touch('the box stays in the slot: its sides on the slot’s sides (box and cross-head in line across)', () => box.body.getPosition().x - xh.body.getPosition().x, 1e-9);
    m.touch('the box and its screws stay within the slot’s length', () => Math.max(0, box.body.getPosition().y + top - hs, -box.body.getPosition().y + Hb / 2 - hs), 1e-9);
    m.touch('the cross-head keeps to its line, at x = r cos(crank angle)', () => Math.abs(xh.body.getPosition().y) + Math.abs(xh.body.getPosition().x - r * Math.cos(crank.body.getAngle())), 1e-9);
    m.measure('Cross-head', () => window.SceneKit.num(xh.body.getPosition().x, 1) + ' mm');
    m.setView(-fx - r - 32, -fy - 12, fx + r + 32, fy + 12);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(crank) * 180 / PI },
      outputs: [{ label: 'Cross-head', unit: 'mm', fn: () => xh.body.getPosition().x }, { force: false /* no force block: the box slides in the slot and carries no load along it */, label: 'Box up the slot', unit: 'mm', fn: () => box.body.getPosition().y }],
      keys: ['travel', 'quickReturn', 'accel', 'ma'], ma: { label: 'Thrust ÷ wrist force, least', scale: r },
      notes: ['A slotted cross-head gives a pure harmonic motion: no connecting rod, so no angularity. The box slides the whole height of the slot each turn; the gibs take up wear on both the wrist and the slot.']
    };
  };
  S[279].params = [
    { key: 'r', label: 'Crank radius', min: 6, max: 20, step: 0.5, value: 11, unit: 'mm' },
    { key: 'rw', label: 'Wrist radius', min: 2.5, max: 6, step: 0.1, value: 4.2, unit: 'mm' },
    { key: 'take', label: 'Gibs set down (wear taken up)', min: 0, max: 1.5, step: 0.1, value: 0.6, unit: 'mm' }
  ];
})();
