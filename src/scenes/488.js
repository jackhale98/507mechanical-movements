/* No. 488: screw propeller: each blade is a piece of a screw-thread; turning in the water it works like a screw in a nut and drives the vessel along the shaft. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: a four-bladed propeller on its shaft, seen from the side, the blades widening towards their tips. Each blade is a piece of
     a helicoid of pitch p: its point at radius r and angle psi from the blade's middle line lies at x = p·psi/2pi along the shaft (left-handed), so every part of the
     blade would advance p along the shaft per turn if the water were a solid nut. The blades are drawn from that surface, projected
     (y = r cos(theta + psi), depth z = r sin(theta + psi)), each small patch shaded by whether it faces the viewer, the nearer blade
     drawn last. The shaft turns so as to throw the water aft (right) and drive the vessel ahead (left); the water, giving way, lets
     the vessel make only (1 − s)·p a turn, s the slip. The water is shown as it streams past the vessel. */
  S[488] = m => {
    const { p, n, s, bw } = m.params, R = 22, rh = 4.2, nr = 9, nps = 7;
    const th = t => -t;                                                                               // angles run with the thread; the shaft turns against it, throwing the water aft
    const halfW = r => { const u = (r - rh) / (R - rh); return bw / R * (0.55 + 0.85 * u - 0.45 * u ** 6); };                       // the blade's angular half-width: narrow at the boss, widening, its corners rounded
    const P = (k, r, ps, t) => { const a = th(t) + k * TAU / n + ps; return [p * ps / TAU, r * Math.cos(a), -r * Math.sin(a)]; };
    m.baseSpeed = 0.7;
    const shaft = m.kin(0, 0, 0, 0); shaft.label = 'propeller shaft'; m.script(shaft, t => ({ x: 0, y: 0, a: th(t) }));
    const patches = (k, t) => { const o = []; for (let i = 0; i < nr; i++) { const r0 = rh + (R - rh) * i / nr, r1 = rh + (R - rh) * (i + 1) / nr, w0 = halfW(r0), w1 = halfW(r1);
      for (let j = 0; j < nps; j++) { const f0 = -1 + 2 * j / nps, f1 = -1 + 2 * (j + 1) / nps, A = P(k, r0, f0 * w0, t), B = P(k, r1, f0 * w1, t), C = P(k, r1, f1 * w1, t), D = P(k, r0, f1 * w0, t);
        const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], nz = u[0] * v[1] - u[1] * v[0];
        o.push({ q: [A, B, C, D], z: (A[2] + C[2]) / 2, nz }); } } return o; };
    const edge = (k, t) => { const o = []; for (let i = 0; i <= 24; i++) { const r = rh + (R - rh) * i / 24; o.push(P(k, r, halfW(r), t)); } for (let i = 11; i > -12; i--) o.push(P(k, R, i / 12 * halfW(R), t)); for (let i = 24; i >= 0; i--) { const r = rh + (R - rh) * i / 24; o.push(P(k, r, -halfW(r), t)); } return o; };
    m.drawUnder(R2 => { const t = m.phase(), g = R2.g, Va = 0.9 * p * (1 - s) / TAU, Vr = 0.9 * p / TAU;
      // the water streaming past (relative to the vessel): Va ahead of the screw, faster in the race behind it
      g.save(); g.fillStyle = R2.col('water'); g.globalAlpha = 0.8;
      for (let i = 0; i < 44; i++) { const y = -R - 8 + (i * 9.7) % (2 * R + 16), race = Math.abs(y) < R * 0.95 && i % 2 === 0, x = race ? 10 + K.mod(i * 17.3 + t * Vr, 40) : -30 + K.mod(i * 17.3 + t * Va, 80); g.fillRect(x, y, 2.4, 0.4); }
      g.restore();
      // the stern and the stern-tube, the shaft
      R2.poly([[-44, -R - 10], [-34, -R - 10], [-30, -6], [-30, 6], [-34, R + 14], [-44, R + 14]], 'wood', 1.2); R2.hatchPoly([[-44, -R - 10], [-34, -R - 10], [-30, -6], [-30, 6], [-34, R + 14], [-44, R + 14]], 2.6);
      R2.rect(-30, -2.4, 8, 4.8, 'iron', 1); R2.rect(-22, -1.6, 34, 3.2, 'steel', 1);
    });
    m.drawOver(R2 => { const t = m.phase(), g = R2.g, blades = [];
      for (let k = 0; k < n; k++) { const ps = patches(k, t); blades.push({ k, ps, z: ps.reduce((a, q) => a + q.z, 0) / ps.length }); }
      blades.sort((a, b) => a.z - b.z);
      const drawBlade = b => { for (const q of b.ps) { R2.path(q.q.map(v => [v[0], v[1]])); g.fillStyle = R2.col(q.nz > 0 ? 'brass' : 'iron'); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = R2.lw(0.4); g.stroke(); }
        R2.polyline(edge(b.k, t).map(v => [v[0], v[1]]), 'ink', 1, true); };
      blades.filter(b => b.z < 0).forEach(drawBlade);
      // the boss
      R2.poly([[-7, -rh - 0.6], [6, -rh], [8, -rh + 1.4], [8, rh - 1.4], [6, rh], [-7, rh + 0.6]], 'brass', 1.2); for (let k = 0; k < 6; k++) { const a = th(t) + k * TAU / 6; if (Math.sin(a) < 0) R2.line(-7, rh * Math.cos(a), 6, rh * Math.cos(a), 0.5); }
      blades.filter(b => b.z >= 0).forEach(drawBlade);
      R2.rect(8, -1.6, 4, 3.2, 'steel', 1); R2.poly([[12, -2.2], [15, -1], [15, 1], [12, 2.2]], 'iron', 1);
      const adv = -th(t) * p * (1 - s) / TAU;
      R2.text('vessel ← ' + adv.toFixed(0) + ' mm made good; ' + (-th(t) * p / TAU).toFixed(0) + ' mm in a solid nut', 0, -R - 13, { size: 8.5 });
      R2.line(30, R + 8, 42, R + 8, 1.3, 'accent'); R2.poly([[44, R + 8], [41.5, R + 9.2], [41.5, R + 6.8]], 'accent', 0.2); R2.text('water thrown aft', 36, R + 11, { size: 8.5 }); });
    // ---- what must hold
    const advance = t => -th(t) * p * (1 - s) / TAU;
    m.rel('the vessel makes (1 − slip) × pitch per turn of the screw', mm => -th(mm.phase()), mm => advance(mm.phase()), p * (1 - s) / TAU, 1e-9);
    m.touch('every point of a blade lies on the helicoid: x = p × (its angle from the blade’s middle line) / 2π', mm => { const t = mm.phase(); let e = 0;
      for (let k = 0; k < n; k++) for (const r of [rh, (rh + R) / 2, R * 0.95]) { const ps = halfW(r) * 0.7, q = P(k, r, ps, t), ang = Math.atan2(-q[2], q[1]) - th(t) - k * TAU / n; e = Math.max(e, Math.abs(q[0] - p * K.wrap(ang) / TAU)); } return e; }, 1e-9);
    m.measure('Pitch ÷ diameter', () => (p / (2 * R)).toFixed(2));
    m.setView(-44, -R - 18, 50, R + 16);
    m.analysis = {
      force: false, // no force block: a propeller slips through the water, so its thrust is not the torque × 2π ÷ pitch of a screw in a nut
      input: { label: 'Shaft', unit: '°', fn: mm => -th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Vessel’s advance', unit: 'mm', fn: mm => advance(mm.phase()) }],
      keys: ['ratio'],
      extra: [{ label: 'Blade angle to the shaft’s plane at the tip', unit: '°', reduce: 'value', fn: () => Math.atan(p / (TAU * R)) * 180 / PI }, { label: 'at the root', unit: '°', reduce: 'value', fn: () => Math.atan(p / (TAU * rh)) * 180 / PI }],
      notes: ['Every radius of the blade advances the same pitch per turn, so the blade is steep near the boss and flat at the tip: that is the twist seen in the blades.', 'Slip is what lets the screw give the water its backward push; at no slip there would be no thrust.']
    };
  };
  S[488].params = [
    { key: 'p', label: 'Pitch (advance per turn in a solid nut)', min: 20, max: 70, step: 1, value: 44, unit: 'mm' },
    { key: 'n', label: 'Blades', min: 2, max: 4, step: 1, value: 4, unit: '' },
    { key: 's', label: 'Slip', min: 0.05, max: 0.5, step: 0.05, value: 0.2, unit: '' },
    { key: 'bw', label: 'Blade width', min: 5, max: 14, step: 0.5, value: 11, unit: 'mm' }
  ];
})();
