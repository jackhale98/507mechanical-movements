/* No. 369: Huygens's cycloidal cheeks: the pendulum's string wraps on them, so the bob moves in a cycloid and its swings take the same time, wide or narrow. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  /* Brown's figure: the string hangs from the point where two curved cheeks meet; swinging, it lays itself along one cheek or the
     other. Each cheek is half an arch of a cycloid (generating circle radius a, cusp at the point of suspension) and the string is
     4a long: then the bob's path (the involute of the cheeks) is the same cycloid, upside down, with its lowest point 4a below.
     Along that path the restoring force is proportional to the distance s from the bottom, so the bob moves s = s0 sin(2 pi t/T)
     whatever s0: the swings are isochronous. Worked exactly: with the string wrapped on the cheek as far as the cycloid's parameter
     u, the wrapped length is 4a(1 - cos(u/2)), the free part 4a cos(u/2) leaves along the cheek's tangent, and s = 4a sin(u/2). */
  S[369] = m => {
    const { a, amp } = m.params, L = 4 * a, O = [0, 26], th0 = amp * PI / 180, s0 = L * Math.sin(th0), T = TAU * Math.sqrt(L / 9810);   // the period, seconds, for lengths in mm
    const SL = 10;                                                    // the drawing is slowed ten times: phase = SL × time
    m.baseSpeed = 1;
    const sOf = t => s0 * Math.sin(TAU * t / (SL * T));
    const pose = t => { const s = sOf(t), sg = s < 0 ? -1 : 1, u = 2 * Math.asin(Math.min(1, Math.abs(s) / L));
      const C = [O[0] + sg * a * (u - Math.sin(u)), O[1] - a * (1 - Math.cos(u))], B = [O[0] + sg * a * (u + Math.sin(u)), O[1] - a * (3 + Math.cos(u))];
      return { s, sg, u, C, B }; };
    const umax = 2 * th0, uC = Math.min(PI * 0.92, umax + 0.45);
    const cheek = sg => { const p = []; for (let i = 0; i <= 60; i++) { const u = i / 60 * uC; p.push([O[0] + sg * a * (u - Math.sin(u)), O[1] - a * (1 - Math.cos(u))]); } return p; };
    const chR = cheek(1), chL = cheek(-1);
    const path = []; for (let i = -60; i <= 60; i++) { const u = umax * 1.1 * i / 60, sg = u < 0 ? -1 : 1, v = Math.abs(u); path.push([O[0] + sg * a * (v + Math.sin(v)), O[1] - a * (3 + Math.cos(v))]); }
    const circ = K.arcPts(O[0], O[1], L, -PI / 2 - th0 * 1.1, -PI / 2 + th0 * 1.1, 60);
    const bob = m.kin(O[0], O[1] - L, 0, 3); bob.label = 'bob';
    m.draw(bob, R => { R.circle(0, 0, 2.4, 'brass', 1.2); });
    m.script(bob, t => { const q = pose(t); return { x: q.B[0], y: q.B[1], a: 0 }; });
    m.drawUnder(R => {
      const top = O[1] + 6, xe = a * (uC - Math.sin(uC));
      for (const [ch, sg] of [[chR, 1], [chL, -1]]) { const poly = ch.concat([[O[0] + sg * (xe + 4), ch[ch.length - 1][1]], [O[0] + sg * (xe + 4), top], [O[0], top]]); R.poly(poly, 'iron', 1.2); R.hatchPoly(poly, 1.6); }
      R.rect(O[0] - xe - 10, top, 2 * xe + 20, 3, 'wood', 1.1);
      const g = R.g; g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.polyline(path, 'ink', 0.8); g.restore();
      g.save(); g.setLineDash([R.lw(1.5), R.lw(4)]); R.polyline(circ, 'faint', 0.8); g.restore();
    });
    m.drawOver(R => { const q = pose(m.phase());
      const wrap = []; for (let i = 0; i <= 30; i++) { const u = q.u * i / 30; wrap.push([O[0] + q.sg * a * (u - Math.sin(u)), O[1] - a * (1 - Math.cos(u))]); }
      R.polyline(wrap.concat([q.B]), 'ink', 1.1); });
    // ---- what must hold
    const wrapLen = u => 4 * a * (1 - Math.cos(u / 2));
    m.touch('the string keeps its length 4a (wrapped on the cheek + free)', mm => { const q = pose(mm.phase()), b = bob.body.getPosition(); return wrapLen(q.u) + Math.hypot(b.x - q.C[0], b.y - q.C[1]) - L; }, 1e-9);
    m.touch('the free string leaves the cheek along its tangent', mm => { const q = pose(mm.phase()); if (q.u < 1e-6) return 0; const tx = q.sg * (1 - Math.cos(q.u)), ty = -Math.sin(q.u), b = bob.body.getPosition(), fx = b.x - q.C[0], fy = b.y - q.C[1];
      return (tx * fy - ty * fx) / Math.hypot(tx, ty) / Math.hypot(fx, fy); }, 1e-9);
    m.touch('the bob keeps to the cycloid x = a(u + sin u), y = -a(3 + cos u)', mm => { const q = pose(mm.phase()), b = bob.body.getPosition(); return Math.hypot(b.x - q.B[0], b.y - q.B[1]); }, 1e-9);
    m.touch('distance along the path from the bottom = 4a sin(u/2) (so the motion is simple harmonic in it)', mm => { const q = pose(mm.phase()); let d = 0, p = [O[0], O[1] - L];
      for (let i = 1; i <= 200; i++) { const u = q.u * i / 200, c = [O[0] + q.sg * a * (u + Math.sin(u)), O[1] - a * (3 + Math.cos(u))]; d += Math.hypot(c[0] - p[0], c[1] - p[1]); p = c; } return d - Math.abs(q.s); }, 1e-3);
    m.touch('the bob goes as gravity drives it along the path: acceleration = −g s / 4a', mm => { const t = mm.phase() / SL, h = 1e-3 * T, sR = x => sOf(x * SL); return ((sR(t + h) - 2 * sR(t) + sR(t - h)) / (h * h) + 9810 * sR(t) / L) / 9810; }, 1e-3);
    // a circular pendulum of the same length, swung as far: its period grows with the swing (exact, by the arithmetic-geometric mean)
    const agm = (x, y) => { for (let i = 0; i < 30; i++) { const t2 = (x + y) / 2; y = Math.sqrt(x * y); x = t2; } return x; };
    const slow = 1 / agm(1, Math.cos(th0 / 2)) - 1;
    m.measure('A plain pendulum swung as far', () => (100 * slow).toFixed(2) + '% slower; the cycloidal one: no change');
    m.analysis = { cycle: SL * T, input: { label: 'Time', unit: 's', fn: mm => mm.phase() / SL },
      outputs: [{ label: 'Bob', kind: 'path', unit: 'mm', x: () => bob.body.getPosition().x, y: () => bob.body.getPosition().y, origin: [O[0], O[1] - L], originLabel: 'x, y in mm from the lowest point' },
        { label: 'Along the path from the bottom', unit: 'mm', fn: mm => sOf(mm.phase()) }],
      keys: ['travel', 'ratio'], extra: [{ label: 'Period, to and fro', unit: 's', reduce: 'value', fn: () => T }, { label: 'A circular pendulum of the same length, swung as far, is slower by', unit: '%', reduce: 'value', fn: () => 100 * slow }],
      notes: ['The cycloidal pendulum’s period, 2π√(4a/g) = ' + T.toFixed(2) + ' s for a string of ' + L.toFixed(0) + ' mm, does not depend on the swing (the drawing is slowed ten times). In practice the cheeks’ friction and the string’s stiffness spoil the gain, and clocks instead keep the swing small.'] };
    m.setView(-a * PI - 8, O[1] - L - 8, a * PI + 8, O[1] + 12);
  };
  S[369].params = [
    { key: 'a', label: 'Generating circle radius a (string 4a long)', min: 6, max: 14, step: 0.5, value: 10, unit: 'mm' },
    { key: 'amp', label: 'Swing of the string each way', min: 5, max: 80, step: 1, value: 45, unit: '°' }
  ];
})();
