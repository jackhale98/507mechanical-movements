/* No. 346: table engine: the cylinder stands on a table; the piston rod's cross-head slides in slotted guides on the cylinder top, and two side connecting rods work two cranks on the shaft under the table. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  /* Brown's side view: the cylinder on the table; over it the tall slotted guide (an inverted U) in which the cross-head works;
     one of the two side connecting rods (the other is behind) comes down past the cylinder and the table to its crank on the
     shaft under the table, right below the piston rod. The crank turns steadily; the cross-head is placed exactly
     (y = r sin(theta) + sqrt(L² − r² cos²(theta)) above the shaft). */
  S[346] = m => {
    const { r, L } = m.params, yT = r + 6, yC0 = yT + 1.6, Hc = 2 * r + 8, yC1 = yC0 + Hc, Lrod = L - r - yC0 - 6.5, gTop = L + r + 9, wc = Math.max(20, r * 1.7);
    const crank = m.body(0, 0, 0); m.hitCircle(crank, 2); m.pivot(crank, 0, 0, m.ground, { hidden: true, noMount: true }); crank.label = 'cranks';
    m.draw(crank, R => { R.poly([[-4, -4], [r, -3], [r, 3], [-4, 4]], 'iron', 1.1); R.circle(r, 0, 3.2, 'iron', 1); R.circle(r, 0, 1.4, 'steel', 1); R.circle(0, 0, 4.2, 'iron', 1.1); R.circle(0, 0, 1.6, 'paper', 1); });
    crank.z = 3;
    m.drive(crank, 1.2);
    const yx = a => r * Math.sin(a) + Math.sqrt(L * L - r * r * Math.cos(a) ** 2);
    const xh = m.kin(0, yx(0), 0, 2); xh.label = 'cross-head';
    m.draw(xh, R => { R.rect(-3, -2.5, 6, 5, 'brass', 1.1); R.circle(0, 0, 1.3, 'paper', 1); R.rect(-1, -Lrod - 2.5, 2, Lrod, 'steel', 1); R.rect(-wc / 2 + 1.6, -Lrod - 4.5, wc - 3.2, 2.4, 'iron', 1); });
    m.script(xh, a => ({ x: 0, y: yx(a), a: 0 }));
    m.drawUnder(R => {
      R.rect(-wc / 2 - 14, yT, wc + 28, 1.6, 'wood', 1.1); R.rect(-wc / 2 - 14, -r - 8, 3, yT + r + 8, 'wood', 1); R.rect(wc / 2 + 11, -r - 8, 3, yT + r + 8, 'wood', 1); R.ground(-wc / 2 - 18, -r - 8, wc / 2 + 18, -r - 8);
      R.rect(3, -r - 8, 10, r + 4, 'iron', 1); R.rect(-6, -4.5, 12, 3, 'iron', 0.9);
      R.rect(-wc / 2, yC0, wc, Hc, 'iron', 1.2); R.rect(-wc / 2 + 1.6, yC0 + 1.6, wc - 3.2, Hc - 3.2, 'paper', 0.8); R.rect(-wc / 2 - 2, yC1, wc + 4, 2, 'iron', 1);
      const g = R.g, gw = 7.5; g.beginPath(); g.moveTo(-gw, yC1 + 2); g.lineTo(-gw, gTop - gw); g.arc(0, gTop - gw, gw, PI, 0, true); g.lineTo(gw, yC1 + 2); g.lineTo(gw - 2.4, yC1 + 2); g.lineTo(gw - 2.4, gTop - gw);
      g.arc(0, gTop - gw, gw - 2.4, 0, PI, false); g.lineTo(-gw + 2.4, yC1 + 2); g.closePath(); R.fillStroke('iron', 1.1);
      for (const s of [-1, 1]) R.line(s * 3.2, yC1 + 4, s * 3.2, gTop - gw, 0.6); });
    m.drawOver(R => { const a = crank.body.getAngle(), P = [r * Math.cos(a), r * Math.sin(a)]; bar(R, [0, yx(a)], P, 2.6, 'steel'); R.circle(P[0], P[1], 1.3, 'paper', 1); });
    // ---- what must hold
    const th = () => crank.body.getAngle();
    m.touch('the connecting rod keeps its length, cross-head to crank pin', () => Math.hypot(r * Math.cos(th()), xh.body.getPosition().y - r * Math.sin(th())) - L, 1e-6);
    m.touch('the cross-head keeps to its guides, right over the shaft', () => Math.abs(xh.body.getPosition().x), 1e-9);
    m.touch('the piston keeps inside the cylinder', () => { const y = xh.body.getPosition().y - Lrod - 4.5; return Math.max(0, yC0 + 1.6 - y) + Math.max(0, y + 2.4 - yC1); }, 1e-6);
    m.rel('the cross-head rises with the crank pin, r per radian at mid-stroke', crank, () => xh.body.getPosition().y, r, 0.06, () => Math.abs(K.wrap(th())) < 0.3);
    m.setView(-wc / 2 - 22, -r - 12, wc / 2 + 22, gTop + 4);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(crank) * 180 / PI },
      outputs: [{ label: 'Cross-head (height above the shaft)', unit: 'mm', fn: () => xh.body.getPosition().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'quickReturn', 'accel', 'ma'], ma: { label: 'Piston thrust ÷ force at the crank pin, least', scale: r },
      extra: [{ label: 'Connecting rod ÷ crank', unit: '', reduce: 'value', fn: () => L / r }],
      notes: ['In the engine the piston drives the cranks: the force block takes the thrust on the piston rod and gives the torque on the shaft (both side rods together), the steam taken as pushing on both strokes (double-acting).', 'The connecting rods are long for the stroke because the cross-head is above the cylinder and the shaft below the table.']
    };
  };
  S[346].params = [
    { key: 'r', label: 'Crank radius', min: 6, max: 18, step: 0.5, value: 13, unit: 'mm' },
    { key: 'L', label: 'Connecting rods', min: 50, max: 100, step: 1, value: 66, unit: 'mm' }
  ];
  S[346].feasible = p => p.L < 4.2 * p.r + 10 ? 'The connecting rods are too short to reach from the shaft under the table to the cross-head above the cylinder.' : null;
})();
