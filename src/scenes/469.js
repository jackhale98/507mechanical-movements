/* No. 469: a French engine run by the difference of temperature of two bodies of water: a reversed Archimedean screw forces air down in the cold cistern; carried to the hot one, it buoys up the buckets of a wheel that drives the screw. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the left cistern (cold water) with the inclined Archimedean screw, its upper end above the water; the right cistern
     (warm water) with a wheel of buckets; bevel gears join the wheel to the screw. From the screw's lower end a pipe rises out of the
     cold cistern, crosses over and comes down into the warm one, opening under the wheel. Turned backwards, the screw takes in air at
     its upper mouth at every turn and carries it down; the air goes along the pipe and rises under the wheel into the buckets on one
     side, which, buoyed up, turn the wheel, and the wheel drives the screw. The air, warmed in the warm cistern, swells, so it gives up
     more work rising there than it took to force it down in the cold: the engine is a heat engine, and runs only so long as heat is
     supplied to the warm cistern (Brown's doubt). The bubbles come out on the right of the wheel, so the buckets there, mouths down,
     fill with air and rise: the wheel turns anticlockwise. */
  S[469] = m => {
    const { z1, z2, nb } = m.params, wc = [30, -8], Rw = 12, sA = [-42, -26], sB = [-14, 13], rs = 4.5, wl = 8, pitch = 6;
    const ax = Math.atan2(sB[1] - sA[1], sB[0] - sA[0]), Ls = Math.hypot(sB[0] - sA[0], sB[1] - sA[1]), u = [Math.cos(ax), Math.sin(ax)], nrm = [-u[1], u[0]];
    const wW = t => 0.5 * t, wS = t => -wW(t) * z1 / z2;                 // the wheel (anticlockwise) and the screw (turned backwards)
    const pipe = [[sA[0] - 2, sA[1] - 2], [-48, sA[1] - 2], [-48, 32], [wc[0] + Rw + 8, 32], [wc[0] + Rw + 8, wc[1] - Rw - 6], [wc[0] + Rw * 0.55, wc[1] - Rw - 6], [wc[0] + Rw * 0.55, wc[1] - Rw - 4]];
    const plen = (() => { let L = 0; for (let i = 1; i < pipe.length; i++) L += Math.hypot(pipe[i][0] - pipe[i - 1][0], pipe[i][1] - pipe[i - 1][1]); return L; })();
    const onPipe = s => { for (let i = 1; i < pipe.length; i++) { const a = pipe[i - 1], b = pipe[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L) return [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]; s -= L; } return pipe[pipe.length - 1]; };
    const down = t => -wS(t) / TAU * pitch;                              // how far the screw has carried its air down its length
    m.baseSpeed = 1;
    const wheel = m.kin(wc[0], wc[1], 0, 3); wheel.label = 'bucket wheel';
    m.draw(wheel, R => { R.circle(0, 0, Rw - 2, 'wood', 1.1); R.circle(0, 0, Rw - 4.5, 'paper', 0.8);
      for (let k = 0; k < z1; k++) { const a = k * TAU / z1; R.line(2.6 * Math.cos(a), 2.6 * Math.sin(a), 4.2 * Math.cos(a), 4.2 * Math.sin(a), 1.4); }
      R.circle(0, 0, 2.6, 'brass', 1); R.circle(0, 0, 0.8, 'paper', 0.6);
      for (let k = 0; k < nb; k++) { const a = k * TAU / nb, c = [Rw * Math.cos(a), Rw * Math.sin(a)], tq = [Math.sin(a), -Math.cos(a)], rq = [Math.cos(a), Math.sin(a)];
        // a bucket: open at its trailing (clockwise) side, closed at its leading side
        const tA = [-Math.sin(a), Math.cos(a)], P = (r, q) => [c[0] + r * rq[0] + q * tA[0], c[1] + r * rq[1] + q * tA[1]];
        R.polyline([P(2, -2.4), P(2, 2.4), P(-2, 2.4), P(-2, -2.4)], 'ink', 1.4); } });
    m.script(wheel, t => ({ x: wc[0], y: wc[1], a: wW(t) }));
    m.drawUnder(R => { const g = R.g;
      // the two cisterns: cold (left), warm (right)
      g.fillStyle = R.colors.water; g.fillRect(-52, -32, 48, wl + 32); g.fillRect(4, -32, 48, wl + 32);
      for (const [x0, x1] of [[-54, -4], [4, 54]]) { R.rect(x0 - 2, -34, x1 - x0 + 4, 2, 'wood', 1); R.rect(x0 - 2, -32, 2, 48, 'wood', 1); R.rect(x1, -32, 2, 48, 'wood', 1); }
      R.text('cold', -30, 18.5, { size: 9 }); R.text('warm', 28, 18.5, { size: 9 });
      // the pipe: from the screw's foot, up out of the cold cistern, over and down under the wheel
      R.polyline(pipe, 'ink', 3.6); R.polyline(pipe, 'water', 2); R.polyline(pipe.slice(2, 4), 'paper', 2); });
    m.drawOver(R => { const t = m.phase(), g = R.g, aS = wS(t), aW = wW(t);
      // the screw's casing, cut open, with its thread moving down (air pockets carried down between the turns)
      g.save(); g.translate(sA[0], sA[1]); g.rotate(ax); R.rect(0, -rs, Ls, 2 * rs, 'steel', 1.1);
      const off = K.mod(-down(t), pitch); for (let x = off - pitch; x < Ls; x += pitch) { if (x < 0) continue; R.line(x, -rs, Math.min(Ls, x + pitch * 0.5), rs, 1.1); }
      for (let x = K.mod(-down(t) + pitch * 0.75, pitch); x < Ls - 1; x += pitch) { const yW = sA[1] + x * u[1]; if (yW < wl - 1) { g.fillStyle = R.colors.paper; g.beginPath(); g.ellipse(x, rs * 0.35, pitch * 0.22, rs * 0.4, 0, 0, TAU); g.fill(); } }
      g.restore();
      // the bevel gears at the screw's head and the shaft down to the wheel's crown; the shaft's turning is marked by a stripe
      const hd = [sB[0] + 1.5 * u[0], sB[1] + 1.5 * u[1]], cw = [wc[0] - 6, wc[1] + 2], sd = Math.atan2(cw[1] - hd[1], cw[0] - hd[0]);
      R.line(hd[0], hd[1], cw[0], cw[1], 2.6); R.line(hd[0], hd[1], cw[0], cw[1], 1.4, 'steel');
      for (const [p, a] of [[hd, sd], [cw, sd]]) { g.save(); g.translate(p[0], p[1]); g.rotate(a); R.poly([[-1.5, -4], [1.5, -3], [1.5, 3], [-1.5, 4]], 'brass', 1); const k = K.mod(aS * 3, 2) - 1; R.line(-1.5, 3.4 * k, 1.5, 2.6 * k, 0.9); g.restore(); }
      g.save(); g.translate(sB[0], sB[1]); g.rotate(ax); R.poly([[-1, -5], [2, -4], [2, 4], [-1, 5]], 'brass', 1); g.restore();
      // air: bubbles along the pipe, rising from its mouth under the wheel into the buckets on the right
      g.fillStyle = R.colors.paper; g.strokeStyle = R.colors.ink;
      for (let k = 0; k < 14; k++) { const s = K.mod(down(t) * 1.2 + k * plen / 14, plen), p = onPipe(s); g.beginPath(); g.arc(p[0], p[1], 0.7, 0, TAU); g.fill(); }
      const mouth = pipe[pipe.length - 1];
      for (let k = 0; k < 5; k++) { const f = K.mod(t * 0.9 + k / 5, 1), y = mouth[1] + f * 6; g.beginPath(); g.arc(mouth[0] + 0.6 * Math.sin(9 * f + k), y, 0.6 + 0.4 * f, 0, TAU); g.fill(); g.lineWidth = R.lw(0.6); g.stroke(); }
      for (let k = 0; k < nb; k++) { const a = aW + k * TAU / nb, c = [wc[0] + Rw * Math.cos(a), wc[1] + Rw * Math.sin(a)];
        if (Math.cos(a) > 0.15) { g.beginPath(); g.arc(c[0], c[1], 1.5, 0, TAU); g.fill(); g.lineWidth = R.lw(0.6); g.stroke(); } }
      R.arrowArc(wc[0], wc[1], Rw + 5, -PI * 0.25, PI * 0.25);
      R.text('the screw carries air down; it rises under the wheel', 0, -38, { size: 9 }); });
    // ---- what must hold
    m.rel('the screw is driven from the wheel through the bevels: z1/z2 as fast, turning backwards', wheel, mm => wS(mm.phase()), -z1 / z2, 1e-6);
    m.rel('the screw carries its air down one pitch per turn', mm => wS(mm.phase()), mm => down(mm.phase()), -pitch / TAU, 1e-6);
    m.touch('the pipe opens under the wheel’s right side, so the buckets there (rising, anticlockwise) take the air', () => (pipe[pipe.length - 1][0] > wc[0] ? 0 : 1) + (wW(1) > wW(0) ? 0 : 1), 1e-9);
    m.touch('the screw’s upper mouth is out of the water (it takes in air), its foot deep under', () => Math.max(0, wl + 1 - sB[1]) + Math.max(0, sA[1] - (wl - 20)), 1e-9);
    m.setView(-58, -42, 58, 38);
    m.analysis = {
      input: { label: 'Wheel (anticlockwise)', unit: '°', fn: mm => wW(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Screw (backwards)', unit: '°', fn: mm => -wS(mm.phase()) * 180 / PI }],
      keys: ['ratio'],
      notes: ['Air is forced down in the cold water and rises in the warm, where it has swollen: it does more work rising than it took to push it down. The difference is paid for by the heat that keeps the right-hand cistern warm; without it the engine stops.'],
      warns: []
    };
  };
  S[469].params = [
    { key: 'z1', label: 'Crown teeth on the wheel', min: 12, max: 36, step: 1, value: 24, unit: '' },
    { key: 'z2', label: 'Pinion teeth on the shaft', min: 6, max: 16, step: 1, value: 8, unit: '' },
    { key: 'nb', label: 'Buckets on the wheel', min: 6, max: 12, step: 1, value: 8, unit: '' }
  ];
  S[469].note = 'Brown doubts how the difference of temperature is kept up. It is a real heat engine: it runs only while heat is supplied to the warm cistern, and it stops when the two waters come to the same temperature.';
})();
