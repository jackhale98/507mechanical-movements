/* No. 203: a curved slotted arm swung evenly to and fro gives a variable swing to a straight arm whose pin runs in its slot. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;

  /* Brown's figure: the hooked arm, pivoted at its lower end, has a curved slot running up from near its pivot and over to the right;
     the straight arm, pivoted at the right, carries near its end (dashed, behind the hooked arm) a pin in that slot.
     The slot is an arc of a circle (centre Cs on the hooked arm, radius Rs), so the pin always lies Rs from Cs: the pair works exactly
     as a four-bar linkage Oa-Cs-pin-Ob, and the straight arm's angle follows in closed form (two circles' intersection).
     The hooked arm swings harmonically ("a regular vibrating movement"); the straight arm's swing is not harmonic: the ratio of their
     speeds changes as the pin travels along the slot. That ratio is checked against the four-bar velocity relation at two points. */
  const curvedSlot = (o = {}) => m => {
    const Oa = [0, 0], Lb = o.Lb ?? 37, Cs = o.Cs ?? [11, 3], Rs = o.Rs ?? 19.4, u0 = 1.86, Ob = [Cs[0] + Rs * Math.cos(u0) + Lb, Cs[1] + Rs * Math.sin(u0)];
    const th0 = o.th0 ?? 0, amp = (o.ampDeg ?? 18.3) * PI / 180, w = o.w ?? 1;
    m.baseSpeed = w;
    const rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
    const thA = ph => th0 + amp * Math.sin(ph);
    const pose = ph => { const a = thA(ph), c = rot(Cs, a), C = [Oa[0] + c[0], Oa[1] + c[1]], P = K.cc(C, Rs, Ob, Lb, 1);
      return { a, C, P, b: Math.atan2(P[1] - Ob[1], P[0] - Ob[0]), u: Math.atan2(P[1] - C[1], P[0] - C[0]) - a }; };
    let memo = null; const Q = ph => { if (!memo || memo.ph !== ph) memo = { ph, v: pose(ph) }; return memo.v; };
    // the slot's ends, as angles round Cs in the arm's frame: Brown's, or further on if the pin travels further
    let s0 = 1.32, s1 = 3.3; while (s1 > 2 && Math.hypot(Cs[0] + Rs * Math.cos(s1), Cs[1] + Rs * Math.sin(s1)) < 5.6) s1 -= 0.02; // (clear of the boss)
    for (let i = 0; i < 180; i++) { const u = PI + K.wrap(pose(i / 180 * TAU).u - PI); s0 = Math.min(s0, u - 0.06); s1 = Math.max(s1, u + 0.06); }
    // hooked arm outline (its own frame): the slotted hook from the hub up and over, a boss round the pivot
    const band = (r0, r1, a0, a1, n = 40) => { const o2 = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; o2.push([Cs[0] + r1 * Math.cos(t), Cs[1] + r1 * Math.sin(t)]); }
      for (let i = n; i >= 0; i--) { const t = a0 + (a1 - a0) * i / n; o2.push([Cs[0] + r0 * Math.cos(t), Cs[1] + r0 * Math.sin(t)]); } return o2; };
    const hook = K.hookArm(Cs, Rs, 4.2, s0, s1 + 0.1, 9), slot = band(Rs - 1.25, Rs + 1.25, s0, s1);
    const armA = m.kin(0, 0, 0, 2); armA.label = 'curved slotted arm';
    m.draw(armA, R => { const g = R.g; K.hookArmDraw(R, hook, 'iron');
      g.save(); R.path(slot); g.fillStyle = R.colors.paper; g.fill(); g.restore(); R.poly(slot, null, 1);
      g.beginPath(); g.arc(Cs[0] + Rs * Math.cos(s0), Cs[1] + Rs * Math.sin(s0), 1.25, 0, TAU); g.fillStyle = R.colors.paper; g.fill();
      g.beginPath(); g.arc(Cs[0] + Rs * Math.cos(s1), Cs[1] + Rs * Math.sin(s1), 1.25, 0, TAU); g.fill();
      R.circle(0, 0, 3.6, 'iron', 1.1); R.circle(0, 0, 2.2, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 2.2, 0, TAU, 20), 0.8); });
    m.script(armA, ph => ({ x: 0, y: 0, a: Q(ph).a }));
    // straight arm (pivot boss at Ob, its end with the pin passing behind the hooked arm)
    const armB = m.kin(Ob[0], Ob[1], 0, 1); armB.label = 'straight arm';
    m.draw(armB, R => { const g = R.g; g.beginPath(); g.moveTo(0, -4.2); g.lineTo(Lb, -2.4); g.arc(Lb, 0, 2.4, -PI / 2, PI / 2); g.lineTo(0, 4.2); g.closePath(); R.fillStroke('steel', 1.2);
      R.circle(0, 0, 4.8, 'steel', 1.2); R.circle(0, 0, 2.6, 'iron', 1); R.hatchPoly(K.arcPts(0, 0, 2.6, 0, TAU, 20), 0.8); });
    m.script(armB, ph => ({ x: Ob[0], y: Ob[1], a: Q(ph).b }));
    m.drawOver(R => { const q = Q(m.phase()); R.circle(q.P[0], q.P[1], 1.05, 'brass', 1); R.circle(q.P[0], q.P[1], 0.35, 'ink', 0.4);
      const bp = armB.body.getAngle(), g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); // the straight arm's end, hidden behind the hooked arm
      g.translate(Ob[0], Ob[1]); g.rotate(bp); const w = 2.4 + 1.8 * 7 / Lb; R.polyline([[Lb - 7, -w]].concat(K.arcPts(Lb, 0, 2.4, -PI / 2, PI / 2, 12), [[Lb - 7, w]]), 'ink', 0.7); g.restore(); });
    m.addPin(armA, m.ground, 0, 0); m.addPin(armB, m.ground, Ob[0], Ob[1]);

    // checks
    m.touch('the pin stays on the slot\'s centre line, between its ends', mm => { const q = Q(mm.phase()), u = PI + K.wrap(q.u - PI);
      return Math.abs(Math.hypot(q.P[0] - q.C[0], q.P[1] - q.C[1]) - Rs) + Math.max(0, s0 + 0.03 - u, u - s1 + 0.03); }, 1e-6);
    m.touch('the pin stays at the straight arm\'s length from its pivot', mm => { const q = Q(mm.phase()); return Math.hypot(q.P[0] - Ob[0], q.P[1] - Ob[1]) - Lb; }, 1e-6);
    // the speed ratio from the velocity relation (P - Cs).(dP - dCs) = 0, at two points of the swing
    const ratio = ph => { const q = pose(ph), d = [q.P[0] - q.C[0], q.P[1] - q.C[1]], zc = [-(q.C[1] - Oa[1]), q.C[0] - Oa[0]], zp = [-(q.P[1] - Ob[1]), q.P[0] - Ob[0]]; return (d[0] * zc[0] + d[1] * zc[1]) / (d[0] * zp[0] + d[1] * zp[1]); };
    for (const [nm, ph] of [['at one end of the swing', -PI / 2 + 0.5], ['at the other end', PI / 2 + 0.5]]) { const k = ratio(ph);
      m.rel(nm + ': the straight arm turns ' + k.toFixed(3) + ' times the slotted arm (four-bar velocity relation)', armA, armB, k, 0.01, mm => { const d = K.wrap(mm.phase() - ph); return Math.abs(d) < 0.05; }); }
    const kn = ratio(0), kp = ratio(PI / 2 + 0.5), kq = ratio(-PI / 2 + 0.5);
    m.measure('Speed ratio, straight : slotted', () => 'from ' + Math.min(kn, kp, kq).toFixed(2) + ' to ' + Math.max(kn, kp, kq).toFixed(2) + ' through the swing');
    m.setView(-28, -10, Math.max(50, Ob[0] + 8), Math.max(34, Ob[1] + 10));
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Slotted arm', unit: '°', fn: mm => Q(mm.phase()).a * deg },
      outputs: [{ label: 'Straight arm', unit: '°', fn: mm => Q(mm.phase()).b * deg }],
      keys: ['travel', 'ratio', 'accel'],
      extra: [{ label: 'Pin’s travel along the slot', unit: 'mm', reduce: 'range', fn: mm => Rs * (PI + K.wrap(Q(mm.phase()).u - PI)) }]
    };
  };
  S[203] = m => curvedSlot(m.params)(m);
  S[203].params = [
    { key: 'Rs', label: 'Radius of the slot', min: 12, max: 26, step: 0.2, value: 19.4, unit: 'mm' },
    { key: 'Lb', label: 'Straight arm', min: 20, max: 60, step: 0.5, value: 37, unit: 'mm' },
    { key: 'ampDeg', label: 'Swing of the slotted arm, each way', min: 4, max: 30, step: 0.5, value: 18.3, unit: '°' }
  ];
})();
