/* No. 121: a rod rocks a disk; a click on the disk feeds a cog-wheel on the same centre round one tooth per stroke (planing-machine feed). Parametric (Tune panel): teeth on the cog-wheel, swing of the disk. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, cc } = K;
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* Brown's view: the disk-wheel face on, the cog-wheel in front of it on the same shaft, the click pivoted on the disk at the top left
     with its nose in the teeth, and the rod pinned to the disk at the right. The rod goes up and down; on its down stroke the disk turns
     clockwise and the click pushes the cog-wheel with it; on the up stroke the click's bevelled back rides over the teeth and the
     cog-wheel stands (held by the friction of the feed it drives). Parameters: z teeth, the disk's swing in teeth (swing),
     so the feed is swing - 0.5 teeth per stroke (the click drops half a tooth behind the next face). */
  const clickFeed = (o = {}) => m => {
    const Pm = m.params, z = Pm.z ?? o.z ?? 24, Rt = o.Rt ?? 24, Rr = o.Rr ?? 20.5, Rd = o.Rd ?? 40, swing = Pm.feed != null ? Pm.feed + 0.5 : o.swing ?? 1.5, nf = swing - 0.5; // teeth fed per stroke: a whole number, so the click always drops half a tooth behind a face
    const p = TAU / z, A = swing * p / 2;
    // the tooth outline (wheel frame): top, steep flank down, root, steep flank up; f = fraction of the pitch
    const rW = psi => { const f = mod(psi, p) / p; return f < 0.4 ? Rt : f < 0.5 ? Rt - (Rt - Rr) * (f - 0.4) / 0.1 : f < 0.9 ? Rr : Rr + (Rt - Rr) * (f - 0.9) / 0.1; };
    const outline = []; for (let i = 0; i < z * 40; i++) { const t = i / (z * 40) * TAU; outline.push([rW(t) * Math.cos(t), rW(t) * Math.sin(t)]); }
    const L = o.L ?? 22, P0 = o.P0 ?? rot([Math.hypot(22, L), 0], deg(115)); // click pivot on the disk (disk frame, at rest) and its length to the nose
    const pin0 = o.pin ?? [28.5, -7.5], Lr = o.Lr ?? 48, xg = pin0[0]; // rod's pin on the disk; the rod's top runs in a guide over the pin
    const D = t => A * Math.cos(t); // disk angle: the down stroke (t in [0, PI]) turns it clockwise
    // the nose against the face, at the root: its angle in the disk frame
    const tipPush = cc(P0, L, [0, 0], Rr, 1), aPush = Math.atan2(tipPush[1], tipPush[0]);
    const W0 = aPush + A - 0.5 * p - (0.5 * p + 0.004);
    const travel = t => A - D(t); // clockwise travel of the disk in the current stroke
    const W = t => { const c = Math.floor(t / TAU), u = t - c * TAU; const pushed = u <= PI ? Math.max(0, travel(u) - 0.5 * p) : nf * p; return W0 - c * nf * p - pushed; };
    const pushing = t => { const u = mod(t, TAU); return u > 0.05 && u < PI - 0.05 && travel(u) > 0.5 * p + 0.01; };
    const returning = t => mod(t, TAU) > PI + 0.02 && mod(t, TAU) < TAU - 0.02;
    // the click in its own frame (x from the pivot to the nose's point): a body, a hub, and a nose with a square front and a bevelled back
    const clk = [[0, -2.4], [L - 2.4, 4.4], [L - 0.4, 0], [L, 0], [L + 0.2, 4.4], [L + 1.4, 4.6], [L + 1.4, 7.6], [0, 2.4]], nose = clk.slice(1, 5);
    const segDist = (Q, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], u = Math.max(0, Math.min(1, ((Q[0] - A[0]) * dx + (Q[1] - A[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(Q[0] - A[0] - u * dx, Q[1] - A[1] - u * dy); };
    const toWorld = (P, a, pts) => pts.map(([x, y]) => [P[0] + x * Math.cos(a) - y * Math.sin(a), P[1] + x * Math.sin(a) + y * Math.cos(a)]);
    const sample = pts => { const o = []; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length]; for (let k = 0; k < 6; k++) o.push([A[0] + (B[0] - A[0]) * k / 6, A[1] + (B[1] - A[1]) * k / 6]); } return o; };
    const clkS = sample(clk);
    // how far into the teeth the click reaches (positive = into metal) with its point at radius r
    const depth = (P, w, r) => { const q = cc(P, L, [0, 0], r, 1), a = Math.atan2(q[1] - P[1], q[0] - P[0]), kq = Math.round((Math.atan2(q[1], q[0]) - w) / p); let worst = -1e9; // kq: the tooth nearest the nose
      for (const [x, y] of toWorld(P, a, clkS)) worst = Math.max(worst, rW(Math.atan2(y, x) - w) - Math.hypot(x, y));
      const nw = toWorld(P, a, nose); // tooth corners against the nose: signed distance, positive inside
      for (let k = kq - 3; k <= kq + 3; k++) for (const f of [0, 0.4]) { const ps = w + (k + f) * p, X = Rt * Math.cos(ps), Y = Rt * Math.sin(ps);
        if (Math.hypot(X - q[0], Y - q[1]) > 7) continue; let dmin = 1e9;
        for (let i = 0; i < nw.length; i++) dmin = Math.min(dmin, segDist([X, Y], nw[i], nw[(i + 1) % nw.length]));
        worst = Math.max(worst, K.pointIn(nw, X, Y) ? dmin : -dmin); }
      return worst; };
    // the click is pressed down onto the teeth: come down from above the tips to the first radius where it meets metal
    let tipT = NaN, tipV = null; // the last answer: the checks and the drawing ask for the same moment
    const tip = t => tipT === t ? tipV : (tipT = t, tipV = tip0(t));
    const tip0 = t => { const P = rot(P0, D(t)), w = W(t), clear = r => depth(P, w, r) <= 1e-4;
      let lo = Rt + 0.6; while (lo > Rr && clear(lo - 0.4)) lo -= 0.4; let hi = lo; lo = Math.max(Rr, lo - 0.4);
      if (clear(lo)) hi = lo; else for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (clear(mid)) hi = mid; else lo = mid; }
      const q = cc(P, L, [0, 0], hi, 1); return { P, q, r: hi, gap: depth(P, w, hi) }; };
    m.baseSpeed = 1.1;

    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'iron', 1.3); R.circle(0, 0, Rd - 1.6, null, 0.6); R.circle(pin0[0], pin0[1], 3.4, 'iron', 1); });
    m.script(disk, t => ({ x: 0, y: 0, a: D(t) }));
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'cog-wheel';
    m.draw(wheel, R => { R.poly(outline, 'brass', 1.1); R.circle(0, 0, Rr - 4, null, 0.6); R.circle(0, 0, 9, 'brass', 1.1); R.line(9, 0, Rr - 4, 0, 1.6); });
    m.script(wheel, t => ({ x: 0, y: 0, a: W(t) }));
    m.addPin(disk, m.ground, 0, 0);

    m.drawOver(R => {
      const t = m.phase(), { P, q } = tip(t), g = R.g;
      // the shaft, cut through
      R.circle(0, 0, 5, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(5, 24), 1); R.circle(0, 0, 5, null, 1.1);
      // the click: a double-nosed piece; the working nose is down in the teeth, the other (for reversing) stands clear
      const a = Math.atan2(q[1] - P[1], q[0] - P[0]);
      g.save(); g.translate(P[0], P[1]); g.rotate(a);
      R.poly([[-1.4, 2], [-6.5, 9.5], [-9, 8], [-2.6, -1]], 'steel', 1.1); // the other nose, thrown up, for feeding the other way
      R.poly(clk, 'steel', 1.1); R.circle(0, 0, 3, 'steel', 1); g.restore();
      R.circle(P[0], P[1], R.lw(3.2), 'paper', 1);
      // the rod: pinned to the disk, its top in a vertical guide
      const pin = rot(pin0, D(t)), top = [xg, pin[1] + Math.sqrt(Lr * Lr - (xg - pin[0]) ** 2)];
      R.rect(xg - 4.2, Rd + 2, 1.4, 12, 'paper', 1); R.hatchRect(xg - 4.2, Rd + 2, 1.4, 12, 1); R.rect(xg + 2.8, Rd + 2, 1.4, 12, 'paper', 1); R.hatchRect(xg + 2.8, Rd + 2, 1.4, 12, 1);
      g.save(); g.translate(pin[0], pin[1]); g.rotate(Math.atan2(top[1] - pin[1], top[0] - pin[0])); R.link(Lr + 6, 4.2, 'steel', [0], null, []); g.restore();
      R.circle(pin[0], pin[1], R.lw(3.4), 'paper', 1);
      const u = mod(t, TAU);
      R.text(pushing(t) ? 'rod down: the click carries the cog-wheel round' : u > PI ? 'rod up: the click rides back over the teeth' : 'rod down: the click takes up its slack', 0, -Rd - 7, { size: 10.5 });
    });

    m.rel('while the click pushes, the cog-wheel turns with the disk (clockwise)', disk, wheel, 1, 0.02, mm => pushing(mm.phase()));
    m.rel('while the rod rises, the cog-wheel stands', disk, wheel, 0, 0.02, mm => returning(mm.phase()));
    m.touch('the click rests on the teeth (no gap, no overlap)', mm => { const { gap } = tip(mm.phase()); return Math.abs(gap) < 0.05 ? 0 : gap; }, 0.05);
    m.touch('while pushing, the nose bears at the root against a tooth face', mm => { const t = mm.phase(); if (!pushing(t)) return 0; const { q } = tip(t); return Math.hypot(q[0], q[1]) - Rr; }, 0.05);
    m.measure('Feed per stroke', () => nf + (nf === 1 ? ' tooth' : ' teeth') + ' of ' + z);
    m.setView(-Rd - 6, -Rd - 12, Rd + 10, Rd + 16);
    m.analysis = {
      input: { label: 'Disk', unit: '°', fn: () => disk.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Cog-wheel', unit: '°', fn: () => wheel.body.getAngle() * 180 / PI }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Feed per stroke, in teeth', unit: '', reduce: 'value', fn: () => nf, digits: 0 },
        { label: 'Feed per stroke', unit: '°', reduce: 'value', fn: () => (swing - 0.5) * 360 / z, digits: 1 }]
    };
  };
  S[121] = clickFeed();
  S[121].params = [
    { key: 'z', label: 'Teeth on the cog-wheel', min: 16, max: 40, step: 1, value: 24, unit: '' },
    { key: 'feed', label: 'Teeth fed per stroke (the disk swings half a tooth more)', min: 1, max: 4, step: 1, value: 1, unit: '' }
  ];
})();
