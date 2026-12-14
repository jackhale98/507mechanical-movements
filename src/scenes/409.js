/* No. 409: proportional compasses: two slotted legs pointed at both ends, crossed on a pivot set in a slide; the spans at the two ends are as the legs' lengths each side of the pivot. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the two legs crossed like an X, each with a long slot, the pivot's slide clamped part way along; long points
     below, short points above. A distance taken between one pair of points is given at the other pair enlarged or reduced in
     the ratio of the legs' lengths from the pivot (similar triangles). The compasses are opened and closed; the pivot's place is
     a setting (Tune). */
  S[409] = m => {
    const { L, k } = m.params, b = L * k / (1 + k), a = L - b;             // a: pivot to the upper (short) points, b: to the lower points; b/a = k
    const half = t => (0.1 + 0.32 * (0.5 - 0.5 * Math.cos(t)));            // half the opening, radians
    const sa = t => 2 * a * Math.sin(half(t)), sb = t => 2 * b * Math.sin(half(t));
    m.baseSpeed = 0.6;
    const leg = s => { const p = m.kin(0, 0, 0, s > 0 ? 2 : 3); p.label = s > 0 ? 'leg' : 'leg ';
      m.draw(p, R => { const w = 3.2;   // along local +y from the lower point (y = -b) to the upper (y = a)
        R.poly([[0, -b], [w / 2, -b + 9], [w / 2, a - 5], [0, a], [-w / 2, a - 5], [-w / 2, -b + 9]], 'brass', 1.1);
        const g = R.g; g.beginPath(); g.arc(0, -b + 14, 0.8, PI, 0, false); g.lineTo(0.8, a - 9); g.arc(0, a - 9, 0.8, 0, PI, false); g.closePath(); R.fillStroke('paper', 0.8); });
      m.script(p, t => ({ x: 0, y: 0, a: -s * half(t) }));
      return p; };
    leg(1); leg(-1);
    const slide = m.kin(0, 0, 0, 4); slide.label = 'pivot slide';
    m.draw(slide, R => { R.circle(0, 0, 3.4, 'steel', 1.1); R.circle(0, 0, 1.8, 'iron', 0.9); R.circle(0, 0, 0.6, 'paper', 0.6); });
    const pt = (s, r, t) => [Math.sin(s * half(t)) * r, Math.cos(half(t)) * r];   // r > 0 upper, r < 0 lower
    m.drawOver(R => { const t = m.phase(), u1 = pt(1, a, t), u2 = pt(-1, a, t), l1 = pt(1, -b, t), l2 = pt(-1, -b, t);
      R.line(u1[0], u1[1] + 3, u1[0], u1[1] + 6, 0.6, 'faint'); R.line(u2[0], u2[1] + 3, u2[0], u2[1] + 6, 0.6, 'faint'); R.line(u1[0], u1[1] + 5, u2[0], u2[1] + 5, 0.9, 'accent');
      R.line(l1[0], l1[1] - 3, l1[0], l1[1] - 6, 0.6, 'faint'); R.line(l2[0], l2[1] - 3, l2[0], l2[1] - 6, 0.6, 'faint'); R.line(l1[0], l1[1] - 5, l2[0], l2[1] - 5, 0.9, 'accent');
      R.text(sa(t).toFixed(1), 0, a + 9, { size: 9 }); R.text(sb(t).toFixed(1), 0, -b - 9, { size: 9 }); });
    // ---- what must hold
    m.rel('the lower span opens ' + k.toFixed(2) + ' times as much as the upper (opening)', mm => sa(mm.phase()), mm => sb(mm.phase()), k, 1e-6, mm => Math.sin(mm.phase()) > 0.02);
    m.touch('the points lie on the legs’ ends: spans = 2 × (length from pivot) × sin(half the opening)', mm => { const t = mm.phase(); return Math.hypot(pt(1, -b, t)[0] - pt(-1, -b, t)[0], pt(1, -b, t)[1] - pt(-1, -b, t)[1]) - sb(t); }, 1e-9);
    m.measure('Proportion', () => '1 : ' + k.toFixed(2));
    m.setView(-b * 0.55 - 6, -b - 13, b * 0.55 + 6, a + 13);
    m.analysis = {
      force: false, // no force block: a drawing instrument: the points carry no load
      input: { label: 'Opening of the legs', unit: '°', fn: mm => 2 * half(mm.phase()) * 180 / PI }, cycle: TAU,
      outputs: [{ label: 'Lower span', unit: 'mm', fn: mm => sb(mm.phase()) }, { label: 'Upper span', unit: 'mm', fn: mm => sa(mm.phase()) }],
      keys: ['travel', 'ratio'],
      notes: ['The ratio depends only on where the pivot is clamped: b/a, the lengths from the pivot to the two pairs of points. For areas set the ratio to the square root of the ratio wanted.']
    };
  };
  S[409].params = [
    { key: 'L', label: 'Length of a leg, point to point', min: 50, max: 90, step: 1, value: 72, unit: 'mm' },
    { key: 'k', label: 'Proportion (lower span ÷ upper)', min: 1, max: 4, step: 0.05, value: 2, unit: '' }
  ];
})();
