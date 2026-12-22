/* No. 85. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): base circle, lift, number of wipers. */
(function () {
  'use strict';
  const { S, MechKit_rot, PI, TAU, mod } = window.SceneKit;
  const W = 1.1, GFALL = 420, TH0 = 0.4; // shaft speed (rad/s) and the gravity the stamp falls under, in drawing units
  const fallAng = H => W * Math.sqrt(2 * H / GFALL); // shaft angle turned while the stamp drops from full lift
  S[85] = m => { // stamp: wipers on the turning shaft lift the tappet B on the side of the stamp's rod; when a wiper's tip passes,
    // the stamp drops by its own weight. Each wiper is an involute, so it lifts the flat tappet at a steady rate.
    const { rb, H, n } = m.params, dth = H / rb, C = [-6 - rb, -4], w = W, gfall = GFALL, th0 = TH0, per = TAU / n;
    const lift = th => { const u = mod(th - th0, per); if (u < dth) return rb * u; const tf = (u - dth) / w; return Math.max(0, H - 0.5 * gfall * tf * tf); };
    const prof = []; for (let i = 0; i <= 24; i++) { const th = th0 + dth * i / 24, L = rb * (th - th0); prof.push(MechKit_rot([rb, L], -th)); }
    // the lower guide stands clear below the wipers, and the head far enough below the guide to rise its full lift
    const tipR = Math.hypot(rb, H), yg = C[1] - tipR - 1, yh = yg - 6 - H - 2;
    const tip = prof[prof.length - 1], wiper = [[0, 0]].concat(prof, [[tip[0] * 0.55 - 1, tip[1] * 0.55 + 1.5]]);
    const cam = m.kin(C[0], C[1], 0, 1); cam.label = 'wiper shaft';
    m.draw(cam, R => { for (let k = 0; k < n; k++) { R.g.save(); R.g.rotate(k * per); R.poly(wiper, 'iron', 1.1); R.g.restore(); } R.circle(0, 0, rb, 'iron', 1.1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.addPin(cam, m.ground, C[0], C[1]); m.mount(C[0], C[1]);
    m.script(cam, th => ({ x: C[0], y: C[1], a: th }));
    m.baseSpeed = w;
    const stamp = m.kin(0, 0, 0, 2); stamp.label = 'stamp';
    // tappet underside at y = C[1] + lift; the rod's foot (the stamp head) rests on the die when the lift is 0
    m.draw(stamp, R => { R.rect(-1.8, yh, 3.6, 32 + H - yh, 'wood', 1.1); R.rect(-5, yh - 8, 10, 8, 'iron', 1.1); R.rect(-9.5, C[1], 12.6, 3.4, 'steel', 1.1);
      R.text('B', 5.6, C[1] + 1.7, { size: 11 }); R.text('A', 6.5, C[1] - 9, { size: 11 }); });
    m.script(stamp, th => ({ x: 0, y: lift(th), a: 0 }));
    m.drawUnder(R => { R.rect(-8, yh - 16, 16, 8, 'iron', 1); R.hatchRect(-8, yh - 16, 16, 8); for (const sg of [-1, 1]) { R.guide(sg * 2.4, 4 + H, sg * 2.4, 13 + H, sg); R.guide(sg * 2.4, yg - 6, sg * 2.4, yg, sg); } });
    m.touch('the stamp’s head stays below the lower guide, and the tappet between the two', () => Math.max(0, yh + H - (yg - 6), C[1] + 3.4 + H - (4 + H), yg - C[1]), 1e-9);
    // the involute meets the flat tappet on the line tangent to the base circle, rb from the shaft: there its height is rb x angle
    m.touch('the tappet rests on the wiper while it lifts', mm => { const u = mod(mm.phase() - th0, per); return u < dth ? stamp.body.getPosition().y - rb * u : 0; }, 0.01);
    m.setView(Math.min(-40, C[0] - tipR - 2), yh - 18, 24, 34 + 2 * H);
    m.analysis = {
      input: { label: 'Wiper shaft', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Stamp lift', unit: 'mm', fn: () => stamp.body.getPosition().y, driven: mm => mod(mm.phase() - th0, per) < dth /* a wiper lifting it; it drops by its own weight */ }],
      keys: ['travel', 'dwell', 'ratio'],
      cycle: per,
      extra: [{ label: 'Blows per turn of the shaft', unit: '', reduce: 'value', fn: () => n, digits: 0 },
        { label: 'Shaft turn spent lifting', unit: '°', reduce: 'value', fn: () => dth * 180 / PI }],
      notes: ['The drop is timed for the shaft turning at 1.1 rad/s; a faster shaft leaves less time for the stamp to fall. The force figures are for the lift alone: while a wiper lifts, the stamp rises at the base circle’s radius (' + rb + ' mm) per radian of the shaft.']
    };
  };
  S[85].params = [
    { key: 'rb', label: 'Base circle of the wipers', min: 5, max: 12, step: 0.5, value: 6, unit: 'mm' },
    { key: 'H', label: 'Lift', min: 4, max: 17, step: 0.5, value: 14, unit: 'mm' },
    { key: 'n', label: 'Wipers on the shaft', min: 1, max: 3, step: 1, value: 2, unit: '' }
  ];
  S[85].feasible = p => {
    const per = TAU / p.n, lifting = p.H / p.rb;
    if (lifting + fallAng(p.H) >= per) return `Each wiper lifts the stamp through ${Math.round(lifting * 180 / PI)}° of the shaft’s turn, and the stamp needs time to fall: the next wiper would meet the tappet before it is down. Use fewer wipers, less lift or a larger base circle.`;
    return null;
  };
})();
