/* No. 270: anti-friction bearing for a pulley: six rollers between the fixed axle and the pulley's bore. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's two views of one pulley: on the left as it is seen, the cover plate holding the ends of the six rollers' pins, the
     rollers showing through its middle round the axle; on the right with the cover off, the rollers between the axle and the bore
     of the pulley's boss. The axle stands; the pulley turns (anticlockwise, Brown's arrow) and the rollers roll on the axle and in the
     bore without slipping: their pins (and the cover that carries them) go round at bore/(bore + axle) of the pulley's speed, and
     each roller spins (in the same sense) at its centre's radius over its own. The rope runs over the pulley with its rim. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), R = 14, ra = P.ra, rr = P.rr, n = 6, d = ra + rr, Rh = d + rr, w = o.w ?? 0.6;
    const L = [-16, 0], Rt = [16, 0];
    const hub = t => w * t, cage = t => w * t * Rh / (Rh + ra), spin = t => cage(t) * d / rr;   // roller spin about its own centre (world)
    m.baseSpeed = 1;
    const ropes = (R2, C, t) => { const g = R2.g; for (const sx of [-1, 1]) { const x = C[0] + sx * (R + 0.7); R2.rect(x - 0.7, -24, 1.4, 24, 'wood', 0.9); g.save(); g.beginPath(); g.rect(x - 0.7, -24, 1.4, 24); g.clip();
      const tr = hub(t) * R * (sx > 0 ? 1 : -1); for (let k = 0; k < 30; k++) { const y = -24 + mod(tr + k * 1.4, 30 * 1.4) - 1.4; R2.line(x - 0.7, y, x + 0.7, y + 0.9, 0.6); } g.restore(); } };
    const pulley = (C, label) => { const p = m.kin(C[0], C[1], 0, 1); p.label = label;
      m.draw(p, R2 => { R2.circle(0, 0, R + 1.4, 'iron', 1.2); R2.circle(0, 0, R, null, 0.7); R2.circle(0, 0, Rh + 1.6, 'iron', 1); R2.line(Rh + 2, 0, R - 1, 0, 1.4); R2.circle(0, 0, Rh, 'paper', 1.1); });
      m.script(p, t => ({ x: C[0], y: C[1], a: hub(t) })); return p; };
    const pl = pulley(L, 'pulley (cover on)'), pr = pulley(Rt, 'pulley (cover off)');
    const rollers = C => [...Array(n)].map((_, k) => { const p = m.kin(0, 0, 0, 2); p.label = 'roller ' + (k + 1);
      m.draw(p, R2 => { R2.circle(0, 0, rr, 'steel', 1.1); R2.circle(0, 0, rr * 0.3, 'paper', 1); R2.line(rr * 0.35, 0, rr * 0.9, 0, 1.2); });
      m.script(p, t => { const a = cage(t) + k * TAU / n; return { x: C[0] + d * Math.cos(a), y: C[1] + d * Math.sin(a), a: spin(t) }; }); return p; });
    const rl = rollers(L), rrs = rollers(Rt);
    const cover = m.kin(L[0], L[1], 0, 3); cover.label = 'cover plate';
    m.draw(cover, R2 => { const g = R2.g; g.beginPath(); g.arc(0, 0, Rh + 0.8, 0, TAU); g.arc(0, 0, ra + 1.3, 0, TAU, true); R2.fillStroke('iron', 1.1);
      for (let k = 0; k < n; k++) { const a = k * TAU / n; R2.circle(d * Math.cos(a), d * Math.sin(a), 0.7, 'paper', 0.9); } });
    m.script(cover, t => ({ x: L[0], y: L[1], a: cage(t) }));
    m.drawUnder(R2 => { const t = m.phase(); ropes(R2, L, t); ropes(R2, Rt, t); });
    m.drawOver(R2 => { for (const C of [L, Rt]) { R2.circle(C[0], C[1], ra, 'steel', 1.2); R2.hatchPoly(window.MechKit.circlePts(ra, 24, C[0], C[1]), 1); R2.circle(C[0], C[1], ra, null, 1.2); }
      R2.arrowArc(L[0], L[1], R - 3.5, PI * 0.72, PI * 1.12); R2.text('cover on', L[0], R + 4, { size: 9 }); R2.text('cover off', Rt[0], R + 4, { size: 9 }); });
    // checks
    const pos = (p) => { const q = p.body.getPosition(); return [q.x, q.y]; };
    m.touch('each roller touches the axle and the bore', () => { let e = 0; for (const p of rrs) { const q = pos(p), r = Math.hypot(q[0] - Rt[0], q[1] - Rt[1]); e = Math.max(e, Math.abs(r - rr - ra), Math.abs(Rh - r - rr)); } return e; }, 1e-9);
    m.touch('the rollers clear each other', () => { let g = 1e9; for (let k = 0; k < n; k++) { const a = pos(rrs[k]), b = pos(rrs[(k + 1) % n]); g = Math.min(g, Math.hypot(a[0] - b[0], a[1] - b[1]) - 2 * rr); } return Math.max(0, -g); }, 1e-9);
    m.rel('the rollers’ pins go round at bore / (bore + axle) of the pulley’s speed', pr, mm => cage(mm.phase()), Rh / (Rh + ra), 1e-6);
    m.rel('each roller spins at its centre’s radius over its own (rolling on the axle)', mm => cage(mm.phase()), rrs[0], d / rr, 1e-6);
    m.touch('no slip in the bore: roller surface speed = bore surface speed', () => Math.abs(w * Rh / (Rh + ra) * d + w * Rh / (Rh + ra) * d / rr * rr - w * Rh), 1e-9);
    m.analysis = { force: false /* no force block: an anti-friction bearing. The wheels or rollers carry the shaft's weight and roll with it but transmit no torque */, input: { label: 'Pulley', unit: '°', fn: () => pr.body.getAngle() * 180 / PI }, outputs: [{ label: 'Rollers’ pins (cage)', unit: '°', fn: mm => cage(mm.phase()) * 180 / PI }, { label: 'A roller, about itself', unit: '°', fn: mm => (spin(mm.phase()) - cage(mm.phase())) * 180 / PI }], keys: ['ratio'] };
    m.setView(...(o.view || [-32, -24, 32, R + 6]));
  };
  S[270] = fn();
  S[270].params = [
    { key: 'ra', label: 'Axle radius', min: 3.1, max: 5, step: 0.1, value: 3.2, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 1, max: 3.2, step: 0.05, value: 3.1, unit: 'mm' }
  ];
  S[270].feasible = p => p.rr > (p.ra + p.rr) * Math.sin(Math.PI / 6) ? 'Six rollers that large will not go round an axle that small: they would overlap.' : 2 * p.rr + p.ra > 11.5 ? 'The rollers and axle are too large for the pulley’s boss.' : null;
})();
