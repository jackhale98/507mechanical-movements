/* No. 489: feathering paddle-wheel: each bucket's crank is held parallel to itself by a ring turning on a fixed eccentric, so the buckets stay upright all the way round. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the shaft, four arms b carrying the buckets a on pivots at equal distances, a crank c on each bucket's pivot, the
     cranks' ends pinned to the arms of a ring d that turns loose on the stationary eccentric e. It is a set of parallelograms: the
     eccentric's centre E is set off from the shaft O by exactly the crank's length, in the crank's direction (nearly level in the figure), and the ring's arms
     reach out as far from E as the pivots are from O. Then pivot, crank end, E and O always make a parallelogram, every crank keeps
     its direction, and so does every bucket: upright. The ring turns about E at the wheel's speed. The wheel turns so its lowest
     buckets go aft (to the right), driving the vessel to the left; the water is shown streaming past the vessel. */
  S[489] = m => {
    const { n, Rw, e, dip } = m.params, ca = 0.1, cv = [e * Math.cos(ca), e * Math.sin(ca)], hb = Rw * 0.46, yw = -Rw + dip, yf = -Rw - hb / 2 - 7;
    const th = t => t, P = (k, t) => [Rw * Math.cos(th(t) + k * TAU / n + PI / 4), Rw * Math.sin(th(t) + k * TAU / n + PI / 4)];
    m.baseSpeed = 0.45;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'wheel (arms b)';
    m.draw(wheel, R => { for (let k = 0; k < n; k++) { R.g.save(); R.g.rotate(k * TAU / n + PI / 4); R.rect(4, -1.3, Rw - 4, 2.6, 'wood', 1); R.g.restore(); } });
    m.script(wheel, t => ({ x: 0, y: 0, a: th(t) }));
    const ring = m.kin(cv[0], cv[1], 0, 2); ring.label = 'ring d (turns on the eccentric)';
    const re = e + 5.5;
    m.draw(ring, R => { R.circle(0, 0, re, 'steel', 1); // the stationary eccentric, in front of the wheel's arms
      for (let k = 0; k < n; k++) { R.g.save(); R.g.rotate(k * TAU / n + PI / 4); R.rect(re + 1, -0.9, Rw - re - 1, 1.8, 'iron', 0.9); R.g.restore(); }
      R.g.beginPath(); R.g.arc(0, 0, re + 2.2, 0, TAU); R.g.arc(0, 0, re, 0, TAU, true); R.fillStroke('iron', 1.1); });
    m.script(ring, t => ({ x: cv[0], y: cv[1], a: th(t) }));
    const buckets = [];
    for (let k = 0; k < n; k++) { const b = m.kin(0, 0, 0, 4); b.label = 'bucket a';
      m.draw(b, R => { R.rect(-1.1, -hb / 2, 2.2, hb, 'wood', 1.1); R.g.save(); R.g.rotate(ca); R.link(e, 2, 'steel', [0, e], null, []); R.g.restore(); });
      m.script(b, t => { const p = P(k, t); return { x: p[0], y: p[1], a: 0 }; }); buckets.push(b); }
    m.drawUnder(R => { const t = m.phase(), g = R.g;
      g.save(); g.globalAlpha = 0.5; g.fillStyle = R.col('water'); g.fillRect(-Rw - 14, yf, 2 * Rw + 28, yw - yf); g.restore(); R.line(-Rw - 14, yw, Rw + 14, yw, 1, 'water');
      // the vessel's side, and the water streaming past it (to the right), faster behind the wheel's lowest buckets
      g.save(); g.fillStyle = R.col('paper'); for (let i = 0; i < 18; i++) { const x = -Rw - 14 + K.mod(i * 7.3 + t * 4.2 * (1 + 0.3 * (i % 3)), 2 * Rw + 28), y = yw - 2 - (i * 3.7) % (yw - yf - 3); g.beginPath(); g.arc(x, y, 0.5, 0, TAU); g.fill(); } g.restore(); });
    m.drawOver(R => { const t = m.phase(), g = R.g;
      // the wheel's arms behind the eccentric, dotted as in the figure; the shaft, running through it
      g.save(); g.beginPath(); g.arc(cv[0], cv[1], re, 0, TAU); g.clip(); g.setLineDash([R.lw(3), R.lw(3)]);
      for (let k = 0; k < n; k++) { const a = th(t) + k * TAU / n + PI / 4, c = Math.cos(a), s = Math.sin(a); for (const o of [-1.3, 1.3]) R.line(-o * s, o * c, Rw * c - o * s, Rw * s + o * c, 0.6); } g.restore();
      R.circle(0, 0, 4.2, 'iron', 1.1); R.circle(0, 0, 2.8, 'steel', 1); g.save(); R.path(K.arcPts(0, 0, 2.8, 0, TAU, 24)); g.clip(); R.hatchRect(-2.8, -2.8, 5.6, 5.6, 1.1); g.restore();
      R.text('e', cv[0] + re * 0.45, cv[1] - re * 0.45, { size: 10 });
      { const p = P(0, t), u = [p[0] / Rw, p[1] / Rw]; R.text('a', p[0] - 3.5, p[1] + hb / 2 - 1, { size: 10 }); R.text('b', Rw * 0.78 * u[0] - 3.8 * u[1], Rw * 0.78 * u[1] + 3.8 * u[0], { size: 10 }); R.text('c', p[0] + cv[0] + 3, p[1] + cv[1] + 0.5, { size: 10 }); }
      for (let k = 0; k < n; k++) { const p = P(k, t); R.circle(p[0], p[1], 0.9, 'paper', 0.8); R.circle(p[0] + cv[0], p[1] + cv[1], 0.8, 'paper', 0.8); }
      R.text('d', cv[0], cv[1] + re + 4.4, { size: 10 }); R.arrowArc(0, 0, Rw + hb / 2 + 3, PI / 2 - 0.3, PI / 2 + 0.3);
      R.text('vessel goes ←', -Rw * 0.45, yf - 3.5, { size: 9 }); R.text('water →', Rw * 0.6, yf - 3.5, { size: 9 }); });
    // ---- what must hold
    m.touch('every bucket stays upright (never turns)', () => Math.max(...buckets.map(b => Math.abs(Math.atan2(Math.sin(b.body.getAngle()), Math.cos(b.body.getAngle()))))), 1e-9);
    m.rel('the ring turns with the wheel, about the eccentric’s centre', wheel, ring, 1, 1e-6);
    m.touch('every crank end lies on the ring’s arm circle (|Q − E| = pivot radius) and the crank keeps its length', mm => { const t = mm.phase(); let w = 0;
      for (let k = 0; k < n; k++) { const p = P(k, t), Q = [p[0] + cv[0], p[1] + cv[1]], a = th(t) + k * TAU / n + PI / 4, Qr = [cv[0] + Rw * Math.cos(a), cv[1] + Rw * Math.sin(a)]; w = Math.max(w, Math.hypot(Q[0] - Qr[0], Q[1] - Qr[1])); } return w; }, 1e-9);
    m.measure('Buckets', () => 'upright all round: they enter and leave the water edgewise');
    m.setView(-Rw - 14, yf - 7, Rw + 14, Rw + hb / 2 + 6);
    m.analysis = {
      input: { label: 'Wheel', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Bucket 1, height', force: false /* the water's resistance on the buckets is across their path, not their height */, unit: 'mm', fn: mm => P(0, mm.phase())[1] }, { label: 'Bucket 1, turned on its pivot in the arm', unit: '°', force: false, fn: mm => -th(mm.phase()) * 180 / PI }],
      keys: ['travel'],
      notes: ['The crank, the arm, the ring’s arm and the line O–E form a parallelogram for every bucket, so all the cranks stay parallel to O–E and the buckets keep their angle; the eccentric’s throw must equal the crank’s length exactly.', 'Upright buckets lose nothing in lifting water as they rise out of it nor in beating it on entry; in practice the eccentric and crank angles are set a little differently so the buckets enter where the water meets them edgeways.']
    };
  };
  S[489].params = [
    { key: 'n', label: 'Number of arms and buckets', min: 4, max: 12, step: 1, value: 4, unit: '' },
    { key: 'Rw', label: 'Radius of the bucket pivots', min: 22, max: 40, step: 1, value: 30, unit: 'mm' },
    { key: 'e', label: 'Crank length = eccentric’s throw', min: 4, max: 9, step: 0.5, value: 7, unit: 'mm' },
    { key: 'dip', label: 'Dip of the wheel in the water', min: 4, max: 16, step: 1, value: 10, unit: 'mm' }
  ];
})();
