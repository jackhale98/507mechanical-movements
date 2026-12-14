/* No. 374: rotary motion from a treadle by an endless band running round a roller on the treadle and an eccentric on the shaft. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure: the eccentric (a disc fast on the shaft, off its centre), the treadle pivoted at its right end with a roller part
     way along, and an endless band round the eccentric and the roller. An open band round two circles has a fixed length only if
     their centres keep a fixed distance; so, kept taut (by the foot on the down stroke and by the flywheel's pull on the up), the band
     is a connecting rod from the eccentric's centre to the roller's: a crank and rocker. The shaft is run steadily here (a flywheel
     is assumed: the treadle cannot start it from the two dead points). The eccentric turns inside the band; the band, free to creep
     round on the roller, goes round with the eccentric's surface relative to the line of centres, and the roller turns with it. */
  S[374] = m => {
    const { e, D, a } = m.params, O = [0, 10], Re = 11, rr = 2.5, P = [15, -32], af = 46;
    const E = f => [O[0] + e * Math.cos(f), O[1] + e * Math.sin(f)];
    const Tp = f => K.cc(E(f), D, P, a, 1)[0] < P[0] ? K.cc(E(f), D, P, a, 1) : K.cc(E(f), D, P, a, -1);
    const tau = f => { const t = Tp(f); return Math.atan2(t[1] - P[1], t[0] - P[0]); };
    const gam = f => { const ee = E(f), t = Tp(f); return Math.atan2(t[1] - ee[1], t[0] - ee[0]); };
    const unwrapG = f => { let g = gam(f), g0 = gam(0); return g0 + K.wrap(g - g0); };
    const circ = f => Re * (f - unwrapG(f));                                 // band creep: the eccentric's surface relative to the line of centres
    const rA = f => unwrapG(f) + circ(f) / rr;
    const loop = f => K.loopPath([{ c: E(f), r: Re, s: 1 }, { c: Tp(f), r: rr, s: 1 }]);
    const L0 = loop(0).len;
    m.baseSpeed = 0.9;
    const sh = m.kin(O[0], O[1], 0, 2); sh.label = 'shaft and eccentric';
    m.draw(sh, R => { R.circle(e, 0, Re, 'iron', 1.2); R.circle(e, 0, Re - 1.4, null, 0.6); R.circle(0, 0, 2.4, 'steel', 1.1); R.circle(0, 0, 0.9, 'paper', 0.9); R.circle(e, 0, 0.6, 'ink', 0.4); });
    m.script(sh, f => ({ x: O[0], y: O[1], a: f }));
    m.addPin(sh, m.ground, O[0], O[1]);
    const tr = m.kin(P[0], P[1], 0, 3); tr.label = 'treadle';
    m.draw(tr, R => { R.link(af, 3, 'wood', [0], null, []); });
    m.script(tr, f => ({ x: P[0], y: P[1], a: tau(f) }));
    m.addPin(tr, m.ground, P[0], P[1]);
    const ro = m.kin(0, 0, 0, 4); ro.label = 'roller';
    m.draw(ro, R => { R.circle(0, 0, rr, 'steel', 1.1); R.line(0, 0, rr * 0.8, 0, 1); R.circle(0, 0, 0.6, 'paper', 0.8); });
    m.script(ro, f => { const t = Tp(f); return { x: t[0], y: t[1], a: rA(f) }; });
    m.drawUnder(R => { const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.circle(O[0], O[1], e + Re, null, 0.7); g.restore();
      R.ground(-40, -38, 40, -38); R.rect(P[0] - 1, -38, 2, P[1] + 38, 'iron', 1); R.mount(P[0], P[1]); R.rect(O[0] - 2, O[1] + 2, 4, 22, 'iron', 1); R.rect(-8, O[1] + 24, 16, 3, 'iron', 1); R.hatchRect(-8, O[1] + 24, 16, 3, 1.3); });
    m.drawOver(R => { const f = m.phase(), lp = loop(f); K.band(R, lp.pts.concat([lp.pts[0]]), circ(f), 1.1); R.pinAt(P[0], P[1]); R.arrowArc(O[0], O[1], e + Re + 3, PI * 0.2, PI * 0.5); });
    // ---- what must hold
    m.touch('the endless band keeps its length', mm => loop(mm.phase()).len - L0, 1e-6);
    m.touch('so the eccentric’s centre and the roller’s keep their distance (the band acts as a connecting rod)', mm => { const t = Tp(mm.phase()), ee = E(mm.phase()); return Math.hypot(t[0] - ee[0], t[1] - ee[1]) - D; }, 1e-9);
    m.touch('the roller stays on the treadle', mm => { const t = ro.body.getPosition(), b = tau(mm.phase()); return Math.hypot(t.x - P[0] - a * Math.cos(b), t.y - P[1] - a * Math.sin(b)); }, 1e-9);
    m.rel('the band does not slip on the roller: the roller turns 1/rr per unit the band creeps round (relative to the line of centres)', mm => circ(mm.phase()), mm => rA(mm.phase()) - unwrapG(mm.phase()), 1 / rr, 1e-6);
    m.touch('the roller is drawn at that angle', mm => K.wrap(ro.body.getAngle() - rA(mm.phase())), 1e-9);
    const trans = f => { const ee = E(f), t = Tp(f), u = [ee[0] - t[0], ee[1] - t[1]], v = [P[0] - t[0], P[1] - t[1]]; const c = (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v); const ang = Math.acos(Math.max(-1, Math.min(1, c))) * 180 / PI; return Math.min(ang, 180 - ang); };
    m.measure('Treadle', () => 'one stroke down and up per turn of the shaft');
    const fy = f => P[1] + af * Math.sin(tau(f));   // the foot end's height
    m.analysis = { input: { label: 'Shaft', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Foot end (height)', unit: 'mm', fn: () => P[1] + af * Math.sin(tr.body.getAngle()), reverse: true, effort: { value: 300, label: 'Foot on the treadle’s end' }, driven: mm => fy(mm.phase() + 1e-4) < fy(mm.phase() - 1e-4) },
        { label: 'Treadle', force: false /* the same motion as the foot end: its force block is there */, unit: '°', fn: () => tr.body.getAngle() * 180 / PI }],
      keys: ['travel', 'quickReturn', 'accel'], extra: [{ label: 'Angle between band and treadle, least', unit: '°', reduce: 'min', fn: mm => trans(mm.phase()), warn: v => v < 25 ? 'The band pulls nearly along the treadle at times: the foot does little there.' : null }],
      notes: ['The band only pulls: it stays taut while the foot presses down and while the flywheel draws the treadle up.', 'The foot drives the shaft on the down stroke only (the flywheel lifts the treadle again), so the force block counts the down strokes alone: the torque on the shaft is the foot’s force × the foot end’s fall per radian of the shaft.'] };
    m.setView(-40, -40, 40, 40);
  };
  S[374].params = [
    { key: 'e', label: 'Throw of the eccentric', min: 3, max: 9, step: 0.5, value: 6, unit: 'mm' },
    { key: 'D', label: 'Eccentric centre to roller centre', min: 28, max: 44, step: 0.5, value: 35, unit: 'mm' },
    { key: 'a', label: 'Treadle pivot to roller', min: 16, max: 30, step: 0.5, value: 23.6, unit: 'mm' }
  ];
  S[374].feasible = p => { const g = Math.hypot(15, 42), L = [p.e, g, p.D, p.a].sort((x, y) => x - y); return !(p.e === L[0] && L[0] + L[3] <= L[1] + L[2]) ? 'The eccentric could not go right round: the band and treadle would bind.' : null; };
  S[374].note = 'Kept taut, the endless band holds the eccentric’s centre and the roller’s at a fixed distance, so it works exactly as a connecting rod; a flywheel is assumed to carry the shaft past the dead points.';
})();
