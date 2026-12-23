/* No. 254. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  // a ring of hatching: a shaft or spindle cut through, as Brown draws it
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };
  /* ---------------- 254: sprocket wheel ----------------
     Brown draws the wheel edge-on: forked (Y-shaped) teeth round the rim. Here the wheel is shown face-on so the chain can be seen on it, with
     Brown's edge view beside it. The chain is ordinary link chain: every other link stands in the plane of the wheel and drops into the slot of
     a forked tooth; the links between lie flat across the rim between the teeth, so the teeth drive the chain link by link. */
  S[254] = m => {
    const P = m.params, N = P.N ?? 10, p = P.p ?? 5.5, W = [-14, 6], Rp = N * 2 * p / TAU, Rr = Rp - 2.6, Rt = Rp + 3.2, ybot = Math.min(-46, W[1] - Rt - 26), h = W[1] - ybot;
    const w = 0.5, th = t => -w * t; // clockwise: the chain rises on the left, runs over the top and goes down on the right
    const T0 = PI + h / Rp; // a standing link sits in every fork
    const Lpath = 2 * h + PI * Rp;
    const at = sg => { // point and direction on the chain's path at arc length sg (from the bottom of the left run)
      if (sg < h) return [[W[0] - Rp, ybot + sg], PI / 2];
      if (sg < h + PI * Rp) { const a = PI - (sg - h) / Rp; return [[W[0] + Rp * Math.cos(a), W[1] + Rp * Math.sin(a)], a - PI / 2]; }
      return [[W[0] + Rp, W[1] - (sg - h - PI * Rp)], -PI / 2]; };
    m.baseSpeed = 1;
    const wheel = m.kin(W[0], W[1], 0, 1); wheel.label = 'sprocket';
    // a tooth seen face-on: its two prongs stand one in front of the other, so it shows as one tapered tooth with the fork's notch at its tip
    const prong = [[Rp - 1.2, -1.7], [Rt, -1.3], [Rt - 0.2, -0.35], [Rt - 1.1, 0], [Rt - 0.2, 0.35], [Rt, 1.3], [Rp - 1.2, 1.7]];
    const tooth = R => { R.poly([[Rr - 0.5, -2.1], [Rp - 1.2, -1.7]].concat(prong.slice(1, -1), [[Rp - 1.2, 1.7], [Rr - 0.5, 2.1]]), 'iron', 1); };
    m.draw(wheel, R => { R.circle(0, 0, Rr, 'iron', 1.2); R.circle(0, 0, Rr - 2, null, 0.6);
      for (let i = 0; i < 5; i++) { R.g.save(); R.g.rotate(i * TAU / 5); R.rect(3, -1.1, Rr - 4.5, 2.2, 'iron', 0.8); R.g.restore(); }
      for (let j = 0; j < N; j++) { R.g.save(); R.g.rotate(T0 + j * TAU / N); tooth(R); R.g.restore(); }
      R.circle(0, 0, 3.4, 'iron', 1); });
    m.script(wheel, t => ({ x: W[0], y: W[1], a: th(t) }));
    const shiftOf = t => -th(t) * Rp; // chain travel along its path
    m.drawOver(R => { const t = m.phase(), sh = mod(shiftOf(t), 2 * p), g = R.g;
      shaftSection(R, W[0], W[1], 2);
      for (let k = -2; k * p < Lpath + 2 * p; k++) { const sg = sh + k * p; if (sg < 0 || sg > Lpath) continue; const [q, dir] = at(sg);
        g.save(); g.translate(q[0], q[1]); g.rotate(dir);
        if (mod(k, 2) === 0) { // standing link: an oval ring in the plane of the wheel, held in the fork
          g.beginPath(); g.ellipse(0, 0, p / 2 + 1.3, 2.2, 0, 0, TAU); g.ellipse(0, 0, p / 2 - 0.2, 0.9, 0, 0, TAU, true); R.fillStroke('steel', 1);
        } else { R.rect(-p / 2 - 1.3, -0.65, p + 2.6, 1.3, 'steel', 0.9); } // flat link, seen edge-on
        g.restore(); }
      // the fork's prongs stand in front of the link they hold
      const a = th(t); for (let j = 0; j < N; j++) { const ang = a + T0 + j * TAU / N; g.save(); g.translate(W[0], W[1]); g.rotate(ang); R.poly(prong, 'iron', 0.9); g.restore(); }
      // Brown's edge view: the rim from the side, forked teeth seen on the near half
      const X = Math.max(36, W[0] + Rt + 17), Y = W[1], fw = 3;
      R.rect(X - 14, Y - 1.6, 28, 3.2, 'steel', 1);
      R.rect(X - fw - 2, Y - 4.5, 2 * fw + 4, 9, 'iron', 1);
      R.rect(X - fw, Y - Rr, 2 * fw, 2 * Rr, 'iron', 1.1);
      for (let j = 0; j < N; j++) { const ang = a + T0 + j * TAU / N, c = Math.cos(ang), sn = Math.sin(ang); if (c < -0.05 && Math.abs(sn) < 0.97) continue;
        const yb = Y + Rr * sn, ym = Y + (Rp + 0.6) * sn, yt = Y + Rt * sn, prong = Math.abs(sn) > 0.3 ? 1.8 : 1.4;
        R.line(X, yb, X, ym, 1.6); R.line(X, ym, X - prong, yt, 1.4); R.line(X, ym, X + prong, yt, 1.4); }
      R.text('edge view', X, Y - Rt - 6, { size: 10 });
    });
    m.rel('chain moves with the pitch circle (Rp per radian)', mm => -th(mm.phase()), mm => shiftOf(mm.phase()), Rp, 0.01);
    m.touch('every link on the wheel that stands upright sits in a fork', mm => { const t = mm.phase(), sh = mod(shiftOf(t), 2 * p); let worst = 0;
      for (let k = -2; k * p < Lpath; k += 2) { const sg = sh + k * p; if (sg < h + 0.5 || sg > h + PI * Rp - 0.5) continue; const a = PI - (sg - h) / Rp;
        const off = mod(a - (th(t) + T0) + PI / N, TAU / N) - PI / N; worst = Math.max(worst, Math.abs(off) * Rp); } return worst; }, 0.01);
    m.measure('Chain travel per turn', () => 2 * N + ' links (' + (2 * N * p).toFixed(0) + ' mm)');
    m.analysis = { input: { label: 'Sprocket, clockwise', unit: '°', fn: () => -wheel.body.getAngle() * 180 / PI }, outputs: [{ label: 'Chain, driven', unit: 'mm', fn: mm => shiftOf(mm.phase()) }], keys: ['ratio'],
      extra: [{ label: 'Pitch radius', unit: 'mm', reduce: 'value', fn: () => Rp }, { label: 'Links gone over in a turn', unit: '', reduce: 'value', fn: () => 2 * N, digits: 0 }],
      notes: ['The chain is taken as lying on the pitch circle; bending only at its joints, it really moves a little unevenly, less so the more links there are to the round (see No. 227).'] };
    m.setView(Math.min(-38, W[0] - Rt - 7), ybot, Math.max(36, W[0] + Rt + 17) + 16, Math.max(30, W[1] + Rt + 6));
  };
  S[254].params = [
    { key: 'N', label: 'Forked teeth', min: 7, max: 16, step: 1, value: 10, unit: '' },
    { key: 'p', label: 'Link pitch', min: 4.5, max: 7, step: 0.25, value: 5.5, unit: 'mm' }
  ];
})();
