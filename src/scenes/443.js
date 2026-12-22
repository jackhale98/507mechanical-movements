/* No. 443: Archimedes' screw driven by the stream it raises water from: a float-wheel on the lower end of the oblique shaft turns it. */
(function () {
  'use strict';
  const K = window.SceneKit, { S, PI, TAU, deg, mod } = K;
  /* Brown's figure: the oblique shaft with a spiral passage through it, its lower end in the stream and carrying a wheel of floats, its upper
     end over a trough. The float-wheel stands square to the shaft, so from the side it is seen nearly edge-on: its floats sweep across the
     shaft line. Each turn carries the water lying in every turn of the spiral one pitch up the shaft; it is discharged at the top. */
  S[443] = m => {
    const { tilt, p } = m.params, th = deg(tilt), L = 90, Rr = 8, B = [-38, -32], om = 1.6, surface = -35, bed = -48.5;
    m.baseSpeed = om;
    // the screw turns positively about its own axis (pointing up the shaft): its near side moves toward -y' (down-right). The spiral is
    // left-handed as drawn ('/' on the near side), so turning this way it appears to travel up the shaft, carrying the water with it
    const hand = -1, rise = phi => -hand * phi / TAU * p;                 // how far the spiral (and the water in it) has travelled up the shaft
    const ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;        // along the shaft (up), and square to it in the page
    const Rw = 8, E = [B[0] - 7 * ux, B[1] - 7 * uy], T = [B[0] + L * ux, B[1] + L * uy], lip = [T[0] - Rr * vx, T[1] - Rr * vy], yT = lip[1] - 9;   // the float-wheel, the top end and its lower lip, the trough
    // the water in one turn: a level surface from the flight that holds it up to the wall, deep as it can lie without reaching the next flight
    const lean = p / 4 / Rr, dep = Math.min(Rr, 0.95 * p / (lean + 1 / Math.tan(th)));
    // how much of each turn of a pipe wound at radius Rr can hold water: along it the height is r cos(th) cos(f) + (p f / 2pi) sin(th); water
    // lies from its crest at f1 (sin f1 = k) to where the pipe comes up to that height again
    const k = p * Math.tan(th) / (TAU * Rr), share = (() => { if (k >= 1) return 0; const f1 = Math.asin(k), h = f => Math.cos(f) + k * f, h1 = h(f1); let lo = PI - f1, hi = TAU + f1; for (let i = 0; i < 40; i++) { const f = (lo + hi) / 2; if (h(f) < h1) lo = f; else hi = f; } return (hi - f1) / TAU; })();
    m.drawUnder(R => { const g = R.g; g.save(); g.fillStyle = R.colors.water; g.globalAlpha = 0.7; g.fillRect(-72, bed, 160, surface - bed); g.restore(); R.ground(-72, bed, 88, bed);
      // the trough under the upper end, on its posts, and the water falling into it
      for (const x of [lip[0] + 2, lip[0] + 18]) R.rect(x, bed, 1.8, yT - bed, 'wood', 0.9);
      R.poly([[lip[0] - 3, yT + 5], [lip[0] - 3, yT], [lip[0] + 23, yT], [lip[0] + 23, yT + 5], [lip[0] + 22, yT + 5], [lip[0] + 22, yT + 1], [lip[0] - 2, yT + 1], [lip[0] - 2, yT + 5]], 'wood', 1); g.fillStyle = R.colors.water; g.fillRect(lip[0] - 2, yT + 1, 24, 2.6);
      g.beginPath(); g.moveTo(lip[0] - 0.4, lip[1] + 0.2); g.quadraticCurveTo(lip[0] + 2.6, lip[1] + 1.2, lip[0] + 3, yT + 3); g.lineTo(lip[0] + 5, yT + 3); g.quadraticCurveTo(lip[0] + 4.4, lip[1] + 2.4, lip[0] - 0.4 + 2 * vx, lip[1] + 0.2 + 2 * vy); g.closePath(); g.fill(); });
    const wheel = (R, phi, back) => { // floats at angle a about the shaft: offset Rw cos(a) square to the shaft, depth Rw sin(a)
      for (let i = 0; i < 8; i++) { const a = phi + i * PI / 4, c = Math.cos(a), s = Math.sin(a); if ((s < 0) !== back) continue;
        const a1 = [E[0] + vx * Rw * c * 0.55, E[1] + vy * Rw * c * 0.55], a2 = [E[0] + vx * (Rw + 4) * c, E[1] + vy * (Rw + 4) * c];
        R.g.globalAlpha = back ? 0.5 : 1; R.line(a1[0], a1[1], a2[0], a2[1], 3.2); R.line(a2[0] - ux * 2, a2[1] - uy * 2, a2[0] + ux * 2, a2[1] + uy * 2, 2.2); R.g.globalAlpha = 1; } };
    m.drawOver(R => {
      const g = R.g, phi = m.phase(), x0 = -2 * p + mod(rise(phi), p);
      wheel(R, phi, true);
      g.save(); g.translate(B[0], B[1]); g.rotate(th);
      R.rect(0, -Rr, L, Rr * 2, 'paper', 1.2);
      g.save(); g.beginPath(); g.rect(0, -Rr, L, Rr * 2); g.clip();
      g.fillStyle = R.colors.water; g.globalAlpha = 0.85;
      for (let x = x0; x < L; x += p) { g.beginPath(); g.moveTo(x, -Rr); g.lineTo(x + dep * lean, -Rr + dep); g.lineTo(x + dep * lean + dep / Math.tan(th), -Rr); g.closePath(); g.fill(); }
      g.globalAlpha = 1; for (let x = x0; x < L + p; x += p) R.line(x, -Rr, x - hand * p / 2, Rr, 1.4);
      g.restore(); R.rect(-6, -1.2, L + 12, 2.4, 'iron', 1); g.restore();
      R.line(E[0] - vx * Rw * 0.55, E[1] - vy * Rw * 0.55, E[0] + vx * Rw * 0.55, E[1] + vy * Rw * 0.55, 2.4); // the wheel's hub, edge-on
      wheel(R, phi, false);
    });
    // ---- what must hold
    m.rel('the water rises one pitch along the shaft per turn', mm => mm.phase(), mm => rise(mm.phase()), p / TAU);
    m.touch('the lowest floats dip into the stream and clear its bed', () => { const low = E[1] - Math.abs(vy) * (Rw + 4); return Math.max(0, low - surface, bed - low); }, 0.001);
    m.touch('the lower end of the spiral is under water', () => Math.max(0, (B[1] - Rr * vy) - surface), 0.001);
    m.touch('the water’s surface lies level in each turn', () => { const a = [dep * lean, dep], b = [dep * lean + dep / Math.tan(th), 0]; return (b[0] - a[0]) * uy + (b[1] - a[1]) * ux; }, 1e-9);
    m.measure('Lift', () => (yT + 3 - surface).toFixed(0) + ' mm; ' + (p * uy).toFixed(1) + ' mm each turn');
    m.setView(-62, bed - 3, Math.max(62, lip[0] + 25), T[1] + 14);
    m.analysis = {
      input: { label: 'Screw and float-wheel', unit: '°', fn: mm => mm.phase() * 180 / PI, effort: { force: 10, radius: Rw + 2, label: 'Stream’s push on a float' } },
      outputs: [{ label: 'Water in the spiral, height', unit: 'mm', fn: mm => rise(mm.phase()) * uy }, { label: 'A float, depth in the stream', unit: 'mm', force: false, fn: mm => Math.max(0, surface - E[1] - vy * (Rw + 4) * Math.cos(mm.phase())) }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Share of each turn that can hold water (a pipe wound at the outside)', unit: '%', reduce: 'value', fn: () => 100 * share }],
      notes: ['The weight raised is that of all the water in the spiral. The flatter the shaft and the finer the pitch, the more of each turn can hold water, but the smaller the lift in each turn.', 'If the pitch is so coarse and the shaft so steep that the passage runs uphill all the way round, it holds no water at all.']
    };
  };
  S[443].params = [
    { key: 'tilt', label: 'Slope of the shaft', min: 20, max: 40, step: 1, value: 30, unit: '°' },
    { key: 'p', label: 'Pitch of the spiral', min: 8, max: 20, step: 1, value: 12, unit: 'mm' }
  ];
})();
