/* No. 398: a cam C with a three-lobed groove drives a slide, which by a rod rocks a crank on the wheel at the right, three times each turn of C, with a rest at each end. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the disc C (turning clockwise, his arrow) with a three-lobed groove in its face; the follower's pin in the
     groove at the right, its rod running through a guide (the cross-head with its roller between guide bars); a connecting rod
     from the cross-head to a short crank on the wheel at the right. With the stroke Brown draws (much less than the crank's
     diameter) the crank cannot go round: it rocks to and fro, three times each turn of C. Here the groove is laid out with arcs
     about C's centre at the tips and in the hollows of the lobes, so the slide - and the crank - rest at each end of every stroke:
     "intermittent circular" read as a to-and-fro with rests. */
  S[398] = m => {
    const { r0, h, dw } = m.params, Rd = r0 + h + 5, Lf = 14, a = 6, l = 20, wg = 1.5;
    const D = u => { u = K.mod(u, 1); const q = dw / 2, mv = 0.5 - 2 * q; if (u < q || u >= 1 - q) return 1; if (u < q + mv) return 1 - K.smooth((u - q) / mv); if (u < 0.5 + q) return 0; return K.smooth((u - 0.5 - q) / mv); };
    const rg = ph => r0 + h * D(3 * ph / TAU);                                       // the groove's middle line, at C's own angle ph
    const th = t => -t;                                                              // C turns clockwise
    const x = t => rg(-th(t));                                                       // the follower pin, at world angle 0
    const S0 = t => [x(t) + Lf, 0];
    const W = [r0 + h / 2 + Lf + l * 0.92, -2.5];
    const Kp = t => K.cc(S0(t), l, W, a, 1);
    m.baseSpeed = 0.5;
    const groove = []; for (let i = 0; i <= 360; i++) { const ph = i / 360 * TAU; groove.push([rg(ph) * Math.cos(ph), rg(ph) * Math.sin(ph)]); }
    const off = (pts, w) => pts.map((p, i) => { const q = pts[(i + 1) % pts.length], o = pts[(i + pts.length - 1) % pts.length], dx = q[0] - o[0], dy = q[1] - o[1], L = Math.hypot(dx, dy); return [p[0] + dy / L * w, p[1] - dx / L * w]; });
    const gOut = off(groove.slice(0, 360), wg), gIn = off(groove.slice(0, 360), -wg);
    const cam = m.kin(0, 0, 0, 1); cam.label = 'cam C';
    m.draw(cam, R => { R.circle(0, 0, Rd, 'iron', 1.2); const g = R.g; R.path(gOut); g.moveTo(gIn[0][0], gIn[0][1]); for (let i = gIn.length - 1; i >= 0; i--) g.lineTo(gIn[i][0], gIn[i][1]); g.closePath(); R.fillStroke('paper', 1); R.circle(0, 0, 3, 'iron', 1); R.circle(0, 0, 1.2, 'paper', 0.8); });
    m.script(cam, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(cam, m.ground, 0, 0);
    const fol = m.kin(0, 0, 0, 3); fol.label = 'slide (follower and cross-head)';
    m.draw(fol, R => { R.rect(0, -0.9, Lf, 1.8, 'steel', 1); R.circle(0, 0, 1.3, 'steel', 1); R.rect(Lf - 6, -3.8, 6, 7.6, 'iron', 1.1); R.circle(Lf - 3, 0, 1.6, 'brass', 0.9); R.circle(Lf, 0, 0.9, 'paper', 0.8); });
    m.script(fol, t => ({ x: x(t), y: 0, a: 0 }));
    const rod = m.kin(0, 0, 0, 2); rod.label = 'connecting rod';
    m.draw(rod, R => R.link(l, 1.8, 'steel', [0, l], null, []));
    m.script(rod, t => { const s = S0(t), k = Kp(t); return { x: s[0], y: s[1], a: Math.atan2(k[1] - s[1], k[0] - s[0]) }; });
    const crank = m.kin(W[0], W[1], 0, 3); crank.label = 'crank on the wheel';
    m.draw(crank, R => { R.arm(a, 3, 'steel'); R.circle(a, 0, 1, 'paper', 0.8); });
    m.script(crank, t => { const k = Kp(t); return { x: W[0], y: W[1], a: Math.atan2(k[1] - W[1], k[0] - W[0]) }; });
    m.drawUnder(R => { const xg0 = r0 + Lf - 7, xg1 = r0 + h + Lf + 1; for (const s of [-1, 1]) R.rect(xg0, s * 4.3 - (s > 0 ? 0 : 1.4), xg1 - xg0, 1.4, 'iron', 1);
      R.circle(W[0], W[1], 16, 'paper', 1); R.circle(W[0], W[1], 15, null, 0.5); });
    m.drawOver(R => { R.arrowArc(0, 0, Rd + 2.5, PI * 0.72, PI * 0.38); R.text('C', -Rd - 2.5, Rd * 0.6, { size: 12 }); });
    // ---- what must hold
    m.touch('the follower’s pin keeps to the middle of the groove', mm => { const t = mm.phase(), p = [x(t), 0], c = Math.cos(-th(t)), s = Math.sin(-th(t)), q = [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; return Math.hypot(q[0], q[1]) - rg(Math.atan2(q[1], q[0])); }, 1e-9);
    m.touch('the connecting rod keeps its length', mm => { const s = S0(mm.phase()), k = Kp(mm.phase()); return Math.hypot(k[0] - s[0], k[1] - s[1]) - l; }, 1e-9);
    m.touch('the slide keeps to its guides', () => fol.body.getPosition().y, 1e-9);
    const resting = mm => { const u = K.mod(3 * mm.phase() / TAU, 1), q = dw / 2; return (u > 0.003 && u < q - 0.003) || (u > 1 - q + 0.003 && u < 0.997) || (u > 0.5 - q + 0.003 && u < 0.5 + q - 0.003); };
    m.rel('the crank rests while the pin runs in an arc of the groove (tips and hollows)', mm => mm.phase(), crank, 0, 1e-6, resting);
    let pa = 0; for (let i = 0; i < 720; i++) { const ph = i / 720 * TAU, d = (rg(ph + 1e-4) - rg(ph - 1e-4)) / 2e-4; pa = Math.max(pa, Math.atan2(Math.abs(d), rg(ph))); }
    m.measure('Crank rocks', () => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 60; i++) { const k = Kp(i / 60 * TAU), v = Math.atan2(k[1] - W[1], k[0] - W[0]); lo = Math.min(lo, v); hi = Math.max(hi, v); } return ((hi - lo) * 180 / PI).toFixed(0) + '°, three times a turn of C'; });
    m.setView(-Rd - 4, -Rd - 4, W[0] + 18, Rd + 6);
    m.analysis = {
      input: { label: 'Cam C', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Crank', unit: '°', fn: mm => { const k = Kp(mm.phase()); return Math.atan2(k[1] - W[1], k[0] - W[0]) * 180 / PI; } }, { label: 'Slide', force: false /* an intermediate part: the load is on the crank */, unit: 'mm', fn: mm => x(mm.phase()) }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Groove’s steepest pressure angle', unit: '°', reduce: 'value', fn: () => pa * 180 / PI, warn: v => v > 50 ? 'The groove is very steep for a sliding follower: it will bind. Lengthen the moves (less rest) or reduce the lift.' : null }],
      notes: ['Three strokes out and back to each turn of C. The slide’s stroke (' + h.toFixed(1) + ' mm) is much less than the crank’s diameter, so the wheel rocks rather than turns.']
    };
  };
  S[398].params = [
    { key: 'r0', label: 'Groove, least radius', min: 6, max: 12, step: 0.5, value: 9, unit: 'mm' },
    { key: 'h', label: 'Lift of the lobes (the stroke)', min: 2, max: 7, step: 0.5, value: 4.5, unit: 'mm' },
    { key: 'dw', label: 'Rest at each end (share of a lobe)', min: 0, max: 0.3, step: 0.02, value: 0.16, unit: '' }
  ];
  S[398].note = 'With the short stroke Brown draws, the wheel’s crank can only rock, three times a turn of C; his "intermittent circular" is taken as that rocking with rests, which arcs of the groove struck from C’s centre give at the tips and hollows of the lobes.';
})();
