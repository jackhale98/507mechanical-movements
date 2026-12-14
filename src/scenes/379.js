/* No. 379: portable cramp drill with the feed-screw opposite the drill: the screw, bearing on the underside of the work, draws the frame and its drill down into the work. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: a C-shaped cramp; the drill spindle in a boss at the end of the upper arm, turned by a crank handle on top; in the
     lower arm, opposite the drill, a feed-screw with a cross handle and a pad. The cramp is put over the edge of the work (here a
     plate, fixed); screwing up the feed-screw against the plate's underside pulls the whole frame, and with it the drill, down
     into the plate, one pitch per turn of the screw. Cycle: the drill turned steadily while the screw is turned slowly in (feeding);
     then the screw is backed off and the frame lifts the drill out. */
  S[379] = m => {
    const { p, w } = m.params, xs = 8, yT = 16, yB = -14, tw = 4, gap0 = 0.6, Fm = 4.6, Tf = 10, Tb = 2.5, Tc = Tf + Tb + 0.5, rc = 9;
    m.baseSpeed = 1;
    const feed = t => { const u = mod(t, Tc); return Fm * (u < Tf ? u / Tf : 1 - smooth((u - Tf) / Tb)); };
    const yF = t => -feed(t);                                   // the frame comes down
    const scr = t => TAU * feed(t) / p;                         // the screw's turns (relative to the frame)
    const th = t => w * t;                                      // the drill's crank
    const tip = t => tw / 2 + gap0 + yF(t);
    const frame = m.kin(0, 0, 0, 2); frame.label = 'cramp frame';
    m.draw(frame, R => { R.poly([[-20, yT + 3], [xs + 4, yT + 3], [xs + 4, yT - 3], [-14, yT - 3], [-14, yB + 3], [xs + 3.5, yB + 3], [xs + 3.5, yB - 3], [-20, yB - 3]], 'iron', 1.2);
      R.rect(xs - 4, yT - 5, 8, 10, 'iron', 1.1); R.rect(xs - 3.5, yB - 4, 7, 8, 'iron', 1.1); });
    m.script(frame, t => ({ x: 0, y: yF(t), a: 0 }));
    m.drawUnder(R => { R.rect(-11, -tw / 2, 50, tw, 'iron', 1.2); R.hatchRect(-11, -tw / 2, 50, tw, 1.4); });
    m.drawOver(R => {
      const t = m.phase(), y0 = yF(t), a = th(t), s = scr(t), g = R.g, u = mod(t, Tc);
      // the hole so far (drawn over the plate's section), fading before the next
      const dep = clamp((u < Tf ? feed(t) : Fm) - gap0, 0, tw);
      if (dep > 0) { g.save(); g.globalAlpha = 1 - smooth((u - Tc + 0.5) / 0.45); R.rect(xs - 1, tw / 2 - dep, 2, dep, 'paper', 0.8); g.restore(); }
      // spindle, drill and crank handle (the crank turns in a horizontal plane: its knob is seen going to and fro)
      K.drumSide(R, xs, y0 + yT + 3, 14, 2.4, a, { r: 1.2, fill: 'steel', pitch: 1, shaft: false, vertical: true });
      R.rect(xs - 1.6, y0 + yT - 8, 3.2, 3, 'steel', 1); R.poly([[xs - 0.9, y0 + yT - 8], [xs + 0.9, y0 + yT - 8], [xs, tip(t)]], 'steel', 1);
      const kx = xs + rc * Math.cos(a); R.rect(Math.min(xs, kx), y0 + yT + 9.2, Math.abs(kx - xs), 1.8, 'steel', 1); R.rect(kx - 0.9, y0 + yT + 11, 1.8, 4.5, 'wood', 1);
      // the feed-screw through the lower arm: its pad on the plate's underside, its threads turning, its cross handle below
      const yp = -tw / 2, yl = yB - 15; R.rect(xs - 3, yp - 1.4, 6, 1.4, 'steel', 1); R.rect(xs - 1.6, yl, 3.2, yp - 1.4 - yl, 'steel', 1);
      g.save(); g.beginPath(); g.rect(xs - 1.6, yl, 3.2, yp - 1.4 - yl); g.clip(); for (let k = -2; k < 30; k++) { const yy = yl + mod(-s / TAU * p, p) + k * p; R.line(xs - 1.6, yy - 0.5, xs + 1.6, yy + 0.5, 0.6); } g.restore();
      const hx = 9 * Math.cos(s); R.rect(xs - Math.abs(hx), yl - 1, 2 * Math.abs(hx), 2, 'steel', 1); R.circle(xs + hx, yl, 1.8, 'steel', 1); R.circle(xs - hx, yl, 1.8, 'steel', 1); R.circle(xs, yl, 2.4, 'steel', 1);
      R.text(u < Tf ? 'screwing up: the frame and drill come down' : 'screw backed off: the drill comes out', 4, 32, { size: 10 });
    });
    // ---- what must hold
    m.rel('the frame comes down one pitch per turn of the feed-screw', mm => scr(mm.phase()), () => frame.body.getPosition().y, -p / TAU, 1e-9, mm => mod(mm.phase(), Tc) < Tf);
    m.touch('the screw stays in its nut in the lower arm, its pad on the plate and its handle clear of the arm', mm => { const y0 = yF(mm.phase()); return Math.max(0, y0 + yB + 4 - (-tw / 2 - 1.4), (yB - 15 + 2.4) - (y0 + yB - 4)); }, 1e-9);
    m.touch('the drill’s point is at the bottom of the hole while it cuts', mm => { const t = mm.phase(), u = mod(t, Tc); if (u > Tf || feed(t) < gap0) return 0; return tip(t) - (tw / 2 - (feed(t) - gap0)); }, 1e-9);
    m.touch('the drill never goes through the plate', mm => Math.max(0, -tw / 2 - tip(mm.phase())), 1e-9);
    m.measure('Feed', () => p.toFixed(2) + ' mm per turn of the screw');
    // the screw's efficiency, tan λ / tan(λ + φ), from its drawn diameter (3.2 mm) and pitch, μ = 0.1
    const tL = p / (PI * (3.2 - p / 2)), lam = Math.atan(tL), phiF = Math.atan(0.1), effS = tL / Math.tan(lam + phiF);
    m.analysis = { cycle: Tc, eff: effS,
      warns: lam < phiF ? ['The screw is self-locking (lead angle ' + (lam * 180 / PI).toFixed(1) + '° under the friction angle ' + (phiF * 180 / PI).toFixed(1) + '°): it holds the thrust by itself, and needs turning back to release it.'] : [],
      input: { label: 'Feed-screw', unit: '°', fn: mm => scr(mm.phase()) * 180 / PI, effort: { value: 1.8, label: 'Hand on the cross handle, 200 N at 9 mm' } },
      outputs: [{ label: 'Drill’s point, down into the plate', unit: 'mm', fn: mm => feed(mm.phase()) - gap0 }, { label: 'Drill', unit: '°', force: false /* turned by the crank handle, not by the feed-screw */, fn: mm => th(mm.phase()) * 180 / PI }],
      keys: ['ratio', 'travel'], notes: ['The thrust on the drill is the screw’s thrust: the cramp’s frame carries it round the edge of the work, so the frame must be stiff.', 'The screw’s friction is allowed for: thread μ = 0.1, efficiency tan λ / tan(λ + φ) = ' + (100 * effS).toFixed(0) + '% from the drawn screw (' + (3.2 - p / 2).toFixed(1) + ' mm mean diameter); friction where its point bears on the pad is not counted.'] };
    m.setView(-22, -34, 36, 36);
  };
  S[379].params = [
    { key: 'p', label: 'Pitch of the feed-screw', min: 0.8, max: 3, step: 0.1, value: 1.6, unit: 'mm' },
    { key: 'w', label: 'Speed of the drill', min: 1, max: 6, step: 0.5, value: 3, unit: 'rad/s' }
  ];
  S[379].note = 'The cramp is shown on a fixed plate, so it is the frame (with its drill) that moves as the feed-screw is turned.';
})();
