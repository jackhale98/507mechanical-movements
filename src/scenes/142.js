/* No. 142: silk-machine traverse of varying length: a crank on a spur-gear carried round a fixed pinion by a disk. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  const meshA = (ang, th1, z1, z2) => ang + PI - (PI - z1 * (ang - th1)) / z2;

  /* Brown's figure: the large disk turns on a fixed central stud; the pinion fast on the stud does not turn. The spur-gear, on a pin in
     the disk, gears with the pinion, so as the disk carries it round it also turns on its own centre, zp/zs of a turn (relative to the
     disk) for each turn of the disk. The small crank bolted on the spur-gear carries the joint of the connecting-rod, which hangs down
     to the traversing guide-bar. The crank-pin's distance from the disk's centre, and so the length of the traverse, shrinks and
     grows over zs/zp turns of the disk. Parameters: pinion teeth zp, spur teeth zs, module mm, crank radius c, rod length L. */
  const silkTraverse = (o = {}) => m => {
    const mm = o.mm ?? 1.5, zp = o.zp ?? 8, zs = o.zs ?? 24, rp = mm * zp / 2, rs = mm * zs / 2, a = rp + rs, c = o.c ?? 12, L = o.L ?? 60, Rd = o.Rd ?? 46;
    const s0 = -PI / 2, k0 = -PI / 2; // the spur-gear starts below the stud, its crank pointing down
    const Phi = t => t, ang = t => Phi(t) + s0, Sc = t => [a * Math.cos(ang(t)), a * Math.sin(ang(t))];
    const ths = t => meshA(ang(t), 0, zp, zs); // the pinion is fixed at angle 0
    const th0 = ths(0), pinOf = t => { const q = Sc(t), b = ths(t) - th0 + k0; return [q[0] + c * Math.cos(b), q[1] + c * Math.sin(b)]; };
    const yBar = t => { const q = pinOf(t); return q[1] - Math.sqrt(L * L - q[0] * q[0]); };
    m.baseSpeed = 0.9;
    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'iron', 1.3); const g = R.g; g.save(); g.setLineDash([R.lw(1.5), R.lw(2.5)]); R.circle(0, 0, Rd - 4, null, 0.7); g.restore(); R.circle(a * Math.cos(s0), a * Math.sin(s0), 3, 'iron', 1); });
    m.script(disk, t => ({ x: 0, y: 0, a: Phi(t) }));
    const pn = m.gear({ x: 0, y: 0, z: zp, m: mm, fill: 'steel', kin: true, layer: 3 }); pn.label = 'fixed pinion';
    m.script(pn, () => ({ x: 0, y: 0, a: 0 }));
    m.draw(pn, R => { R.circle(0, 0, rp - 1.25 * mm - 0.4, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(rp - 1.25 * mm - 0.4, 24), 1); });
    const sp = m.gear({ x: 0, y: 0, z: zs, m: mm, fill: 'brass', kin: true, layer: 2, web: 'solid' }); sp.label = 'spur-gear';
    m.draw(sp, R => { const g = R.g; g.save(); g.rotate(-th0 + k0); R.rect(-3, -3.5, c + 6.5, 7, 'steel', 1.1); R.circle(-1, 0, 1, 'paper', 0.8); R.circle(c, 0, 2.6, 'steel', 1); g.restore(); });
    m.script(sp, t => { const q = Sc(t); return { x: q[0], y: q[1], a: ths(t) }; });
    const rod = m.kin(0, 0, 0, 4); rod.label = 'connecting-rod';
    m.draw(rod, R => R.link(L, 3, 'steel', [0, L], null, []));
    m.script(rod, t => { const q = pinOf(t), y = yBar(t); return { x: q[0], y: q[1], a: Math.atan2(y - q[1], -q[0]) }; });
    const bar = m.kin(0, 0, 0, 3); bar.label = 'guide-bar';
    m.draw(bar, R => { R.rect(-2.2, -80, 4.4, 80, 'wood', 1.1); for (const y of [-12, -24, -36, -48, -60]) R.circle(0, y, 1.1, 'paper', 0.8); });
    m.script(bar, t => ({ x: 0, y: yBar(t), a: 0 }));
    m.addPin(disk, m.ground, 0, 0);
    const yGuide = -a - c - L - 4;
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(s * 2.8, yGuide - 4, s * 2.8, yGuide + 4, s); });
    const span = {}; const stroke = k => { if (!(k in span)) { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 120; i++) { const y = yBar((k + i / 120) * TAU); lo = Math.min(lo, y); hi = Math.max(hi, y); } span[k] = hi - lo; } return span[k]; };
    m.drawOver(R => { const q = pinOf(m.phase()); R.circle(q[0], q[1], R.lw(3.2), 'paper', 1); R.text('traverse this turn: ' + stroke(Math.floor(m.phase() / TAU)).toFixed(1), 24, yGuide + 6, { size: 10.5, align: 'left' }); });
    m.rel('the spur-gear turns 1 + zp/zs times as fast as the disk (fixed pinion)', disk, sp, 1 + zp / zs, 0.01);
    m.touch('spur-gear stays in mesh with the fixed pinion', mm2 => { const p = sp.body.getPosition(); return Math.hypot(p.x, p.y) - a; }, 0.01);
    m.touch('rod keeps its length', mm2 => { const q = wp(sp, c * Math.cos(-th0 + k0), c * Math.sin(-th0 + k0)), b = bar.body.getPosition(); return Math.hypot(q[0] - b.x, q[1] - b.y) - L; }, 0.01);
    m.measure('Traverse varies over', () => (zs / zp) + ' turns of the disk');
    m.setView(-62, yGuide - 10, 62, Rd + 6);
  };
  S[142] = silkTraverse();
})();
