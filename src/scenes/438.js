/* No. 438. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU } = window.SceneKit;
  S[438] = m => { // Barker's mill, seen from the side: water fed down the hollow upright escapes from the bent ends of the arms, and the
    // arms turn the opposite way to the escaping jets. The arms turn about the upright, so in this view they swing out and in.
    const r = m.body(0, 0, 0); m.hitBox(r, 26, 3); m.pivot(r, 0, -40, m.ground, { hidden: true, noMount: true });
    m.drive(r, 1.6);
    const La = 26;
    // arm s (= +1 or -1) end, in plan (x across the page, z toward us): s La (cos phi, sin phi). It moves s La (-sin phi, cos phi) per
    // radian; its nozzle is bent back and the jet leaves opposite to that motion: s (sin phi, -cos phi)
    const tip = (phi, s) => [s * La * Math.cos(phi), s * La * Math.sin(phi)], jet = (phi, s) => [s * Math.sin(phi), -s * Math.cos(phi)];
    m.drawUnder(R => { R.g.fillStyle = R.colors.water; R.g.fillRect(-4, 8, 8, 34); R.rect(-5, 0, 10, 42, null, 1.3); R.rect(-12, 40, 24, 3, 'iron', 1); R.circle(0, 0, 4, 'iron', 1.1);
      R.poly([[-2.4, -4], [2.4, -4], [0, -9]], 'steel', 1); R.rect(-6, -13, 12, 4, 'wood', 1); });
    m.drawOver(R => {
      const phi = m.phase(), g = R.g;
      for (const s of [1, -1]) { const [x, z] = tip(phi, s), [jx, jz] = jet(phi, s), behind = z < 0;
        g.globalAlpha = behind ? 0.55 : 1;
        R.rect(Math.min(0, x), -2, Math.abs(x), 4, 'steel', 1);
        R.line(x, 0, x + 3 * jx, 0, 3); // the bent nozzle, pointing back along the arm's path
        g.fillStyle = R.colors.water; for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(x + (3 + 2.4 * k) * jx, -0.6 * k * k * 0.5, 0.9 + 0.15 * k, 0, TAU); g.fill(); }
        g.globalAlpha = 1; }
      R.text('the arms turn against the jets', 0, -24, { size: 10 });
    });
    // checks: the jet leaves each nozzle against the arm's own motion (reaction drives the arm forward)
    m.touch('each jet points against its arm’s motion', mm => { const phi = mm.phase(), e = 1e-3; let w = 0;
      for (const s of [1, -1]) { const a = tip(phi - e, s), b = tip(phi + e, s), v = [(b[0] - a[0]) / (2 * e), (b[1] - a[1]) / (2 * e)], j = jet(phi, s); w = Math.max(w, (v[0] * j[0] + v[1] * j[1]) / La + 1); }
      return w; }, 0.01);
    m.setView(-40, -30, 40, 46);
  };
})();
