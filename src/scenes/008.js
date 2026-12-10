/* No. 8. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, mod, smooth } = window.SceneKit;
  S[8] = m => { // speed pulleys: two equal stepped cones, one reversed, so the belt is equally tight on every pair of steps;
    // the belt is shifted from step to step to change the speed of the lower shaft
    const steps = [5, 7.5, 10, 12.5], w = 7, x0 = -14, yT = 22, yB = -22, D = 9, sh = 1.2; // D: phase spent on each step; sh: shifting
    const top = m.body(-60, 60, 0); m.pivot(top, -60, 60, m.ground, { hidden: true, noMount: true }); m.hitCircle(top, 1);
    m.drive(top, 2);
    const stage = phi => mod(Math.floor(phi / D), 4);
    const ratio = k => steps[k] / steps[3 - k];
    // the lower shaft's angle: the upper shaft's angle times the ratio of the step pair in use, summed stage by stage (no jumps)
    const perCycle = D * [0, 1, 2, 3].reduce((a, k) => a + ratio(k), 0);
    const botAng = phi => { const c = Math.floor(phi / (4 * D)); let v = phi - c * 4 * D, a = c * perCycle;
      for (let k = 0; k < 4 && v > 0; k++) { const d = Math.min(v, D); a += d * ratio(k); v -= d; } return a; };
    // the belt's x: on step k, sliding over to the next step during the last `sh` of each stage
    const beltX = phi => { const k = stage(phi), f = mod(phi, D), x = x0 + k * w + 1; if (f < D - sh) return x; const k2 = (k + 1) % 4;
      return x + (x0 + k2 * w + 1 - x) * smooth((f - D + sh) / sh); };
    m.drawOver(R => {
      const phi = m.phase(), g = R.g, k = stage(phi), bA = botAng(phi);
      // near faces: increasing angle moves the stripes up (+y), so both cones' near faces and the front strand of the open belt rise
      const stepRect = (y, i, r, ang) => { const x = x0 + i * w; R.rect(x, y - r, w, 2 * r, 'iron', 1.1); g.save(); g.beginPath(); g.rect(x, y - r, w, 2 * r); g.clip(); for (let j = -3; j < 8; j++) { const yy = y - r + mod(ang * r + j * 3.2, 2 * r + 6) - 3; R.line(x, yy, x + w, yy, 0.6); } g.restore(); };
      for (let i = 0; i < 4; i++) stepRect(yT, i, steps[i], phi);
      for (let i = 0; i < 4; i++) stepRect(yB, i, steps[3 - i], bA);
      R.rect(x0 - 10, yT - 1, 10, 2, 'steel', 1); R.rect(x0 + 4 * w, yT - 1, 10, 2, 'steel', 1);
      R.rect(x0 - 10, yB - 1, 10, 2, 'steel', 1); R.rect(x0 + 4 * w, yB - 1, 10, 2, 'steel', 1);
      const bx = beltX(phi), rT = steps[k], rB = steps[3 - k];
      R.rect(bx, yB + rB, w - 2, (yT - rT) - (yB + rB), 'band', 1);
      g.save(); g.setLineDash([R.lw(2), R.lw(6)]); g.lineDashOffset = -phi * rT; R.line(bx + (w - 2) / 2, yB + rB, bx + (w - 2) / 2, yT - rT, 0.8, 'paper'); g.restore();
      R.text('lower shaft runs ' + ratio(k).toFixed(2) + '× the upper', 0, -44, { size: 11 });
    });
    const ph = mm => mm.phase();
    for (let k = 0; k < 4; k++) m.rel('belt on step ' + (k + 1) + ': lower shaft runs ' + ratio(k).toFixed(2) + '×, same way', ph, mm => botAng(ph(mm)), steps[k] / steps[3 - k], 0.01, mm => stage(ph(mm)) === k);
    // the belt is equally tight on every pair of steps: radii sum (and so the open-belt length) is the same
    m.touch('belt length the same on every pair of steps', () => Math.max(...steps.map((r, i) => Math.abs(r + steps[3 - i] - (steps[0] + steps[3])))), 0.001);
    m.setView(-36, -50, 36, 40);
  };
})();
