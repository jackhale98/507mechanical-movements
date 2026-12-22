/* No. 456: Cary's rotary pump: sliding pistons in a revolving drum, worked in and out by a fixed heart-shaped cam, sweep the water from port L round to port M. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: within the fixed casing the drum B on the axle A turns (clockwise, by his arrows); two pistons c, c slide through
     its rim, opposite each other; the fixed heart-shaped cam a round the axle works them. At the bottom the drum runs close to the
     casing at E, between the ports L (from the suction pipe F) and M (to the delivery H). As a piston passes E it is drawn back flush
     with the drum, and the other, opposite, is pushed fully out against the casing.
     Worked exactly: the two pistons are one rigid piece (their inner ends ride on opposite sides of the cam), so the sum of their
     reaches is constant; for both ends to bear on the casing all the way round, the casing must be the curve r = c0 + c1 sin(theta)
     (touching the drum at E), and the cam the same curve drawn in by the pistons' length: that curve, small, is the heart. */
  S[456] = m => {
    const { r, sh, pw } = m.params, c1 = (r - 7.2) / 2 * sh / 100, q0 = (r - 1.2) / 2, c0 = r + c1, kc = c0 - q0, rr = 1.6, wc = 3;   // q0: the cam, midway between the axle and the drum’s rim
    const rho = th => c0 + c1 * Math.sin(th), cam = th => q0 + c1 * Math.sin(th);
    const phi = t => PI / 2 - 0.35 - t;                             // the drum (and the first piston) turn clockwise
    const L = [-128 * PI / 180, -104 * PI / 180], M = [-76 * PI / 180, -52 * PI / 180];
    m.baseSpeed = 0.6;
    const curve = (f, n = 180) => { const p = []; for (let i = 0; i < n; i++) { const a = TAU * i / n; p.push([f(a) * Math.cos(a), f(a) * Math.sin(a)]); } return p; };
    const chamber = curve(rho), camPts = curve(cam);
    const drum = m.kin(0, 0, 0, 2); drum.label = 'drum B';
    m.draw(drum, R => { R.circle(0, 0, r, 'brass', 1.2); R.circle(0, 0, r - 2.2, 'paper', 1);
      for (const s of [0, PI]) { const c = Math.cos(s), sn = Math.sin(s); R.poly([[(r - 2.4) * c - sn * (pw / 2 + 0.6), (r - 2.4) * sn + c * (pw / 2 + 0.6)], [(r + 0.1) * c - sn * (pw / 2 + 0.6), (r + 0.1) * sn + c * (pw / 2 + 0.6)], [(r + 0.1) * c + sn * (pw / 2 + 0.6), (r + 0.1) * sn - c * (pw / 2 + 0.6)], [(r - 2.4) * c + sn * (pw / 2 + 0.6), (r - 2.4) * sn - c * (pw / 2 + 0.6)]], 'paper', 0.8); } });
    m.script(drum, t => ({ x: 0, y: 0, a: phi(t) }));
    // the pistons, one rigid piece: along the drum's slot; its place along the slot follows the cam
    const pist = m.kin(0, 0, 0, 3); pist.label = 'pistons c, c';
    const off = th => (cam(th) - cam(th + PI)) / 2;                // how far the piece is pushed out towards the first piston
    const half = q0 + rr;                                            // from the piece's middle to each roller's centre
    m.draw(pist, R => { for (const s of [1, -1]) { R.rect(s > 0 ? half : -half - kc + rr, -pw / 2, kc - rr, pw, 'steel', 1.1); R.circle(s * half, 0, rr, 'iron', 1); R.circle(s * half, 0, 0.5, 'paper', 0.6); }
      // the middle of the piece, behind the cam: a bar with a long opening round the axle
      const g = R.g; g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.rect(-half, -pw / 2, 2 * half, pw, null, 0.8); g.restore(); });
    m.script(pist, t => { const th = phi(t), o = off(th); return { x: o * Math.cos(th), y: o * Math.sin(th), a: th }; });
    m.drawUnder(R => { const g = R.g;
      // water between the drum and the casing, in the ports and pipes
      g.fillStyle = R.colors.water; R.path(chamber); g.fill();
      const port = (a, x0) => { const p0 = [rho(a[0]) * Math.cos(a[0]), rho(a[0]) * Math.sin(a[0])], p1 = [rho(a[1]) * Math.cos(a[1]), rho(a[1]) * Math.sin(a[1])]; return [p0, p1]; };
      const [l0, l1] = port(L), [m0, m1] = port(M), yb = -r - 22;
      R.path([l0, l1, [l1[0], yb], [l0[0], yb]]); g.fillStyle = R.colors.water; g.fill(); R.line(l0[0], l0[1], l0[0], yb, 1.2); R.line(l1[0], l1[1], l1[0], -r - 4, 1.2);
      const xH = c0 + 6; R.path([m0, m1, [xH, m1[1]], [xH, c0 + 4], [xH + 5, c0 + 4], [xH + 5, m0[1]]]); g.fill();
      R.line(m1[0], m1[1], xH, m1[1], 1.2); R.line(xH, m1[1], xH, c0 + 4, 1.2); R.line(m0[0], m0[1], m0[0], m0[1], 1); R.line(xH + 5, m0[1], xH + 5, c0 + 4, 1.2); R.line(m0[0], m0[1], xH + 5, m0[1], 1.2);
      // the casing wall (but the ports), the abutment E between them
      const wallSeg = (a0, a1) => { const n = 60, pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([(rho(a) + wc) * Math.cos(a), (rho(a) + wc) * Math.sin(a)]); }
        for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([rho(a) * Math.cos(a), rho(a) * Math.sin(a)]); } R.poly(pts, 'iron', 1.1); R.hatchPoly(pts, 1.4); };
      wallSeg(M[1], L[0] + TAU); wallSeg(L[1], M[0]);
      R.text('F', l0[0] + 3, yb - 4, { size: 11 }); R.text('L', l0[0] - 3, -r - 4, { size: 11 }); R.text('M', m1[0] + 3, m1[1] - 4, { size: 11 }); R.text('E', 0, -r - 8, { size: 11 }); R.text('H', xH + 9, c0 * 0.3, { size: 11 }); });
    m.drawOver(R => { R.poly(camPts, 'iron', 1.1); R.hatchPoly(camPts, 1.4); R.circle(0, 0, 2.2, 'steel', 1); R.circle(0, 0, 0.7, 'paper', 0.6);
      R.text('a', 0, q0 * 0.4, { size: 11 }); R.text('A', 3.4, -2.6, { size: 9 }); R.text('B', -r * 0.55, r * 0.55, { size: 11 });
      arrow(R, -1 - (rho(-1.95)) * 0 + rho(L[0]) * Math.cos((L[0] + L[1]) / 2), -r - 18, rho(L[0]) * Math.cos((L[0] + L[1]) / 2), -r - 8);
      arrow(R, c0 + 8.5, c0 * 0.1, c0 + 8.5, c0 * 0.6);
      for (const a of [PI * 0.85, PI * 0.5, PI * 0.15]) { const rm = (r + rho(a)) / 2; arrow(R, rm * Math.cos(a + 0.12), rm * Math.sin(a + 0.12), rm * Math.cos(a - 0.12), rm * Math.sin(a - 0.12)); } });
    // ---- what must hold
    const ends = t => { const th = phi(t), o = off(th); return [th, th + PI].map((a, k) => ({ a, end: (k ? -1 : 1) * o + (half - rr) + kc, roll: (k ? -1 : 1) * o + half })); };
    m.touch('both pistons’ outer ends bear on the casing', mm => Math.max(...ends(mm.phase()).map(e => Math.abs(e.end - rho(e.a)))), 1e-9);
    m.touch('both rollers bear on the fixed cam', mm => Math.max(...ends(mm.phase()).map(e => Math.abs(e.roll - rr - cam(e.a)))), 1e-9);
    m.touch('the cam clears the axle and the drum’s rim', () => Math.max(0, 2.4 - (q0 - c1), q0 + c1 + 2 * rr - (r - 2.2 + 1.2)), 1e-9);
    m.touch('a piston is drawn back flush with the drum as it passes E', () => Math.abs(rho(-PI / 2) - r), 1e-9);
    m.touch('always a piston across the chamber between L and M the long way round', mm => ends(mm.phase()).some(e => { const u = K.mod(e.a - M[1], TAU); return u > 0 && u < K.mod(L[0] - M[1], TAU) && e.end - r > 0.5; }) ? 0 : 1, 1e-9);
    m.rel('the drum turns clockwise, steadily', mm => mm.phase(), drum, -1, 1e-6);
    // the water between the two pistons (less their own thickness) as the hinder one passes the edge of the inlet; twice that each turn
    const shut = a => { let s = 0; for (let i = 0; i < 360; i++) { const x = a + PI * (i + 0.5) / 360; s += (rho(x) ** 2 - r * r) / 2 * PI / 360; } return s - pw * c1; }, disp = 2 * shut(L[0] - PI);
    m.touch('the pistons shut off as much water at the inlet as they let go at the outlet', () => shut(L[0] - PI) - shut(M[1]), 1e-6);
    m.measure('Water carried round each turn (section)', () => disp.toFixed(0) + ' mm²');
    m.setView(-c0 - 8, -r - 30, c0 + 18, c0 + 10);
    m.analysis = {
      force: false, // no force block: the sliding pistons are pushed in and out by the fixed cam; the pumping load is on the drum, carrying them round against the water, not on their sliding
      input: { label: 'Drum angle (clockwise)', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Piston’s reach beyond the drum', unit: 'mm', fn: mm => ends(mm.phase())[0].end - r }],
      keys: ['travel'],
      extra: [{ label: 'Water carried round each turn (section)', unit: 'mm²', reduce: 'value', fn: () => disp }],
      notes: ['Each half-turn the two pistons shut off the water between them as the hinder one passes the edge of the inlet, and carry it round to the outlet.', 'The two pistons are one piece, so the casing is not round but the curve r = c0 + c1·sinθ, which the drum touches at E; the cam is the same curve drawn in by the pistons’ length.']
    };
  };
  S[456].params = [
    { key: 'r', label: 'Drum radius', min: 14, max: 22, step: 0.5, value: 18, unit: 'mm' },
    { key: 'sh', label: 'Pistons’ stroke, share of the most that fits', min: 30, max: 100, step: 2, value: 92, unit: '%' },
    { key: 'pw', label: 'Pistons’ thickness', min: 2.5, max: 6, step: 0.5, value: 4, unit: 'mm' }
  ];
  S[456].note = 'Brown does not give the casing’s shape. With the two pistons made one piece, the casing has to be the curve r = c0 + c1·sinθ (nearly a circle set off-centre) for both to bear on it; that is drawn, and the "heart" cam is the same curve, smaller.';
})();
