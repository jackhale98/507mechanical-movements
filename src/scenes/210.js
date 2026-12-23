/* No. 210: turning the shaft of a curved slotted arm moves an upright bar, whose pin runs in the slot, up and down at varying speed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: the shaft below, its arm curving up on the left and over to the right with a curved slot along it; the upright bar,
     guided above and below, passes close beside the shaft, and a pin on it runs in the slot.
     The slot is an arc of a circle (centre Cs on the arm, radius Rs), so the pin is where that circle cuts the bar's line: closed form.
     The slot reaches from near the hub round to the right; the shaft can turn only so far before the pin comes to an end of the slot,
     so it is turned at a steady speed through 100 degrees and back (eased at the ends). The bar's speed, for the same speed of the shaft,
     changes all the way; it is checked against the velocity relation (P - Cs).(dP - dCs) = 0 at two angles. */
  const slotBar = (o = {}) => m => {
    const Cs = o.Cs ?? [1.8, 16.8], Rs = o.Rs ?? 20.7, xb = o.xb ?? 6.3;
    const thLo = (o.from ?? -105) * PI / 180, thHi = (o.to ?? -5) * PI / 180, a = 0.12;
    m.baseSpeed = o.speed ?? 0.5;
    const ease = u => u < a ? u * u / (2 * a) / (1 - a) : u > 1 - a ? 1 - (1 - u) * (1 - u) / (2 * a) / (1 - a) : (u - a / 2) / (1 - a);
    const th = ph => { const f = mod(ph, 2), u = f < 1 ? f : 2 - f; return thHi + (thLo - thHi) * ease(u); }; // down first (clockwise), then back
    const steady = ph => { const f = mod(ph, 2), u = f < 1 ? f : 2 - f; return u > a + 0.01 && u < 1 - a - 0.01; };
    const rot = (q, t) => [q[0] * Math.cos(t) - q[1] * Math.sin(t), q[0] * Math.sin(t) + q[1] * Math.cos(t)];
    const pose = ph => { const t = th(ph), C = rot(Cs, t), dx = xb - C[0], y = C[1] + Math.sqrt(Rs * Rs - dx * dx); return { t, C, P: [xb, y], u: Math.atan2(y - C[1], dx) - t }; };
    let memo = null; const Q = ph => { if (!memo || memo.ph !== ph) memo = { ph, v: pose(ph) }; return memo.v; };
    // the slot's ends: Brown's, or further on if the pin travels further
    let s0 = 48 * PI / 180, s1 = 229 * PI / 180; for (let i = 0; i <= 90; i++) { const u = mod(pose(i / 90).u, TAU); s0 = Math.min(s0, u - 0.06); s1 = Math.max(s1, u + 0.06); }
    // the arm: a band along the slot, from the hub round to the right, and the hub
    const band = (r0, r1, a0, a1, n = 50) => { const o2 = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; o2.push([Cs[0] + r1 * Math.cos(t), Cs[1] + r1 * Math.sin(t)]); }
      for (let i = n; i >= 0; i--) { const t = a0 + (a1 - a0) * i / n; o2.push([Cs[0] + r0 * Math.cos(t), Cs[1] + r0 * Math.sin(t)]); } return o2; };
    const hook = K.hookArm(Cs, Rs, 4.4, s0, s1 + 0.14, 9.5), slot = band(Rs - 1.3, Rs + 1.3, s0, s1);
    const arm = m.kin(0, 0, 0, 2); arm.label = 'curved slotted arm';
    m.draw(arm, R => { const g = R.g; K.hookArmDraw(R, hook, 'iron');
      R.path(slot); g.fillStyle = R.colors.paper; g.fill(); R.poly(slot, null, 1);
      for (const s of [s0, s1]) { g.beginPath(); g.arc(Cs[0] + Rs * Math.cos(s), Cs[1] + Rs * Math.sin(s), 1.3, 0, TAU); g.fillStyle = R.colors.paper; g.fill(); }
      R.circle(0, 0, 4.4, 'iron', 1.1); R.circle(0, 0, 2.8, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 2.8, 0, TAU, 20), 0.8); });
    m.script(arm, ph => ({ x: 0, y: 0, a: Q(ph).t }));
    m.addPin(arm, m.ground, 0, 0);
    // the upright bar (behind the arm), with its pin in the slot (in front)
    const bar = m.kin(xb, 0, 0, 1); bar.label = 'upright bar';
    m.draw(bar, R => R.rect(-1.5, -70, 3, 103, 'steel', 1.1));
    m.script(bar, ph => ({ x: xb, y: Q(ph).P[1], a: 0 }));
    m.drawOver(R => { const q = Q(m.phase()); R.circle(q.P[0], q.P[1], 1.15, 'brass', 1); R.circle(q.P[0], q.P[1], 0.4, 'ink', 0.4); });
    m.drawUnder(R => { for (const y of [44, -30]) { R.rect(xb - 3.4, y - 2, 6.8, 4, 'iron', 1.1); R.rect(xb - 1.6, y - 2, 3.2, 4, 'paper', 0.6); } });

    // checks
    m.touch('the pin stays on the slot\'s centre line, between its ends', mm => { const q = Q(mm.phase()); let u = mod(q.u, TAU); return Math.abs(Math.hypot(q.P[0] - q.C[0], q.P[1] - q.C[1]) - Rs) + Math.max(0, s0 + 0.03 - u, u - s1 + 0.03); }, 1e-6);
    const rate = t => { const C = rot(Cs, t), dx = xb - C[0], y = C[1] + Math.sqrt(Rs * Rs - dx * dx), d = [xb - C[0], y - C[1]], zc = [-C[1], C[0]]; return (d[0] * zc[0] + d[1] * zc[1]) / d[1]; };
    for (const dg of [-90, -30]) { const t = dg * PI / 180, k = rate(t);
      // (the sign of the stroke is folded out, so the to and the fro do not cancel in the sums)
      const sg = mm => mod(mm.phase(), 2) < 1 ? -1 : 1;
      m.rel('with the arm at ' + dg + '°: the bar moves ' + k.toFixed(2) + ' per radian of the shaft (' + (k > 0 ? 'up as it turns anticlockwise' : 'down as it turns anticlockwise') + ')', mm => sg(mm) * arm.body.getAngle(), mm => sg(mm) * bar.body.getPosition().y, k, 0.03, mm => steady(mm.phase()) && Math.abs(th(mm.phase()) - t) < 0.03); }
    let r0 = Infinity, r1 = 0; for (let i = 0; i <= 200; i++) { const r = Math.abs(rate(thLo + (thHi - thLo) * i / 200)); r0 = Math.min(r0, r); r1 = Math.max(r1, r); } // the fastest is in mid-swing
    m.measure('Bar speed per radian of the shaft', () => Math.abs(rate(th(m.phase()))).toFixed(1) + ' mm (from ' + r0.toFixed(1) + ' to ' + r1.toFixed(1) + ' through the swing)');
    m.setView(-30, -34, 44, 48);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Shaft', unit: '°', fn: mm => th(mm.phase()) * deg },
      outputs: [{ label: 'Bar', unit: 'mm', fn: mm => Q(mm.phase()).P[1] }],
      keys: ['travel', 'ratio'],
      cycle: 2, notes: ['The shaft is turned through its range and back at a steady speed, eased at the ends.']
    };
  };
  S[210] = m => slotBar(m.params)(m);
  S[210].params = [
    { key: 'Rs', label: 'Radius of the slot', min: 18, max: 24, step: 0.1, value: 20.7, unit: 'mm' },
    { key: 'xb', label: 'Bar\'s line beside the shaft', min: 3, max: 9, step: 0.1, value: 6.3, unit: 'mm' }
  ];
})();
