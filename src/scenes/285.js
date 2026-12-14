/* No. 285: lathe tailstock: turning the hand-wheel turns the screw, which runs the spindle carrying the centre in and out of the head. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const mod = (a, n) => ((a % n) + n) % n;
  /* Brown's figure: the movable head of a lathe, its barrel cut open: inside, the screw, held endwise in the head's back and
     turned by the hand-wheel (seen edge on at the right, its handle sticking out), and the spindle, a sliding sleeve with the
     screw's nut inside it, carrying the centre at its left end. The spindle is kept from turning (a key in the barrel), so a
     turn of the screw moves it one lead along. Turning the wheel to the right (clockwise seen from the handle) runs the centre
     out to the work; for that the screw is cut left-handed. The wheel is turned a few turns forward and back. The head's
     clamp (the wing nut on top) and the bolt to the bed are shown at rest. */
  S[285] = m => {
    const { lead, turns, rw } = m.params, per = 7;
    m.baseSpeed = 1 / per;
    const phi = t => TAU * turns * (1 - Math.cos(TAU * t)) / 2;             // hand-wheel angle, clockwise seen from the handle
    const xS0 = -14, xSp = t => xS0 - lead * phi(t) / TAU;                    // spindle's right end
    const yA = 13, rb = 3.6, rsc = 1.7, xBack = 22, xWheel = 27, Lsp = 30;    // axis height, bore and screw radii, back of the head, wheel
    m.drawUnder(R => {
      R.ground(-46, -12, 46, -12);
      // the head: base with its window, the barrel housing cut open along the axis
      R.poly([[-24, -12], [24, -12], [24, -9], [20, -7], [20, 6], [24, 8], [24, yA - rb - 2.5], [-26, yA - rb - 2.5], [-26, 8], [-20, 6], [-20, -7], [-24, -9]], 'iron', 1.1);
      R.poly([[-13, -4], [13, -4], [15, -2], [15, 3], [13, 5], [-13, 5], [-15, 3], [-15, -2]], 'paper', 1);
      for (const s of [-1, 1]) { const y0 = s > 0 ? yA + rb : yA - rb - 2.5; R.rect(-26, y0, xBack + 26, 2.5, 'iron', 1); R.hatchRect(-26, y0, xBack + 26, 2.5, 1.2); }
      R.rect(xBack - 3, yA - rb, 3, 2 * rb, 'iron', 1); R.hatchRect(xBack - 3, yA - rb, 3, 2 * rb, 1.2);
      R.rect(-26, yA - rb, 1.2, 2 * rb, null, 0.6);
      // clamp on top, bolt below
      R.rect(-2, yA + rb + 2.5, 4, 3, 'steel', 1); R.poly([[-6, yA + rb + 6.5], [-1, yA + rb + 5.5], [1, yA + rb + 5.5], [6, yA + rb + 6.5], [6, yA + rb + 7.5], [-6, yA + rb + 7.5]], 'steel', 1);
      R.rect(-1.2, -18, 2.4, 14, 'steel', 1); R.rect(-4, -19.5, 8, 2, 'steel', 1);
      R.rect(-46, -14, 92, 2, 'wood', 0.8);
    });
    // the spindle (a sleeve) with the centre
    const sp = m.kin(xS0, yA, 0, 2); sp.label = 'spindle';
    m.draw(sp, R => { R.rect(-Lsp, -rb + 0.25, Lsp, 2 * rb - 0.5, 'steel', 1.1); R.poly([[-Lsp, -2.4], [-Lsp - 7, 0], [-Lsp, 2.4]], 'steel', 1.1);
      R.g.save(); R.g.setLineDash([R.lw(3), R.lw(2)]); R.rect(-12, -rsc - 0.3, 12, 2 * rsc + 0.6, null, 0.7); R.g.restore(); R.text('nut', -6, rb + 1.6, { size: 8 }); });
    m.script(sp, t => ({ x: xSp(t), y: yA, a: 0 }));
    // the screw, axially fixed, turning: its thread drawn in side view (left-hand: near-side crests lean '/')
    m.drawOver(R => { const t = m.phase(), f = phi(t), xL = xSp(t), x1 = xBack - 3, g = R.g;
      R.rect(xL, yA - rsc, x1 - xL, 2 * rsc, 'steel', 1);
      g.save(); g.beginPath(); g.rect(xL, yA - rsc, x1 - xL, 2 * rsc); g.clip();
      for (let k = -40; k <= 40; k++) { const x0 = mod(-lead * f / TAU, lead) + k * lead + xS0 - 40; const pts = []; for (let i = 0; i <= 12; i++) { const th = PI * i / 12; pts.push([x0 - lead * th / TAU, yA + rsc * Math.cos(th)]); } R.polyline(pts, 'ink', 0.7); }
      g.restore();
      R.rect(x1, yA - 1.2, xWheel - x1, 2.4, 'steel', 1);                  // the screw's neck through the back, to the wheel
      // the hand-wheel edge on, its handle: y = rw cos(phi); behind the wheel when sin(phi) > 0
      const hy = yA + rw * 0.78 * Math.cos(f), behind = Math.sin(f) > 0;
      const handle = () => { R.rect(xWheel + 1, hy - 0.7, 6, 1.4, 'steel', 0.9); R.circle(xWheel + 7.5, hy, 1.4, 'wood', 1); };
      if (behind) { g.save(); g.globalAlpha = 0.45; handle(); g.restore(); }
      R.rect(xWheel - 1, yA - rw, 2.2, 2 * rw, 'iron', 1.1); R.rect(xWheel - 2, yA - 2.2, 4.2, 4.4, 'iron', 1);
      if (!behind) handle();
      const tt = t, dx = xSp(tt + 0.01) - xSp(tt); R.text(dx < -1e-9 ? 'centre running out' : dx > 1e-9 ? 'centre drawn back' : '', 0, -26, { size: 10 });
    });
    // ---- what must hold
    m.rel('the spindle moves one lead per turn of the wheel (toward the work as the wheel turns to the right)', mm => phi(mm.phase()), mm => sp.body.getPosition().x, -lead / TAU, 1e-4, mm => { const f = ((mm.phase() % 1) + 1) % 1; return f > 0.02 && f < 0.48; });   // while the wheel turns forward
    m.touch('the screw’s nut stays in step with the thread (spindle position and thread phase agree)', mm => { const d = sp.body.getPosition().x - xS0 + lead * phi(mm.phase()) / TAU; return (mod(d / lead + 0.5, 1) - 0.5) * lead; }, 1e-6);
    m.touch('the spindle stays in the barrel (its end past the front, the nut on the screw)', mm => { const x = sp.body.getPosition().x; return Math.max(0, -26 - x + 2, x - (xBack - 4)); }, 1e-9);
    m.measure('Centre moved', () => (xSp(m.phase()) - xS0).toFixed(1) + ' mm');
    m.setView(-64, -30, 40, 42);
    const lam = Math.atan(lead / (TAU * rsc)), eta = Math.tan(lam) / Math.tan(lam + Math.atan(0.1)); // the thread's lead angle and efficiency, μ ≈ 0.1
    m.analysis = {
      input: { label: 'Hand-wheel', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI, effort: { force: 200, radius: rw * 0.78, label: 'Hand on the handle' } },
      outputs: [{ label: 'Centre', unit: 'mm', fn: mm => xSp(mm.phase()) - xS0 }],
      keys: ['travel', 'ratio', 'ma'], cycle: 1, ma: { label: 'Thrust ÷ force at the handle (frictionless)', scale: rw * 0.78 }, eff: eta,
      notes: ['One turn moves the centre one lead; the leverage is the handle’s circle over the lead (2π·r / lead), less a large share lost to friction in the thread.',
        'Efficiency allowed for: the thread as drawn (radius ' + rsc + ', lead angle ' + (lam * 180 / PI).toFixed(1) + '°), μ ≈ 0.1: η = tan λ / tan(λ + φ) = ' + (100 * eta).toFixed(0) + '%. The screw’s thrust collar at the back of the head takes a little more, not counted.' +
          (lam <= Math.atan(0.1) ? ' The thread is self-locking: a thrust on the centre cannot turn the wheel back.' : ' As drawn the thread is steep enough (above the friction angle, 5.7°) that a thrust on the centre could run it back: the barrel’s clamp holds it.')]
    };
  };
  S[285].params = [
    { key: 'lead', label: 'Screw lead', min: 1, max: 4, step: 0.1, value: 2, unit: 'mm' },
    { key: 'turns', label: 'Turns each way', min: 1, max: 6, step: 0.5, value: 4, unit: '' },
    { key: 'rw', label: 'Hand-wheel radius', min: 5, max: 12, step: 0.5, value: 9, unit: 'mm' }
  ];
  S[285].feasible = p => p.lead * p.turns > 22 ? 'The spindle would run out of the barrel: fewer turns or a finer lead.' : null;
  S[285].note = 'For the centre to run out to the work when the wheel is turned to the right, as is usual, the screw is shown cut left-handed; Brown does not say which.';
})();
