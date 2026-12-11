/* No. 220: two parallel but offset shafts: the wrist of one crank works in the slot of the other, so the driven shaft turns with a varying velocity. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, wrap } = K;

  /* Brown's figure is a perspective of the two shafts, parallel but not in line, the crank on one carrying a wrist that works in a long slot
     in the crank of the other. The motion is all in planes square to the shafts, so it is shown here end-on, looking along the shafts:
     crank A (radius r) turns steadily; its wrist slides in the slotted crank B, whose shaft is offset e from A's. B makes a turn for every
     turn of A, fastest when the wrist is nearest B's shaft (angular speed w r / (r - e)) and slowest when farthest (w r / (r + e)). */
  const offsetCranks = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), r = q.r ?? 15, e = q.e ?? 6, be = q.dir ?? 0.6, A = [-e / 2 * Math.cos(be), -e / 2 * Math.sin(be)], B = [e / 2 * Math.cos(be), e / 2 * Math.sin(be)];
    const pinAt = ph => [A[0] + r * Math.cos(ph), A[1] + r * Math.sin(ph)];
    const thB = ph => { const p = pinAt(ph); return Math.atan2(p[1] - B[1], p[0] - B[0]); };
    // B's angle counted on through the turns (for the checks)
    const thBc = ph => ph + wrap(thB(ph) - ph);
    const slot0 = 2.5, slot1 = r + e + 2.5, L = slot1 + 3;
    m.baseSpeed = o.speed ?? 0.9;
    const cB = m.kin(B[0], B[1], thB(0), 1); cB.label = 'slotted crank B';
    m.draw(cB, R => { const g = R.g, h = 3.2; g.beginPath(); g.arc(0, 0, h + 1.2, PI / 2, 3 * PI / 2); g.lineTo(L, -h); g.arc(L, 0, h, -PI / 2, PI / 2); g.closePath(); R.fillStroke('iron', 1.2);
      g.beginPath(); g.arc(slot0, 0, 1.6, PI / 2, 3 * PI / 2); g.lineTo(slot1, -1.6); g.arc(slot1, 0, 1.6, -PI / 2, PI / 2); g.closePath(); R.fillStroke('paper', 1);
      R.circle(0, 0, 2.6, 'steel', 1); R.circle(0, 0, 1.1, 'ink', 0.5); });
    m.script(cB, ph => ({ x: B[0], y: B[1], a: thB(ph) }));
    const cA = m.kin(A[0], A[1], 0, 2); cA.label = 'crank A';
    m.draw(cA, R => { R.arm(r, 5, 'steel'); R.circle(0, 0, 2.6, 'steel', 1); R.circle(0, 0, 1.1, 'ink', 0.5); R.circle(r, 0, 1.4, 'brass', 1); });
    m.script(cA, ph => ({ x: A[0], y: A[1], a: ph }));
    m.drawUnder(R => { R.circle(A[0], A[1], 4.2, 'paper', 0.6); R.circle(B[0], B[1], 4.2, 'paper', 0.6); });
    m.drawOver(R => { const p = pinAt(m.phase()); R.circle(p[0], p[1], 1.4, 'brass', 1); R.text('A', A[0] - 3.6, A[1] - 4, { size: 11 }); R.text('B', B[0] + 3.4, B[1] + 4.6, { size: 11 }); });
    // checks
    const wB = ph => { const p = pinAt(ph), dx = p[0] - B[0], dy = p[1] - B[1]; return r * ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / (dx * dx + dy * dy) / r; };
    m.touch('the wrist stays in the slot of crank B', mm => { const ph = mm.phase(), p = pinAt(ph), t = cB.body.getAngle(), dx = p[0] - B[0], dy = p[1] - B[1], along = dx * Math.cos(t) + dy * Math.sin(t);
      return Math.abs(-dx * Math.sin(t) + dy * Math.cos(t)) + Math.max(0, slot0 - along) + Math.max(0, along - slot1); }, 1e-6);
    m.touch('B turns the same way as A, at w r (r - e cos) / rho^2', mm => { const ph = mm.phase(), h = 1e-5, num = (thBc(ph + h) - thBc(ph - h)) / (2 * h); return Math.abs(num - wB(ph)) + Math.max(0, -num); }, 1e-4);
    m.touch('B makes exactly one turn for each turn of A', mm => Math.abs(thBc(mm.phase() + TAU) - thBc(mm.phase()) - TAU), 1e-9);
    m.measure('Speed of B / speed of A', () => wB(m.phase()).toFixed(2) + '  (range ' + (r / (r + e)).toFixed(2) + ' to ' + (r / (r - e)).toFixed(2) + ')');
    m.analysis = {
      input: { label: 'Crank A', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Slotted crank B', unit: '°', fn: () => thBc(m.phase()) * 180 / PI }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Wrist slides in the slot', unit: 'mm', reduce: 'range', fn: () => { const p = pinAt(m.phase()); return Math.hypot(p[0] - B[0], p[1] - B[1]); } }]
    };
    const s = e / 2 + L + 4; m.setView(-s, -s, s, s);
  };
  S[220] = offsetCranks();
  S[220].params = [
    { key: 'r', label: 'Crank A, radius of the wrist', min: 5, max: 30, step: 0.5, value: 15, unit: 'mm' },
    { key: 'e', label: 'Offset between the shafts', min: 0, max: 20, step: 0.5, value: 6, unit: 'mm' }
  ];
  S[220].feasible = p => p.e > p.r - 4 ? 'The offset is as large as the crank: the wrist would pass over (or near) the other shaft, and the slotted crank could not be carried round. Keep the offset well under the crank radius.' : null;
})();
