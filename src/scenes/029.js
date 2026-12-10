/* No. 29. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU, drumSide } = window.SceneKit;
  S[29] = m => { // plan view: a spiral thread on the disk's face; the spur gear's shaft lies across the disk, so its lowest teeth sit
    // in the thread like a rack. Each turn of the disk moves the thread outward... here inward... by one pitch, so the gear turns one tooth.
    const RD = 26, p = 5, r0 = 6, turns = 3.6, xc = 15, z = 12, rw = p * z / TAU, w = 4;
    m.baseSpeed = 1.2;
    const sp = []; for (let i = 0; i <= 400; i++) { const u = i / 400 * turns * TAU; sp.push([(r0 + p * u / TAU) * Math.cos(u), (r0 + p * u / TAU) * Math.sin(u)]); }
    const D = m.kin(0, 0, 0, 0); D.label = 'disk';
    m.draw(D, R => { R.circle(0, 0, RD, 'iron', 1.2); R.polyline(sp, 'ink', 2.4); R.polyline(sp, 'brass', 1.3); R.circle(0, 0, 3.4, 'steel', 1); R.line(3.4, 0, r0 - 1, 0, 1.4); });
    m.addPin(D, m.ground, 0, 0);
    m.script(D, ph => ({ x: 0, y: 0, a: ph })); // anticlockwise: at the gear the thread's turns move inward
    const gearAng = ph => ph * (p / TAU) / rw;     // the gear's lowest teeth move inward with the thread, its top outward
    m.drawOver(R => { const ph = m.phase();
      R.rect(xc - 1.1, -RD - 8, 2.2, 2 * RD + 16, 'steel', 1);
      for (const s of [-1, 1]) { R.rect(xc - 3.5, s * (RD + 5) - 2, 7, 4, 'iron', 1); R.hatchRect(xc - 3.5, s * (RD + 5) - 2, 7, 4, 1.3); }
      drumSide(R, xc, 0, w, 2 * rw + 2, gearAng(ph) * rw, { vertical: true, r: 1, fill: 'brass', teeth: true, pitch: p, shaft: false });
    });
    m.rel('gear turns one tooth per turn of the disk', D, mm => gearAng(mm.phase()), 1 / z);
    m.setView(-30, -36, 34, 36);
    m.measure('Gear advance', () => 'one tooth per turn of the disk');
  };
})();
