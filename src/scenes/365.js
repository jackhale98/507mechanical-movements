/* No. 365: a round rod between two rollers whose axes are oblique to each other: turning the rollers both turns the rod and moves it endwise. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  /* Brown's figure: an upright rod, one roller behind it and one in front, their axes crossed. Here (front elevation) the front
     roller's axis is tilted up by gamma to the right, the back roller's down by gamma; both press on the rod. A roller turning at
     surface speed U moves its surface, where it touches the rod, square to its own axis: U cos(gamma) along the rod and U sin(gamma)
     round it. The back roller, turning the other way about its oppositely tilted axis, asks the very same of the rod, so neither
     slips: the rod rises U cos(gamma) and turns U sin(gamma)/rho, a screw motion of lead 2 pi rho cot(gamma). The rollers are turned
     one way and then the other (as when feeding and withdrawing the rod). Marks painted on the rod show the screw motion; the front
     roller's visible face moves opposite to its back (touching) face, the back roller's visible face is the one that touches. */
  S[365] = m => {
    const { gam, r, rho } = m.params, g = gam * PI / 180, A = 26, T = 8, Lr = 44, yF = r * 0.55 + 2, yB = -r * 0.55 - 2;
    m.baseSpeed = 1;
    const sig = t => A * Math.sin(TAU * t / T);                           // surface travel of the rollers
    const rodY = t => sig(t) * Math.cos(g), rodA = t => -sig(t) * Math.sin(g) / rho, thF = t => sig(t) / r, thB = t => -sig(t) / r;
    const rod = m.kin(0, 0, 0, 2); rod.label = 'rod';
    m.script(rod, t => ({ x: 0, y: rodY(t), a: 0 }));
    const fr = m.kin(0, yF, g, 3); fr.label = 'front roller'; m.script(fr, t => ({ x: 0, y: yF, a: g }));
    const bk = m.kin(0, yB, -g, 1); bk.label = 'back roller'; m.script(bk, t => ({ x: 0, y: yB, a: -g }));
    const roller = (R, th) => K.drumSide(R, 0, 0, Lr, 2 * r, -th, { r, fill: 'iron', pitch: 2.6, shaft: true });
    m.draw(bk, R => roller(R, thB(m.phase())));
    m.draw(fr, R => roller(R, thF(m.phase())));
    const dots = []; for (let i = 0; i < 30; i++) dots.push([i * 2.4, -75 + i * 5]);   // painted marks: angle, height on the rod
    m.draw(rod, R => { const t = m.phase(), a = rodA(t);
      K.drumSide(R, 0, 0, 160, 2 * rho, a, { r: rho, fill: 'steel', pitch: 1.6, shaft: false, vertical: true });
      for (const [b, h] of dots) { const w = b + a; if (Math.cos(w) > 0.15) R.circle(rho * Math.sin(w), h, 0.55, 'accent', 0.4); } });
    m.drawOver(R => { const t = m.phase(), up = Math.cos(TAU * t / T) > 0;
      R.text(up ? 'rod rises' : 'rod falls', -hx + 1, 40, { size: 10, align: 'left' }); R.text(up ? 'and turns' : 'and turns back', -hx + 1, 40 - 12 * R.px, { size: 10, align: 'left' }); });
    // ---- what must hold
    const goingUp = mm => Math.cos(TAU * mm.phase() / T) > 0.05;
    m.rel('the rod moves endwise cos(gamma) times the rollers’ surface travel', mm => sig(mm.phase()), mm => rod.body.getPosition().y, Math.cos(g), 1e-6, goingUp);
    m.rel('and turns sin(gamma)/rho radians per unit of it (clockwise seen from above)', mm => sig(mm.phase()), mm => rodA(mm.phase()), -Math.sin(g) / rho, 1e-6, goingUp);
    m.rel('the front roller turns 1/r per unit of surface travel', mm => sig(mm.phase()), mm => thF(mm.phase()), 1 / r, 1e-6, goingUp);
    m.rel('the back roller turns the other way about its own axis', mm => sig(mm.phase()), mm => thB(mm.phase()), -1 / r, 1e-6, goingUp);
    // no slip at either contact: the rod's surface velocity there equals the roller's surface velocity (both components)
    const slip = (t, front) => { const d = 1e-4, vy = (rodY(t + d) - rodY(t - d)) / (2 * d), om = (rodA(t + d) - rodA(t - d)) / (2 * d);
      const vRod = front ? [om * rho, vy] : [-om * rho, vy];                 // front contact at z = +rho, back at z = -rho
      const th = front ? thF : thB, w = (th(t + d) - th(t - d)) / (2 * d), ax = front ? [Math.cos(g), Math.sin(g)] : [Math.cos(-g), Math.sin(-g)];
      const vR = front ? [-w * r * ax[1], w * r * ax[0]] : [w * r * ax[1], -w * r * ax[0]];   // a x (-z) for the front roller, a x (+z) for the back
      return Math.hypot(vRod[0] - vR[0], vRod[1] - vR[1]); };
    m.touch('no slip where the front roller touches the rod', mm => slip(mm.phase(), true), 1e-5);
    m.touch('no slip where the back roller touches the rod', mm => slip(mm.phase(), false), 1e-5);
    m.measure('Rod', () => 'advances ' + (TAU * rho / Math.tan(g)).toFixed(1) + ' mm per turn (lead 2π·rho·cot gamma)');
    m.analysis = { cycle: T, input: { label: 'Rollers’ surface travel', unit: 'mm', fn: mm => sig(mm.phase()) },
      outputs: [{ label: 'A mark on the rod, as seen from the front', kind: 'path', unit: 'mm', x: mm => rho * Math.sin(rodA(mm.phase())), y: mm => rodY(mm.phase()), origin: [0, 0], originLabel: 'x, y in mm from the mark’s middle position' },
        { label: 'Rod, endwise', unit: 'mm', fn: mm => rodY(mm.phase()) }, { label: 'Rod, turned', unit: '°', fn: mm => rodA(mm.phase()) * 180 / PI }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Lead (advance per turn of the rod)', unit: 'mm', reduce: 'value', fn: () => TAU * rho / Math.tan(g) }],
      notes: ['The rollers act like the thread of a nut: the steeper the crossing (gamma), the more turning and the less feed. With gamma = 0 the rod is only fed; the rollers must press hard enough not to slip.', 'A friction drive: whatever the ratio gives, the thrust and torque passed to the rod are limited to the grip, about μ × the rollers’ pressure on it (μ ≈ 0.1–0.2 for iron on iron, dry).'] };
    const hx = Lr / 2 * Math.cos(g) + r * Math.sin(g) + 7;
    m.setView(-hx, -48, hx, 44);
  };
  S[365].params = [
    { key: 'gam', label: 'Tilt of each roller’s axis (gamma)', min: 5, max: 60, step: 1, value: 25, unit: '°' },
    { key: 'r', label: 'Roller radius', min: 3, max: 9, step: 0.5, value: 5, unit: 'mm' },
    { key: 'rho', label: 'Rod radius', min: 1.5, max: 5, step: 0.1, value: 2.8, unit: 'mm' }
  ];
  S[365].note = 'Brown does not say how the rollers are set; here their axes are tilted equally and oppositely, and they turn opposite ways, which is what lets both drive the rod without slipping. They are run one way and then back.';
})();
