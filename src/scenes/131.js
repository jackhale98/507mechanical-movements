/* No. 131: a crank-pin on a turning disk rocks a slotted arm; the toothed sector on the arm drives a rack to and fro. Parametric (Tune panel): crank radius, sector radius, module. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, deg } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // toothed sector: the gear outline (teeth at local angles kp) over local angles [c - h, c + h], closed through the hub
  const sector = (z, r, mm, c, h) => { const p = TAU / z, o = []; for (let k = Math.ceil((c - h) / p); k * p <= c + h + 1e-9; k++) { const a = k * p, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, ra = r + mm, rf = r - 1.25 * mm;
      for (const [d, rr] of [[-p / 2, rf], [-rw, rf], [-hw, r], [-tw, ra], [tw, ra], [hw, r], [rw, rf], [p / 2, rf]]) o.push([rr * Math.cos(a + d), rr * Math.sin(a + d)]); } return o; };

  /* Brown's figure: the disk above, its crank-pin in the slot of an arm pivoted below the disk; on the arm's hub a toothed sector hangs
     down into a horizontal rack (teeth up) held in two guides. The arm's angle is the direction from its pivot to the pin, so the
     rack moves r (the sector's pitch radius) per radian of the arm, and goes to and fro once per turn of the disk, quicker one way.
     Parameters: disk centre D above the pivot, crank radius e, sector pitch radius rs (module mm). */
  const slottedArmRack = (o = {}) => m => {
    const P0 = m.params, D = o.D ?? [-3, 35], e = P0.e ?? o.e ?? 21, mm = P0.mm ?? o.mm ?? 2, rs = P0.rs ?? o.rs ?? 30, z = Math.round(2 * rs / mm), P = PI * mm, Rk = Math.max(25, e + 4);
    const pin = t => [D[0] + e * Math.cos(t), D[1] + e * Math.sin(t)], th = t => { const q = pin(t); return Math.atan2(q[1], q[0]); };
    const X = t => rs * (th(t) - PI / 2); // rack: centred when the arm stands upright
    m.baseSpeed = 0.9;
    const disk = m.kin(D[0], D[1], 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rk, 'iron', 1.2); R.circle(0, 0, Rk - 1.4, null, 0.5); R.circle(0, 0, 5, 'iron', 1.1); R.circle(0, 0, 2, 'paper', 1); R.circle(e, 0, 2.3, 'steel', 1.1); });
    m.script(disk, t => ({ x: D[0], y: D[1], a: t }));
    m.addPin(disk, m.ground, D[0], D[1]);
    const sec = sector(z, rs, mm, PI, deg(48));
    const arm = m.kin(0, 0, 0, 3); arm.label = 'slotted arm';
    m.draw(arm, R => { const g = R.g;
      R.poly([[0, 0]].concat(sec), 'brass', 1.1); for (const b of [PI - deg(24), PI + deg(24)]) { g.save(); g.rotate(b); R.rect(7, -1.6, rs - 12, 3.2, 'paper', 0.8); g.restore(); }
      g.beginPath(); g.arc(0, 0, 7, PI / 2, 3 * PI / 2); g.lineTo(62, -3.8); g.arc(62, 0, 3.8, -PI / 2, PI / 2); g.closePath(); R.fillStroke('steel', 1.2); // the arm
      g.beginPath(); g.arc(12, 0, 1.6, PI / 2, 3 * PI / 2); g.lineTo(59, -1.6); g.arc(59, 0, 1.6, -PI / 2, PI / 2); g.closePath(); R.fillStroke('paper', 1); // its slot
      R.circle(0, 0, 4.6, 'steel', 1.1); R.hatchPoly(window.MechKit.circlePts(2.4, 20), 0.8); R.circle(0, 0, 2.4, null, 1); });
    m.script(arm, t => ({ x: 0, y: 0, a: th(t) }));
    // the rack: pitch line y = -rs, teeth up, gaps at local x = jP
    const rack = m.kin(0, -rs, 0, 2); rack.label = 'rack';
    const half = Math.max(o.half ?? 28, rs * Math.asin(e / Math.hypot(D[0], D[1])) + P + 2), bl = Math.max(80, half + 52), rf = -1.25 * mm, rk = [[-bl, rf], [-half, rf]];
    for (let j = -20; j <= 20; j++) { const c = (j + 0.5) * P, hw = P * 0.25, tw = hw * 0.62, rw = hw * 1.22; if (Math.abs(c) > half - P / 2) continue; rk.push([c - rw, rf], [c - hw, 0], [c - tw, mm], [c + tw, mm], [c + hw, 0], [c + rw, rf]); }
    rk.push([half, rf], [bl, rf], [bl, rf - 3], [-bl, rf - 3]);
    m.draw(rack, R => R.poly(rk, 'steel', 1.1));
    m.script(rack, t => ({ x: X(t), y: -rs, a: 0 }));
    m.drawUnder(R => { for (const x of [-52, 52]) { R.rect(x - 4, -rs - 10, 8, 10.5, 'iron', 1.1); R.rect(x - 2.6, -rs + rf - 3.2, 5.2, 3.6, 'paper', 0.8); R.rect(x - 4.8, -rs - 10.5, 9.6, 1.4, 'iron', 1); } R.ground(-84, -rs - 10.5, 84, -rs - 10.5); });
    m.addPin(arm, m.ground, 0, 0);
    m.drawOver(R => { const q = pin(m.phase()), a = th(m.phase()); R.g.save(); R.g.translate(q[0], q[1]); R.g.rotate(a); R.rect(-2.6, -1.5, 5.2, 3, 'brass', 0.9); R.g.restore(); R.circle(q[0], q[1], R.lw(3.2), 'paper', 1); });
    m.touch('the crank-pin stays in the slot', mm2 => { const q = wp(disk, e, 0), a = arm.body.getAngle(), d = Math.hypot(q[0], q[1]); return (-q[0] * Math.sin(a) + q[1] * Math.cos(a)) + (d < 12 || d > 59 ? 9 : 0); }, 0.01);
    m.rel('the rack moves rs per radian of the arm (pitch circle rolls on the rack)', arm, mm2 => rack.body.getPosition().x, rs, 0.01, mm2 => Math.sin(mm2.phase() - Math.atan2(D[1], D[0])) < -0.05); // one stroke: to and fro sum to nothing
    m.measure('Rack stroke', () => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 90; i++) { const x = X(i / 90 * TAU); lo = Math.min(lo, x); hi = Math.max(hi, x); } return (hi - lo).toFixed(1) + ' mm'; });
    m.setView(-84, -rs - 15, 84, D[1] + Math.max(28, Rk + 3));
    m.analysis = {
      input: { label: 'Disk', unit: '°', fn: mm2 => mm2.phase() * 180 / PI },
      outputs: [{ label: 'Rack', unit: 'mm', fn: mm2 => rack.body.getPosition().x }, { label: 'Slotted arm', unit: '°', fn: () => arm.body.getAngle() * 180 / PI, force: false /* no force block: the arm carries the crank’s drive to the rack; the load is on the rack */ }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel']
    };
  };
  S[131] = slottedArmRack();
  S[131].params = [
    { key: 'e', label: 'Crank radius', min: 6, max: 23, step: 0.5, value: 21, unit: 'mm' },
    { key: 'rs', label: 'Pitch radius of the sector', min: 16, max: 40, step: 1, value: 30, unit: 'mm' },
    { key: 'mm', label: 'Module (pitch diameter ÷ teeth)', min: 1, max: 3, step: 0.25, value: 2, unit: 'mm' }
  ];
  S[131].feasible = p => { const d = Math.hypot(-3, 35);
    if (d - p.e < 12 || d + p.e > 59) return 'The crank-pin would run off the end of the slot in the arm: a shorter crank.';
    if (Math.asin(p.e / d) > 48 * PI / 180 - PI * p.mm / (2 * p.rs)) return 'The arm would swing beyond the teeth of its sector.';
    return null; };
})();
