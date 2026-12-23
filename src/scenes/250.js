/* No. 250: friction-roller (anti-friction) bearing. The shaft rests on the rims of two large wheels, which roll with it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's front view: a frame carries two large spoked wheels on studs, their rims overlapping (they stand in different planes);
     the shaft, with a pulley on it behind them, lies in the hollow between the two rims and rests on both. Turning, the shaft rolls
     the wheels round the other way, at its radius over theirs; the rubbing of a journal in a bearing becomes the rolling of rims.
     The shaft's place is fixed by the two contacts: its centre is rs + Rw from both wheels' centres. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), Rw = P.Rw, rs = P.rs, d = P.d, Rp = P.Rp, w = o.w ?? -0.8, rj = 2.2; // rj: the wheels' studs
    const yW = -Math.sqrt((rs + Rw) ** 2 - d * d), CL = [-d, yW], CR = [d, yW], O = [0, 0];
    m.baseSpeed = 1;
    const shaft = m.kin(0, 0, 0, 0); shaft.label = 'shaft and pulley';
    m.draw(shaft, R => { R.circle(0, 0, Rp, 'iron', 1.2); R.circle(0, 0, Rp * 0.68, null, 0.8); R.circle(0, 0, rs + 1.4, 'iron', 1); R.circle(0, 0, rs, 'steel', 1.1); R.line(0, 0, rs - 0.6, 0, 1.4); R.line(rs + 1.6, 0, Rp * 0.62, 0, 1.6); });
    m.script(shaft, t => ({ x: 0, y: 0, a: w * t }));
    const wheel = (C, label) => { const p = m.kin(C[0], C[1], 0, 1); p.label = label;
      m.draw(p, R => { const g = R.g; g.beginPath(); g.arc(0, 0, Rw, 0, TAU); g.arc(0, 0, Rw - 1.1, 0, TAU, true); R.fillStroke('steel', 1);
        for (let i = 0; i < 6; i++) { const a = i * PI / 3; R.line(2 * Math.cos(a), 2 * Math.sin(a), (Rw - 1.1) * Math.cos(a), (Rw - 1.1) * Math.sin(a), 1.6); }
        R.circle(0, 0, 2.2, 'steel', 1); });
      m.script(p, t => ({ x: C[0], y: C[1], a: -w * t * rs / Rw })); return p; };
    const wl = wheel(CL, 'left wheel'), wr = wheel(CR, 'right wheel');
    // the frame, in front: a plate with a hollow between the two studs, standing on the floor
    const yF = yW - Rw - 2, top = yW + 2, dip = [], hw = d - 5; for (let i = 1; i < 16; i++) { const x = hw - 2 * hw * i / 16; dip.push([x, top - 3 * (1 - (x / hw) ** 2)]); }
    const fr = [[-d - 5, yF], [d + 5, yF]].concat(K.arcPts(d, top, 5, 0, PI, 12), dip, K.arcPts(-d, top, 5, 0, PI, 12));
    m.drawOver(R => { R.poly(fr, 'iron', 1.2);
      R.poly([[-d + 1, yW - 4], [-d + 6, yW - 4], [-2.5, yW - 7.5], [-d + 1, yW - 9]], 'paper', 1); R.poly([[d - 1, yW - 4], [d - 6, yW - 4], [2.5, yW - 7.5], [d - 1, yW - 9]], 'paper', 1);
      const arch = [[-d + 1, yF + 0.01]].concat(K.arcPts(0, yF, d - 1, PI, PI * 0.55, 12), K.arcPts(0, yF, d - 1, PI * 0.45, 0, 12), [[d - 1, yF + 0.01]]); R.poly(arch, 'paper', 1);
      for (const C of [CL, CR]) { R.circle(C[0], C[1], rj, 'steel', 1.1); R.circle(C[0], C[1], 0.8, 'ink', 0.5); }
      R.ground(-d - Rw - 3, yF, d + Rw + 3, yF);
      R.arrowArc(0, 0, Rp + 1.8, w < 0 ? 2.2 : 0.9, w < 0 ? 0.9 : 2.2);
    });
    m.touch('the shaft rests on both rims', () => Math.abs(Math.hypot(CL[0], CL[1]) - rs - Rw) + Math.abs(Math.hypot(CR[0], CR[1]) - rs - Rw), 1e-9);
    m.rel('the wheels roll the other way, at shaft radius / wheel radius', shaft, wl, -rs / Rw, 0.001);
    m.rel('both wheels turn alike', wl, wr, 1, 0.001);
    m.measure('Wheels', () => (rs / Rw).toFixed(3) + ' × the shaft’s speed, the other way');
    m.analysis = { force: false /* no force block: an anti-friction bearing. The wheels or rollers carry the shaft's weight and roll with it but transmit no torque */, input: { label: 'Shaft', unit: '°', fn: () => -shaft.body.getAngle() * 180 / PI }, outputs: [{ label: 'Each wheel', unit: '°', fn: () => wl.body.getAngle() * 180 / PI }], keys: ['ratio'],
      extra: [{ label: 'Angle between the two contacts, at the shaft', unit: '°', reduce: 'value', fn: () => 2 * Math.atan2(d, -yW) * 180 / PI,
        warn: v => v > 150 ? 'The wheels are so far apart that the shaft is nearly wedged between them.' : v < 50 ? 'The wheels are so close that the shaft may roll off sideways under a side pull.' : null },
        // on a plain bearing friction acts at the shaft's radius under the load W; here at the studs' radius under two loads of W / (2 cos γ), slowed rs / Rw
        { label: 'Rubbing left, of a plain bearing’s', unit: '%', reduce: 'value', fn: () => 100 * rj / Rw * (rs + Rw) / -yW, digits: 0 }],
      notes: ['The rubbing is only moved, from the shaft to the wheels’ studs, where it is slower and has the wheels’ leverage against it: friction’s drag on the shaft falls to stud radius ÷ wheel radius, a little more for the spread of the two contacts. The rolling of the rims is taken as free.'] };
    m.setView(...(o.view || [-d - Rw - 4, yF - 3, d + Rw + 4, Math.max(Rp, 0) + 4]));
  };
  S[250] = fn();
  S[250].params = [
    { key: 'Rw', label: 'Friction wheels, radius', min: 11, max: 20, step: 0.5, value: 14.5, unit: 'mm' },
    { key: 'rs', label: 'Shaft (journal) radius', min: 1.5, max: 6, step: 0.1, value: 3.2, unit: 'mm' },
    { key: 'd', label: 'Wheels from the middle', min: 6, max: 18, step: 0.25, value: 11.75, unit: 'mm' },
    { key: 'Rp', label: 'Pulley on the shaft', min: 6, max: 14, step: 0.5, value: 10.5, unit: 'mm' }
  ];
  S[250].feasible = p => p.d > p.rs + p.Rw - 1 ? 'The wheels are too far apart: the shaft would fall between them.' : p.d < 6 ? 'The wheels are too close together.' : null;
})();
