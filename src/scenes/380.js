/* No. 380: portable cramp drill with the drill spindle passing through the centre of the feed-screw: the hollow screw, turned by its cross handle, presses the spindle down. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: a C-shaped cramp whose lower jaw goes under the work; in the upper arm a nut, and through it a hollow feed-screw
     with a cross handle; the drill spindle passes down through the screw, turned by a crank handle on top, and bears on a collar at
     the screw's lower end. Screwing the hollow screw down (one pitch a turn) presses the turning drill into the plate, which the
     lower jaw holds up. A screw going through a fixed nut shows its thread standing still while it turns and advances. Cycle: the
     screw turned slowly in while the drill turns; then backed off. */
  S[380] = m => {
    const { p, w } = m.params, xs = 8, yT = 18, tw = 4, gap0 = 0.6, Fm = 4.6, Tf = 10, Tb = 2.5, Tc = Tf + Tb + 0.5, rc = 9, ys0 = yT - 5.4;
    m.baseSpeed = 1;
    const feed = t => { const u = mod(t, Tc); return Fm * (u < Tf ? u / Tf : 1 - smooth((u - Tf) / Tb)); };
    const scr = t => -TAU * feed(t) / p;                                  // clockwise seen from above (a right-hand screw going down)
    const th = t => w * t;
    const tip = t => tw / 2 + gap0 - feed(t);
    m.drawUnder(R => {
      R.poly([[-20, yT + 3], [xs + 4.5, yT + 3], [xs + 4.5, yT - 3], [-14, yT - 3], [-14, -tw / 2 - 1], [xs + 4, -tw / 2 - 1], [xs + 4, -tw / 2 - 6], [-20, -tw / 2 - 6]], 'iron', 1.2);
      R.rect(xs - 4.5, yT - 5, 9, 10, 'iron', 1.1);
      R.rect(-11, -tw / 2, 50, tw, 'iron', 1.2); R.hatchRect(-11, -tw / 2, 50, tw, 1.4); });
    m.drawOver(R => {
      const t = m.phase(), f = feed(t), a = th(t), s = scr(t), g = R.g, u = mod(t, Tc);
      const dep = clamp((u < Tf ? f : Fm) - gap0, 0, tw);
      if (dep > 0) { g.save(); g.globalAlpha = 1 - smooth((u - Tc + 0.5) / 0.45); R.rect(xs - 1, tw / 2 - dep, 2, dep, 'paper', 0.8); g.restore(); }
      // the hollow screw: from its collar (bearing on the spindle's shoulder) up through the nut to the cross handle
      const yc = ys0 - f, yh = yT + 12 - f;
      R.rect(xs - 2.4, yc, 4.8, yh - yc, 'steel', 1);
      g.save(); g.beginPath(); g.rect(xs - 2.4, yc, 4.8, yh - yc); g.clip(); for (let k = -2; k < 30; k++) { const yy = ys0 - 6 + k * p; R.line(xs - 2.4, yy - 0.6, xs + 2.4, yy + 0.6, 0.6); } g.restore();
      const hx = 10 * Math.cos(s); R.rect(xs - Math.abs(hx), yh - 1, 2 * Math.abs(hx), 2, 'steel', 1); for (const sg of [-1, 1]) R.rect(xs + sg * hx - 1.2, yh - 1.4, 2.4, 2.8, 'wood', 0.9);
      R.rect(xs - 3.2, yc - 1.6, 6.4, 1.6, 'steel', 1);
      // the spindle through it, the chuck and drill, the crank handle on top
      K.drumSide(R, xs, (yc - 1.6 + yh + 8) / 2, yh + 8 - yc + 1.6, 1.8, a, { r: 0.9, fill: 'steel', pitch: 0.9, shaft: false, vertical: true });
      R.rect(xs - 1.6, yc - 5, 3.2, 3.4, 'steel', 1); R.poly([[xs - 0.9, yc - 5], [xs + 0.9, yc - 5], [xs + 0.7, tip(t) + 1.2], [xs, tip(t)], [xs - 0.7, tip(t) + 1.2]], 'steel', 1);
      const kx = xs + rc * Math.cos(a); R.rect(Math.min(xs, kx), yh + 7, Math.abs(kx - xs), 1.8, 'steel', 1); R.rect(kx - 0.9, yh + 8.8, 1.8, 4.5, 'wood', 1);
      R.text(u < Tf ? 'screw turned in: it presses the drill down' : 'screw backed off', 8, -10.5, { size: 10 });
    });
    // ---- what must hold
    m.rel('the drill goes down one pitch per turn of the hollow screw (turned clockwise from above)', mm => scr(mm.phase()), mm => -feed(mm.phase()), p / TAU, 1e-9, mm => mod(mm.phase(), Tc) < Tf);
    m.touch('the drill’s point is at the bottom of the hole while it cuts', mm => { const t = mm.phase(); if (mod(t, Tc) > Tf || feed(t) < gap0) return 0; return tip(t) - (tw / 2 - (feed(t) - gap0)); }, 1e-9);
    m.touch('the screw stays in the nut (its collar below the arm, its handle above)', mm => { const f = feed(mm.phase()); return Math.max(0, ys0 - f - (yT - 5), (yT + 5) - (yT + 12 - f - 1.4)); }, 1e-9);
    m.touch('the drill never goes through the lower jaw', mm => Math.max(0, -tw / 2 - tip(mm.phase())), 1e-9);
    m.measure('Feed', () => p.toFixed(2) + ' mm per turn of the screw');
    // the screw's efficiency, tan λ / tan(λ + φ), from its drawn diameter (4.8 mm) and pitch, μ = 0.1
    const tL = p / (PI * (4.8 - p / 2)), lam = Math.atan(tL), phiF = Math.atan(0.1), effS = tL / Math.tan(lam + phiF);
    m.analysis = { cycle: Tc, eff: effS,
      warns: lam < phiF ? ['The screw is self-locking (lead angle ' + (lam * 180 / PI).toFixed(1) + '° under the friction angle ' + (phiF * 180 / PI).toFixed(1) + '°): it holds the thrust by itself, and needs turning back to release it.'] : [],
      input: { label: 'Hollow screw (clockwise)', unit: '°', fn: mm => -scr(mm.phase()) * 180 / PI, effort: { value: 2.0, label: 'Hand on the cross handle, 200 N at 10 mm' } },
      outputs: [{ label: 'Drill’s point, down into the plate', unit: 'mm', fn: mm => feed(mm.phase()) - gap0 }, { label: 'Drill', unit: '°', force: false /* turned by the crank handle, not by the feed-screw */, fn: mm => th(mm.phase()) * 180 / PI }],
      keys: ['ratio', 'travel'], notes: ['With the screw round the spindle the thrust is in line with the drill, and the feed can be given without letting go of the crank.', 'The screw’s friction is allowed for: thread μ = 0.1, efficiency tan λ / tan(λ + φ) = ' + (100 * effS).toFixed(0) + '% from the drawn screw (' + (4.8 - p / 2).toFixed(1) + ' mm mean diameter); friction of its collar on the spindle’s shoulder is not counted.'] };
    m.setView(-22, -13, 36, 50);
  };
  S[380].params = [
    { key: 'p', label: 'Pitch of the hollow screw', min: 0.8, max: 3, step: 0.1, value: 1.6, unit: 'mm' },
    { key: 'w', label: 'Speed of the drill', min: 1, max: 6, step: 0.5, value: 3, unit: 'rad/s' }
  ];
})();
