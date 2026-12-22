/* No. 224: expanding pulley: turning the pinion d turns the wheel c, whose curved slots thrust the studs on the pulley's arms outward or draw them inward. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;

  /* Brown's figure: six arms, each carrying a segment of the pulley's rim, slide in radial guides (a, b) on the pulley's spider; in the
     middle a spur wheel c, free on the shaft, has six curved slots, and a stud on the inner end of each arm works in one of them; a pinion d,
     on a spindle in the spider, gears with c. Turning d turns c, the slots (spirals: r = r0 + k u) push the studs out or draw them in, and the
     pulley's diameter grows or shrinks. Shown here as the setting is changed: d is turned to and fro, the spider standing still. */
  const expanding = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), mo = q.module ?? 1.2, zc = q.zc ?? 30, zd = q.zd ?? 10, rc = mo * zc / 2, rd = mo * zd / 2, angD = PI / 2, Dc = [(rc + rd) * Math.cos(angD), (rc + rd) * Math.sin(angD)];
    const nA = 6, r0 = q.r0 ?? 5.6, r1 = q.r1 ?? 13.2, span = (q.span ?? 54.4) * PI / 180, k = (r1 - r0) / span, Larm = q.arm ?? 23, seg = o.seg ?? 0.36;
    // c's angle beta: the stud on the arm at world angle g lies where the slot crosses that radius; slot i in c's frame: r = r0 + k (u - u_i)
    // with u_i = g_i - 0 at beta = 0 for the innermost stud, so r_i(beta) = r0 - k beta (the same for every arm); beta runs from 0 to -span
    const bMid = -span / 2, bAmp = span / 2 - 0.04;
    const beta = ph => bMid + bAmp * Math.sin(ph);
    const rStud = b => r0 - k * b;
    const thD = b => angD + PI - (PI - zc * (angD - b)) / zd; // mesh(): c to d
    const gA = i => i * TAU / nA;
    m.baseSpeed = o.speed ?? 0.5;
    // the spider: hub and guides (fixed)
    m.drawUnder(R => { R.circle(0, 0, 3.4, 'iron', 1.1);
      for (let i = 0; i < nA; i++) { const g = R.g; g.save(); g.rotate(gA(i)); R.rect(rc + 1.2, -3.3, Larm + r1 - rc + 2, 1.3, 'iron', 1); R.rect(rc + 1.2, 2.0, Larm + r1 - rc + 2, 1.3, 'iron', 1); g.restore(); } });
    // wheel c with its slots
    const slotPts = (w) => { const L = [], Rr = []; for (let j = 0; j <= 24; j++) { const u = span * j / 24, r = r0 + k * u; L.push([(r - w) * Math.cos(u), (r - w) * Math.sin(u)]); Rr.push([(r + w) * Math.cos(u), (r + w) * Math.sin(u)]); }
      const cap = (c, a0, a1) => { const o2 = []; for (let j = 0; j <= 8; j++) { const a = a0 + (a1 - a0) * j / 8; o2.push([c[0] + w * Math.cos(a), c[1] + w * Math.sin(a)]); } return o2; };
      const e1 = Rr[24], e0 = L[0]; return L.concat(cap([r1 * Math.cos(span), r1 * Math.sin(span)], span + PI, span), Rr.reverse(), cap([r0, 0], 0, -PI)); };
    const sp = slotPts(1.15), oc = window.MechKit.gearOutline(zc, rc, mo, false);
    const wc = m.kin(0, 0, 0, 1); wc.label = 'wheel c';
    m.draw(wc, R => { R.poly(oc, 'brass', 1.1); const g = R.g; for (let i = 0; i < nA; i++) { g.save(); g.rotate(gA(i)); R.poly(sp, 'paper', 1); g.restore(); } R.circle(0, 0, 3.4, 'brass', 1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.script(wc, ph => ({ x: 0, y: 0, a: beta(ph) }));
    // the arms (kinematic, sliding along their guides) with their rim segments
    const arms = [];
    for (let i = 0; i < nA; i++) { const a = m.kin(0, 0, gA(i), 2); a.label = 'arm ' + (i + 1); arms.push(a);
      m.draw(a, R => { R.rect(0, -1.6, Larm, 3.2, 'steel', 1.1); R.circle(0, 0, 1.15, 'steel', 1); R.circle(0, 0, 0.45, 'ink', 0.4); });
      m.script(a, ph => { const r = rStud(beta(ph)); return { x: r * Math.cos(gA(i)), y: r * Math.sin(gA(i)), a: gA(i) }; }); }
    m.drawOver(R => { const r = rStud(beta(m.phase())) + Larm, g = R.g;
      for (let i = 0; i < nA; i++) { const a0 = gA(i) - seg, a1 = gA(i) + seg; g.beginPath(); g.arc(0, 0, r + 2.6, a0, a1); g.arc(0, 0, r, a1, a0, true); g.closePath(); R.fillStroke('iron', 1.2); } });
    const pd = m.kin(Dc[0], Dc[1], thD(beta(0)), 3); pd.label = 'pinion d';
    const od = window.MechKit.gearOutline(zd, rd, mo, false);
    m.draw(pd, R => R.gearBody(od, rd, mo, 'steel', 'solid', 0.9));
    m.script(pd, ph => ({ x: Dc[0], y: Dc[1], a: thD(beta(ph)) }));
    m.addPin(pd, m.ground, Dc[0], Dc[1]); m.addPin(wc, m.ground, 0, 0);
    m.drawOver(R => { R.text('c', 0, -rc * 0.72, { size: 11 }); R.text('d', Dc[0] + rd + 3, Dc[1] + 2, { size: 11 }); });
    // checks
    m.rel('c turns ' + (zd / zc).toFixed(3) + '× the pinion d, the other way', pd, wc, -zd / zc, 0.005, mm => Math.cos(mm.phase()) > 0.05); // on the opening stroke
    m.touch('every stud lies in its slot (on the slot\'s middle line)', mm => { const b = beta(mm.phase()); let worst = 0;
      for (let i = 0; i < nA; i++) { const p = arms[i].body.getPosition(), r = Math.hypot(p.x, p.y), u = Math.atan2(p.y, p.x) - gA(i) - b; worst = Math.max(worst, Math.abs(r - (r0 + k * K.wrap(u)))); } return worst; }, 1e-6);
    m.touch('studs stay within the slots\' length', mm => { const r = rStud(beta(mm.phase())); return Math.max(0, r0 - r, r - r1); }, 1e-9);
    const dia = ph => 2 * (rStud(beta(ph)) + Larm + 2.6);
    m.touch('turning d anticlockwise turns c clockwise and opens the pulley', mm => { const ph = mm.phase(), h = 1e-4, dd = thD(beta(ph + h)) - thD(beta(ph - h)), dD = dia(ph + h) - dia(ph - h); return Math.abs(dd) < 1e-7 ? 0 : Math.max(0, -Math.sign(dd) * dD); }, 1e-12);
    m.measure('Pulley diameter', () => dia(m.phase()).toFixed(1) + ' mm (from ' + (2 * (r0 + Larm + 2.6)).toFixed(1) + ' to ' + (2 * (r1 + Larm + 2.6)).toFixed(1) + ')');
    m.analysis = {
      notes: ['The output force is the push across the diameter: with the six arms each pushing outward with f, it is 6f ÷ 2 = 3f (the diameter grows twice as fast as each arm goes out).'],
      input: { label: 'Pinion d', unit: '°', fn: () => thD(beta(m.phase())) * 180 / PI },
      outputs: [{ label: 'Pulley diameter', unit: 'mm', fn: () => dia(m.phase()) }, { force: false /* no force block: an intermediate wheel: the pulley's arms are the output */, label: 'Wheel c', unit: '°', fn: () => beta(m.phase()) * 180 / PI }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Diameter gained per turn of d', unit: 'mm', reduce: 'value', fn: () => 2 * k * TAU * zd / zc }]
    };
    const s = r1 + Larm + 6; m.setView(-s, -s, s, s);
  };
  S[224] = expanding();
  S[224].params = [
    { key: 'r0', label: 'Slots begin at radius', min: 4.5, max: 12, step: 0.1, value: 5.6, unit: 'mm' },
    { key: 'r1', label: 'Slots end at radius', min: 6, max: 14, step: 0.1, value: 13.2, unit: 'mm' },
    { key: 'span', label: 'Angle each slot turns through', min: 20, max: 120, step: 1, value: 54.4, unit: '°' },
    { key: 'arm', label: 'Arm, stud to rim', min: 12, max: 40, step: 0.5, value: 23, unit: 'mm' }
  ];
  S[224].feasible = p => { const rc = 18, inner = rc - 1.25 * 1.2 - 1.6;
    if (p.r1 <= p.r0 + 1) return 'The slots must run outward: make the end radius larger than the start.';
    if (p.r1 > inner) return `The slots would cut through the teeth of the wheel: end them within ${inner.toFixed(1)} mm.`;
    if (p.r0 < 5.2) return 'The slots would run into the boss of the wheel: start them farther out.';
    const k = (p.r1 - p.r0) / (p.span * Math.PI / 180), sep = k * Math.PI / 3; // radial distance between neighbouring slots where they overlap in angle
    if (p.span > 60 && sep < 3.2) return 'The slots overlap their neighbours: with six of them, a slot this long must rise more steeply. Shorten its angle or widen its radii.';
    if ((p.r1 - p.r0) / (p.span * Math.PI / 180) > Math.tan(65 * Math.PI / 180) * p.r0) return 'The slots are too steep: they would wedge the studs instead of pushing them along the arms. Give them a longer angle.';
    return null; };
})();
