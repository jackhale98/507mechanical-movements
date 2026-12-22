/* No. 143: a worm sliding on a keyed shaft turns a worm-wheel on a traversing frame; a rod from the fixed frame to the wheel's wrist drives the frame to and fro. Parametric (Tune panel): teeth on the wheel, wrist radius, rod length. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };

  /* Brown's figure, a side view: the fixed frame (two uprights, the worm-shaft along the top with its pulley at the left, and a bar
     below it); the small traversing frame slides on the bar and carries the worm (keyed to slide along the shaft) and the worm-wheel
     under it. A connecting-rod joins a wrist on the wheel to the right-hand upright. The worm turns the wheel one tooth per turn of the
     shaft; the rod, being fixed at one end, makes the wheel (and the traversing frame with it) move along by twice the wrist's radius
     and back once per turn of the wheel. Parameters: wheel teeth zg, wheel pitch radius rg, wrist radius c, rod length L. */
  const wormTraverse = (o = {}) => m => {
    const P0 = m.params, zg = P0.zg ?? o.zg ?? 16, rg = o.rg ?? 9, rwm = o.rw ?? 3.5, c = P0.c ?? o.c ?? 6, L = P0.L ?? o.L ?? 40, pax = TAU * rg / zg; // axial pitch of the (single) worm
    const ys = 16, yw = ys - rwm - rg, F = [40, yw - 1]; // worm-shaft level, wheel centre level, fixed end of the rod
    const th = t => -t, psi = t => t * zg; // wheel (clockwise), worm shaft
    const X = t => { const a = th(t), dy = yw + c * Math.sin(a) - F[1]; return F[0] - c * Math.cos(a) - Math.sqrt(L * L - dy * dy); };
    m.baseSpeed = 0.5;
    const wheel = m.gear({ x: 0, y: yw, z: zg, m: 2 * rg / zg, fill: 'brass', kin: true, layer: 2, web: 'solid' }); wheel.label = 'worm-wheel';
    m.draw(wheel, R => R.circle(c, 0, 1.8, 'steel', 1));
    m.script(wheel, t => ({ x: X(t), y: yw, a: th(t) }));
    const car = m.kin(0, 0, 0, 1); car.label = 'traversing frame';
    m.draw(car, R => { R.poly([[-14, ys + 4], [-11, ys + 4], [-11, yw + 2], [11, yw + 2], [11, ys + 4], [14, ys + 4], [14, yw - 3], [-14, yw - 3]], 'iron', 1.1); R.rect(-15, 4.5, 30, 3.2, 'iron', 1); });
    m.script(car, t => ({ x: X(t), y: 0, a: 0 }));
    const rod = m.kin(0, 0, 0, 4); rod.label = 'connecting-rod';
    m.draw(rod, R => R.link(L, 2.4, 'steel', [0, L], null, []));
    const pinW = t => { const a = th(t); return [X(t) + c * Math.cos(a), yw + c * Math.sin(a)]; };
    m.script(rod, t => { const q = pinW(t); return { x: q[0], y: q[1], a: Math.atan2(F[1] - q[1], F[0] - q[0]) }; });
    m.drawUnder(R => { for (const x of [-46, 42]) R.rect(x, -14, 5, ys + 10, 'wood', 1.1); R.ground(-60, -14, 56, -14); R.rect(-46, 4.5 + 3.2, 93, 2.2, 'iron', 1); R.rect(-46, 2.3, 93, 2.2, 'iron', 1); R.rect(42, F[1] - 2.5, 5, 5, 'iron', 1); });
    // thread phase: a wheel tooth at the top sits midway between two threads where they cross the worm's underside
    const dlt = mod(rg * PI / 2 - (-16 / 2 - pax / 4 + pax / 2), pax);
    m.drawOver(R => { const t = m.phase(), x = X(t), a = psi(t), g = R.g;
      R.rect(-54, ys - 1.2, 105, 2.4, 'steel', 1); // the worm-shaft
      K.drumSide(R, -52, ys, 4, 22, -a, { r: 11, fill: 'iron', shaft: false }); // the pulley, edge-on
      // the worm: threads seen from the side, slanting, travelling along the shaft p_ax per turn
      const w = 16, sh = [[x - w / 2, ys - rwm - 1.2], [x + w / 2, ys - rwm - 1.2], [x + w / 2, ys + rwm + 1.2], [x - w / 2, ys + rwm + 1.2]];
      R.poly(sh, 'steel', 1.1); g.save(); R.path(sh); g.clip();
      for (let k = -4; k < 8; k++) { const x0 = x - w / 2 + mod(a / TAU * pax + dlt, pax) + (k - 2) * pax; R.line(x0 - pax * 0.25, ys - rwm - 1.2, x0 + pax * 0.25, ys + rwm + 1.2, 1); }
      g.restore(); R.rect(x - w / 2 - 2, ys - 2.4, 2, 4.8, 'steel', 1); R.rect(x + w / 2, ys - 2.4, 2, 4.8, 'steel', 1);
      const q = pinW(t); R.circle(q[0], q[1], R.lw(3), 'paper', 1); R.pinAt(F[0], F[1]);
    });
    m.rel('the wheel turns one tooth per turn of the worm (clockwise as drawn)', mm => psi(mm.phase()), wheel, -1 / zg, 0.01);
    m.touch('the rod keeps its length from the fixed frame to the wrist', mm => { const q = wp(wheel, c, 0); return Math.hypot(q[0] - F[0], q[1] - F[1]) - L; }, 0.01);
    m.touch('the wheel stays under the worm (it rides on the traversing frame)', mm => wheel.body.getPosition().x - car.body.getPosition().x, 0.001);
    m.measure('Traverse', () => (2 * c).toFixed(1) + ' mm each way per turn of the wheel (' + zg + ' turns of the worm)');
    m.setView(-57, -16, 52, ys + 12);
    m.analysis = {
      input: { label: 'Worm-shaft', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Traversing frame', unit: 'mm', fn: () => car.body.getPosition().x }, { label: 'Worm-wheel', unit: '°', fn: () => wheel.body.getAngle() * 180 / PI, force: false /* no force block: the wheel carries the worm’s drive to the rod; the load is on the traversing frame */ }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Turns of the worm per double traverse', unit: '', reduce: 'value', fn: () => zg, digits: 0 }]
    };
    { // the worm: single thread, axial pitch 2π rg ÷ zg on pitch radius rwm, μ ≈ 0.1: efficiency tan λ ÷ tan(λ + φ)
      const lam = Math.atan(pax / (TAU * rwm)), phi = Math.atan(0.1), ef = Math.tan(lam) / Math.tan(lam + phi);
      m.analysis.eff = ef;
      m.analysis.notes = [`Efficiency allowed for: ${Math.round(100 * ef)}%, the worm’s from its lead angle (${(lam * 180 / PI).toFixed(1)}°) with a friction coefficient of about 0.1 on the thread, tan λ ÷ tan(λ + φ); the frame’s slide and the rod’s pins are not counted.`];
      if (lam <= phi) m.analysis.warns = ['Self-locking: the worm’s lead angle is below the angle of friction, so a push on the frame cannot turn the worm back.']; }
  };
  S[143] = wormTraverse();
  S[143].params = [
    { key: 'zg', label: 'Teeth on the worm-wheel', min: 8, max: 40, step: 1, value: 16, unit: '' },
    { key: 'c', label: 'Wrist radius on the wheel', min: 2, max: 7, step: 0.25, value: 6, unit: 'mm' },
    { key: 'L', label: 'Connecting-rod', min: 24, max: 60, step: 0.5, value: 40, unit: 'mm' }
  ];
  S[143].feasible = p => { const xc = 40 - p.L; return xc - p.c - 15 < -46 || xc + p.c + 15 > 40 ? 'The traversing frame would run off its bar or into the fixed end: change the rod’s length or the wrist radius.' : null; };
})();
