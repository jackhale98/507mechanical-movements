/* No. 190: screw clamp: a screw turned by its handle thrusts up the tail of a lever, whose other end holds the work down on the bench. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, smooth, stages } = K;

  /* Brown's side view: a plank (the bench) with a standard fixed on it; the curved holder is pivoted on the standard; a swivel pad on its
     left end bears on the piece of wood; the standard's bracket at the right carries the nut of an upright screw with a cranked handle on top.
     The screw passes through a slot in the holder's tail, and a collar on it thrusts the tail up, so the pad comes down on the work.
     (The collar is not drawn by Brown; something on the screw must bear on the holder for it to work as he says.)
     The handle is turned three times forward, held, and turned back; the holder's tail is taken to rest on the collar by its weight.
     Kinematic: the screw rises p per turn; the holder's angle follows in closed form from its rounded tail resting on the collar; the
     swivel pad stays level. In the side view the thread is fixed in space (the screw turns and rises through its nut, so the helix seen
     from the side does not move), the handle swings round the screw's axis and is seen foreshortened. */
  const screwClamp = (o = {}) => m => {
    const F = [0, 0], xs = o.xs ?? 12.3, p = o.pitch ?? 1.2, turns = o.turns ?? 3, yB = -9.7, yW = -4.7, hp = o.padH ?? 4.5;
    const Pp = [-14.7, -0.2], Qc = [xs, 1.9], rn = 1.0, Lc = 12; // pad pin, the tail's rounded nose (holder frame, clamped pose)
    m.baseSpeed = o.speed ?? 1;
    // holder angle when the nose rests on a collar top at height y: F.y + Qx sin a + Qy cos a - rn = y
    const holderAt = y => { const A = Qc[0], B = Qc[1], Rr = Math.hypot(A, B), ph = Math.atan2(B, A); return Math.asin((y + rn - F[1]) / Rr) - ph; };
    const rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
    // the collar height that puts the pad exactly on the work (holder angle 0 is the clamped pose, Brown's figure)
    const yClamp = Qc[1] - rn, rise = turns * p, yOpen = yClamp - rise;
    const T = [4, 2, 4, 1.5]; // forward, hold (clamped), back, rest
    const handle = ph => { const [i, u] = stages(ph, T); const th = turns * TAU; return i === 0 ? th * smooth(u) : i === 1 ? th : i === 2 ? th * (1 - smooth(u)) : 0; };
    const collar = ph => yOpen + p * handle(ph) / TAU;
    const alpha = ph => holderAt(collar(ph));
    const padPin = ph => rot(Pp, alpha(ph));

    // bench, work, standard and bracket
    m.drawUnder(R => {
      R.rect(-30, yB - 7, 64, 7, 'wood', 1.2); for (const y of [-12, -14.3]) R.line(-29, y, 33, y + 0.4, 0.5, 'faint');
      R.rect(-21, yB, 13.3, yW - yB, 'wood', 1.2); R.line(-20, yB + 2.5, -9, yB + 2, 0.5, 'faint');
      const g = R.g; g.beginPath(); g.moveTo(-3.4, yB); g.lineTo(-3.4, -1.5); g.arc(0, 0, 3.6, PI + 0.4, -0.2, false); g.bezierCurveTo(4, -2.5, 4, -0.7, 6, -0.7);
      g.lineTo(17.3, -0.7); g.lineTo(17.3, -3.2); g.lineTo(6.5, -3.2); g.bezierCurveTo(5, -4.5, 4.5, -6.5, 5, -6.5); g.lineTo(16.8, -6.5); g.lineTo(16.8, yB); g.closePath(); R.fillStroke('iron', 1.2);
      R.line(0, yB - 7, 0, yB + 6, 0.5, 'faint'); // Brown's bolt line through the standard
    });
    // the screw: thread drawn fixed in space between its moving ends; collar; handle
    const screw = m.kin(xs, 0, 0, 3); screw.label = 'screw';
    m.script(screw, ph => ({ x: xs, y: collar(ph) - yClamp, a: 0 }));
    m.drawOver(R => { const ph = m.phase(), dy = collar(ph) - yClamp, top = yClamp + dy - 0.6, bot = -6.0 + dy, th = handle(ph), g = R.g;
      R.rect(xs - 1, bot, 2, top - bot, 'steel', 1); g.save(); g.beginPath(); g.rect(xs - 1, bot, 2, top - bot); g.clip();
      for (let y = -12; y < 10; y += p) R.line(xs - 1, y, xs + 1, y + p * 0.45, 0.8); g.restore();
      R.rect(xs - 1.8, yClamp + dy - 0.9, 3.6, 0.9, 'steel', 1); // collar under the tail
      // handle hub above the holder's tail and the crank, swinging round the screw axis (seen from the side)
      const hy = yClamp + dy + 2.6; R.rect(xs - 1.6, hy - 0.8, 3.2, 2.2, 'steel', 1); R.rect(xs - 0.5, yClamp + dy, 1, hy - 0.8 - yClamp - dy, 'steel', 0.8);
      const cx = Lc * Math.cos(th), front = Math.sin(th) < 0; R.rect(Math.min(xs, xs + cx), hy - 0.2, Math.abs(cx) + 0.01, 1.2, 'steel', 1);
      g.save(); g.globalAlpha = front ? 1 : 0.55; R.poly([[xs + cx - 0.5, hy + 1], [xs + cx + 0.5, hy + 1], [xs + cx + 0.8, hy + 3.2], [xs + cx, hy + 4], [xs + cx - 0.8, hy + 3.2]], 'wood', 1); g.restore();
      R.text(stages(m.phase(), T)[0] === 1 ? 'the work is clamped' : '', -14, 9, { size: 11 }); });
    // the holder
    const holder = m.kin(0, 0, 0, 2); holder.label = 'holder';
    m.draw(holder, R => { const g = R.g; g.beginPath(); g.moveTo(Pp[0] - 2.8, Pp[1] - 1.4); g.bezierCurveTo(Pp[0] - 1, 3, -9, 5.4, -3, 5); g.bezierCurveTo(3, 4.6, 7, 2.4, xs + 1.6, Qc[1] + 0.4);
      g.lineTo(xs + 1.6, Qc[1] - rn); g.lineTo(xs - 1.6, Qc[1] - rn); g.bezierCurveTo(6, 0.6, 4, 0.3, 3.2, -0.2); g.arc(0, 0, 3.2, -0.06, PI + 0.06, true); g.lineTo(-3.4, 0.2); g.bezierCurveTo(-7, 0.4, -10, 0.2, Pp[0] + 2.4, Pp[1] - 1.4); g.closePath();
      R.fillStroke('iron', 1.2); g.beginPath(); g.rect(xs - 1.1, Qc[1] - rn - 0.1, 2.2, 2.6); g.fillStyle = R.colors.paper; g.fill(); R.circle(Pp[0], Pp[1], 1.1, 'paper', 1); R.circle(0, 0, 1.3, 'paper', 1); });
    m.script(holder, ph => ({ x: 0, y: 0, a: alpha(ph) }));
    holder.pinsLocal = [[0, 0], Pp];
    // the swivel pad stays flat on (or above) the work
    const pad = m.kin(0, 0, 0, 1); pad.label = 'pad';
    m.draw(pad, R => R.poly([[-3.6, -hp], [3.6, -hp], [2.4, -1.4], [0, 1.8], [-2.4, -1.4]], 'iron', 1.2));
    m.script(pad, ph => { const q = padPin(ph); return { x: q[0], y: q[1], a: 0 }; });

    // checks
    m.touch('the holder\'s tail rests on the collar', mm => { const a = alpha(mm.phase()), q = rot(Qc, a); return q[1] - rn - collar(mm.phase()); }, 1e-9);
    m.touch('the pad never sinks into the work, and is down on it when the handle is fully turned', mm => { const ph = mm.phase(), gap = padPin(ph)[1] - hp - yW, [i] = stages(ph, T); return gap < -1e-6 ? gap : i === 1 ? gap : 0; }, 1e-6);
    m.rel('screwing in, the screw rises one pitch (' + p + ') per turn of the handle', mm => handle(mm.phase()), mm => collar(mm.phase()), p / TAU, 1e-6, mm => stages(mm.phase(), T)[0] === 0);
    // the pad comes down as the tail goes up, in the ratio of the holder's arms (pad arm / tail arm, measured square to the motion)
    const k = -(Math.abs(Pp[0]) / Qc[0]);
    m.rel('the pad goes down as the screw goes up, about ' + Math.abs(k).toFixed(2) + ' times as far (the holder\'s arms)', mm => collar(mm.phase()), mm => padPin(mm.phase())[1], k, 0.05, mm => stages(mm.phase(), T)[0] === 0);
    m.measure('Handle turns', () => (handle(m.phase()) / TAU).toFixed(2) + ' of ' + turns);
    m.setView(-31, -17.5, 34, 13);
    // the screw's efficiency: thread of mean radius 1 (as drawn) and pitch p, and the collar rubbing under the holder's tail at radius 1.8, μ ≈ 0.1
    const mu = 0.1, lam = Math.atan(p / TAU), eff = (p / TAU) / (Math.tan(lam + Math.atan(mu)) + mu * 1.8);
    m.analysis = {
      // the handle in degrees (it was in turns) so that the force block can read its torque
      input: { label: 'Handle', unit: '°', fn: mm => handle(mm.phase()) * 180 / PI, effort: { force: 200, radius: Lc, label: 'Hand on the handle' } },
      outputs: [{ label: 'Pad, height above the work', unit: 'mm', fn: mm => padPin(mm.phase())[1] - hp - yW },
        { force: false /* no force block: the collar only passes the screw's thrust to the holder; the pad is the output */, label: 'Screw collar', unit: 'mm', fn: mm => collar(mm.phase()) }],
      eff,
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Opening of the pad', unit: 'mm', reduce: 'value', fn: () => padPin(0)[1] - hp - yW }],
      cycle: T.reduce((a, b) => a + b, 0), notes: ['A cycle: three turns in, held clamped, three turns out, rest.',
        'Efficiency allowed for: the thread (lead angle ' + (lam * 180 / PI).toFixed(1) + '°) and the collar under the tail, μ ≈ 0.1 on both: ' + (100 * eff).toFixed(0) + '%. The screw holds the work by its own friction.']
    };
  };
  S[190] = m => screwClamp(m.params)(m);
  S[190].params = [
    { key: 'pitch', label: 'Pitch of the screw', min: 0.4, max: 2.4, step: 0.1, value: 1.2, unit: 'mm' },
    { key: 'turns', label: 'Turns of the handle to clamp', min: 1, max: 5, step: 0.5, value: 3, unit: '' }
  ];
  S[190].feasible = p => p.pitch * p.turns > 6 ? 'The screw would rise more than the holder\'s tail can follow: the pad would have to start higher than the holder can lift it.' : null;
})();
