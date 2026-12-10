/* No. 443. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, deg, mod } = window.SceneKit;
  S[443] = m => { // Archimedes's screw driven by the stream: a float-wheel on the lower end of the oblique shaft dips in the stream, which
    // turns it and the screw; each turn lifts the water in the spiral by one pitch, and it is discharged at the top.
    // The float-wheel stands square to the shaft, so from the side it is seen nearly edge-on: its floats sweep across the shaft line.
    const shaft = m.body(-60, -60, 0); m.pivot(shaft, -60, -60, m.ground, { hidden: true, noMount: true }); m.hitCircle(shaft, 0.5);
    m.drive(shaft, 1.6);
    const ang = deg(30), L = 90, Rr = 8, p = 12, B = [-38, -32];
    // the screw turns positively about its own axis (pointing up the shaft): its near side moves toward -y' (down-right). The spiral is
    // left-handed as drawn ('/' on the near side), so turning this way it appears to travel up the shaft, carrying the water with it
    const hand = -1, rise = phi => -hand * phi / TAU * p; // how far the spiral (and the water in it) has travelled up the shaft
    const ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux; // along the shaft (up), and square to it in the page
    const Rw = 8, E = [B[0] - 7 * ux, B[1] - 7 * uy]; // the float-wheel, at the lower end
    m.drawUnder(R => { const g = R.g; g.save(); g.fillStyle = R.colors.water; g.fillRect(-60, -48, 40, 13); g.fillRect(28, 12, 30, 6); g.restore(); R.ground(-60, -48, -18, -48); R.ground(26, 12, 60, 12); });
    const wheel = (R, phi, back) => { // floats at angle th about the shaft: offset Rw cos(th) square to the shaft, depth Rw sin(th)
      for (let i = 0; i < 8; i++) { const th = phi + i * PI / 4, c = Math.cos(th), s = Math.sin(th); if ((s < 0) !== back) continue;
        const a1 = [E[0] + vx * Rw * c * 0.55, E[1] + vy * Rw * c * 0.55], a2 = [E[0] + vx * (Rw + 4) * c, E[1] + vy * (Rw + 4) * c];
        R.g.globalAlpha = back ? 0.5 : 1; R.line(a1[0], a1[1], a2[0], a2[1], 3.2); R.line(a2[0] - ux * 2, a2[1] - uy * 2, a2[0] + ux * 2, a2[1] + uy * 2, 2.2); R.g.globalAlpha = 1; } };
    m.drawOver(R => {
      const g = R.g, phi = m.phase();
      wheel(R, phi, true);
      g.save(); g.translate(B[0], B[1]); g.rotate(ang);
      R.rect(0, -Rr, L, Rr * 2, 'paper', 1.2);
      g.beginPath(); g.rect(0, -Rr, L, Rr * 2); g.save(); g.clip();
      for (let x = -p + ((rise(phi) % p) + p) % p; x < L + p; x += p) R.line(x, -Rr, x - hand * p / 2, Rr, 1.4);
      // water lying in the lower part of each turn of the spiral, carried up with it
      g.fillStyle = R.colors.water; g.globalAlpha = 0.85;
      for (let x = -p + ((rise(phi) % p) + p) % p; x < L; x += p) { g.beginPath(); g.moveTo(x + 1, -Rr); g.lineTo(x + p / 2 - 2, -Rr); g.lineTo(x + p * 0.3, -Rr + 4); g.closePath(); g.fill(); }
      g.restore(); R.rect(-6, -1.2, L + 12, 2.4, 'iron', 1); g.restore();
      R.line(E[0] - vx * Rw * 0.55, E[1] - vy * Rw * 0.55, E[0] + vx * Rw * 0.55, E[1] + vy * Rw * 0.55, 2.4); // the wheel's hub, edge-on
      wheel(R, phi, false);
    });
    // checks: the water in the spiral rises one pitch per turn; the float-wheel turns with the screw; the wheel's lowest floats are in
    // the stream and the top of the shaft discharges over the upper trough
    m.rel('the water rises one pitch along the shaft per turn', mm => mm.phase(), mm => rise(mm.phase()), p / TAU);
    const surface = -35; // the stream's surface
    m.touch('the lowest floats dip into the stream', () => { const low = E[1] - Math.abs(vy) * (Rw + 4); return Math.max(0, low - surface); }, 0.001);
    m.touch('the lower end of the spiral is under water', () => Math.max(0, (B[1] - Rr * vy) - surface), 0.001);
    m.touch('the top of the screw is over the upper trough', () => { const tx = B[0] + L * ux; return Math.max(0, 28 - tx); }, 0.001);
    m.setView(-62, -50, 62, 40);
  };
})();
