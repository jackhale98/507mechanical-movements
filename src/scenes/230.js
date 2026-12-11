/* No. 230. Parametric (Tune panel): crank radius, distance between the shafts, angle between the two pairs of cranks. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[230] = m => { // two shafts coupled by two pairs of rods set at right angles, so one pair is always past its dead point
    const { r, c, phi: phd } = m.params, A = [-c / 2, 0], B = [c / 2, 0], ph = phd * PI / 180, rd = Math.max(13, r + 4);
    const cp = (X, a) => [X[0] + r * Math.cos(a), X[1] + r * Math.sin(a)];
    const mk = (X, fill, kin) => { const d = kin ? m.kin(X[0], X[1], 0, 0) : m.body(X[0], X[1], 0); if (kin) { m.addPin(d, m.ground, X[0], X[1]); m.mount(X[0], X[1]); } else { m.hitCircle(d, rd); m.pivot(d, X[0], X[1]); } m.draw(d, R => { R.circle(0, 0, rd, fill, 1.2); R.circle(0, 0, 3, 'steel', 1); R.line(0, 0, r, 0, 2.2); R.line(0, 0, r * Math.cos(ph), r * Math.sin(ph), 2.2); }); return d; };
    const da = mk(A, 'iron'), db = mk(B, 'iron', true);
    const a1 = cp(A, 0), b1 = cp(B, 0), a2 = cp(A, ph), b2 = cp(B, ph);
    // exact: the left disc is driven; the right disc and the rods are placed from its angle (each pair of cranks and rod is a parallelogram)
    const r1 = m.bar({ x1: a1[0], y1: a1[1], x2: b1[0], y2: b1[1], w: 2.8, fill: 'steel', type: 'kinematic' });
    const r2 = m.bar({ x1: a2[0], y1: a2[1], x2: b2[0], y2: b2[1], w: 2.8, fill: 'brass', type: 'kinematic' });
    for (const [rod, o] of [[r1, 0], [r2, ph]]) { m.addPin(rod, da, cp(A, o)[0], cp(A, o)[1]); m.addPin(rod, db, cp(B, o)[0], cp(B, o)[1]); m.script(rod, t => { const q = cp(A, t + o); return { x: q[0], y: q[1], a: 0 }; }); }
    m.script(db, t => ({ x: B[0], y: B[1], a: t }));
    r1.z = r2.z = 3;
    m.drive(da, 1.2);
    da.label = 'left disc'; db.label = 'right disc'; r1.label = 'rod 1'; r2.label = 'rod 2';
    // checks: equal cranks, so each pair of rods and cranks is a parallelogram: the right disc turns exactly with the left, and both rods stay
    // parallel to the line of centres; the two cranks are a quarter turn apart, so one rod is never at its dead point when the other is
    m.rel('right disc turns with the left, same speed', da, db, 1);
    m.touch('rods stay parallel to the line of centres', () => Math.abs(Math.sin(r1.body.getAngle())) + Math.abs(Math.sin(r2.body.getAngle())), 0.01);
    const xm = Math.max(44, c / 2 + rd + 5), ym = Math.max(24, rd + 6);
    m.setView(-xm, -ym, xm, ym);
    // how well the pair that is further from its dead point can turn the driven shaft: the larger |sin| of the two cranks' angles to the rods
    const lever = () => { const a = da.body.getAngle(); return Math.max(Math.abs(Math.sin(a)), Math.abs(Math.sin(a + ph))); };
    m.analysis = {
      input: { label: 'Left disc', unit: '°', fn: () => da.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Right disc', unit: '°', fn: () => db.body.getAngle() * 180 / PI }],
      keys: ['ratio'],
      extra: [{ label: 'Leverage of the better pair, least (share of the crank radius)', unit: '', reduce: 'min', fn: lever, digits: 2,
        warn: v => v < 0.5 ? 'With the cranks this close together (or this near opposite) both pairs come near their dead points at once: the drive goes weak there and the follower can falter.' : null }]
    };
  };
  S[230].params = [
    { key: 'r', label: 'Crank radius', min: 4, max: 16, step: 0.5, value: 9, unit: 'mm' },
    { key: 'c', label: 'Between the shafts', min: 36, max: 80, step: 1, value: 52, unit: 'mm' },
    { key: 'phi', label: 'Angle between the two cranks', min: 30, max: 150, step: 5, value: 90, unit: '°' }
  ];
  S[230].feasible = p => {
    if (p.c < 2 * Math.max(13, p.r + 4) + 4) return 'The discs would overlap: move the shafts further apart.';
        return null;
  };
})();
