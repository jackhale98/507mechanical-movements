/* No. 167: a drum with an endless groove, falling round one half and rising round the other; a stud on a rod moved straight up and down works in it and turns the drum (a substitute for the crank). */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;

  /* Brown's view: the drum stands on end (pivots top and bottom); the front half of the groove runs down across it; the rod is beside it at
     the right, guided upright, its stud entering the groove at the drum's right-hand edge. Round one half of the drum the groove falls, round
     the other it rises, the two halves joined by rounded turns, so the groove is endless: each up-and-down stroke of the rod drives the drum
     one turn, always the same way. Shown with the drum's angle as the phase (the drum's own momentum carries it round the turns, as a
     flywheel carries a crank over its dead points): the rod's height is the groove's height where the stud is. The groove is drawn where it
     is on the front of the drum (x = R·sin b). Parameters: R drum radius, A stroke, w the angle taken by each rounded turn. */
  const spiralDrum = (o = {}) => m => {
    const R = o.R ?? 10, A = o.A ?? 46, Hd = o.Hd ?? Math.max(80, (o.A ?? 46) + 30), w = o.w ?? 0.5, gw = o.gw ?? 3;
    m.baseSpeed = o.speed ?? 0.7;
    // groove height round the drum (drum frame, angle a): falls linearly over (0, π), rises over (π, 2π), with parabolic turns of width w
    const k = A / (PI - w / 2); // slope in the straight parts (height per radian); the turns peak at ±A/2
    const tri = a => { a = mod(a, TAU); const d = Math.min(a, TAU - a), top = k * PI / 2 - k * w / 4; // d: angle from the top turn at a = 0
      if (d < w / 2) return top - k * d * d / w; if (d > PI - w / 2) { const e = PI - d; return -(top - k * e * e / w); } return k * (PI / 2 - d); };
    const yAt = (b, ph) => tri(b - ph); // groove height seen at azimuth b (0 = front, +π/2 = right edge) with the drum turned by ph
    const rodY = ph => yAt(PI / 2, ph);
    const xr = R + 5;
    const rod = m.kin(xr, 0, 0, 3); rod.label = 'rod';
    m.draw(rod, R2 => { R2.rect(-1.6, -Hd / 2 - 40, 3.2, Hd + 80, 'steel', 1.1); R2.rect(-5.2, -1.3, 3.8, 2.6, 'steel', 1); });
    m.script(rod, ph => ({ x: xr, y: rodY(ph), a: 0 }));
    m.drawUnder(R2 => { for (const s of [-1, 1]) for (const y of [Hd / 2 + 10, -Hd / 2 - 10]) { const x = xr + s * 2.4 - (s < 0 ? 1.2 : 0); R2.rect(x, y - 6, 1.2, 12, 'paper', 1); R2.hatchRect(x, y - 6, 1.2, 12, 1); } });
    m.drawOver(R2 => { const ph = m.phase(), g = R2.g;
      // the drum and its pivots
      R2.rect(-R, -Hd / 2, 2 * R, Hd, 'paper', 1.2); for (const y of [Hd / 2, -Hd / 2 - 5]) { R2.rect(-2, y, 4, 5, 'steel', 1); } R2.circle(0, Hd / 2 + 5, 2, 'steel', 1); R2.circle(0, -Hd / 2 - 5, 2, 'steel', 1);
      // the groove on the front half: its two walls, each followed round the visible half; the back half shows faintly
      g.save(); g.beginPath(); g.rect(-R, -Hd / 2, 2 * R, Hd); g.clip();
      for (const back of [true, false]) for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 80; i++) { const b = (back ? PI / 2 : -PI / 2) + PI * i / 80; pts.push([R * Math.sin(b), yAt(b, ph) + s * gw / 2]); }
        if (back) { g.save(); g.setLineDash([R2.lw(3), R2.lw(3)]); R2.polyline(pts, 'faint', 0.8); g.restore(); } else R2.polyline(pts, 'ink', s > 0 ? 1.6 : 0.9); }
      g.restore();
      // the stud on the rod, in the groove at the right-hand edge
      const y = rodY(ph); R2.rect(R - 2, y - 1.3, 2.8, 2.6, 'steel', 1);
      const v = rodY(ph + 0.01) - y; R2.text(v < 0 ? 'rod going down' : 'rod going up', -R - 16, 0, { size: 10.5 });
    });
    // checks
    m.touch('the stud stays in the groove', mm => { const ph = mm.phase(); return rod.body.getPosition().y - yAt(PI / 2, ph); }, 1e-6);
    // the drum turns positively (its front moves right), so the groove passes the stud from higher drum angles to lower
    m.rel('while one half passes the stud the rod rises A/(π − w/2) per radian of the drum', mm => mm.phase(), () => rod.body.getPosition().y, k, 0.01, mm => { const a = mod(PI / 2 - mm.phase(), TAU); return a > w && a < PI - w; });
    m.rel('while the other half passes it the rod falls as fast, and the drum keeps turning the same way', mm => mm.phase(), () => rod.body.getPosition().y, -k, 0.01, mm => { const a = mod(PI / 2 - mm.phase(), TAU); return a > PI + w && a < TAU - w; });
    m.measure('Drum turns', () => 'one turn for each up-and-down stroke of ' + A + ' units');
    m.analysis = {
 input: { label: 'Drum', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Rod', unit: 'mm', fn: mm => rodY(mm.phase()), reverse: true, effort: { value: 1000, label: 'Thrust on the rod' } }], keys: ['travel', 'ratio', 'accel'],
      notes: ['In Brown’s use the rod drives the drum (a substitute for the crank), both ways: the force block takes the thrust on the rod and gives the torque on the drum. On the straight parts of the groove the arm is the groove’s rise per radian, steady; it falls to nothing in the turns at the ends of the stroke.'] };
    m.setView(-R - 36, -Hd / 2 - 18, xr + 24, Hd / 2 + 18);
  };
  S[167] = m => spiralDrum(m.params)(m);
  S[167].params = [
    { key: 'A', label: 'Stroke', min: 24, max: 64, step: 1, value: 46, unit: 'mm' },
    { key: 'R', label: 'Drum radius', min: 6, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'w', label: 'Angle taken by each turn of the groove', min: 0.2, max: 1.4, step: 0.05, value: 0.5, unit: 'rad' }
  ];
})();
