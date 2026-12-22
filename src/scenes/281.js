/* No. 281: grooved disk and lever: a pin on the lever runs in a closed groove cut in the face of the disk, so each turn of the disk rocks the lever once. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: a disk on a shaft in an A-frame; a long lever pivoted at the top of a post on the right and lying across the
     disk's face, with a pin running in a kidney-shaped groove cut in that face. The groove is generated here from the motion it
     is to give: lever angle psi(theta) = psi0 + A (sin theta + k sin 2theta) for disk angle theta; the groove is the path of the pin
     seen from the turning disk, so the pin is always exactly on it. k skews the motion (and gives the groove its kidney form). */
  const memo = new Map(), memoP = new Map(), Rd = 21, P = [17, 27], wg = 2.6, rIn = 4.15 + wg / 2, rOut = Rd - 1.55 - wg / 2;   // the ring the middle of the groove must keep to
  const wave = (th, k) => Math.sin(th) + k * Math.sin(2 * th);
  function place({ A, k, l }) {
    const key = [A, k, l].join(); if (memoP.has(key)) return memoP.get(key);
    let sHi = 0; for (let i = 0; i < 360; i++) sHi = Math.max(sHi, wave(TAU * i / 360, k));   // (the swing is the same both ways)
    const d0 = Math.hypot(P[0], P[1]), aPO = Math.atan2(-P[1], -P[0]), am = A * PI / 180 * sHi, rAt = a => Math.sqrt(l * l + d0 * d0 - 2 * l * d0 * Math.cos(a));
    let best = null; for (let r = 6; r <= 17; r += 0.05) { const c = (l * l + d0 * d0 - r * r) / (2 * l * d0); if (Math.abs(c) >= 1) continue;
      const a = Math.acos(c); if (a - am <= 0) continue; const w = Math.max(0, rIn - rAt(a - am), rAt(a + am) - rOut), e = w > 0 ? 100 + w : Math.abs(r - 10); if (!best || e < best.e) best = { e, psi0: aPO + a, ok: w === 0 }; }
    best = best || { psi0: aPO + 0.3, ok: false }; memoP.set(key, best); if (memoP.size > 60) memoP.delete(memoP.keys().next().value); return best;
  }
  S[281] = m => {
    const { A, k, l } = m.params, rp = 1.05;
    
    // lever's mean angle: the pin's mean place below-right of the centre, at about 0.45 of the disk's radius, or as much further in or out
    // as keeps the groove on the disk's face and clear of the hub
    const psi0 = place(m.params).psi0;
    const psi = th => psi0 + A * PI / 180 * wave(th, k);
    const pinW = th => { const a = psi(th); return [P[0] + l * Math.cos(a), P[1] + l * Math.sin(a)]; };
    const key = [A, k, l].join();
    let groove = memo.get(key);
    if (!groove) { groove = []; for (let i = 0; i < 720; i++) { const th = TAU * i / 720, q = pinW(th), c = Math.cos(-th), s = Math.sin(-th); groove.push([q[0] * c - q[1] * s, q[0] * s + q[1] * c]); } memo.set(key, groove); if (memo.size > 30) memo.delete(memo.keys().next().value); }
    const off = (pts, d) => pts.map((q, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty); return [q[0] + d * ty / L, q[1] - d * tx / L]; });
    const gO = off(groove, wg / 2), gI = off(groove, -wg / 2);
    // the stand: an A-frame and the lever's post
    m.drawUnder(R => {
      R.ground(-34, -34, 40, -34);
      R.poly([[-22, -34], [-17, -34], [1.5, 0], [-1.5, 0]], 'wood', 1); R.poly([[22, -34], [17, -34], [-1.5, 0], [1.5, 0]], 'wood', 1);
      R.rect(-30, -34, 60, 3.5, 'wood', 1);
      R.poly([[P[0] + 1, P[1]], [P[0] + 3.5, P[1] - 1], [P[0] + 9, -34], [P[0] + 5.5, -34]], 'wood', 1);
    });
    const disk = m.body(0, 0, 0, 'dynamic', { z: 1 }); disk.label = 'grooved disk';
    m.hitCircle(disk, Rd);
    m.draw(disk, R => { const g = R.g; R.circle(0, 0, Rd, 'iron', 1.2); R.circle(0, 0, Rd - 1.5, null, 0.6);
      g.beginPath(); g.moveTo(gO[0][0], gO[0][1]); for (const q of gO) g.lineTo(q[0], q[1]); g.closePath(); g.moveTo(gI[0][0], gI[0][1]); for (const q of gI) g.lineTo(q[0], q[1]); g.closePath(); R.fillStroke('paper', 1);
      R.circle(0, 0, 3.6, 'steel', 1); R.circle(0, 0, 1.4, 'paper', 1); });
    m.pivot(disk, 0, 0, m.ground, { noMount: true });
    const lever = m.kin(P[0], P[1], 0, 3); lever.label = 'lever';
    const tail = Math.min(l + 26, 56);                                  // (its end clear of the stand's foot)
    m.draw(lever, R => { R.link(tail, 3, 'steel', [0, l], null, []); R.circle(l, 0, rp, 'brass', 0.9); });
    m.script(lever, th => ({ x: P[0], y: P[1], a: psi(th) }));
    m.addPin(lever, m.ground, P[0], P[1]);
    m.drive(disk, 0.9);
    m.drawOver(R => R.arrowArc(0, 0, Rd + 3, 0.5, 1.2));
    // ---- what must hold
    const pinDisk = () => { const th = disk.body.getAngle(), a = lever.body.getAngle(), q = [P[0] + l * Math.cos(a), P[1] + l * Math.sin(a)], c = Math.cos(-th), s = Math.sin(-th); return [q[0] * c - q[1] * s, q[0] * s + q[1] * c]; };
    m.touch('the lever’s pin runs on the middle of the groove', () => { const q = pinDisk(); let d = 1e9; for (let i = 0; i < groove.length; i++) { const a = groove[i], b = groove[(i + 1) % groove.length], bx = b[0] - a[0], by = b[1] - a[1], u = Math.max(0, Math.min(1, ((q[0] - a[0]) * bx + (q[1] - a[1]) * by) / (bx * bx + by * by))); d = Math.min(d, Math.hypot(q[0] - a[0] - u * bx, q[1] - a[1] - u * by)); } return d; }, 0.01);
    m.touch('the groove stays on the disk’s face, clear of the hub', () => { let w = 0; for (const q of groove) { const r = Math.hypot(q[0], q[1]); w = Math.max(w, r + wg / 2 - (Rd - 1.5), 3.6 + 0.5 - (r - wg / 2)); } return Math.max(0, w); }, 0.01);
    m.measure('Lever swing', () => ((Math.max(...[...Array(73)].map((_, i) => psi(i * TAU / 72))) - Math.min(...[...Array(73)].map((_, i) => psi(i * TAU / 72)))) * 180 / PI).toFixed(1) + '° per turn');
    m.setView(-36, -38, 44, 40);
    m.analysis = {
      input: { label: 'Disk angle', unit: '°', fn: () => m.angleOf(disk) * 180 / PI },
      outputs: [{ label: 'Lever angle', unit: '°', fn: () => (lever.body.getAngle() - psi0) * 180 / PI }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The groove is the pin’s path seen from the disk, so any motion that repeats once a turn can be cut into it; k makes the lever go one way faster than it comes back.']
    };
  };
  S[281].params = [
    { key: 'A', label: 'Swing of the lever (each way, about)', min: 3, max: 14, step: 0.5, value: 9, unit: '°' },
    { key: 'k', label: 'Skew of the motion', min: 0, max: 0.5, step: 0.05, value: 0.3, unit: '' },
    { key: 'l', label: 'Pivot to pin', min: 22, max: 36, step: 0.5, value: 28, unit: 'mm' }
  ];
  S[281].feasible = p => place(p).ok ? null : 'With so wide a swing the groove would run into the hub or off the edge of the disk.';
  S[281].note = 'Brown does not give the groove’s form beyond his drawing; here it is generated from a chosen motion of the lever (a skewed harmonic swing), which gives a groove of the same kidney shape.';
})();
