/* No. 465: balance pumps: two pumps worked in turn by a rocking beam, pressed down at either end by a man standing on it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const W = (R, x, y, w, h) => { if (w > 0 && h > 0) { R.g.fillStyle = R.colors.water; R.g.fillRect(x, y, w, h); } };
  const wall = (R, x, y, w, h) => { R.rect(x, y, w, h, 'iron', 1); R.hatchRect(x, y, w, h, 1.2); };
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: a long beam with a heavy ball at each end, pivoted at its middle on a stage over a pit; the man stands on it and,
     shifting his weight, presses down each end in turn; the beam works the plungers of two pumps standing in the water below, whose
     deliveries join in a forked pipe. Each pump draws on its up-stroke (suction valve open) and delivers on its down-stroke (delivery
     valve open); being worked in turn, one always delivers, so the joined pipe runs nearly steadily. The man is shown here only by the
     press on the beam, where his feet are. */
  S[465] = m => {
    const { d, amp, Db } = m.params, A = amp * PI / 180, Lb = 44, yF0 = 14, Y = yF0 + 7.5 + Lb * Math.sin(A), yBar0 = -12, Lr = Y - yBar0, rb = Db / 2;
    const be = t => A * Math.sin(t);
    const pin = (t, sg) => [sg * d * Math.cos(be(t)), Y + sg * d * Math.sin(be(t))];
    const yP = (t, sg) => { const p = pin(t, sg); return p[1] - Math.sqrt(Lr * Lr - (p[0] - sg * d) ** 2); };     // plunger's foot
    const vP = (t, sg) => (yP(t + 1e-3, sg) - yP(t - 1e-3, sg)) / 2e-3;
    const v0 = 0.05 * d * A, del = (t, sg) => K.smooth(K.clamp(-vP(t, sg) / v0, 0, 1)), suc = (t, sg) => K.smooth(K.clamp(vP(t, sg) / v0, 0, 1));
    const fall = (t, sg) => { const c = Math.floor(t / TAU), u = t - c * TAU, seg = [0, PI / 2, 3 * PI / 2, TAU]; let r = 0; for (let i = 0; i < 3; i++) { if (u <= seg[i]) break; r += Math.max(0, yP(seg[i], sg) - yP(Math.min(u, seg[i + 1]), sg)); } return c * Math.abs(yP(PI / 2, sg) - yP(3 * PI / 2, sg)) + r; };
    const delivered = t => Db * Db * (fall(t, -1) + fall(t, 1));
    const yFloor = yF0, yTopB = yBar0 + 9, yBot = yTopB - 26, wl = yBot + 8;
    m.baseSpeed = 1.1;
    const beam = m.kin(0, Y, 0, 4); beam.label = 'beam';
    m.draw(beam, R => { R.poly([[-Lb, -1.4], [Lb, -1.4], [Lb, 1.4], [-Lb, 1.4]], 'wood', 1.1); for (const s of [-1, 1]) { R.circle(s * (Lb + 3), 0, 3.4, 'iron', 1.1); R.circle(s * d, 0, 0.9, 'paper', 0.7); R.rect(s * (Lb * 0.55) - 3, 1.4, 6, 1.2, 'wood', 0.9); } });
    m.script(beam, t => ({ x: 0, y: Y, a: be(t) }));
    for (const sg of [-1, 1]) { const pl = m.kin(sg * d, 0, 0, 3); pl.label = 'plunger';
      m.draw(pl, R => { R.rect(-1, 0, 2, Lr - 0.5, 'steel', 0.9); R.rect(-rb + 0.3, 0, 2 * rb - 0.6, 7, 'brass', 1.1); });
      m.script(pl, t => ({ x: sg * d, y: yP(t, sg), a: 0 })); }
    m.drawUnder(R => { const t = m.phase(), g = R.g;
      // the pit and its water, the stage, the post
      W(R, -40, yBot - 8, 80, wl - yBot + 8); R.line(-40, wl, 40, wl, 0.6);
      for (const s of [-1, 1]) { const pts = [[s * 40, yBot - 8], [s * 60, yBot - 8], [s * 60, yFloor], [s * 40, yFloor]]; R.poly(pts, 'paper', 1); R.hatchPoly(pts, 2.4); }
      R.rect(-42, yFloor, 84, 2.5, 'wood', 1.1); R.poly([[-3, yFloor + 2.5], [3, yFloor + 2.5], [1.5, Y - 1.5], [-1.5, Y - 1.5]], 'wood', 1);
      for (const sg of [-1, 1]) { const x = sg * d;
        // barrel (water below the plunger), suction pipe into the pit, delivery branch to the fork
        W(R, x - rb, yBot, 2 * rb, yP(t, sg) - yBot);
        wall(R, x - rb - 1.6, yBot, 1.6, yTopB - yBot); wall(R, x + rb, yBot, 1.6, yTopB - yBot);
        W(R, x - 1.6, yBot - 6, 3.2, 6); R.line(x - 1.7, yBot - 6, x - 1.7, yBot, 1); R.line(x + 1.7, yBot - 6, x + 1.7, yBot, 1);
        const xi = x - sg * rb; W(R, sg > 0 ? xi - 4 : xi, yBot + 2, 4, 3); }
      // the fork: from each barrel's inner side at the foot, up between them to the joined main
      W(R, -d + rb + 4 - 4, yBot + 2, 2 * (d - rb), 3); W(R, -1.5, yBot + 2, 3, yFloor - yBot - 2);
      R.line(-d + rb, yBot + 5, -1.6, yBot + 5, 1); R.line(1.6, yBot + 5, d - rb, yBot + 5, 1); R.line(-d + rb, yBot + 2, d - rb, yBot + 2, 1);
      R.line(-1.6, yBot + 5, -1.6, yFloor, 1); R.line(1.6, yBot + 5, 1.6, yFloor - 3, 1); W(R, 1.5, yFloor - 3, 38, 3); R.line(1.6, yFloor - 3, 40, yFloor - 3, 1); R.line(-1.6, yFloor, 40, yFloor, 1);
      R.text('to the cistern', 28, yFloor - 6, { size: 8.5 }); });
    m.drawOver(R => { const t = m.phase(), g = R.g;
      for (const sg of [-1, 1]) { const x = sg * d, so = suc(t, sg), dO = del(t, sg);
        g.save(); g.translate(x, yBot - 0.6 + 1.8 * so); R.rect(-2.6, 0, 5.2, 0.9, 'iron', 0.9); g.restore();
        const hx = x - sg * rb; g.save(); g.translate(hx, yBot + 5); g.rotate(-PI / 2 - sg * 0.9 * dO); R.rect(0, -0.4, 3, 0.8, 'iron', 0.8); g.restore();
        if (so > 0.3) arrow(R, x, yBot - 5, x, yBot + 1.5); if (dO > 0.3) arrow(R, x - sg * (rb - 1), yBot + 3.5, x - sg * (rb + 3), yBot + 3.5); }
      arrow(R, 20, yFloor - 1.5, 30, yFloor - 1.5);
      const pressed = be(t + 0.01) - be(t - 0.01) > 0 ? -1 : 1; const xe = pressed * Lb * 0.55, pe = [xe * Math.cos(be(t)), Y + xe * Math.sin(be(t))];
      arrow(R, pe[0], pe[1] + 12, pe[0], pe[1] + 4); R.text('pressed', pe[0], pe[1] + 15, { size: 8.5 });
      R.pinAt(0, Y); });
    // ---- what must hold
    m.touch('each pump: suction valve shut on its down-stroke, delivery valve shut on its up-stroke', mm => { const t = mm.phase(); let e = 0; for (const sg of [-1, 1]) e += vP(t, sg) < 0 ? suc(t, sg) : del(t, sg); return e; }, 1e-4);
    m.touch('the two are worked in turn: one goes down as the other comes up', mm => Math.max(0, vP(mm.phase(), -1) * vP(mm.phase(), 1)), 1e-9);
    m.rel('left pump delivering: the main gets its bore² × its fall', mm => yP(mm.phase(), -1), mm => delivered(mm.phase()), -Db * Db, 0.01, mm => vP(mm.phase(), -1) < -0.1);
    m.rel('right pump delivering: the main gets its bore² × its fall', mm => yP(mm.phase(), 1), mm => delivered(mm.phase()), -Db * Db, 0.01, mm => vP(mm.phase(), 1) < -0.1);
    m.touch('the plungers stay in their barrels', mm => { let e = 0; for (const sg of [-1, 1]) { const y = yP(mm.phase(), sg); e += Math.max(0, y + 7 - yTopB - 4) + Math.max(0, yBot + 6 - y); } return e; }, 1e-9);
    m.setView(-62, yBot - 14, 62, Y + 19 + 0.55 * Lb * Math.sin(A));
    m.analysis = {
      input: { label: 'Beam', unit: '°', fn: mm => be(mm.phase()) * 180 / PI, effort: { value: Math.round(70 * 0.55 * Lb) / 100, label: 'A man’s weight, 700 N, on one side at ' + (0.55 * Lb).toFixed(0) + ' mm' } }, cycle: TAU, // the beam's own angle (was the cycle's phase, which is no effort)
      outputs: [{ label: 'Left plunger', unit: 'mm', fn: mm => yP(mm.phase(), -1) }, { label: 'Right plunger', unit: 'mm', fn: mm => yP(mm.phase(), 1) }],
      keys: ['travel'],
      notes: ['Each plunger’s figure takes the whole effort as going to it; the two are worked in turn, one forcing while the other draws. The force on a plunger ÷ its area is the pressure it works against.', 'The balls at the beam’s ends add to the swing (a pendulum), so the man has only to keep it going; each pump delivers on its down-stroke, and as they are worked in turn the joined main is always being fed.']
    };
  };
  S[465].params = [
    { key: 'd', label: 'Beam, pivot to each pump rod', min: 10, max: 20, step: 1, value: 12, unit: 'mm' },
    { key: 'amp', label: 'Beam swing each way', min: 6, max: 18, step: 1, value: 12, unit: '°' },
    { key: 'Db', label: 'Pump bore', min: 5, max: 10, step: 0.5, value: 7, unit: 'mm' }
  ];
  S[465].feasible = p => p.d < p.Db / 2 + 6 ? 'The pumps would stand too close together for the fork between them.' : null;
  S[465].note = 'The man on the beam is not drawn; where his weight presses is marked instead. The pumps are drawn as plunger force-pumps delivering into the forked pipe.';
})();
