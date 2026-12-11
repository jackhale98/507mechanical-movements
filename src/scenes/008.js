/* No. 8: speed pulleys: two equal stepped cones, one reversed. Parametric (Tune panel): number of steps, smallest radius, step. */
(function () {
  'use strict';
  const { S, PI, mod, smooth } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[8] = m => { // speed pulleys: two equal stepped cones, one reversed, so the belt is equally tight on every pair of steps;
    // the belt is shifted from step to step to change the speed of the lower shaft
    const { n, r0, dr } = m.params, steps = Array.from({ length: n }, (_, i) => r0 + i * dr), w = 7, x0 = -n * w / 2, yT = 22, yB = -22, D = 9, sh = 1.2; // D: phase spent on each step; sh: shifting
    const top = m.body(-60, 60, 0); m.pivot(top, -60, 60, m.ground, { hidden: true, noMount: true }); m.hitCircle(top, 1);
    m.drive(top, 2);
    const stage = phi => mod(Math.floor(phi / D), n);
    const ratio = k => steps[k] / steps[n - 1 - k];
    // the lower shaft's angle: the upper shaft's angle times the ratio of the step pair in use, summed stage by stage (no jumps)
    const perCycle = D * steps.reduce((a, _, k) => a + ratio(k), 0);
    const botAng = phi => { const c = Math.floor(phi / (n * D)); let v = phi - c * n * D, a = c * perCycle;
      for (let k = 0; k < n && v > 0; k++) { const d = Math.min(v, D); a += d * ratio(k); v -= d; } return a; };
    // the belt's x: on step k, sliding over to the next step during the last `sh` of each stage
    const beltX = phi => { const k = stage(phi), f = mod(phi, D), x = x0 + k * w + 1; if (f < D - sh) return x; const k2 = (k + 1) % n;
      return x + (x0 + k2 * w + 1 - x) * smooth((f - D + sh) / sh); };
    m.drawOver(R => {
      const phi = m.phase(), g = R.g, k = stage(phi), bA = botAng(phi);
      // near faces: increasing angle moves the stripes up (+y), so both cones' near faces and the front strand of the open belt rise
      const stepRect = (y, i, r, ang) => { const x = x0 + i * w; R.rect(x, y - r, w, 2 * r, 'iron', 1.1); g.save(); g.beginPath(); g.rect(x, y - r, w, 2 * r); g.clip(); for (let j = -3; j < 8; j++) { const yy = y - r + mod(ang * r + j * 3.2, 2 * r + 6) - 3; R.line(x, yy, x + w, yy, 0.6); } g.restore(); };
      for (let i = 0; i < n; i++) stepRect(yT, i, steps[i], phi);
      for (let i = 0; i < n; i++) stepRect(yB, i, steps[n - 1 - i], bA);
      R.rect(x0 - 10, yT - 1, 10, 2, 'steel', 1); R.rect(x0 + n * w, yT - 1, 10, 2, 'steel', 1);
      R.rect(x0 - 10, yB - 1, 10, 2, 'steel', 1); R.rect(x0 + n * w, yB - 1, 10, 2, 'steel', 1);
      const bx = beltX(phi), rT = steps[k], rB = steps[n - 1 - k];
      R.rect(bx, yB + rB, w - 2, (yT - rT) - (yB + rB), 'band', 1);
      g.save(); g.setLineDash([R.lw(2), R.lw(6)]); g.lineDashOffset = -phi * rT; R.line(bx + (w - 2) / 2, yB + rB, bx + (w - 2) / 2, yT - rT, 0.8, 'paper'); g.restore();
      R.text('lower shaft runs ' + ratio(k).toFixed(2) + '× the upper', 0, Math.min(-44, yB - steps[n - 1] - 5), { size: 11 });
    });
    const ph = mm => mm.phase();
    for (let k = 0; k < n; k++) m.rel('belt on step ' + (k + 1) + ': lower shaft runs ' + ratio(k).toFixed(2) + '×, same way', ph, mm => botAng(ph(mm)), steps[k] / steps[n - 1 - k], 0.01, mm => stage(ph(mm)) === k);
    // the belt is equally tight on every pair of steps: radii sum (and so the open-belt length) is the same
    m.touch('belt length the same on every pair of steps', () => Math.max(...steps.map((r, i) => Math.abs(r + steps[n - 1 - i] - (steps[0] + steps[n - 1])))), 0.001);
    const rM = steps[n - 1];
    m.setView(...grow([-36, -50, 36, 40], [x0 - 12, yB - rM - 10, x0 + n * w + 12, yT + rM + 4]));
    m.analysis = {
      input: { label: 'Upper shaft', unit: '°', fn: mm => ph(mm) * deg },
      outputs: [{ label: 'Lower shaft', unit: '°', fn: mm => botAng(ph(mm)) * deg }],
      keys: ['ratio'], cycle: n * D,
      extra: [{ label: 'Slowest speed', unit: '× the upper', reduce: 'value', fn: () => ratio(0), digits: 2 }, { label: 'Fastest speed', unit: '× the upper', reduce: 'value', fn: () => ratio(n - 1), digits: 2 },
        { label: 'Ratio between neighbouring speeds, least', unit: '', reduce: 'value', fn: () => Math.min(...steps.slice(1).map((_, k) => ratio(k + 1) / ratio(k))), digits: 2 }]
    };
  };
  S[8].params = [
    { key: 'n', label: 'Steps on each cone', min: 2, max: 6, step: 1, value: 4, unit: '' },
    { key: 'r0', label: 'Smallest step radius', min: 2, max: 10, step: 0.5, value: 5, unit: 'mm' },
    { key: 'dr', label: 'Rise from step to step', min: 0.5, max: 6, step: 0.5, value: 2.5, unit: 'mm' }
  ];
  S[8].feasible = p => 2 * p.r0 + (p.n - 1) * p.dr > 40 ? 'The largest steps of the two cones would meet between the shafts: use fewer or smaller steps.' : null;
})();
