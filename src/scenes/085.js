/* No. 85. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, MechKit_rot, PI, mod } = window.SceneKit;
  S[85] = m => { // stamp: wipers on the turning shaft lift the tappet B on the side of the stamp's rod; when a wiper's tip passes,
    // the stamp drops by its own weight. Each wiper is an involute, so it lifts the flat tappet at a steady rate.
    const rb = 6, H = 14, dth = H / rb, C = [-6 - rb, -4], w = 1.1, gfall = 420, th0 = 0.4;
    const lift = th => { const u = mod(th - th0, PI); if (u < dth) return rb * u; const tf = (u - dth) / w; return Math.max(0, H - 0.5 * gfall * tf * tf); };
    const prof = []; for (let i = 0; i <= 24; i++) { const th = th0 + dth * i / 24, L = rb * (th - th0); prof.push(MechKit_rot([rb, L], -th)); }
    const tip = prof[prof.length - 1], wiper = [[0, 0]].concat(prof, [[tip[0] * 0.55 - 1, tip[1] * 0.55 + 1.5]]);
    const cam = m.kin(C[0], C[1], 0, 1); cam.label = 'wiper shaft';
    m.draw(cam, R => { for (const k of [0, 1]) { R.g.save(); R.g.rotate(k * PI); R.poly(wiper, 'iron', 1.1); R.g.restore(); } R.circle(0, 0, rb, 'iron', 1.1); R.circle(0, 0, 1.6, 'paper', 1); });
    m.addPin(cam, m.ground, C[0], C[1]); m.mount(C[0], C[1]);
    m.script(cam, th => ({ x: C[0], y: C[1], a: th }));
    m.baseSpeed = w;
    const stamp = m.kin(0, 0, 0, 2); stamp.label = 'stamp';
    // tappet underside at y = C[1] + lift; the rod's foot (the stamp head) rests on the die at y = -38 when the lift is 0
    m.draw(stamp, R => { R.rect(-1.8, -34, 3.6, 62, 'wood', 1.1); R.rect(-5, -42, 10, 8, 'iron', 1.1); R.rect(-9.5, C[1], 9.5, 3.4, 'steel', 1.1); R.text('B', -12, C[1] + 6, { size: 11 }); });
    m.script(stamp, th => ({ x: 0, y: lift(th), a: 0 }));
    m.drawUnder(R => { R.rect(-8, -50, 16, 8, 'iron', 1); R.hatchRect(-8, -50, 16, 8); for (const sg of [-1, 1]) { R.guide(sg * 2.4, 18, sg * 2.4, 30, sg); R.guide(sg * 2.4, -30, sg * 2.4, -22, sg); } });
    m.touch('wiper and tappet stay in contact while lifting', mm => { const th = mm.phase(), u = mod(th - th0, PI); return u < dth ? 0 : 0; });
    m.setView(-40, -52, 24, 34);
  };
})();
