/* No. 133: a simple press: a hand-crank turns a pinion, the pinion a toothed sector, and a rod from the sector pushes the platen. Parametric (Tune panel): teeth on sector and pinion, module, crank on the sector, rod length, hand-crank. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, deg } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  const meshA = (ang, th1, z1, z2) => ang + PI - (PI - z1 * (ang - th1)) / z2;
  const arcTeeth = (z, r, mm, a0, a1) => { const p = TAU / z, o = []; for (let k = Math.ceil(a0 / p); k * p <= a1 + 1e-9; k++) { const a = k * p, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, ra = r + mm, rf = r - 1.25 * mm;
      for (const [d, rr] of [[-p / 2, rf], [-rw, rf], [-hw, r], [-tw, ra], [tw, ra], [hw, r], [rw, rf], [p / 2, rf]]) o.push([rr * Math.cos(a + d), rr * Math.sin(a + d)]); } return o; };

  /* Brown's figure: a frame of two columns and a head; the platen slides between the columns. The toothed sector turns on a shaft low
     down between the columns, its teeth on the right, geared with a pinion on the right column turned by a hand-crank. A short arm of
     the sector, just right of its shaft, carries the lower end of the rod; the rod's upper end is jointed under the platen. Turning
     the crank swings the sector and the rod lifts the platen toward the head, with growing force as the rod comes upright.
     Parameters: sector teeth zs, pinion teeth zp, module mm, rod length Lr, crank-pin radius on the sector e. */
  const sectorPress = (o = {}) => m => {
    const P0 = m.params, mm = P0.mm ?? o.mm ?? 1.5, zs = P0.zs ?? o.zs ?? 42, zp = P0.zp ?? o.zp ?? 10, rs = mm * zs / 2, rp = mm * zp / 2, ap = deg(o.ap ?? 56);
    const Cp = [(rs + rp) * Math.cos(ap), (rs + rp) * Math.sin(ap)], e = P0.e ?? o.e ?? 10.5, Lr = P0.Lr ?? o.Lr ?? 50, a0 = deg(-5);
    const al = t => deg(-22) + deg(32) * Math.sin(t); // the pin's angle about the sector shaft: the crank is worked to and fro
    const psi = t => al(t) - a0, thp = t => meshA(ap, psi(t), zs, zp), h = P0.h ?? 12;
    const pin = t => [e * Math.cos(al(t)), e * Math.sin(al(t))];
    const Y = t => { const q = pin(t); return q[1] + Math.sqrt(Lr * Lr - q[0] * q[0]); }; // platen joint, on the press's centre line x = 0
    m.baseSpeed = 0.8;
    const xl = -18, xr = 17, top = 66;
    m.drawUnder(R => { R.rect(xl - 5, -14, 5, top + 14, 'iron', 1.1); R.rect(xr, -14, 5, top + 14, 'iron', 1.1); R.rect(xl - 9, top, xr - xl + 18, 6, 'iron', 1.2); R.hatchRect(xl - 9, top, xr - xl + 18, 6, 2); R.rect(xl - 9, top, xr - xl + 18, 6, null, 1.2);
      R.rect(xl - 9, -18, xr - xl + 18, 4, 'iron', 1.1); R.ground(-40, -18, 52, -18); R.rect(xr, Cp[1] - 3.5, Cp[0] - xr + 3, 7, 'iron', 1); });
    const sec = m.kin(0, 0, 0, 2); sec.label = 'toothed sector';
    const teeth = arcTeeth(zs, rs, mm, deg(28), deg(114)), rin = rs - 1.25 * mm - 4;
    m.draw(sec, R => { const g = R.g; R.poly([[e * Math.cos(a0) + 2, -4.4]].concat(teeth, [[-5.4, 3], [-3, -5]]), 'brass', 1.1);
      g.beginPath(); g.moveTo(5 * Math.cos(deg(72)) + 4, 5 * Math.sin(deg(72)) + 1); g.arc(0, 0, rin, deg(36), deg(104)); g.closePath(); R.fillStroke('paper', 1);
      R.circle(0, 0, 6, 'brass', 1.1); R.circle(0, 0, 3, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(3, 20), 0.8); R.circle(e * Math.cos(a0), e * Math.sin(a0), 3.2, 'brass', 1); });
    m.script(sec, t => ({ x: 0, y: 0, a: psi(t) }));
    const pn = m.gear({ x: Cp[0], y: Cp[1], z: zp, m: mm, fill: 'steel', kin: true, layer: 3 }); pn.label = 'pinion';
    m.draw(pn, R => { R.rect(0, -1.3, h, 2.6, 'iron', 1); R.circle(h, 0, 1.6, 'wood', 1); });
    m.script(pn, t => ({ x: Cp[0], y: Cp[1], a: thp(t) }));
    m.addPin(sec, m.ground, 0, 0); m.addPin(pn, m.ground, Cp[0], Cp[1]);
    const platen = m.kin(0, 0, 0, 4); platen.label = 'platen';
    m.draw(platen, R => { R.rect(xl, 0, xr - xl, 5, 'wood', 1.2); R.rect(-3, -3, 6, 3, 'iron', 1); });
    m.script(platen, t => ({ x: 0, y: Y(t), a: 0 }));
    const rod = m.kin(0, 0, 0, 5); rod.label = 'rod';
    m.draw(rod, R => R.link(Lr, 2.8, 'steel', [0, Lr], null, []));
    m.script(rod, t => { const q = pin(t); return { x: q[0], y: q[1], a: Math.atan2(Y(t) - q[1], -q[0]) }; });
    m.drawOver(R => { R.text(Math.cos(m.phase()) > 0 ? 'crank turned: the platen rises toward the head' : 'crank turned back: the platen falls', 2, -24, { size: 10.5 }); R.text('(the press works upward)', 2, -30, { size: 9.5 }); });
    m.rel('pinion and sector turn opposite ways, as zs : zp', sec, pn, -zs / zp, 0.01, mm2 => Math.cos(mm2.phase()) > 0.05); // one way of the crank: both ways sum to nothing
    m.touch('the rod keeps its length between sector pin and platen', mm2 => { const a = wp(sec, e * Math.cos(a0), e * Math.sin(a0)), b = wp(platen); return Math.hypot(b[0] - a[0], b[1] - a[1]) - Lr; }, 0.01);
    m.measure('Platen travel', () => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 90; i++) { const y = Y(i / 90 * TAU); lo = Math.min(lo, y); hi = Math.max(hi, y); } return (hi - lo).toFixed(1) + ' mm'; });
    m.setView(-44, -34, Math.max(54, Cp[0] + Math.max(rp, h) + 6), Math.max(76, Cp[1] + h + 6));
    m.analysis = {
      input: { label: 'Hand-crank (pinion)', unit: '°', fn: () => pn.body.getAngle() * 180 / PI, effort: { force: 200, radius: h, label: 'Hand on the crank' } },
      outputs: [{ label: 'Platen', unit: 'mm', fn: () => platen.body.getPosition().y }, { label: 'Sector', unit: '°', fn: () => sec.body.getAngle() * 180 / PI, force: false /* no force block: the sector carries the drive to the rod; the load is on the platen */ }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Sector turns per turn of the pinion (zp ÷ zs)', unit: '', reduce: 'value', fn: () => zp / zs, digits: 3 }],
      notes: ['The platen’s travel per degree of the crank falls toward the top of the stroke, as the sector’s pin comes in line with the rod: that is where the press gives its greatest force.']
    };
  };
  S[133] = sectorPress();
  S[133].params = [
    { key: 'zs', label: 'Teeth the sector would have as a whole wheel', min: 24, max: 60, step: 1, value: 42, unit: '' },
    { key: 'zp', label: 'Teeth on the pinion', min: 7, max: 20, step: 1, value: 10, unit: '' },
    { key: 'mm', label: 'Module (pitch diameter ÷ teeth)', min: 1, max: 2, step: 0.05, value: 1.5, unit: 'mm' },
    { key: 'e', label: 'Sector pin to the sector’s shaft', min: 4, max: 16, step: 0.5, value: 10.5, unit: 'mm' },
    { key: 'Lr', label: 'Rod length', min: 30, max: 56, step: 0.5, value: 50, unit: 'mm' },
    { key: 'h', label: 'Hand-crank, shaft to handle', min: 10, max: 30, step: 0.5, value: 12, unit: 'mm' }
  ];
  S[133].feasible = p => {
    if (p.e > p.mm * p.zs / 2 - 1.25 * p.mm - 6) return 'The sector pin must lie inside the sector’s teeth: a shorter crank or a larger sector.';
    return null;
  };
})();
