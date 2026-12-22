/* No. 166: a crank-pin works in a long slot in the end of a connecting-rod, so the rod (and the brick-press mould it draws) rests at the end of each stroke. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;

  /* Brown's view: the disk face on, the crank-pin's path dashed, the rod's slotted eye over the pin and the rod running off to the right.
     Here the rod's far end is pinned to the mould, which slides on a level guide (the brick press). The disk turns clockwise. While the pin
     crosses the length of the slot the rod is not moved: the mould rests at each end of its stroke, so the clay can be put in and the brick
     taken out. Then the pin comes to an end of the slot and pushes (or pulls) the rod. Exact: the rod always points at the pin and the mould
     stays where it was left unless the pin bears on an end of the slot (found once by following the pin round). Stroke = 2r − slack, about. */
  const slotDwell = (o = {}) => m => {
    const Rd = o.Rd ?? 50, r = o.r ?? 27, rp = o.rp ?? 4, slot = o.slot ?? 13, L = o.L ?? 104, yM = o.yM ?? 4;
    m.baseSpeed = o.speed ?? 0.8;
    const pin = ph => [r * Math.cos(-ph), r * Math.sin(-ph)];
    // far end on the line y = yM; distance pin-to-far-end D must stay within [L - slot, L]
    const N = 2000, tab = new Float64Array(N + 1), st = new Int8Array(N + 1); let X = r + L - slot;
    for (let rep = 0; rep < 2; rep++) for (let i = 0; i <= N; i++) { const ph = i / N * TAU, p = pin(ph), dy = yM - p[1], near = p[0] + Math.sqrt((L - slot) ** 2 - dy * dy), far = p[0] + Math.sqrt(L * L - dy * dy);
      let s = 0; if (X < near) { X = near; s = 1; } else if (X > far) { X = far; s = -1; } if (rep === 1) { tab[i] = X; st[i] = s; } }
    const Xm = ph => { const f = mod(ph, TAU) / TAU * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tab[i] * (1 - u) + tab[i + 1] * u; };
    const state = ph => st[Math.round(mod(ph, TAU) / TAU * N)];
    let x0 = Infinity, x1 = -Infinity; for (let i = 0; i <= N; i++) { x0 = Math.min(x0, tab[i]); x1 = Math.max(x1, tab[i]); }

    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'paper', 1.3); R.circle(0, 0, Rd - 2.2, null, 0.8); R.circle(0, 0, 9, 'paper', 1.1); R.circle(0, 0, 4.5, 'steel', 1); R.circle(r, 0, rp, 'steel', 1.1); });
    m.script(disk, ph => ({ x: 0, y: 0, a: -ph }));
    m.drawUnder(R => { R.guide(x0 - 14, yM - 9, x1 + 22, yM - 9, 1); R.guide(x0 - 14, yM + 9, x1 + 22, yM + 9, -1); });
    m.drawOver(R => { const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.strokeStyle = R.colors.ink; g.lineWidth = R.lw(0.8); g.stroke(); g.restore(); }); // the pin's path
    const mould = m.kin(0, yM, 0, 2); mould.label = 'mould';
    m.draw(mould, R => { R.rect(0, -8, 22, 16, 'wood', 1.2); R.rect(4, -5, 14, 10, 'paper', 1); R.text('mould', 11, 0, { size: 8 }); });
    m.script(mould, ph => ({ x: Xm(ph) + 4, y: yM, a: 0 }));
    const rod = m.kin(0, 0, 0, 3); rod.label = 'connecting-rod';
    m.draw(rod, R => { const g = R.g; // from the far end (origin) towards the pin: the rod, widening into the slotted eye
      g.beginPath(); g.moveTo(0, 2); g.lineTo(L - slot - 9, 2.2); g.quadraticCurveTo(L - slot - 5, 2.4, L - slot - 3, rp + 3); g.lineTo(L, rp + 3); g.arc(L, 0, rp + 3, PI / 2, -PI / 2, true); g.lineTo(L - slot - 3, -rp - 3); g.quadraticCurveTo(L - slot - 5, -2.4, L - slot - 9, -2.2); g.lineTo(0, -2); g.arc(0, 0, 2, -PI / 2, PI / 2, true); g.closePath(); R.fillStroke('iron', 1.2);
      g.beginPath(); g.moveTo(L - slot, rp + 0.3); g.lineTo(L, rp + 0.3); g.arc(L, 0, rp + 0.3, PI / 2, -PI / 2, true); g.lineTo(L - slot, -rp - 0.3); g.arc(L - slot, 0, rp + 0.3, -PI / 2, PI / 2, true); g.closePath(); R.fillStroke('paper', 1);
      R.circle(0, 0, 1, 'paper', 0.8); });
    m.script(rod, ph => { const p = pin(ph), x = Xm(ph); return { x, y: yM, a: Math.atan2(p[1] - yM, p[0] - x) }; });
    m.drawOver(R => { const ph = m.phase(), s = state(ph), p = pin(ph); R.circle(p[0], p[1], rp, 'steel', 1.1); R.circle(p[0], p[1], 1.2, 'paper', 1);
      const x = Xm(ph); R.text(s === 0 ? (x > (x0 + x1) / 2 ? 'mould resting out: the brick is taken out' : 'mould resting in: the clay goes in') : s > 0 ? 'the pin pushes the rod out' : 'the pin draws the rod in', (x1 + 30 - Rd) / 2, -Rd - 6, { size: 10.5 }); });
    // checks
    m.touch('the pin stays inside the slot, on the rod’s line', mm => { const ph = mm.phase(), p = pin(ph), q = rod.body.getPosition(), a = rod.body.getAngle(), dx = p[0] - q.x, dy = p[1] - q.y, along = dx * Math.cos(a) + dy * Math.sin(a), off = -dx * Math.sin(a) + dy * Math.cos(a);
      return Math.max(Math.abs(off), L - slot - along, along - L, 0) - 0; }, 1e-3);
    m.rel('while the pin crosses the slot the mould rests', mm => mm.phase(), () => mould.body.getPosition().x, 0, 0.01, mm => state(mm.phase()) === 0 && state(mm.phase() - 0.03) === 0 && state(mm.phase() + 0.03) === 0);
    m.touch('the mould moves only when the pin bears on an end of the slot', mm => { const ph = mm.phase(), p = pin(ph), x = Xm(ph), D = Math.hypot(p[0] - x, p[1] - yM); const st = state(ph); return st === 0 || state(ph - 0.02) !== st || state(ph + 0.02) !== st ? 0 : Math.min(Math.abs(D - L), Math.abs(D - L + slot)); }, 0.02);
    m.measure('Mould stroke', () => (x1 - x0).toFixed(1) + ' mm (2r = ' + 2 * r + ', less the slot)');
    m.analysis = { input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Mould', unit: 'mm', fn: mm => Xm(mm.phase()) }], keys: ['travel', 'dwell', 'accel'] };
    m.setView(-Rd - 3, -Rd - 12, x1 + 30, Rd + 3);
  };
  S[166] = m => slotDwell(m.params)(m);
  S[166].params = [
    { key: 'r', label: 'Crank-pin radius', min: 15, max: 35, step: 1, value: 27, unit: 'mm' },
    { key: 'slot', label: 'Free length of the slot', min: 0, max: 24, step: 1, value: 13, unit: 'mm' },
    { key: 'L', label: 'Rod, mould to far end of the slot', min: 80, max: 130, step: 2, value: 104, unit: 'mm' }
  ];
  S[166].feasible = p => p.slot >= 2 * p.r - 4 ? 'The slot is as long as the crank’s throw: the mould would never move.' : null;
})();
