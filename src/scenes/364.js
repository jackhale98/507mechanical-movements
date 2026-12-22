/* No. 364: intermittent rotary motion about an axis at right angles: rollers on the radial studs of a small wheel push oblique ridges across the rim of a larger wheel. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, clamp } = K;
  /* Brown's view: the small driving wheel face on at the left, its radial studs carrying rollers; the large wheel edge on (its shaft
     upright), with oblique ridges across the face of its rim. Each roller, coming down past the rim, bears on a ridge and pushes it
     along, so the large wheel turns a little and stands until the next roller comes. Where they meet the rim's face is seen edge on,
     so a second view is added below: the rim's face at the rollers, opened out flat and seen from the small wheel. In it the rim moves
     to the right and each roller comes straight down.
     The contact is worked out in that flat view: a roller (a circle of radius rr there) going down past a ridge whose face slopes k
     (along the rim per unit of height) pushes it k for each unit it descends, and a further rr while it rounds the ridge's lower corner.
     Coming down on a ridge's upper corner it would have to throw the rim aside in no time, so the ridges are set to stand dl further on,
     where the roller lands on the sloping face itself: the rim then starts at the face's own rate, k. They are spaced exactly as far
     apart as one roller pushes them (p = k h + rr - dl), so each roller finds its ridge where the last one left the wheel, and the
     large wheel goes on one ridge per stud. The roller's slight tilt while it crosses the band (its stud is radial)
     is neglected in the flat view. */
  S[364] = m => {
    const n = Math.round(m.params.n), { k, h } = m.params, q1 = Math.sqrt(1 + k * k), rr = Math.min(1.4, (k * h - 0.9) / (2 * q1 - 1 + 1 / q1)), dl = rr / q1, Rs = 18, Z = 14, p = k * h + rr - dl, Rl = Z * p / TAU, e = 2, bet = TAU / n;
    const O1 = [-30, 8], xl = O1[0] + Rs + 1.5 + Rl + e - 1.4;
    const wD = 0.55;                                              // small wheel, turning clockwise
    const wR = Math.min(3.5, p - 2 * rr * q1 - 0.3);                 // the ridges' width along the rim: leaves the roller room behind the next ridge
    m.baseSpeed = 1;
    const phi = t => wD * t;
    // the push: f(y) for a roller centre at height y (band from -h/2 to h/2), the largest required position of the ridge face
    const f = y => { if (y >= h / 2 + rr) return -k * h / 2; const yy = Math.max(y, -h / 2); let v = yy - k * rr / Math.sqrt(1 + k * k);
      if (v >= -h / 2 && v <= h / 2) return -k * yy + rr * Math.sqrt(1 + k * k);
      v = clamp(v, -h / 2, h / 2); return -k * v + Math.sqrt(Math.max(0, rr * rr - (v - yy) * (v - yy))); };
    const state = t => { const q = (phi(t) - bet / 2) / bet, j = Math.round(q), th = (j - q) * bet, y = Rs * Math.sin(th);
      return { j, th, y, s: j * p + Math.max(0, f(y) + k * h / 2 - dl) }; };
    const sAt = t => state(t).s;
    // ---- the parts
    const sm = m.kin(O1[0], O1[1], 0, 3); sm.label = 'small wheel';
    m.draw(sm, R => { R.circle(0, 0, 10, 'iron', 1.2); R.circle(0, 0, 2.4, 'steel', 1);
      for (let i = 0; i < n; i++) { const g = R.g; g.save(); g.rotate(i * bet); R.rect(9.5, -0.7, Rs - 1.5 - 9.5, 1.4, 'steel', 0.9); R.rect(Rs - 1.5, -rr, 3, 2 * rr, 'brass', 1); g.restore(); } });
    m.script(sm, t => ({ x: O1[0], y: O1[1], a: -phi(t) + bet / 2 }));
    m.addPin(sm, m.ground, O1[0], O1[1]);
    m.drawUnder(R => { R.rect(xl - 1.4, O1[1] - h / 2 - 5, 2.8, h / 2 + 27, 'steel', 1); });
    const ridgeU = (j, v, s) => s + dl - j * p - k * h / 2 + k * v;                  // ridge j's face, along the rim from the contact line
    m.drawUnder(R => {
      const t = m.phase(), s = sAt(t), y0 = O1[1];
      // the large wheel's rim seen edge on; the ridges on its near half
      R.rect(xl - Rl, y0 - h / 2, 2 * Rl, h, 'iron', 1.2);
      const j0 = Math.floor(s / p) - Z, w = wR;
      for (let j = j0; j < j0 + Z + 2; j++) {
        const q = [[-h / 2, 0], [h / 2, 0], [h / 2, w], [-h / 2, w]].map(([v, d]) => { const be = (ridgeU(j, v, s) + d) / Rl; return [be, xl - (Rl + e / 2) * Math.cos(be), y0 + v]; });
        if (q.every(a => a[0] < 0.02) || q.every(a => a[0] > PI - 0.02)) continue;
        const pts = q.map(a => { const be = clamp(a[0], 0, PI); return [xl - (Rl + e / 2) * Math.cos(be), a[2]]; });
        R.poly(pts, 'brass', 0.9);
      }
      R.rect(xl - Rl - e, y0 - h / 2, e, h, null, 0.6);
    });
    // the flat view of the rim at the rollers
    const fv = [O1[0] + 22, -24], hw = 24;
    m.drawOver(R => {
      const t = m.phase(), st = state(t), s = st.s, g = R.g, x0 = fv[0], y0 = fv[1];
      g.save(); g.beginPath(); g.rect(x0 - hw, y0 - h / 2 - 9, 2 * hw, h + 18); g.clip();
      R.rect(x0 - hw, y0 - h / 2, 2 * hw, h, 'iron', 1.1);
      const w = wR, jl = Math.floor((s - hw - 2 * k * h) / p), jh = Math.ceil((s + hw + 2 * k * h) / p);
      for (let j = jl; j <= jh; j++) { const a = ridgeU(j, -h / 2, s), b = ridgeU(j, h / 2, s); R.poly([[x0 + a, y0 - h / 2], [x0 + b, y0 + h / 2], [x0 + b + w, y0 + h / 2], [x0 + a + w, y0 - h / 2]], 'brass', 1); }
      for (const d of [-1, 0, 1]) { const th = st.th + d * bet, y = Rs * Math.sin(th); if (Math.abs(th) < 0.9) R.circle(x0, y0 + y, rr, 'steel', 1.1); }
      g.restore();
      R.rect(x0 - hw, y0 - h / 2 - 9, 2 * hw, h + 18, null, 0.7);
      R.text('the rim’s face at the rollers, opened out', x0, y0 - h / 2 - 12, { size: 9 });
      R.line(x0 + hw - 12, y0 + h / 2 + 5, x0 + hw - 4, y0 + h / 2 + 5, 1.2, 'accent'); R.line(x0 + hw - 4, y0 + h / 2 + 5, x0 + hw - 5.5, y0 + h / 2 + 5.8, 1.2, 'accent'); R.line(x0 + hw - 4, y0 + h / 2 + 5, x0 + hw - 5.5, y0 + h / 2 + 4.2, 1.2, 'accent');
      R.arrowArc(O1[0], O1[1], 12.5, PI * 0.8, PI * 0.45);
    });
    // ---- what must hold
    const dSeg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, u = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - ax - u * dx, py - ay - u * dy); };
    const clear = t => { const st = state(t), s = st.s; let d = 1e9; for (const dd of [-1, 0, 1]) { const y = Rs * Math.sin(st.th + dd * bet); if (Math.abs(st.th + dd * bet) > 0.9) continue;
      for (let j = Math.floor(s / p) - 3; j <= Math.floor(s / p) + 3; j++) d = Math.min(d, dSeg(0, y, ridgeU(j, -h / 2, s), -h / 2, ridgeU(j, h / 2, s), h / 2)); } return d; };
    m.touch('no roller ever cuts into a ridge (flat view: least distance from a roller centre to a ridge face, less the roller radius)', mm => Math.max(0, rr - clear(mm.phase()) - 1e-9), 1e-6);
    m.touch('nor into the back of the next ridge', mm => { const st = state(mm.phase()), s = st.s; let d = 1e9; for (const dd of [-1, 0, 1]) { const th = st.th + dd * bet, y = Rs * Math.sin(th); if (Math.abs(th) > 0.9) continue;
      for (let j = Math.floor(s / p) - 3; j <= Math.floor(s / p) + 3; j++) d = Math.min(d, dSeg(0, y, ridgeU(j, -h / 2, s) + wR, -h / 2, ridgeU(j, h / 2, s) + wR, h / 2)); } return Math.max(0, rr - d); }, 1e-6);
    m.touch('while the large wheel moves, a roller bears on a ridge', mm => { const t = mm.phase(); return sAt(t + 1e-3) - sAt(t) > 1e-7 ? Math.abs(clear(t) - rr) : 0; }, 1e-6);
    m.rel('the large wheel stands while no roller is in the band', mm => phi(mm.phase()), mm => sAt(mm.phase()), 0, 1e-9, mm => { const y = state(mm.phase()).y; return y > h / 2 + rr + 0.05 || y < -h / 2 - rr - 0.05; });
    m.rel('pushing on a ridge’s face, the rim goes k along for each unit the roller descends', mm => state(mm.phase()).y, mm => sAt(mm.phase()), -k, 1e-6,
      mm => { const y = state(mm.phase()).y, v = y - k * rr / Math.sqrt(1 + k * k); return v > -h / 2 + 0.05 && v < h / 2 - 0.05 && y < h / 2 - 0.05; });
    m.touch('one ridge (p) per stud: the large wheel turns n/Z of a turn per turn of the small wheel', () => Math.abs(sAt(TAU / wD) - sAt(0) - n * p), 1e-9);
    m.measure('Large wheel', () => 'one ridge (1/' + Z + ' turn) per stud; ' + n + '/' + Z + ' turn per turn of the small wheel');
    m.analysis = { cycle: TAU / wD, input: { label: 'Small wheel (clockwise)', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Large wheel', unit: '°', fn: mm => sAt(mm.phase()) / Rl * 180 / PI }], keys: ['ratio', 'dwell'],
      notes: ['Each roller moves the large wheel one ridge pitch, ' + p.toFixed(1) + ' mm along its rim, nearly all of it on the ridge’s sloping face and the last little as the roller rounds the lower corner. It lands on the face, clear of the corner, so the wheel starts at the face’s own rate; it is still a sudden start. The large wheel is free between pushes, so its load or a brake must hold it.'] };
    m.setView(O1[0] - Rs - 6, fv[1] - h / 2 - 16, xl + Rl + 4, O1[1] + 24);
  };
  S[364].params = [
    { key: 'n', label: 'Studs on the small wheel', min: 6, max: 10, step: 1, value: 8, unit: '' },
    { key: 'k', label: 'Slope of the ridges (along the rim per unit of height)', min: 0.6, max: 2, step: 0.05, value: 1.2, unit: '' },
    { key: 'h', label: 'Height of the rim’s band', min: 4, max: 9, step: 0.5, value: 7, unit: 'mm' }
  ];
  S[364].feasible = p => 18 * Math.sin(Math.PI / Math.round(p.n)) < p.h / 2 + 1.4 ? 'The studs are too close together: the next roller would reach the band before the last one has left it.' : null;
  S[364].note = 'Brown gives no proportions. Here the ridges are spaced so that each roller takes up its ridge exactly where the last one left off (14 ridges); the contact is shown in an added flat view of the rim’s face.';
})();
