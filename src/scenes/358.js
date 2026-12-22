/* No. 358: traverse of a carriage made variable by a fusee: the band winds on a cone with a spiral groove, so the carriage's speed follows the cone's radius where the band acts. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure (plan): the fusee, a stepped cone with a spiral groove, on a shaft turned by a winch handle; a band from it
     runs (obliquely) to the carriage, which runs on its wheels along the bed. As the handle turns at a steady speed the band
     winds on in the groove, its point of winding travelling along the fusee, so the carriage is drawn along at the speed of
     the cone's surface at that point: slow at the small end, fast at the large end.
     Laid out here with the carriage running straight toward the fusee, square to its shaft, so the band's slant (the winding
     point travelling along the cone) shows as in Brown's figure. Exact: the band wound on is the integral of the radius over the
     turn (r grows uniformly with the turns, the groove being of even pitch along a straight cone); the free band runs from its
     winding point on the cone's edge to the carriage's hook. On the way back the handle is turned the other way and the carriage
     is drawn back (by a weight, not shown). */
  S[358] = m => {
    const { rS, rL, nTurns } = m.params, Lf = 24, xS = 12, xL = xS - Lf, pg = Lf / nTurns, TH = nTurns * TAU * 0.92;
    const xh = xS - 4, yF = 0;
    m.baseSpeed = 0.28;
    const th = t => TH * (0.5 - 0.5 * Math.cos(t));                                  // the handle's turn (out and back)
    const uOf = a => xS - 0.6 - pg * a / TAU, rOf = u => rS + (rL - rS) * (xS - u) / Lf;  // winding point and the radius there
    const b = (rL - rS) / Lf * pg / TAU, a0 = rOf(uOf(0));                            // r = a0 + b·theta along the groove
    const wound = a => a0 * a + b * a * a / 2, Ltot = wound(TH) + 24;
    const pose = t => { const a = th(t), u = uOf(a), r = rOf(u), F = Ltot - wound(a); return { a, u, r, F, yc: yF + r + Math.sqrt(F * F - (xh - u) ** 2) }; };
    const car = m.kin(xh, 0, 0, 2); car.label = 'carriage';
    m.draw(car, R => { R.rect(-16, 0, 32, 22, 'wood', 1.2); R.rect(-13, 3, 26, 16, 'paper', 0.8);
      for (const s of [-1, 1]) for (const y of [4, 18]) { R.rect(s * 16 - 1.5 + (s > 0 ? 1.5 : 0), y - 3, 3, 6, 'iron', 1); }
      R.rect(-1, -1.5, 2, 3, 'iron', 1); });
    m.script(car, t => ({ x: xh, y: pose(t).yc, a: 0 }));
    m.drawUnder(R => { for (const x of [xh - 16, xh + 16]) { R.line(x - 1.2, 12, x - 1.2, Ltot + rL + 26, 0.9); R.line(x + 1.2, 12, x + 1.2, Ltot + rL + 26, 0.9); }
      R.rect(xL - 2, -2, 4, 4, 'iron', 1); R.rect(xS + 3, -2, 4, 4, 'iron', 1); R.rect(xL - 14, -1, Lf + 22, 2, 'steel', 0.9); });
    m.drawOver(R => { const t = m.phase(), q = pose(t), g = R.g;
      // the fusee: a cone (plan) with its groove; the groove's lines run across as it turns
      const outline = [[xL, rL], [xS, rS], [xS, -rS], [xL, -rL]]; R.poly(outline, 'brass', 1.1);
      g.save(); R.path(outline); g.clip(); for (let k = -2; k < nTurns + 3; k++) { const x = xS - 0.6 - pg * (k + K.mod(q.a / TAU, 1)) ; if (x < xL - pg || x > xS + pg) continue; const r = rOf(x); R.line(x, -r, x - pg * 0.5, r, 0.6); } g.restore();
      // the band wound on: from the start of the groove up to the winding point
      g.save(); R.path(outline); g.clip(); const n = Math.floor(q.a / TAU * 2); for (let k = 0; k <= n; k++) { const x = xS - 0.6 - pg * k / 2; if (x < q.u) break; const r = rOf(x); R.line(x, -r, x - pg * 0.25, r, 1.6, 'band'); } g.restore();
      // the free band to the carriage's hook
      R.rope([[q.u, q.r], [xh, q.yc - 1.5]], 1);
      // the winch handle, its crank turning (seen in plan it swings to and fro across the shaft)
      const ch = Math.sin(q.a) * 6; R.rect(xL - 12, -1.2, 2.2, 2.4, 'iron', 1); R.line(xL - 11, 0, xL - 11, ch, 2.2); R.rect(xL - 15, ch - 1, 5, 2, 'wood', 1);
      R.text('carriage', xh, q.yc + 11, { size: 10 }); });
    // ---- what must hold
    const t = () => m.phase();
    m.touch('the band keeps its length: wound on + free = whole', () => { const q = pose(t()); let w = 0; const n = 400; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * q.a; w += rOf(uOf(a)) * q.a / n; } return Math.abs(w + Math.hypot(xh - q.u, q.yc - yF - q.r) - Ltot); }, 2e-3);
    m.touch('the band winds on at the cone’s edge, in the groove, between the fusee’s ends', () => { const q = pose(t()); return Math.max(0, q.u - xS, xL - q.u); }, 1e-9);
    m.touch('the carriage is drawn at the cone’s surface speed where the band acts, r × (band length ÷ its run toward the carriage)', () => { if (Math.abs(Math.sin(t())) < 0.15) return 0; const q = pose(t()), h = 1e-4, v = (pose(t() + h).yc - pose(t() - h).yc) / (th(t() + h) - th(t() - h)), Sx = Math.sqrt(q.F * q.F - (xh - q.u) ** 2);
      return Math.abs(v - (b + (-q.F * q.r + (xh - q.u) * (-pg / TAU)) / Sx)) / q.r; }, 1e-3);
    const kMean = (pose(PI - 0.1002).yc - pose(0.1002).yc) / (th(PI - 0.1002) - th(0.1002));
    m.rel('the carriage comes on toward the fusee as the band winds (mean rate over the winding)', () => th(t()), () => pose(t()).yc, kMean, 0.5, () => Math.sin(t()) > 0.1);
    m.setView(xL - 18, -rL - 4, xh + 22, Ltot + rL + 26);
    // the carriage's travel per turn of the handle at either end of the winding
    const ycOf = a => { const u = uOf(a), r = rOf(u), F = Ltot - wound(a); return yF + r + Math.sqrt(F * F - (xh - u) ** 2); }, perTurn = a => TAU * Math.abs(ycOf(a + 1e-3) - ycOf(a - 1e-3)) / 2e-3;
    m.analysis = {
      input: { label: 'Handle', unit: '°', fn: () => th(t()) * 180 / PI, effort: { force: 200, radius: 6, label: 'Hand on the handle' } }, cycle: TAU,
      outputs: [{ label: 'Carriage', unit: 'mm', fn: () => pose(t()).yc, driven: mm => Math.sin(mm.phase()) > 0 /* the winding stroke */ }, { label: 'Radius where the band acts', unit: 'mm', force: false /* a dimension, not a load */, fn: () => rOf(uOf(th(t()))) }],
      keys: ['travel', 'ratio'],
      notes: ['A turn of the handle moves the carriage ' + perTurn(1e-3).toFixed(0) + ' mm at the start and ' + perTurn(TH - 1e-3).toFixed(0) + ' mm where the winding stops. The band acts at radius ' + rS + ' at first and ' + rOf(uOf(TH)).toFixed(1) + ' at the end, as the fusee’s profile is cut; as the carriage comes near, the band also slants more, and that adds to the speed.', 'The force figures are for the winding stroke; on the way back the weight draws the carriage and the handle only lets the band out.']
    };
  };
  S[358].params = [
    { key: 'rS', label: 'Fusee, small end radius', min: 1.5, max: 5, step: 0.25, value: 3, unit: 'mm' },
    { key: 'rL', label: 'Fusee, large end radius', min: 4, max: 10, step: 0.25, value: 8, unit: 'mm' },
    { key: 'nTurns', label: 'Turns of the groove', min: 1.5, max: 4, step: 0.5, value: 2, unit: '' }
  ];
  S[358].feasible = p => p.rL <= p.rS + 0.5 ? 'The large end must be larger than the small end.' : null;
  S[358].note = 'Brown’s plan is hard to read; it is laid out here with the carriage running straight toward the fusee and drawn back by a weight (not shown) when the handle is turned back.';
})();
