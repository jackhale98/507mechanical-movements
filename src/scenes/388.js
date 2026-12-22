/* No. 388: feed of Woodworth's planing machine: the board is gripped between a smooth supporting roller below and a toothed roller above. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure: the toothed top roller and the smooth bottom roller, the board between them going to the right. The top roller's
     points bite a little way into the board, so the board goes at the speed of the roller where its points cross the board's face
     (radius yT, the centre's height above the face), with no slip; the smooth roller under it runs at its own surface speed. Each
     point leaves a dent, the dents spaced 2 pi yT / z along the board. To carry the board to the right
     the top roller turns anticlockwise (its lowest point goes to the right), the bottom one clockwise. */
  S[388] = m => {
    const { Rt, z: zz, bite } = m.params, z = Math.round(zz), yT = Rt - bite, tb = 5, Rb = 7.5, yB = -tb - Rb, v = 4;
    m.baseSpeed = 1;
    const X = t => v * t, thT = t => X(t) / yT, thB = t => -X(t) / Rb;
    const tooth = []; for (let k = 0; k < z; k++) { const a = k / z * TAU, h = PI / z; tooth.push([(Rt - 2.2) * Math.cos(a - h * 0.95), (Rt - 2.2) * Math.sin(a - h * 0.95)], [Rt * Math.cos(a), Rt * Math.sin(a)], [(Rt - 2.2) * Math.cos(a + h * 0.95), (Rt - 2.2) * Math.sin(a + h * 0.95)]); }
    const top = m.kin(0, yT, 0, 3); top.label = 'toothed top roller';
    m.draw(top, R => { R.poly(tooth, 'steel', 1.1); R.circle(0, 0, Rt - 2.2, 'steel', 0.8); R.circle(0, 0, 1.4, 'iron', 1); R.line(1.4, 0, Rt - 3, 0, 1.4); });
    m.script(top, t => ({ x: 0, y: yT, a: thT(t) }));
    m.addPin(top, m.ground, 0, yT);
    const bot = m.kin(0, yB, 0, 3); bot.label = 'smooth bottom roller';
    m.draw(bot, R => { R.circle(0, 0, Rb, 'iron', 1.2); R.circle(0, 0, 2, 'steel', 1); R.line(2, 0, Rb - 1.2, 0, 1.4); });
    m.script(bot, t => ({ x: 0, y: yB, a: thB(t) }));
    m.addPin(bot, m.ground, 0, yB);
    m.drawUnder(R => { const t = m.phase(), x = X(t), g = R.g;
      R.rect(-40, -tb, 80, tb, 'wood', 1.2); g.save(); g.beginPath(); g.rect(-40, -tb, 80, tb); g.clip();
      for (let k = -2; k < 12; k++) { const x0 = -40 + mod(x, 9) + k * 9 - 9; R.line(x0, -tb + 1.2, x0 + 7, -tb + 1.6, 0.4); R.line(x0 + 3, -1.6, x0 + 9, -1.2, 0.4); } g.restore();
      // the dents the points have made (each made where a point was lowest)
      const pe = TAU * yT / z; for (let k = Math.ceil((x - 40 + yT * PI / 2) / pe) - 1; ; k++) { const xm = x - yT * (TAU * k / z - PI / 2); if (xm < 0) break; if (xm < 40) R.poly([[xm - 0.5, 0], [xm, -bite], [xm + 0.5, 0]], 'paper', 0.6); }
      R.line(-36, -tb / 2, -28, -tb / 2, 1.2, 'accent'); R.poly([[-28, -tb / 2 + 0.8], [-26, -tb / 2], [-28, -tb / 2 - 0.8]], 'accent', 0.5); });
    // ---- what must hold
    m.rel('the board goes yT per radian of the top roller (anticlockwise): no slip where its points cross the board’s face', top, mm => X(mm.phase()), yT, 1e-9);
    m.rel('the bottom roller turns clockwise at the board’s speed', bot, mm => X(mm.phase()), -Rb, 1e-9);
    // the velocity of the rollers' own material where they meet the board, from their turning alone, against the board's
    const vAt = (b, y) => mm => { const h = 1e-4, t = mm.phase(), f = b === top ? thT : thB, w = (f(t + h) - f(t - h)) / (2 * h); return -w * y - v; };
    m.touch('the top roller’s lowest point goes the way of the board', vAt(top, -yT), 1e-6);
    m.touch('the bottom roller’s highest point goes the way of the board', vAt(bot, Rb), 1e-6);
    m.touch('the top roller’s points bite exactly so far into the board', () => (yT - Rt) - (0 - bite), 1e-9);
    m.touch('the board lies on the bottom roller', () => (yB + Rb) - (-tb), 1e-9);
    m.measure('Dents', () => (TAU * yT / z).toFixed(2) + ' mm apart');
    m.analysis = { input: { label: 'Top roller (anticlockwise)', unit: '°', fn: mm => thT(mm.phase()) * 180 / PI }, cycle: TAU * yT / v,
      outputs: [{ label: 'Board', unit: 'mm', fn: mm => X(mm.phase()) }], keys: ['ratio'], extra: [{ label: 'Spacing of the dents', unit: 'mm', reduce: 'value', fn: () => TAU * yT / z }],
      notes: ['The points feed without slipping even on a wet or rough board; the dents are taken off by the planing that follows (the face that will be planed is put uppermost).'] };
    m.setView(-40, yB - Rb - 3, 40, yT + Rt + 3);
  };
  S[388].params = [
    { key: 'Rt', label: 'Top roller radius, to the points', min: 6, max: 12, step: 0.5, value: 8, unit: 'mm' },
    { key: 'z', label: 'Points on the top roller', min: 10, max: 30, step: 1, value: 18, unit: '' },
    { key: 'bite', label: 'How far the points bite', min: 0.2, max: 1.5, step: 0.1, value: 0.6, unit: 'mm' }
  ];
})();
