/* No. 123: a double rack between two half-toothed sectors, whose spur-gears both drive a centre gear: reciprocation into continuous rotation. Parametric (Tune panel): module, sector radius, spur-gear teeth. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  const meshA = (ang, th1, z1, z2) => ang + PI - (PI - z1 * (ang - th1)) / z2;
  const gearPts = (z, r, mm) => window.MechKit.gearOutline(z, r, mm, false);
  // a toothed half-disc: the gear outline clipped to the half-plane y <= 0 (local); its teeth are centred half a pitch off the cut, so it ends in two gaps
  const halfGear = (z, r, mm) => { const h = PI / z, P = gearPts(z, r, mm).map(([x, y]) => [x * Math.cos(h) - y * Math.sin(h), x * Math.sin(h) + y * Math.cos(h)]), o = [];
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], ina = A[1] <= 0, inb = B[1] <= 0;
      if (ina) o.push(A); if (ina !== inb) { const u = A[1] / (A[1] - B[1]); o.push([A[0] + u * (B[0] - A[0]), 0]); } }
    return o; };
  /* Brown's figure: the double rack upright in the middle, a half-toothed sector on each side, and on the same shafts behind them two
     spur-gears that both gear with the centre gear (hidden behind the rack). The two side shafts therefore always turn the same way, and
     each sector is toothed over half its circle: going up, the rack drives the left sector; going down, the right one; the centre gear
     turns steadily one way. The stops on the rack (dotted) meet the curved piece on the centre gear at the ends of the stroke and lead
     the next sector into gear. Parameters: sector pitch radius rs, spur-gear teeth zg, module mm. */
  const sectorRack = (o = {}) => m => {
    const P0 = m.params, mm = P0.mm ?? o.mm ?? 1.5, zs = P0.zs ?? Math.round(2 * (o.rs ?? 18) / mm), rs = mm * zs / 2, zg = P0.zg ?? o.zg ?? 16, rg = mm * zg / 2, a = rg * 2 - rs; // rack pitch lines at x = +-a
    const CL = [-(a + rs), 0], CR = [a + rs, 0], P = PI * mm, stroke = PI * rs;
    m.baseSpeed = 0.7;
    const thL = t => t, thC = t => meshA(0, thL(t), zg, zg), thR = t => meshA(0, thC(t), zg, zg); // equal gears: thR = thL
    const up = t => mod(t, TAU) < PI;
    const Y = t => { const u = mod(t, TAU); return u < PI ? rs * (u - PI / 2) : rs * (3 * PI / 2 - u); };
    // back plane: the two spur-gears and the centre gear
    const gl = m.gear({ x: CL[0], y: CL[1], z: zg, m: mm, fill: 'iron', kin: true, web: 'solid' }); gl.label = 'left spur-gear';
    const gc = m.gear({ x: 0, y: 0, z: zg, m: mm, fill: 'iron', kin: true, web: 'solid' }); gc.label = 'centre gear';
    const gr = m.gear({ x: CR[0], y: CR[1], z: zg, m: mm, fill: 'iron', kin: true, web: 'solid' }); gr.label = 'right spur-gear';
    for (const [g, c, f] of [[gl, CL, thL], [gc, [0, 0], thC], [gr, CR, thR]]) m.script(g, t => ({ x: c[0], y: c[1], a: f(t) }));
    // the curved piece on the centre gear (behind the rack: dotted)
    m.draw(gc, R => { const g = R.g; g.save(); g.setLineDash([R.lw(3), R.lw(2)]); g.beginPath(); g.arc(0, 0, 5, -0.9, 0.9); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(1.4); g.stroke(); g.restore(); });
    // the sectors, in front, toothed over local angles [-PI, 0]
    const sec = halfGear(zs, rs, mm);
    const sl = m.kin(CL[0], CL[1], 0, 3), sr = m.kin(CR[0], CR[1], 0, 3); sl.label = 'left sector'; sr.label = 'right sector';
    for (const s of [sl, sr]) m.draw(s, R => { R.poly(sec, 'brass', 1.1); for (const b of [-PI / 4, -3 * PI / 4]) { R.g.save(); R.g.rotate(b); R.rect(4.5, -0.9, rs - 7, 1.8, 'paper', 0.8); R.g.restore(); } R.circle(0, 0, 4, 'brass', 1); });
    m.script(sl, t => ({ x: CL[0], y: CL[1], a: thL(t) })); m.script(sr, t => ({ x: CR[0], y: CR[1], a: thR(t) }));
    // the double rack: teeth at local y = jP on both sides (the tooth phase that meets both sectors, worked out from the gear train)
    const half = stroke / 2 + 10;
    const side = s => { const pts = []; for (let j = Math.ceil(-(half - P) / P); j * P <= half - P; j++) { const c = j * P, hw = P * 0.25, tw = hw * 0.62, rw = hw * 1.22, ded = 1.25 * mm, ad = mm;
      pts.push([s * (a - ded), c - rw], [s * a, c - hw], [s * (a + ad), c - tw], [s * (a + ad), c + tw], [s * a, c + hw], [s * (a - ded), c + rw]); } return pts; };
    const L = side(-1), Rr = side(1).reverse();
    const rackPts = [[-(a - 1.25 * mm), -half - 6]].concat(L, [[-(a - 1.25 * mm), half + 6], [-2.2, half + 6], [-2.2, half + 18 + stroke], [2.2, half + 18 + stroke], [2.2, half + 6], [a - 1.25 * mm, half + 6]], Rr, [[a - 1.25 * mm, -half - 6], [2.2, -half - 6], [2.2, -half - 18 - stroke], [-2.2, -half - 18 - stroke], [-2.2, -half - 6]]);
    const rack = m.kin(0, 0, 0, 4); rack.label = 'double rack';
    m.draw(rack, R => { R.poly(rackPts, 'steel', 1.1); const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(2)]);
      for (const s of [-1, 1]) R.poly([[0, s * stroke / 2 - 2.2], [1.8, s * stroke / 2], [0, s * stroke / 2 + 2.2], [-1.8, s * stroke / 2]], null, 0.9); g.restore(); });
    m.script(rack, t => ({ x: 0, y: Y(t), a: 0 }));
    m.addPin(sl, m.ground, CL[0], CL[1]); m.addPin(sr, m.ground, CR[0], CR[1]);
    m.drawUnder(R => { for (const s of [-1, 1]) { const yg = s * (stroke / 2 + half + 12); R.guide(-2.6, yg + 5, -2.6, yg - 5, 1); R.guide(2.6, yg - 5, 2.6, yg + 5, 1); } });
    m.drawOver(R => { const t = m.phase(); const yT = -stroke / 2 - half - 10; R.text(up(t) ? 'rack rising:' : 'rack falling:', -a - 2 * rs - 6, yT, { size: 10, align: 'left' }); R.text(up(t) ? 'left sector' : 'right sector', -a - 2 * rs - 6, yT - 7, { size: 10, align: 'left' }); R.text('in gear', -a - 2 * rs - 6, yT - 14, { size: 10, align: 'left' }); });
    m.rel('the centre gear turns steadily one way (clockwise), as fast as the sectors', mm2 => mm2.phase(), gc, -1, 0.01);
    m.rel('both side shafts turn the same way (both gear with the centre gear)', gl, gr, 1, 0.01);
    m.rel('rising, the rack rolls on the left sector\'s pitch circle', gl, mm2 => Y(mm2.phase()), rs, 0.01, mm2 => { const u = mod(mm2.phase(), TAU); return u > 0.03 && u < PI - 0.03; });
    m.rel('falling, the rack rolls on the right sector\'s pitch circle', gr, mm2 => Y(mm2.phase()), -rs, 0.01, mm2 => { const u = mod(mm2.phase(), TAU); return u > PI + 0.03 && u < TAU - 0.03; });
    m.measure('Rack stroke', () => 'half the sector\'s pitch circumference, ' + stroke.toFixed(1) + ' mm');
    m.setView(-a - 2 * rs - 8, -stroke / 2 - half - 28, a + 2 * rs + 8, stroke / 2 + half + 20);
    m.analysis = {
      input: { label: 'Double rack', unit: 'mm', fn: mm2 => Y(mm2.phase()) },
      outputs: [{ label: 'Centre gear', unit: '°', fn: () => gc.body.getAngle() * 180 / PI }, { label: 'Left sector', unit: '°', fn: () => sl.body.getAngle() * 180 / PI, force: false /* no force block: the sector carries the rack’s drive to the centre gear; the load is on the centre gear */ }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Rack stroke (half the sector’s pitch circumference)', unit: 'mm', reduce: 'value', fn: () => stroke }],
      notes: ['At each end of the stroke one sector runs out of teeth as the other comes in; the stops on the rack and the curved piece on the centre gear carry it over that moment.']
    };
  };
  S[123] = sectorRack();
  S[123].params = [
    { key: 'mm', label: 'Module (pitch diameter ÷ teeth)', min: 1, max: 2.5, step: 0.25, value: 1.5, unit: 'mm' },
    { key: 'zs', label: 'Teeth the sectors would have as whole wheels (half are cut)', min: 12, max: 28, step: 2, value: 24, unit: '' },
    { key: 'zg', label: 'Teeth on each spur-gear (and the centre gear)', min: 14, max: 30, step: 1, value: 16, unit: '' }
  ];
  S[123].feasible = p => { const a = p.mm * p.zg - p.mm * p.zs / 2; return a - 1.25 * p.mm < 3 ? 'The spur-gears are too small for these sectors: the two racks would run into each other. More teeth on the spur-gears or smaller sectors.' : null; };
})();
