/* No. 286: toe and lifter for poppet valves: a curved toe on a rock-shaft wipes under a lifter on the valve's lifting rod and raises it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the rock-shaft (cut, at the lower right) with its curved toe reaching to the left; above it the lifter, a
     tapering plate fixed to the upright lifting-rod at the right. The rock-shaft rocks to and fro; while the toe is down the
     lifter rests (the valve on its seat); as the toe comes up it meets the lifter's flat under-face and raises it and the rod,
     the touching point running along the toe's curved back. The lifter's height is exactly the highest point of the toe under
     it (or its seat), so they always touch while lifting and never pass through each other. */
  const memo = new Map();
  function toe(L, bow) { // the toe's outline in its own frame (rock-shaft at the origin), and its upper working edge
    const k = L + ':' + bow; if (memo.has(k)) return memo.get(k);
    const up = [], lo = [], n = 80, rh = 5.2;
    for (let i = 0; i <= n; i++) { const u = i / n, x = -L * u, y = 4.6 - 1.6 * u + bow * Math.sin(PI * u) * (1 - 0.3 * u); up.push([x, y]); }
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = -L + (L - 2) * u, y = 2.6 - 7.4 * Math.pow(u, 1.6) + 1.2 * Math.sin(PI * u); lo.push([x, y]); }
    const hub = []; for (let i = 0; i <= 24; i++) { const a = -PI / 2 + i / 24 * (PI / 2 + Math.asin(4.6 / rh)); hub.push([rh * Math.cos(a), rh * Math.sin(a)]); }
    const r = { up }; r.outline = lo.concat([[0, -rh]]).concat(hub.slice(1)).concat(up); r.rh = rh; memo.set(k, r); return r;
  }
  S[286] = m => {
    const { L, A, seat } = m.params, T = toe(L, 2.6), per = 2.4, Am = A * PI / 180;
    m.baseSpeed = 1 / per;
    const rock = t => Am / 2 * Math.cos(TAU * t);                              // from +A/2 (toe down: anticlockwise) to -A/2 (toe up) and back
    const xR = 8.6, xL0 = -L - 6;                                              // the rod's line; the lifter's far end
    const H = a => { let h = -1e9; const c = Math.cos(a), s = Math.sin(a); for (const q of T.up) { const x = q[0] * c - q[1] * s, y = q[0] * s + q[1] * c; if (x > xL0 && x < xR) h = Math.max(h, y); } return h; };
    const yRest = 4.6 + seat;                                                   // lifter's under-face on its seat
    const yLift = t => Math.max(yRest, H(rock(t)));
    m.drawUnder(R => { R.rect(xR - 3.5, yRest + 16, 7, 3, 'iron', 1); R.hatchRect(xR - 3.5, yRest + 16, 7, 3, 1.2); R.rect(xR - 3.5, -24, 7, 3, 'iron', 1); R.hatchRect(xR - 3.5, -24, 7, 3, 1.2);
      });
    const lifter = m.kin(0, yRest, 0, 2); lifter.label = 'lifter and lifting-rod';
    m.draw(lifter, R => { R.rect(xR - 1.6, -60, 3.2, 82, 'steel', 1.1); R.poly([[xL0, 0], [xR + 3, 0], [xR + 3, 8], [xL0 + 8, 6.2], [xL0, 2.4]], 'iron', 1.1); R.rect(xR - 2.6, 0, 5.6, 9.4, 'iron', 1); });
    m.script(lifter, t => ({ x: 0, y: yLift(t), a: 0 }));
    const shaft = m.kin(0, 0, 0, 3); shaft.label = 'rock-shaft and toe';
    m.draw(shaft, R => { R.poly(T.outline, 'steel', 1.1); const c = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.push([3 * Math.cos(a), 3 * Math.sin(a)]); } R.poly(c, 'iron', 1); R.hatchPoly(c, 1); });
    m.script(shaft, t => ({ x: 0, y: 0, a: rock(t) }));
    m.addPin(shaft, m.ground, 0, 0);
    m.drawOver(R => { const t = m.phase(); R.text(yLift(t) > yRest + 1e-6 ? 'toe lifting the valve' : 'valve on its seat', -L / 2, -16, { size: 10 }); });
    // ---- what must hold
    const gapNow = mm => { const a = shaft.body.getAngle(); return lifter.body.getPosition().y - H(a); };
    m.touch('the toe never passes into the lifter', mm => Math.max(0, -gapNow(mm)), 1e-9);
    m.touch('while the valve is off its seat the lifter rests on the toe (they touch)', mm => lifter.body.getPosition().y > yRest + 1e-9 ? gapNow(mm) : 0, 1e-9);
    m.touch('the lifter only moves up and down along the rod’s line', mm => Math.abs(lifter.body.getPosition().x), 1e-12);
    m.measure('Valve lift', () => window.SceneKit.num(yLift(m.phase()) - yRest, 2) + ' mm');
    m.setView(-L - 10, -26, 22, 30);
    // the lift per radian of the shaft just as the toe takes the lifter (and lets it down): it does not start from nothing
    let vSeat = 0; { let lo = Am / 2, hi = -Am / 2; if (H(lo) > yRest) hi = lo; else for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (H(md) > yRest) hi = md; else lo = md; } vSeat = Math.max(0, (H(hi - 0.01) - H(hi)) / 0.01); }
    m.analysis = {
      input: { label: 'Rock-shaft angle', unit: '°', fn: mm => -(rock(mm.phase()) - Am / 2) * 180 / PI },
      outputs: [{ label: 'Valve lift', unit: 'mm', fn: mm => yLift(mm.phase()) - yRest }],
      keys: ['travel', 'dwell', 'accel'], cycle: 1,
      extra: [{ label: 'Speed at which the valve meets its seat', unit: 'mm/rad', reduce: 'value', fn: () => vSeat }],
      notes: ['The valve stands on its seat until the toe comes up to the lifter, then lifts; the further the touching point runs out along the toe, the faster the lift for the same turn of the shaft. The toe takes the lifter, and sets it down, at a definite speed, not gently.']
    };
  };
  S[286].note = 'Brown gives no curves for the toe; the toe’s back is drawn as a smooth convex curve, and the lift is taken as the highest point of the toe under the lifter’s flat face, so they always touch while lifting.';
  S[286].params = [
    { key: 'L', label: 'Toe length', min: 18, max: 44, step: 0.5, value: 32, unit: 'mm' },
    { key: 'A', label: 'Rock-shaft swing', min: 10, max: 40, step: 1, value: 26, unit: '°' },
    { key: 'seat', label: 'Lifter above the toe at rest (lost motion)', min: 0, max: 4, step: 0.1, value: 1.2, unit: 'mm' }
  ];
})();
