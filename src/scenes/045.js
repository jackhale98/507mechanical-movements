/* No. 45. Merged from scenes-fixes-a.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, cc } = K;
  // a strap (pawl, lever) along a polyline, its width tapering from w0 to w1
  function strap(R, pts, w0, w1, fill) {
    const n = pts.length, L = [], Rt = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rt.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
    }
    R.poly(L.concat(Rt.reverse()), fill, 1.1);
  }
  const xf = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a); return [P[0] + p[0] * c - p[1] * s, P[1] + p[0] * s + p[1] * c]; };
  const toLocal = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - P[0], dy = p[1] - P[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  function drawPawl(R, pw, P, beta, fill = 'iron', w = 2.2) { strap(R, pw.line.map(p => xf(p, P, beta)), w, 0.7, fill); }
  /* ================= 45: grooved friction gearing =================
     Brown: two wheels one above the other, seen from the side, their rims turned with V ridges and grooves round the circumference; the ridges
     of each wedge into the grooves of the other, and the enlarged section at the right shows the zigzag. In a side view such rims look the same
     at every angle, so a small end view is added below the section to show the wheels turning (opposite ways, equal speeds). */
  S[45] = m => {
    const { rU, rL, pg, a } = m.params, xc = -14, W = 20, yT = rU, yB = -rL, cT = xc - 8, cB = cT + pg / 2;
    const dlt = (x, c) => a * (1 - 4 * Math.abs(mod((x - c) / pg + 0.5, 1) - 0.5));
    m.baseSpeed = 1;
    const top = m.kin(-90, 90, 0, 0); top.label = 'upper wheel'; m.script(top, ph => ({ a: ph }));
    const bot = m.kin(-90, -90, 0, 0); bot.label = 'lower wheel'; m.script(bot, ph => ({ a: -ph * rU / rL }));
    const xs = []; for (let i = 0; i <= 80; i++) xs.push(xc - W / 2 + W * i / 80);
    const rim = (y, c, R0) => xs.map(x => [x, y + R0 + dlt(x, c)]).concat(xs.slice().reverse().map(x => [x, y - R0 - dlt(x, c)]));
    m.drawUnder(R => { // the side view, as Brown draws it
      for (const y of [yT, yB]) { R.rect(xc - W / 2 - 12, y - 1.6, 12, 3.2, 'steel', 1); R.rect(xc + W / 2, y - 1.6, 8, 3.2, 'steel', 1); }
      for (const [y, c, R0] of [[yT, cT, rU], [yB, cB, rL]]) { R.poly(rim(y, c, R0), 'iron', 1.1);
        for (let k = -3; k <= 8; k++) { const xr = c + k * pg / 2; if (xr <= xc - W / 2 + 0.1 || xr >= xc + W / 2 - 0.1) continue; const crest = k % 2 === 0;
          R.line(xr, y - R0 - dlt(xr, c), xr, y + R0 + dlt(xr, c), crest ? 0.9 : 0.5, crest ? 'ink' : 'ink'); if (crest) R.line(xr + 0.35, y - R0 - dlt(xr, c) + 0.4, xr + 0.35, y + R0 + dlt(xr, c) - 0.4, 0.6, 'paper'); } }
      // the enlarged section through the rims where they meet
      const sx0 = 12, sx1 = 34, sy = Math.max(16, -14.5 + 2 * 7 * rU / 12 + 13), A2 = 2.6, zz = []; for (let i = 0; i <= 8; i++) zz.push([sx0 + i * (sx1 - sx0) / 8, sy + (i % 2 ? A2 : -A2)]);
      const upper = [[sx0, sy + 11]].concat(zz, [[sx1, sy + 11]]), lower = [[sx0, sy - 11]].concat(zz, [[sx1, sy - 11]]);
      R.poly(upper, 'paper', 1.1); R.hatchPoly(upper, 1.4); R.poly(lower, 'paper', 1.1); R.hatchPoly(lower, 1.0);
      R.text('section', (sx0 + sx1) / 2, sy + 14, { size: 10 });
    });
    m.drawOver(R => { const ph = m.phase(), ex = 23, eU = 7 * rU / 12, eL = 7 * rL / 12, eT = [ex, -14.5 + eU], eB = [ex, -14.5 - eL];
      for (const [Cc, ang, fill, er] of [[eT, ph, 'iron', eU], [eB, -ph * rU / rL, 'iron', eL]]) { const g = R.g; g.save(); g.translate(Cc[0], Cc[1]); g.rotate(ang);
        R.circle(0, 0, er + 0.5, fill, 1.1); R.circle(0, 0, er - 0.5, null, 0.5); R.circle(0, 0, er - 1.6, 'paper', 0.8);
        for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); R.rect(0, -0.6, er - 1.8, 1.2, fill, 0.6); g.restore(); }
        R.circle(0, 0, 1.6, 'steel', 0.9); g.restore(); }
      R.text('end view', ex, -14.5 - 2 * eL - 4, { size: 10 });
    });
    m.rel('lower wheel turns the other way, rU/rL as fast', top, bot, -rU / rL, 0.01);
    m.touch('ridges of each wheel fill the grooves of the other at the contact (no gap, no overlap)', () => { let w = 0; for (const x of xs) w = Math.max(w, Math.abs((yT - rU - dlt(x, cT)) - (yB + rL + dlt(x, cB)))); return w; }, 1e-9);
    const grow = (u, v) => [Math.min(u[0], v[0]), Math.min(u[1], v[1]), Math.max(u[2], v[2]), Math.max(u[3], v[3])], deg = 180 / PI;
    m.setView(...grow([-38, -35, 38, 33], [-38, Math.min(-2 * rL - a - 3, -14.5 - 2 * 7 * rL / 12 - 6.5), 38, Math.max(2 * rU + a + 3, -14.5 + 2 * 7 * rU / 12 + 32.5)]));
    m.analysis = {
      input: { label: 'Upper wheel', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Lower wheel', unit: '°', fn: () => bot.body.getAngle() * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Angle of the grooves’ sides', unit: '°', reduce: 'value', fn: () => 2 * Math.atan(pg / 4 / a) * deg, digits: 0 },
        { label: 'Grip gained by the wedging (1 / sine of half that angle)', unit: '×', reduce: 'value', fn: () => 1 / Math.sin(Math.atan(pg / 4 / a)), digits: 2 }]
    };
    m.measure('Wheels', () => 'held together by wedging in the grooves; equal speeds, opposite ways');
  };
  S[45].params = [
    { key: 'rU', label: 'Upper wheel radius', min: 6, max: 20, step: 0.5, value: 12, unit: 'mm' },
    { key: 'rL', label: 'Lower wheel radius', min: 6, max: 20, step: 0.5, value: 12, unit: 'mm' },
    { key: 'pg', label: 'Pitch of the grooves', min: 2, max: 8, step: 0.5, value: 4, unit: 'mm' },
    { key: 'a', label: 'Depth of the ridges', min: 0.4, max: 3, step: 0.1, value: 1.4, unit: 'mm' }
  ];
})();
