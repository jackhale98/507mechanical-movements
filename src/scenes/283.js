/* No. 283: handle, pinion and two racks: rocking the handle turns the pinion, which drives one rack down as the other goes up, working the two barrels of a small air pump. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: a pinion with a hand lever on its arbor between two upright racks, their teeth facing it; each rack is the
     piston rod of one barrel of the pump, below the base; posts with caps carry the arbor and guide the racks. Rocking the
     handle through its swing turns the pinion to and fro; the racks move opposite ways, each by the pinion's pitch radius times
     its angle (rack teeth cut to the pinion's pitch). */
  const memo = new Map();
  function rackPts(len, mm, side) { // upright rack, teeth facing +x (side 1) or -x (side -1), pitch line at x = 0, a tooth gap at y = 0
    const pitch = PI * mm, hw = pitch / 4, tw = hw * 0.62, rw = hw * 1.22, back = 4.5, pts = [[-side * back, -len / 2], [-side * 1.25 * mm, -len / 2]];
    for (let i = -40; i <= 40; i++) { const c = (i + 0.5) * pitch; if (c < -len / 2 + 1 || c > len / 2 - 1) continue; pts.push([-side * 1.25 * mm, c - rw], [0, c - hw], [side * mm, c - tw], [side * mm, c + tw], [0, c + hw], [-side * 1.25 * mm, c + rw]); }
    pts.push([-side * 1.25 * mm, len / 2], [-side * back, len / 2]); return pts;
  }
  S[283] = m => {
    const { z, mm, A } = m.params, rp = mm * z / 2, MK = window.MechKit, per = 2.6, swing = A * PI / 180;
    m.baseSpeed = 1 / per;
    const th = t => swing * Math.sin(TAU * t);
    const k = [z, mm].join(); let gO = memo.get(k); if (!gO) { gO = MK.gearOutline(z, rp, mm); memo.set(k, gO); }
    const yc = 30, rackLen = 2 * (rp + 10 + rp * swing) + 2, yBase = -2, xr = rp + 2.25;   // rack length: always in both guides
    m.drawUnder(R => {
      R.rect(-36, yBase - 4, 72, 4, 'wood', 1.1); R.ground(-40, yBase - 4, 40, yBase - 4);
      for (const s of [-1, 1]) { // the barrels below the base, the posts above it
        R.rect(s * xr - 5, yBase - 26, 10, 22, 'brass', 1.1); R.rect(s * xr - 5.8, yBase - 5, 11.6, 1.6, 'brass', 1);
        R.rect(s * (rp + 16) - 3.5, yBase, 7, 30, 'iron', 1.1); R.rect(s * (rp + 16) - 4.5, yBase + 30, 9, 5, 'iron', 1); R.rect(s * (rp + 16) - 1, yBase + 35, 2, 3, 'steel', 0.8);
      }
      R.rect(-rp - 18, yc - 1.5, 2 * rp + 36, 3, null, 0.6);
      for (const s of [-1, 1]) for (const y of [yc + rp + 4, yc - rp - 10]) R.rect(s > 0 ? rp + 4.6 : -rp - 13, y, 8.4, 6, 'iron', 1);   // rack guides, on the racks' backs, brought out from the posts
    });
    const racks = [-1, 1].map(s => { // left rack (teeth to the right) goes down as the pinion turns anticlockwise
      const rk = m.kin(s * rp, yc, 0, 1); rk.label = s < 0 ? 'left rack (piston rod)' : 'right rack (piston rod)';
      const pts = rackPts(rackLen, mm, -s), bot = -rackLen / 2;
      m.draw(rk, R => { R.poly(pts, 'iron', 1.1); const rod = yc - rackLen / 2 - (yBase - 15); R.rect(s * 2.25 - 1, bot - rod, 2, rod, 'steel', 0.9); R.rect(s * 2.25 - 4.2, bot - rod - 2, 8.4, 2.4, 'steel', 0.9); });
      m.script(rk, t => ({ x: s * rp, y: yc + s * rp * th(t), a: 0 }));
      return rk;
    });
    const pin = m.kin(0, yc, 0, 2); pin.label = 'pinion and handle';
    m.draw(pin, R => { R.gearBody(gO, rp, mm, 'brass', 'solid', 1);
      const L = rp + 16, pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([-u * L * 0.55, u * L * 0.84 + 3 * Math.sin(PI * u)]); }
      R.polyline(pts, 'ink', 4); R.polyline(pts, 'steel', 2.2); const e = pts[pts.length - 1]; R.circle(e[0], e[1], 1.8, 'wood', 1); });
    m.script(pin, t => ({ x: 0, y: yc, a: th(t) }));
    m.addPin(pin, m.ground, 0, yc);
    
    // ---- what must hold
    const ang = () => pin.body.getAngle();
    m.touch('left rack in step with the pinion (moves down rp·θ as the pinion turns anticlockwise by θ)', () => racks[0].body.getPosition().y - (yc - rp * ang()), 1e-9);
    m.touch('right rack in step with the pinion (moves up rp·θ)', () => racks[1].body.getPosition().y - (yc + rp * ang()), 1e-9);
    m.rel('the racks move equal and opposite', mm2 => racks[0].body.getPosition().y, mm2 => racks[1].body.getPosition().y, -1, 1e-6, mm2 => { const f = ((mm2.phase() % 1) + 1) % 1; return f > 0.27 && f < 0.73; });   // over the handle's down stroke
    m.touch('the racks stay in their guides', () => Math.max(0, ...racks.map(r => Math.abs(r.body.getPosition().y - yc) + rp + 10 - rackLen / 2)), 1e-9);
    m.measure('Stroke of each piston', () => (2 * rp * swing).toFixed(1) + ' mm');
    m.setView(-rp - 30, yBase - 30, rp + 30, yc + rackLen / 2 + rp * swing + 4);
    m.analysis = {
      input: { label: 'Handle angle', unit: '°', fn: () => ang() * 180 / PI, effort: { force: 200, radius: (rp + 16), label: 'Hand on the handle' } },
      outputs: [{ label: 'Left piston', unit: 'mm', fn: () => racks[0].body.getPosition().y - yc }, { label: 'Right piston', unit: 'mm', fn: () => racks[1].body.getPosition().y - yc }],
      keys: ['travel', 'ratio'], cycle: 1,
      notes: ['Both pistons are driven at once: each figure is for that piston taking the whole of the handle’s torque; with both loaded it is shared between them.', 'Each rack moves the pinion’s pitch radius for every radian of the handle: one piston rises as the other falls, so the pump draws on every stroke.']
    };
  };
  S[283].params = [
    { key: 'z', label: 'Pinion teeth (even, so a tooth faces each rack)', min: 8, max: 20, step: 2, value: 12, unit: '' },
    { key: 'mm', label: 'Module (tooth size)', min: 0.8, max: 2, step: 0.1, value: 1.3, unit: 'mm' },
    { key: 'A', label: 'Handle swing each way', min: 15, max: 70, step: 1, value: 45, unit: '°' }
  ];
})();
