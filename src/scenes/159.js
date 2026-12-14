/* No. 159: No. 158 with a cord over a pulley in place of the connecting-rod: the treadle pulls the cord, the cord turns the disk by its crank-pin. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, tangentLine, arcPts } = K;

  /* Brown's view: the disk on its standard at the left, a pulley hung above and to the right of it, the treadle pivoted at the right and
     reaching out to the left. The cord is made fast to the crank-pin on the disk's face, goes up over the pulley and down to an eye on the
     treadle. Treading pulls the crank-pin round towards the pulley; past that point the disk (a flywheel) runs on and draws the cord back,
     lifting the treadle. The cord stays taut, so its length is constant: the treadle's angle is found from that length (cord on true tangents
     to the pulley) for each angle of the disk, which is the phase. The pulley turns with the cord. Brown's crank-pin is set in to 8 so the
     treadle's swing stays clear of the floor. Parameters: r crank radius, C/rq pulley, T treadle pivot, Lt pivot to eye, Le treadle length. */
  const treadleCord = (o = {}) => m => {
    const Rd = o.Rd ?? 23, r = o.r ?? 8, C = o.C ?? [42, 44], rq = o.rq ?? 10, T = o.T ?? [86, -24], Lt = o.Lt ?? 42, Le = o.Le ?? 64, yG = o.yG ?? -50, a0 = o.a0 ?? -0.5, lamTop = o.lamTop ?? 167 * PI / 180;
    m.baseSpeed = o.speed ?? 1;
    const P = ph => [r * Math.cos(a0 + ph), r * Math.sin(a0 + ph)];
    const E = lam => [T[0] + Lt * Math.cos(lam), T[1] + Lt * Math.sin(lam)];
    const path = (ph, lam) => { const p = P(ph), e = E(lam), [, Q1] = tangentLine(p, 0, C, -rq), [Q2] = tangentLine(C, -rq, e, 0);
      const a1 = Math.atan2(Q1[1] - C[1], Q1[0] - C[0]), a2 = Math.atan2(Q2[1] - C[1], Q2[0] - C[0]); let wrap = a1 - a2; while (wrap < 0) wrap += TAU;
      const f1 = Math.hypot(Q1[0] - p[0], Q1[1] - p[1]), f2 = Math.hypot(e[0] - Q2[0], e[1] - Q2[1]);
      const toTop = a1 - PI / 2; // cord from the pin up to the top of the pulley
      return { p, e, Q1, Q2, a1, a2, len: f1 + rq * wrap + f2, sPin: f1 + rq * toTop }; };
    // the cord's length: with the crank-pin farthest from the pulley the treadle is at its top (lamTop)
    let far = 0, best = -1; for (let i = 0; i < 720; i++) { const ph = i / 720 * TAU, q = P(ph), d = Math.hypot(q[0] - C[0], q[1] - C[1]); if (d > best) { best = d; far = ph; } }
    const Lcord = path(far, lamTop).len;
    const lam = ph => { let lo = lamTop - 0.6, hi = lamTop + 1.2; for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (path(ph, mid).len > Lcord) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const s0 = path(0, lam(0)).sPin;
    let l0 = Infinity, l1 = -Infinity; for (let i = 0; i < 360; i++) { const v = lam(i / 360 * TAU); l0 = Math.min(l0, v); l1 = Math.max(l1, v); }

    m.drawUnder(R => { R.ground(Math.min(-Rd - 6, T[0] - Le - 6), yG, T[0] + 14, yG); const g = R.g;
      g.beginPath(); g.moveTo(-13, yG + 2.5); g.bezierCurveTo(-8, yG + 6, -7, -6, -7, 0); g.arc(0, 0, 7, PI, 0, true); g.bezierCurveTo(7, -6, 8, yG + 6, 13, yG + 2.5); g.closePath(); R.fillStroke('paper', 1.2); R.rect(-18, yG, 36, 2.5, 'paper', 1.1);
      g.beginPath(); g.moveTo(T[0] - 12, yG + 2.5); g.bezierCurveTo(T[0] - 6, yG + 6, T[0] - 6, T[1] - 4, T[0] - 6, T[1]); g.arc(T[0], T[1], 6, PI, 0, true); g.bezierCurveTo(T[0] + 6, T[1] - 4, T[0] + 6, yG + 6, T[0] + 12, yG + 2.5); g.closePath(); R.fillStroke('paper', 1.2); R.rect(T[0] - 15, yG, 30, 2.5, 'paper', 1.1);
      R.line(C[0], C[1], C[0], C[1] + rq + 6, 1.6); R.ground(C[0] + 7, C[1] + rq + 6, C[0] - 7, C[1] + rq + 6); });
    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'paper', 1.3); R.circle(0, 0, 2.6, 'steel', 1); R.circle(r, 0, 2.2, 'steel', 1); R.circle(r, 0, 0.8, 'paper', 0.8); });
    m.script(disk, ph => ({ x: 0, y: 0, a: a0 + ph }));
    m.drawOver(R => { const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); const y1 = -Math.sqrt(Rd * Rd - 49); g.moveTo(-7, y1); g.lineTo(-7, 0); g.arc(0, 0, 7, PI, 0, true); g.lineTo(7, y1); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.9); g.stroke(); g.restore(); });
    const treadle = m.kin(T[0], T[1], 0, 2); treadle.label = 'treadle';
    m.draw(treadle, R => { R.rect(0, -1.6, Le, 3.2, 'wood', 1.1); R.circle(Lt, -2.6, 1.6, null, 1.1); R.circle(0, 0, 2.4, 'wood', 1); });
    m.script(treadle, ph => ({ x: T[0], y: T[1], a: lam(ph) }));
    m.addPin(treadle, m.ground, T[0], T[1]); m.addPin(disk, m.ground, 0, 0);
    const pul = m.kin(C[0], C[1], 0, 2); pul.label = 'pulley';
    m.draw(pul, R => R.pulley(rq, 'iron', 0));
    m.script(pul, ph => ({ x: C[0], y: C[1], a: (path(ph, lam(ph)).sPin - s0) / rq }));
    m.addPin(pul, m.ground, C[0], C[1]);
    m.drawOver(R => { const ph = m.phase(), q = path(ph, lam(ph));
      R.rope([q.p, q.Q1], 1.1); R.rope(arcPts(C[0], C[1], rq, q.a1, q.a1 - ((q.a1 - q.a2) % TAU + TAU) % TAU, 12), 1.1); R.rope([q.Q2, q.e], 1.1);
      const d = lam(ph + 0.01) - lam(ph); R.text(Math.abs(d) < 1e-4 ? '' : d > 0 ? 'treadle trodden down: the cord pulls the crank-pin round' : 'the disk runs on and draws the treadle up', (T[0] + 14 - Rd - 6) / 2, yG - 7, { size: 10.5 }); });

    // checks
    m.touch('the cord keeps its length', mm => { const ph = mm.phase(); return path(ph, treadle.body.getAngle()).len - Lcord; }, 1e-3);
    m.touch('the pulley turns with the cord (no slip)', mm => { const d = pul.body.getAngle() - (path(mm.phase(), lam(mm.phase())).sPin - s0) / rq; return Math.atan2(Math.sin(d), Math.cos(d)); }, 1e-6);
    m.rel('one turn of the disk for each tread', mm => mm.phase(), disk, 1, 0.01);
    m.touch('the treadle stays clear of the floor', () => { const a = treadle.body.getAngle(); return Math.max(0, yG + 1.6 - (T[1] + Le * Math.sin(a))); }, 1e-6);
    m.measure('Treadle swing', () => ((l1 - l0) * 180 / PI).toFixed(0) + '° for one turn of the disk');
    m.analysis = {
 input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Treadle', unit: '°', fn: mm => lam(mm.phase()) * 180 / PI, reverse: true, effort: { force: 300, radius: Le - 8, label: 'Foot near the treadle’s end' },
        driven: mm => lam(mm.phase() + 1e-4) > lam(mm.phase() - 1e-4) /* trodden down: the cord pulls */ }], keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The cord only pulls: the foot drives the disk while the treadle is trodden down, and the disk, as a fly-wheel, draws the treadle up again. So the force block counts the down strokes alone: it takes the foot’s force near the treadle’s end and gives the torque on the disk.'] };
    m.setView(Math.min(-Rd - 6, T[0] - Le - 6), yG - 12, T[0] + 14, C[1] + rq + 9);
  };
  S[159] = m => treadleCord(m.params)(m);
  S[159].params = [
    { key: 'r', label: 'Crank-pin radius', min: 4, max: 12, step: 0.5, value: 8, unit: 'mm' },
    { key: 'Lt', label: 'Treadle pivot to the cord’s eye', min: 30, max: 56, step: 1, value: 42, unit: 'mm' },
    { key: 'rq', label: 'Pulley radius', min: 6, max: 14, step: 0.5, value: 10, unit: 'mm' }
  ];
})();
