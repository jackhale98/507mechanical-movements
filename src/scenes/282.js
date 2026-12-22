/* No. 282: disk, pin and slotted bar: a crank pin in the slot of an upright bar rocks it on a centre near its foot; a toothed sector there works a rack to and fro, and a cord from its top raises and lowers a weight. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: in an arched frame, a disk with a pin (its crank shown dotted); the pin works in a long slot in an upright
     bar centred near the bottom; the bar's top end swings in a curved guide; a toothed sector on the bar's foot works a
     horizontal rack along the bottom; from the bar's top a cord goes over a pulley to a weight. All exact from the disk angle:
     the bar lies along the line from its centre through the pin; rack x = sector pitch radius x bar angle; the weight hangs on
     the cord's constant length (straight run on the true tangent to the pulley, then the wrap). */
  const memo = new Map();
  S[282] = m => {
    const { r, e, z } = m.params, MK = window.MechKit, mm = 1.2, rs = mm * z / 2;
    const O = [0, 10], Pv = [0, O[1] - e], Lb = 40 + e, rho = 3.6, beta = Math.asin(r / e);   // beta: the bar's swing either way
    const Pu = [Math.max(27, Lb * Math.sin(beta) + 1.9 + rho + 0.6), 47];                       // the pulley clear of the bar's top at its farthest
    const pinAt = th => [O[0] + r * Math.cos(th), O[1] + r * Math.sin(th)];
    const alpha = th => { const p = pinAt(th); return Math.atan2(p[1] - Pv[1], p[0] - Pv[0]); };
    const delta = th => alpha(th) - PI / 2, p = TAU / z, sig0 = -PI / 2 + p / 2;
    const top = th => { const a = alpha(th); return [Pv[0] + Lb * Math.cos(a), Pv[1] + Lb * Math.sin(a)]; };
    const cord = th => { // from the bar's top over the pulley (clockwise wrap) and down: returns [tangent point, wrap angle, run length]
      const T = top(th), dx = T[0] - Pu[0], dy = T[1] - Pu[1], d = Math.hypot(dx, dy), b = ((Math.atan2(dy, dx) % TAU) + TAU) % TAU, at = b - Math.acos(rho / d);
      const tp = [Pu[0] + rho * Math.cos(at), Pu[1] + rho * Math.sin(at)]; return { T, tp, at, len: Math.hypot(T[0] - tp[0], T[1] - tp[1]) + rho * at }; };
    const c0 = cord(PI / 2); let cMax = 0; for (let i = 0; i < 72; i++) cMax = Math.max(cMax, cord(i * TAU / 72).len);
    const Lc = cMax + 12;                                              // cord length: the weight's top 5 below the pulley at the highest
    const yW = th => Pu[1] - (Lc - cord(th).len);
    const k = [z, mm].join(); let gOut = memo.get(k); if (!gOut) { gOut = MK.gearOutline(z, rs, mm); memo.set(k, gOut); }
    const secPts = (() => { const out = [], lim = (Math.ceil(Math.asin(r / e) / p) + 1) * p + 1e-6, cA = -PI / 2 - sig0, rel = q => ((Math.atan2(q[1], q[0]) - cA + PI) % TAU + TAU) % TAU - PI;   // the teeth round the bottom (in the sector's own frame)
      for (const q of gOut) if (Math.abs(rel(q)) < lim) out.push(q); out.sort((a, b) => rel(a) - rel(b));
      const rf = rs - 1.25 * mm, end = a => [rf * Math.cos(cA + a), rf * Math.sin(cA + a)]; return [end(-lim)].concat(out, [end(lim)]); })();
    // the frame
    m.drawUnder(R => {
      R.ground(-40, -30, 46, -30);
      const ga = Math.max(Math.asin(24 / (Lb - 2)), beta + 0.07), xP = (Lb - 2) * Math.sin(ga) - 1, yP = Pv[1] + Math.sqrt((Lb - 4) ** 2 - xP ** 2);   // the guide stands on the posts
      for (const s of [-1, 1]) R.rect(s * xP - 2, -30, 4, yP + 30, 'wood', 1);
      R.poly([[xP, yP - 6], [Pu[0] + 1, Pu[1] - 1.2], [Pu[0] + 1, Pu[1] + 1.2], [xP - 1, yP - 1]], 'wood', 1);   // the pulley's bracket
      const arc = (rad, a0, a1) => K.arcPts(Pv[0], Pv[1], rad, a0, a1, 30);
      const band = arc(Lb - 4.5, PI / 2 - ga, PI / 2 + ga).concat(arc(Lb + 0.5, PI / 2 + ga, PI / 2 - ga));
      R.poly(band, 'wood', 1); R.polyline(arc(Lb - 2, PI / 2 - ga + 0.04, PI / 2 + ga - 0.04), 'ink', 2.2); R.polyline(arc(Lb - 2, PI / 2 - ga + 0.04, PI / 2 + ga - 0.04), 'paper', 1.2);
      R.rect(-30, -30, 60, 3, 'wood', 1);
      for (const x of [-30, 25]) R.rect(x, Pv[1] - rs - 1.25 * mm - 5.6, 6, 4, 'iron', 1);   // rack guides
    });
    const disk = m.body(O[0], O[1], 0, 'dynamic', { z: 0 }); disk.label = 'disk';
    m.hitCircle(disk, r + 5);
    m.draw(disk, R => { R.circle(0, 0, r + 6, 'iron', 1.2); R.circle(0, 0, 2.2, 'steel', 1); const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.line(-2, 1.6, r, 1.6, 0.8, 'ink'); R.line(-2, -1.6, r, -1.6, 0.8, 'ink'); g.restore(); });
    m.pivot(disk, O[0], O[1], m.ground, { noMount: true });
    const bar = m.kin(Pv[0], Pv[1], PI / 2, 2); bar.label = 'slotted bar';
    m.draw(bar, R => { R.link(Lb, 3.8, 'steel', [0, Lb], [e - r - 1, e + r + 1], []);
});
    m.script(bar, th => ({ x: Pv[0], y: Pv[1], a: alpha(th) }));
    const sector = m.kin(Pv[0], Pv[1], sig0, 2); sector.label = 'toothed sector';
    m.draw(sector, R => { R.poly([[0, 0]].concat(secPts), 'brass', 1); R.circle(0, 0, 1.3, 'paper', 1); });
    m.script(sector, th => ({ x: Pv[0], y: Pv[1], a: sig0 + delta(th) }));
    m.addPin(bar, m.ground, Pv[0], Pv[1]);
    const rack = m.kin(0, Pv[1] - rs, 0, 1); rack.label = 'rack';
    const pitch = PI * mm, rk = (() => { const pts = [[-34, -4.5]], hw = pitch / 4, tw = hw * 0.62, rw = hw * 1.22; for (let i = -12; i <= 12; i++) { const c = i * pitch; if (c < -32 || c > 32) continue; pts.push([c - rw, -1.25 * mm], [c - hw, 0], [c - tw, mm], [c + tw, mm], [c + hw, 0], [c + rw, -1.25 * mm]); } pts.push([34, -4.5]); return pts; })();
    m.draw(rack, R => R.poly(rk, 'iron', 1.1));
    m.script(rack, th => ({ x: rs * delta(th), y: Pv[1] - rs, a: 0 }));
    const pul = m.kin(Pu[0], Pu[1], 0, 3); pul.label = 'pulley';
    m.draw(pul, R => R.pulley(rho, 'iron', 0));
    m.script(pul, th => ({ x: Pu[0], y: Pu[1], a: -(cord(th).len - c0.len) / rho }));
    m.addPin(pul, m.ground, Pu[0], Pu[1]);
    const wt = m.kin(Pu[0] + rho, yW(PI / 2), 0, 3); wt.label = 'weight';
    m.draw(wt, R => R.weight(0, 0, 5, 7));
    m.script(wt, th => ({ x: Pu[0] + rho, y: yW(th), a: 0 }));
    m.drawOver(R => { const th = disk.body.getAngle(), c = cord(th), p = pinAt(th);
      R.rope([c.T, c.tp].concat(K.arcPts(Pu[0], Pu[1], rho, c.at, 0, 8)).concat([[Pu[0] + rho, yW(th)]]), 1.1);
      R.circle(p[0], p[1], 1.5, 'brass', 1); R.circle(c.T[0], c.T[1], R.lw(3), 'paper', 1); });
    m.drive(disk, 0.9);
    // ---- what must hold
    const pinNow = () => pinAt(disk.body.getAngle());
    m.touch('the pin stays in the bar’s slot (on the bar’s centre line, within the slot)', () => { const p = pinNow(), a = bar.body.getAngle(), dx = p[0] - Pv[0], dy = p[1] - Pv[1], along = dx * Math.cos(a) + dy * Math.sin(a);
      return Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) + Math.max(0, e - r - along, along - (e + r)); }, 1e-9);
    m.rel('the rack moves with the sector’s pitch circle (sector radius × bar angle)', mm2 => sector.body.getAngle(), mm2 => rack.body.getPosition().x, rs, 1e-3, () => { const th = disk.body.getAngle(); return delta(th + 0.01) > delta(th); });   // while the bar swings one way
    m.touch('sector and rack teeth stay in step (a tooth gap of the sector over each rack tooth)', () => { const a = sector.body.getAngle() - sig0, x = rack.body.getPosition().x; return x - rs * a; }, 1e-9);
    m.touch('the cord keeps its length (the weight hangs on it)', () => { const c = cord(disk.body.getAngle()); return c.len + (Pu[1] - wt.body.getPosition().y) - Lc; }, 1e-9);
    m.touch('the bar’s top swings clear of the pulley', () => { const c = top(disk.body.getAngle()); return Math.max(0, rho + 1.9 - Math.hypot(c[0] - Pu[0], c[1] - Pu[1])); }, 1e-9);
    m.measure('Rack travel', () => (2 * rs * Math.asin(r / e)).toFixed(1) + ' mm');
    m.setView(Math.min(-40, -(Lb - 2) * Math.sin(beta + 0.07) - 6), Math.min(-34, Pv[1] - rs - 14), Pu[0] + rho + 12, 54);
    m.analysis = {
      input: { label: 'Disk angle', unit: '°', fn: () => m.angleOf(disk) * 180 / PI },
      outputs: [{ label: 'Rack', unit: 'mm', fn: () => rack.body.getPosition().x }, { label: 'Weight', unit: 'mm', fn: () => wt.body.getPosition().y }, { force: false /* no force block: an intermediate part: the rack and the weight are the outputs */, label: 'Bar angle', unit: '°', fn: () => (bar.body.getAngle() - PI / 2) * 180 / PI }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The rack and the weight are worked at once: each figure is for that one taking the whole of the disk’s torque; with both loaded it is shared between them.', 'The bar swings asin(r/e) = ' + (beta * 180 / PI).toFixed(1) + '° either way of upright. It goes one way while the pin passes over the top, the far side from the bar’s centre (' + (180 + 2 * beta * 180 / PI).toFixed(0) + '° of the disk), and comes back quicker while the pin passes underneath (' + (180 - 2 * beta * 180 / PI).toFixed(0) + '°).']
    };
  };
  S[282].note = 'Brown’s figure is small at the top: the bar’s upper end is taken to swing in the curved guide and to work the weight by a cord passing over the pulley at the top right.';
  S[282].params = [
    { key: 'r', label: 'Crank pin radius', min: 4, max: 11, step: 0.5, value: 8, unit: 'mm' },
    { key: 'e', label: 'Disk centre above the bar’s centre', min: 14, max: 30, step: 0.5, value: 22, unit: 'mm' },
    { key: 'z', label: 'Teeth of the full circle of the sector', min: 10, max: 24, step: 1, value: 14, unit: '' }
  ];
  S[282].feasible = p => 2 * (40 + p.e) * p.r / p.e > 64 ? 'The bar’s top would swing so far that the weight came down on the floor: a shorter crank, or the disk further above the bar’s centre.' : p.r >= p.e - 6 ? 'The pin would come too near the bar’s centre: the slot would run into the sector.' : null;
})();
