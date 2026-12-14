/* No. 323: rolling parallel ruler: a ruler on an axle with two nicked wheels. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown 323: "a simple straight ruler, B, with an attached axle, C, and pair of wheels, A, A. The wheels, which protrude but slightly
     through the under side of the ruler, have their edges nicked to take hold of the paper and keep the ruler always parallel." His
     figure is the plan: the ruler with a window at each end, the axle along it and a wheel in each window, seen edge-on.
     Here the ruler is rolled to and fro across the paper: the wheels are fast on one axle, so both turn alike and the ruler cannot
     slew; seen from above their nicked rims run past (the stripes), the near side of a wheel moving with the ruler's travel. */
  S[323] = m => {
    const { L, r, s } = m.params, H = Math.max(10, 2.6 * r), ww = 2.4;
    m.baseSpeed = 0.7;
    const y = t => s * Math.sin(t), ang = t => y(t) / r;          // rolling without slip: wheel turn = travel / radius
    const rul = m.kin(0, 0, 0, 1); rul.label = 'ruler B';
    const xw = L / 2 - 4;
    m.draw(rul, (R, mm) => {
      const a = ang(mm.phase());
      R.g.beginPath(); R.g.rect(-L / 2, -H / 2, L, H);
      for (const sx of [-1, 1]) R.g.rect(sx * xw - ww / 2 - 1.2, -r - 0.8, ww + 2.4, 2 * r + 1.6);
      R.fillStroke('wood', 1.2);
      R.rect(-xw - 4, -0.5, 2 * xw + 8, 1.0, 'steel', 0.9);                                       // axle C
      for (const sx of [-1, 1]) { R.rect(sx * (xw + ww / 2 + 2.2) - 0.9, -1.2, 1.8, 2.4, 'brass', 0.9);  // bearings
        K.drumSide(R, sx * xw, 0, ww, 2 * r, a, { r, fill: 'iron', pitch: 0.9, teeth: true, shaft: false }); }   // seen from above: the top of a rolling wheel runs forward
      R.circle(0, 0, 0.9, 'paper', 0.9);
      R.text('A', -xw, r + 2.6, { size: 11 }); R.text('A', xw, r + 2.6, { size: 11 }); R.text('B', 0, H / 2 - 2.6, { size: 11 }); R.text('C', 2.2, 1.8, { size: 10 });
    });
    m.script(rul, t => ({ x: 0, y: y(t), a: 0 }));
    const wheel = m.kin(xw, 0, 0, 0); wheel.label = 'wheels A';                                     // carries the wheels' angle for the checks
    m.script(wheel, t => ({ x: xw, y: y(t), a: ang(t) }));
    m.drawUnder(R => { for (const k of [-1, 1]) { const yy = k * s + H / 2; R.g.save(); R.g.setLineDash([R.lw(4), R.lw(3)]); R.line(-L / 2 - 3, yy, L / 2 + 3, yy, 0.8, 'accent'); R.g.restore(); } });
    m.touch('the ruler keeps its direction', () => rul.body.getAngle(), 1e-9);
    m.touch('the wheels roll without slipping: turn = travel ÷ radius', () => K.wrap(wheel.body.getAngle() - rul.body.getPosition().y / r), 1e-9);
    m.analysis = { force: false /* no force block: a parallel ruler, moved by hand, carries no load */,
      input: { label: 'Wheel turn', unit: '°', fn: mm => ang(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Ruler travel', unit: 'mm', fn: () => rul.body.getPosition().y }],
      keys: ['travel', 'ratio']
    };
    m.setView(-L / 2 - 5, -s - H / 2 - 4, L / 2 + 5, s + H / 2 + 4);
  };
  S[323].params = [
    { key: 'L', label: 'Length of the ruler', min: 30, max: 100, step: 1, value: 64, unit: 'mm' },
    { key: 'r', label: 'Wheel radius', min: 2, max: 8, step: 0.1, value: 4.2, unit: 'mm' },
    { key: 's', label: 'Roll each way', min: 2, max: 30, step: 0.5, value: 14, unit: 'mm' }
  ];
})();
