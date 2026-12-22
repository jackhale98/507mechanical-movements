/* No. 433: horizontal water-wheel: inclined vanes on a vertical shaft, struck by a jet from an inclined trough. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure, an elevation: the vertical shaft hung from a step at the top of the frame, the wheel of inclined vanes at its
     foot, and an inclined trough (spout) whose jet strikes the vanes on the near side; the water falls away below. The near side
     moves the way the jet runs (to the left), so seen from above the wheel turns clockwise. The vanes are tilted so that the jet
     strikes their upper faces: each vane's upper edge leads. An impulse wheel does best when its vanes run at about half the
     jet's speed along their path; the wheel is shown so. */
  S[433] = m => {
    const { R0, n, tilt, kv } = m.params, r0 = R0 * 0.18, hv = 5, yW = -14, yTop = 40, tl = Math.tan(tilt * PI / 180) * hv / 2, w = 1;
    const beta = (t, k) => k * TAU / n - w * t;                       // plan angle of each vane from the line towards the viewer
    const kz = 0.32;                                                   // seen a little from above: depth shows as a drop
    const bh = Math.asin(0.62), jetHit = [R0 * 0.62 + 1.2, yW + hv / 2 - kz * R0 * Math.cos(bh) + 0.6];   // where the jet meets the near vanes
    const u = w * R0 * 0.62, v = u / kv;                             // the vanes' speed there; the jet's speed along its path (horizontal part ~ cos 20°)
    const jetDir = [-Math.cos(0.5), -Math.sin(0.5)], nz = [jetHit[0] - jetDir[0] * 14, jetHit[1] - jetDir[1] * 14];
    m.baseSpeed = 0.9;
    const vane = (R, t, k) => { const b = beta(t, k), sb = Math.sin(b), cb = Math.cos(b), tx = -cb;   // tangential direction of motion, projected
      const P = (r, y, off) => [r * sb + off * tx, y - kz * (r * cb + off * sb)];
      const q = [P(r0, yW + hv / 2, tl), P(R0, yW + hv / 2, tl), P(R0, yW - hv / 2, -tl), P(r0, yW - hv / 2, -tl)];
      R.poly(q, cb > 0 ? 'wood' : 'wood', 1); if (cb > 0) R.line(q[0][0], q[0][1], q[1][0], q[1][1], 1.4); };
    m.drawUnder(R => { const t = m.phase();
      // the frame: the beam over with the step, the ground under
      R.rect(-36, yTop, 72, 3, 'wood', 1.1); R.line(-36, yTop - 0.6, 36, yTop - 0.6, 1.4); R.poly([[-4, yTop], [4, yTop], [2.5, yTop - 3], [-2.5, yTop - 3]], 'iron', 1.1);
      for (let k = 0; k < n; k++) if (Math.cos(beta(t, k)) <= 0) vane(R, t, k);      // the far vanes, behind the shaft
    });
    const shaft = m.kin(0, 0, 0, 2); shaft.label = 'shaft and wheel';
    m.draw(shaft, R => {});
    m.script(shaft, t => ({ x: 0, y: 0, a: 0 }));
    m.drawOver(R => { const t = m.phase();
      // the shaft, its foot (the hub) and a mark on it so its turning shows
      R.poly([[-1.6, yTop - 3], [1.6, yTop - 3], [2.2, yW + hv / 2], [-2.2, yW + hv / 2]], 'steel', 1.1); R.poly([[-1.6, yTop - 3], [0, yTop - 6], [1.6, yTop - 3]], 'steel', 1);
      const mk = Math.sin(-w * t) * 1.8; if (Math.cos(-w * t) > 0) R.line(mk, yTop - 10, mk, yW + 6, 1.2);
      R.rect(-r0, yW - hv / 2 - 0.8, 2 * r0, hv + 1.6, 'iron', 1.1);
      for (let k = 0; k < n; k++) if (Math.cos(beta(t, k)) > 0) vane(R, t, k);       // the near vanes, in front
      // the trough and its jet
      const a = Math.atan2(-jetDir[1], -jetDir[0]), c = Math.cos(a), s = Math.sin(a), tr = (x, y) => [nz[0] + x * c - y * s, nz[1] + x * s + y * c];
      R.poly([tr(0, -2), tr(16, -2), tr(16, 3.4), tr(0, 3.4)], 'wood', 1.1); R.poly([tr(0, -1.2), tr(16, -1.2), tr(16, 2.4), tr(0, 2.4)], 'paper', 0.6);
      const g = R.g; g.save(); g.fillStyle = R.col('water'); R.path([tr(0, -1.2), tr(16, -1.2), tr(16, 0.6), tr(0, 0.6)]); g.fill(); g.restore();
      const L = Math.hypot(jetHit[0] - nz[0], jetHit[1] - nz[1]); g.save(); g.strokeStyle = R.col('water'); g.lineWidth = R.lw(4); g.beginPath(); g.moveTo(nz[0], nz[1]); g.lineTo(jetHit[0], jetHit[1]); g.stroke();
      g.setLineDash([R.lw(1.5), R.lw(6)]); g.lineDashOffset = -t * v; g.strokeStyle = R.col('paper'); g.lineWidth = R.lw(1.2); g.stroke(); g.restore();
      // the spent water falling from the vanes
      g.save(); g.fillStyle = R.col('water'); for (let i = 0; i < 26; i++) { const f = K.mod(i * 0.137 + t * 0.9, 1), x = jetHit[0] - 2 - 10 * K.mod(i * 0.61, 1) - 5 * f, y = jetHit[1] - hv - 1 - f * f * 16; g.beginPath(); g.arc(x, y, 0.45, 0, TAU); g.fill(); } g.restore();
      R.ground(-36, yW - 24, 36, yW - 24);
      R.arrowArc(0, yW - 12, 6, -0.15 * PI, -0.85 * PI);
      R.text('near side moves left, with the jet', 0, yW - 28.5, { size: 8.5 }); });
    // ---- what must hold
    const vx = (t, k) => { const d = 1e-4; return (R0 * 0.62 * Math.sin(beta(t + d, k)) - R0 * 0.62 * Math.sin(beta(t - d, k))) / (2 * d); };
    m.touch('the vanes on the near side run the way the jet does (to the left)', mm => { const t = mm.phase(); let bad = 0; for (let k = 0; k < n; k++) { const b = beta(t, k); if (Math.cos(b) > 0.9 && vx(t, k) >= 0) bad = 1; } return bad; }, 0.5);
    m.touch('each vane leans with its upper edge leading, so the jet strikes its upper face', () => tl > 0 ? 0 : 1, 0.5);
    m.rel('vanes at the jet run at the set fraction of the jet’s speed', mm => mm.phase() * v, mm => -mm.phase() * w * R0 * 0.62, -kv, 1e-6);
    m.measure('Vane speed ÷ jet speed at the strike', () => (u / v).toFixed(2));
    m.setView(-38, yW - 31, 44, yTop + 5);
    // the jet (0.5 rad below the level) on flat vanes leaning tl: they take the part of its speed square to them. Its push along the path is
    // cos(tl) (cos(tl - 0.5) - k cos(tl)) of its momentum, and the work k times twice that of its energy: best at k = cos(tl - 0.5) / 2 cos(tl).
    // Each vane is struck from when it comes into the jet until the next vane cuts it off
    const ta = tilt * PI / 180, push = Math.cos(ta) * (Math.cos(ta - 0.5) - kv * Math.cos(ta)), kBest = Math.cos(ta - 0.5) / 2 / Math.cos(ta), pitch = TAU / n, edge = Math.min(pitch, 2.4 / (R0 * 0.62));
    const share = d => K.clamp(d / edge + 0.5, 0, 1) - K.clamp((d - pitch) / edge + 0.5, 0, 1);   // d: how far the vane has gone past the jet
    const onVane = t => 100 * push * share(K.wrap(w * t + bh));
    m.analysis = {
      force: false, // no force block: water drives the wheel: the input here is the wheel itself and the output a part of it, carrying no load of its own
      input: { label: 'Wheel (clockwise from above)', unit: '°', fn: mm => mm.phase() * w * 180 / PI },
      outputs: [{ label: 'Push on one vane along its path, share of the jet’s momentum', unit: '%', fn: mm => onVane(mm.phase()) }],
      keys: [],
      extra: [{ label: 'Push on a vane at its greatest, of the jet’s momentum', unit: '%', reduce: 'max', fn: mm => onVane(mm.phase()) }, { label: 'Each vane is struck through', unit: '°', reduce: 'value', fn: () => 360 / n }, { label: 'Jet’s energy given to the vanes (ideal)', unit: '%', reduce: 'value', fn: () => 200 * push * kv }, { label: 'Best vane speed ÷ jet speed for this lean', unit: '', reduce: 'value', fn: () => kBest }],
      notes: ['The jet strikes only the vanes passing under it: a small, simple wheel (the old Norse or tub mill) that turns the millstone directly on its own shaft, with no gearing.', 'The push is given as a share of the jet’s momentum: each vane takes the whole jet only from when it comes into it until the next one cuts it off.', 'Ideally the water leaves the vanes with no speed left: that needs the vanes to run at half the jet’s speed and turn the water right back; flat inclined vanes turn it only partly, so such wheels rarely give more than about a third of the water’s power.']
    };
  };
  S[433].params = [
    { key: 'R0', label: 'Wheel radius', min: 16, max: 32, step: 1, value: 26, unit: 'mm' },
    { key: 'n', label: 'Vanes', min: 8, max: 24, step: 1, value: 16, unit: '' },
    { key: 'tilt', label: 'Vanes’ lean from upright', min: 15, max: 60, step: 1, value: 35, unit: '°' },
    { key: 'kv', label: 'Vanes’ speed ÷ jet’s speed', min: 0.1, max: 0.9, step: 0.02, value: 0.46, unit: '' }
  ];
})();
