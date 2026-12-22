/* No. 319: compensation balance: two brass-and-steel rim pieces curl inward with heat, drawing their weights towards the centre. */
(function () {
  'use strict';
  const deg0 = v => { const r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r); };   // whole degrees with their sign
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown 319: "t, a, t', is the main bar of balance, with timing screws for regulation at the ends, t and t' are two compound bars, of
     which the outside is brass and the inside steel, carrying weights, b, b'. As heat increases, these bars are bent inward by the greater
     expansion of the brass, and the weights are thus drawn inward, diminishing the inertia of the balance." His figure: the bar upright,
     each rim piece springing from one end of it and running clockwise round about two-fifths of a circle, the weights near the free ends;
     dotted outlines show the pieces bent.
     Shown here: the balance swings while the temperature goes slowly up and down. Each rim piece keeps its length and stays fast at its
     root; its curvature grows with the temperature, by 3/2·(αbrass − αsteel)·ΔT ÷ thickness (a bimetal strip of equal layers), magnified
     ×X. The weights move in and the balance's moment of inertia falls (read out). */
  S[319] = m => {
    const { R, span, wpos, h, dT, X } = m.params, scale = 1;                       // drawing units are mm
    const k0 = 1 / R, dk = 1.5 * (19e-6 - 11.5e-6) / h, L = R * span * PI / 180, sb = L * wpos;
    const T = t => dT * Math.sin(TAU * t / 8), kOf = t => k0 + dk * T(t) * X;    // a slow temperature cycle: 8 swings
    // a rim piece springing from (0, R) heading clockwise (+x), curvature k (centre of curvature below the root): point at arc length s
    const kTrue = t => k0 + dk * T(t);                                             // the bending without the magnification: for the figures given
    const at = (k, s) => [Math.sin(k * s) / k, R - (1 - Math.cos(k * s)) / k], dirAt = (k, s) => -k * s;
    const swing = t => 0.55 * Math.sin(TAU * t);
    m.baseSpeed = 0.7;
    const bal = m.kin(0, 0, 0, 1); bal.label = 'balance';
    m.draw(bal, (R2, mm) => { const t = mm.phase(), k = kOf(t), sc = scale;
      R2.rect(-0.45, -R, 0.9, 2 * R, 'steel', 1.1); R2.circle(0, 0, 1.3, 'steel', 1.1); R2.circle(0, 0, 0.4, 'paper', 0.9); for (const sx of [-1, 1]) R2.circle(sx * 0.85, 0, 0.18, 'ink', 0.4);
      for (const sy of [-1, 1]) { R2.rect(-0.3, sy * R - (sy > 0 ? 0 : 1.4), 0.6, 1.4, 'steel', 0.8); R2.rect(-0.55, sy * R - (sy > 0 ? -0.9 : 1.6), 1.1, 0.7, 'steel', 0.8); }                // timing screws
      for (const rot of [0, PI]) { R2.g.save(); R2.g.rotate(rot);
        const n = 40, outer = [], mid = [], inner = [];
        for (let i = 0; i <= n; i++) { const s = L * i / n, q = at(k, s), d = dirAt(k, s), nx = -Math.sin(d), ny = Math.cos(d);   // (nx, ny): outward normal
          outer.push([q[0] + nx * 0.3, q[1] + ny * 0.3]); mid.push(q); inner.push([q[0] - nx * 0.3, q[1] - ny * 0.3]); }
        R2.poly(outer.concat(mid.slice().reverse()), 'brass', 0.8); R2.poly(mid.concat(inner.slice().reverse()), 'steel', 0.8);
        const q = at(k, sb), d = dirAt(k, sb); R2.g.save(); R2.g.translate(q[0], q[1]); R2.g.rotate(d); R2.poly([[-1.1, 0.35], [1.1, 0.35], [1.35, -1.6], [-1.35, -1.6]], 'brass', 1); R2.rect(-0.25, -2.1, 0.5, 0.5, 'steel', 0.7); R2.g.restore();
        R2.g.restore(); }
    });
    m.script(bal, t => ({ x: 0, y: 0, a: swing(t) }));
    m.addPin(bal, m.ground, 0, 0);
    // the reference shape (mean temperature), dotted, and the labels, turning with the balance
    m.drawOver(R2 => { const t = m.phase(), a = swing(t), c = Math.cos(a), s = Math.sin(a), W = (x, y) => [scale * (x * c - y * s), scale * (x * s + y * c)];
      R2.g.save(); R2.g.setLineDash([R2.lw(2), R2.lw(2.5)]);
      for (const sg of [1, -1]) { const pts = []; for (let i = 0; i <= 30; i++) { const q = at(k0, L * i / 30); pts.push(W(sg * q[0], sg * q[1])); } R2.polyline(pts, 'faint', 0.8); }
      R2.g.restore();
      const qb = at(kOf(t), sb), lab = [['t', -1.2, R - 0.6], ['t′', 1.4, -R + 0.6], ['a', 2.1, 0.2], ['b', qb[0] * 0.72, qb[1] * 0.72], ['b′', -qb[0] * 0.72, -qb[1] * 0.72]];
      for (const [txt, x, y] of lab) { const q = W(x, y); R2.text(txt, q[0], q[1], { size: 12 }); }
      const tt = T(t); R2.text(deg0(tt) + ' °C   (bending ×' + X + ')', -scale * R * 1.25, scale * R * 1.2, { size: 11, align: 'left' }); });
    const rW = t => Math.hypot(...at(kOf(t), sb));
    m.touch('each rim piece keeps its length and its root on the bar (it only bends)', mm => { const k = kOf(mm.phase()), q = at(k, 0); return Math.abs(q[0]) + Math.abs(q[1] - R); }, 1e-12);
    m.touch('curvature grows in step with the temperature (3/2·Δα·ΔT ÷ thickness, ×X)', mm => (kOf(mm.phase()) - k0 - dk * X * T(mm.phase())) / k0, 1e-12);
    m.touch('warmer, the weights lie nearer the centre', mm => { const t = mm.phase(), e = 1e-3, d = (rW(t + e) - rW(t - e)) * (T(t + e) - T(t - e)); return d > 1e-15 ? d : 0; }, 1e-12);
    const rT = t => Math.hypot(...at(kTrue(t), sb)), I = t => 2 * rT(t) ** 2;       // true size, not magnified
    m.measure('Weights’ moment of inertia against the mean (true size)', mm => { const d = (I(mm.phase()) / I(0) - 1) * 100; return (Math.abs(d) < 0.005 ? '' : d > 0 ? '+' : '−') + Math.abs(d).toFixed(2) + '%'; });
    m.analysis = {
      input: { label: 'Temperature change', unit: '°C', fn: mm => T(mm.phase()) },
      outputs: [{ label: 'Weights’ distance from the centre (true size)', unit: 'mm', digits: 2, fn: mm => rT(mm.phase()) }, { label: 'Weights’ moment of inertia, change (true size)', unit: '%', fn: mm => (I(mm.phase()) / I(0) - 1) * 100 }],
      keys: ['travel', 'ratio'], cycle: 8
    };
    const v = scale * R * 1.35; m.setView(-v, -v, v, v);
  };
  S[319].params = [
    { key: 'R', label: 'Radius of the rim', min: 5, max: 15, step: 0.5, value: 10, unit: 'mm' },
    { key: 'span', label: 'Length of each rim piece', min: 90, max: 170, step: 1, value: 135, unit: '°' },
    { key: 'wpos', label: 'Weight’s place along its piece', min: 0.3, max: 0.95, step: 0.01, value: 0.78, unit: '' },
    { key: 'h', label: 'Thickness of the compound bar', min: 0.3, max: 1.5, step: 0.05, value: 0.6, unit: 'mm' },
    { key: 'dT', label: 'Temperature swing (each way)', min: 5, max: 40, step: 1, value: 25, unit: '°C' },
    { key: 'X', label: 'Magnification of the bending', min: 1, max: 40, step: 1, value: 15, unit: '×' }
  ];
  S[319].feasible = p => (1.5 * 7.5e-6 / p.h) * p.dT * p.X * p.R > 0.6 ? 'At this magnification the rim pieces would curl up: lower it.' : null;
})();
