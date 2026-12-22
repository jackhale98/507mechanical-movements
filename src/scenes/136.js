/* No. 136: a cam-wheel whose face is formed into teeth, seen edge-on; a spring holds a rod against the teeth and it moves to and fro. Parametric (Tune panel): number of teeth, their height, wheel radius. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;

  /* Brown's view is from the side: the wheel's shaft runs left-right, so the wheel is seen edge-on, and the teeth formed on its face
     show along its right-hand edge. The rod lies parallel to the shaft, level with it but in front, so it bears on the face at the point
     nearest the viewer; a coil spring between a collar on the rod and the fixed bracket keeps it pressed against the teeth.
     The face profile is drawn where it shows, at height R sin(a) for the part of the rim at angle a toward the viewer, and the rod's end
     follows the profile at a = 0 exactly. Parameters: teeth n, tooth height h, wheel radius Rw, rest offset of the bracket. */
  const faceCam = (o = {}) => m => {
    const P0 = m.params, n = P0.n ?? o.n ?? 12, h = P0.h ?? o.h ?? 7, Rw = P0.Rw ?? o.Rw ?? 32, T = 8, xb = Math.max(o.xb ?? 44, h + 30);
    const f = u => { const v = mod(u * n / TAU, 1); return h * (v < 0.5 ? 2 * v : 2 - 2 * v); }; // profile height at rim angle u (wheel frame)
    const th = t => t; // the wheel turns so that its near face moves down
    const xRod = t => f(th(t)); // the part of the rim at angle a toward the viewer has wheel-frame angle a + th, so the front shows f(th)
    m.baseSpeed = 0.5;
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'cam-wheel';
    m.script(wheel, t => ({ x: 0, y: 0, a: 0 }));
    m.drawUnder(R => { R.ground(-30, -Rw - 3, 60, -Rw - 3); R.rect(xb, -Rw - 3, 3.5, Rw + 12, 'iron', 1.1); R.rect(xb - 4, -Rw - 3, 11.5, 3, 'iron', 1); });
    m.drawOver(R => {
      const t = m.phase(), a0 = th(t), g = R.g;
      R.rect(-24, -3, 16, 6, 'steel', 1); // the shaft
      K.drumSide(R, -T / 2, 0, T, 2 * Rw, -a0, { r: Rw, fill: 'iron', shaft: false });
      // the toothed face, as it shows on the near half of the rim
      const pts = [[0, -Rw]]; for (let i = 0; i <= 240; i++) { const a = -PI / 2 + PI * i / 240; pts.push([f(a + a0), Rw * Math.sin(a)]); } pts.push([0, Rw]);
      R.poly(pts, 'iron', 1.1);
      // the rod, its collar and the spring
      const x = xRod(t), xc = x + 18;
      g.save(); R.poly([[x, 0], [x + 3, 1.6], [70, 1.6], [70, -1.6], [x + 3, -1.6]], 'steel', 1.1); g.restore();
      R.rect(xc, -3.4, 2.6, 6.8, 'steel', 1);
      const coil = [], N = 7, L = xb - xc - 2.6; for (let i = 0; i <= N * 2; i++) coil.push([xc + 2.6 + L * i / (N * 2), (i % 2 ? 1 : -1) * 3.6]);
      R.polyline(coil, 'ink', 1.1);
      R.text(mod(a0 * n / TAU, 1) < 0.5 ? 'rod pushed out by the rising flank' : 'spring returns the rod down the falling flank', 20, Rw + 7, { size: 10 });
    });
    const rod = m.kin(0, 0, 0, 2); rod.label = 'rod'; m.script(rod, t => ({ x: xRod(t), y: 0, a: 0 }));
    const v = mm => mod(th(mm.phase()) * n / TAU, 1), rising = mm => v(mm) > 0.02 && v(mm) < 0.48, falling = mm => v(mm) > 0.52 && v(mm) < 0.98;
    m.rel('rod moves out h n / PI per radian on a rising flank', mm => th(mm.phase()), mm => rod.body.getPosition().x, h * n / PI, 0.01, rising);
    m.rel('and back as fast on a falling flank', mm => th(mm.phase()), mm => rod.body.getPosition().x, -h * n / PI, 0.01, falling);
    m.touch('the rod\'s end bears on the face at the front', mm => rod.body.getPosition().x - f(th(mm.phase())), 0.01);
    m.measure('Rod strokes per turn', () => String(n) + ', each ' + h + ' mm');
    m.setView(-30, -Rw - 8, 72, Rw + 12);
    m.analysis = {
      input: { label: 'Cam-wheel', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Rod', unit: 'mm', fn: () => rod.body.getPosition().x }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      cycle: TAU / n,
      extra: [{ label: 'Slant of the teeth’s flanks to the rim (pressure angle)', unit: '°', reduce: 'value', fn: () => Math.atan(h * n / (PI * Rw)) * 180 / PI, digits: 0,
        warn: v => v > 45 ? 'Flanks this steep push the rod more sideways than along: it will bind unless closely guided.' : null }]
    };
  };
  S[136] = faceCam();
  S[136].params = [
    { key: 'n', label: 'Teeth round the rim', min: 2, max: 24, step: 1, value: 12, unit: '' },
    { key: 'h', label: 'Height of the teeth (the rod’s stroke)', min: 1, max: 14, step: 0.5, value: 7, unit: 'mm' },
    { key: 'Rw', label: 'Wheel radius', min: 16, max: 40, step: 0.5, value: 32, unit: 'mm' }
  ];
  S[136].feasible = p => Math.atan(p.h * p.n / (PI * p.Rw)) > 65 * PI / 180 ? 'The teeth would be so steep that the rod could not climb them: fewer or lower teeth, or a larger wheel.' : null;
})();
