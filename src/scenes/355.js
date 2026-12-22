/* No. 355: the gyroscope: with its disk spinning, the ring hung by its pintle F on the pillar G does not fall but goes round the pillar. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure, a view from a little above: the pillar G; the pintle F, bent from one side of the ring A, rests in a cup on
     its top; the spindle of the disk C runs across a diameter of the ring, so the disk's axis is level and points at the pillar.
     Spinning, it does not drop but goes round the pillar (steady precession): the weight's moment m g d about the pintle turns
     the spin's moment of momentum I w sideways at the rate Omega = m g d / (I w), the disk's axis staying level. Drawn as a 3D
     view (orthographic, the eye 20° above level), parts sorted by depth. The animation is slowed: the real precession rate
     for these dimensions is shown as a readout; spin and precession keep their true ratio. */
  S[355] = m => {
    const { Rc, d, k } = m.params, RA = Rc + 5, f = d - RA, e = 20 * PI / 180, yaw = -0.35, g = 9810;
    const Om = Math.sqrt(2 * g * d / (k * Rc * Rc));                 // rad/s for a thin disk, I = m Rc²/2: Omega² = 2 g d / (k Rc²)
    m.baseSpeed = 0.35;
    const psi = t => -t, spin = t => k * t;                           // precession (anticlockwise seen from above) and spin
    const pr = (P) => { const x1 = P[0] * Math.cos(yaw) + P[2] * Math.sin(yaw), z1 = -P[0] * Math.sin(yaw) + P[2] * Math.cos(yaw); return [x1, P[1] * Math.cos(e) - z1 * Math.sin(e), z1 * Math.cos(e) + P[1] * Math.sin(e)]; };
    const add = (a, b, s = 1) => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]];
    const geo = t => { const p = psi(t), a = [Math.cos(p), 0, Math.sin(p)], v = [-Math.sin(p), 0, Math.cos(p)], u = [0, 1, 0], c = [d * a[0], 0, d * a[2]];
      return { p, a, v, u, c }; };
    const ring3 = (q, R0, n, b1, b2) => { const o = []; for (let i = 0; i <= n; i++) { const s = i / n * TAU; o.push(add(q.c, add([b1[0] * Math.cos(s) * R0, b1[1] * Math.cos(s) * R0, b1[2] * Math.cos(s) * R0], [b2[0] * Math.sin(s) * R0, b2[1] * Math.sin(s) * R0, b2[2] * Math.sin(s) * R0]))); } return o; };
    m.drawUnder(R => { R.poly([[-12, -60], [12, -60], [8, -54], [3, -50], [-3, -50], [-8, -54]], 'iron', 1.2); R.ground(-30, -60, 30, -60); });
    m.drawOver(R => { const t = m.phase(), q = geo(t), items = [];
      // ring A (level, through the spindle's bearings), split into near and far halves; the disk C; the spindle; the pillar
      const ringA = ring3(q, RA, 48, q.a, q.v).map(pr), ringA2 = ring3(q, RA - 1.6, 48, q.a, q.v).map(pr);
      const disk = ring3(q, Rc, 48, q.u, q.v), dThick = 1.6, dF = disk.map(P => pr(add(P, q.a, dThick))), dB = disk.map(P => pr(add(P, q.a, -dThick)));
      const cz = pr(q.c)[2];
      const drawRingPart = (near) => { for (let i = 0; i < 48; i++) { const zc = (ringA[i][2] + ringA[i + 1][2]) / 2; if ((zc > cz) !== near) continue; R.poly([ringA[i], ringA[i + 1], ringA2[i + 1], ringA2[i]], 'iron', 0.8); } };
      const drawDisk = () => { const sgn = pr(q.a)[2] > 0 ? 1 : -1, far = sgn > 0 ? dB : dF, nearF = sgn > 0 ? dF : dB;
        R.poly(far.map(P => [P[0], P[1]]), 'brass', 1); for (let i = 0; i < 48; i += 2) R.line(far[i][0], far[i][1], nearF[i][0], nearF[i][1], 0.5);
        R.poly(nearF.map(P => [P[0], P[1]]), 'brass', 1.1); const hub = ring3(q, Rc * 0.18, 20, q.u, q.v).map(P => pr(add(P, q.a, dThick * sgn))); R.poly(hub.map(P => [P[0], P[1]]), 'brass', 0.9);
        for (let j = 0; j < 4; j++) { const s = spin(t) + j * PI / 2, P0 = pr(add(q.c, q.a, dThick * sgn)), P1 = pr(add(add(q.c, q.a, dThick * sgn), add([0, Rc * 0.85 * Math.cos(s), 0], q.v, Rc * 0.85 * Math.sin(s)))); R.line(P0[0], P0[1], P1[0], P1[1], 0.6); } };
      const sp0 = pr(add(q.c, q.a, -RA)), sp1 = pr(add(q.c, q.a, RA + 3)), knob = pr(add(q.c, q.a, RA + 4.5));
      const drawSpindle = () => { R.line(sp0[0], sp0[1], sp1[0], sp1[1], 2.2); R.line(sp0[0], sp0[1], sp1[0], sp1[1], 1.2, 'steel'); R.circle(knob[0], knob[1], 1.4, 'steel', 0.9); };
      const top = pr([0, 0, 0]), F0 = pr(add(q.c, q.a, -RA)), Fh = pr([0, 3, 0]);
      const drawPillar = () => { R.rect(top[0] - 2.2, -50, 4.4, top[1] + 50 - 1, 'iron', 1.1); R.rect(top[0] - 3, top[1] - 2, 6, 2.4, 'iron', 1); };
      const drawPintle = () => { R.polyline([[top[0], top[1]], [Fh[0], Fh[1]], [(Fh[0] + F0[0]) / 2, Fh[1] + 1], [F0[0], F0[1]]], 'ink', 2.6); R.polyline([[top[0], top[1]], [Fh[0], Fh[1]], [(Fh[0] + F0[0]) / 2, Fh[1] + 1], [F0[0], F0[1]]], 'iron', 1.4); };
      const behind = cz < 0;
      if (!behind) { drawPillar(); drawPintle(); }
      drawRingPart(false); drawSpindle(); drawDisk(); drawRingPart(true);
      if (behind) { drawPillar(); drawPintle(); }
      R.text('G', top[0] - 6, -25, { size: 11 }); R.text('F', top[0] - 4, top[1] + 7, { size: 11 }); const lc = pr(add(q.c, q.u, Rc + 4)); R.text('C', lc[0], lc[1], { size: 11 });
      const la = pr(add(q.c, q.v, RA + 3)); R.text('A', la[0], la[1], { size: 11 });
      R.arrowArc(0, 32, 10, 1.2 * PI, 1.8 * PI); });
    // ---- what must hold (3D)
    const t = () => m.phase();
    m.touch('the disk’s axis stays level, along the ring’s diameter and pointing at the pillar', () => { const q = geo(t()); return Math.abs(q.a[1]) + Math.abs(Math.hypot(q.c[0], q.c[2]) - d); }, 1e-12);
    m.touch('the disk stands square to its axis, in the ring', () => { const q = geo(t()); return Math.abs(q.u[0] * q.a[0] + q.u[1] * q.a[1] + q.u[2] * q.a[2]) + Math.abs(q.v[0] * q.a[0] + q.v[2] * q.a[2]); }, 1e-12);
    m.rel('spin and precession keep their ratio (spin ÷ precession = I w² ÷ m g d)', () => spin(t()), () => -psi(t()), 1 / k, 1e-9);
    m.touch('the weight’s moment is exactly what turns the spin’s momentum: m g d = I w Omega (per unit mass)', () => Math.abs(g * d - 0.5 * Rc * Rc * (k * Om) * Om) / (g * d), 1e-9);
    m.measure('Precession (real rate)', () => (Om / TAU).toFixed(2) + ' turns/s with the disk at ' + (k * Om / TAU).toFixed(0) + ' turns/s');
    m.setView(-d - RA - 10, -62, d + RA + 10, 44);
    m.analysis = {
      force: false, // no force block: an instrument: the ring goes round under the disk's gyroscopic action, and time is no effort
      input: { label: 'Time', unit: 's', fn: () => t() / Om },
      outputs: [{ label: 'Ring, round the pillar', unit: '°', fn: () => -psi(t()) * 180 / PI }, { label: 'Disk C, on its spindle', unit: '°', fn: () => spin(t()) * 180 / PI }],
      keys: ['ratio'], samples: 1440,
      extra: [{ label: 'Once round the pillar in', unit: 's', reduce: 'value', fn: () => TAU / Om }, { label: 'Precession', unit: 'turns/s', reduce: 'value', fn: () => Om / TAU }, { label: 'Spin of the disk', unit: 'turns/s', reduce: 'value', fn: () => k * Om / TAU }],
      notes: ['Precession Omega = m g d / (I w): the faster the spin, the slower it goes round. Here, a thin disk of radius ' + Rc + ' mm at ' + d + ' mm from the pintle spinning ' + k + ' times as fast as it goes round: Omega = ' + Om.toFixed(1) + ' rad/s. The times here are real ones; the drawing is slowed about ' + (Om / 0.35).toFixed(0) + ' times.']
    };
  };
  S[355].params = [
    { key: 'Rc', label: 'Disk C, radius', min: 10, max: 22, step: 0.5, value: 16, unit: 'mm' },
    { key: 'd', label: 'Pintle to the disk', min: 22, max: 40, step: 0.5, value: 30, unit: 'mm' },
    { key: 'k', label: 'Spin ÷ precession', min: 10, max: 60, step: 1, value: 24, unit: '' }
  ];
  S[355].feasible = p => p.d < p.Rc + 7 ? 'The disk’s ring would run into the pillar.' : null;
})();
