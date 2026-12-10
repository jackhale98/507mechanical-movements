/* No. 31. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, mod } = window.SceneKit;
  S[31] = m => { // worm and wheel, side view: in section the worm's thread is a rack, so it meshes with the wheel tooth for tooth
    // purely kinematic: the worm turns steadily (phase = worm angle) and the wheel turns one tooth per worm turn
    const z = 30, mm = 1.6, r = mm * z / 2, pitch = PI * mm, W0 = [0, -6];
    const wheel = m.gear({ x: W0[0], y: W0[1], z, m: mm, fill: 'brass', kin: true }); wheel.label = 'wheel';
    m.addPin(wheel, m.ground, W0[0], W0[1]); m.mount(W0[0], W0[1]);
    m.script(wheel, ph => ({ x: W0[0], y: W0[1], a: PI / 2 + ph / z })); // CCW: the wheel's top moves to the left
    m.baseSpeed = 3;
    const wy = W0[1] + r; // the worm's pitch line touches the wheel's pitch circle at the top
    // thread section moves with the wheel's top: shift = -phi * pitch / TAU; a crest sits over a wheel gap at phi = 0
    const shiftOf = ph => -ph / TAU * pitch + pitch / 2;
    m.drawOver(R => {
      const g = R.g, phi = m.phase(), x0 = -30, x1 = 30, add = mm, ded = 1.25 * mm, Rw = 5.2, sh = shiftOf(phi);
      const low = []; for (let k = -14; k <= 14; k++) { const c = mod(sh, pitch) + k * pitch, hw = pitch * 0.25, tw = hw * 0.62, rw = hw * 1.22; for (const [dx, dy] of [[-rw, ded], [-hw, 0], [-tw, -add], [tw, -add], [hw, 0], [rw, ded]]) low.push([c + dx, wy + dy]); }
      const top = low.map(([x, y]) => [x + pitch / 2, 2 * (wy + Rw) - y]).reverse();
      g.save(); g.beginPath(); g.rect(x0, wy - 4, x1 - x0, 2 * Rw + 8); g.clip();
      R.poly(low.concat(top), 'steel', 1.1);
      // the thread seen on the near side of the worm runs on a slant from each lower crest to the upper crest half a pitch along
      for (let k = -14; k <= 14; k++) { const c = mod(sh, pitch) + k * pitch; R.line(c, wy - add, c + pitch / 2, wy + 2 * Rw + add, 0.7); }
      g.restore();
      R.rect(x0 - 12, wy + Rw - 1.8, 12, 3.6, 'iron', 1); R.rect(x1, wy + Rw - 1.8, 12, 3.6, 'iron', 1);
      R.dash(-44, wy + Rw, 44, wy + Rw);
    });
    // checks: wheel turns 1/z of the worm; the thread at the contact moves with the wheel's top
    m.rel('wheel turns one tooth per worm turn', mm2 => mm2.phase(), wheel, 1 / z);
    m.rel('thread moves with the wheel rim at the contact', wheel, mm2 => shiftOf(mm2.phase()), -r);
    m.setView(-46, -38, 46, 36);
    m.measure('Worm turns per wheel turn', () => String(z));
  };
})();
