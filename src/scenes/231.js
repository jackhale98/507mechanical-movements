/* No. 231: drag link: two cranks on offset shafts joined by a link (a four-bar whose frame is the shortest bar). Parametric (Tune panel). */
(function () {
  'use strict';
  const { S, fourBar, wrap } = window.SceneKit;
  const deg = 180 / Math.PI;
  // which kind of four-bar these lengths make, driving from crank r1 (Grashof: shortest + longest <= the other two)
  function kind(p) {
    const L = [p.g, p.r1, p.l, p.r2], s = Math.min(...L), lg = Math.max(...L), pq = L.reduce((a, b) => a + b, 0) - s - lg;
    if (s + lg > pq + 1e-9) return 'locks';
    if (s + lg > pq - 0.5) return 'change';
    if (p.g <= Math.min(p.r1, p.l, p.r2)) return 'drag';
    if (p.r1 <= Math.min(p.l, p.r2)) return 'rocker';
    return p.r2 <= p.l ? 'drivenShort' : 'linkShort';
  }
  S[231] = m => { // drag link: two full-turning cranks on offset shafts joined by a link; the output speed varies
    // The driving crank is the driven body; the link and the driven crank are placed exactly where the four-bar closes (kinematic).
    const { g, r1, r2, l: Ll } = m.params, A = [-g / 2, 0], B = [g / 2, 0], mode = kind(m.params);
    const at = phi => fourBar(A, B, r1, Ll, r2, phi, 1); // { B: crank pin, C: driven pin, psi: driven crank angle }
    const f0 = at(0);
    const c2 = m.kin(B[0], B[1], f0.psi, 1); m.draw(c2, R => R.arm(r2, 4, 'steel'));
    m.script(c2, phi => ({ x: B[0], y: B[1], a: at(phi).psi }));
    m.addPin(c2, m.ground, B[0], B[1]); m.mount(B[0], B[1], 'down');
    const c1 = m.crank({ x: A[0], y: A[1], r: r1, w: 4, fill: 'iron', mount: 'down' });
    const link = m.kin(f0.B[0], f0.B[1], Math.atan2(f0.C[1] - f0.B[1], f0.C[0] - f0.B[0]), 3); m.draw(link, R => R.link(Ll, 3, 'brass', [0, Ll], null, []));
    m.script(link, phi => { const f = at(phi); return { x: f.B[0], y: f.B[1], a: Math.atan2(f.C[1] - f.B[1], f.C[0] - f.B[0]) }; });
    m.addPin(link, c1, f0.B[0], f0.B[1]); m.addPin(link, c2, f0.C[0], f0.C[1]);
    c2.z = 1; c1.z = 2; link.z = 3;
    m.drive(c1, 1.1);
    c1.label = 'driving crank'; c2.label = 'driven crank'; link.label = 'drag link';
    // checks: the driven crank is where the four-bar closes (as in Brown's figure: equal cranks, the link a little longer, the shafts close together: the frame is the shortest bar,
    // so both cranks turn fully); the link keeps its length; as a drag link both turn the same way, the driven one faster and slower by turns
    const pins = () => { const a1 = c1.body.getAngle(), a2 = c2.body.getAngle(); return [[A[0] + r1 * Math.cos(a1), A[1] + r1 * Math.sin(a1)], [B[0] + r2 * Math.cos(a2), B[1] + r2 * Math.sin(a2)]]; };
    m.touch('driven crank where the linkage closes', () => wrap(c2.body.getAngle() - at(c1.body.getAngle()).psi), 0.02);
    m.touch('link keeps its length', () => { const [p, q] = pins(); return Math.hypot(q[0] - p[0], q[1] - p[1]) - Ll; }, 0.02);
    if (mode === 'drag') {
      let prev = null;
      m.touch('both cranks always turn the same way', () => { const a1 = c1.body.getAngle(), a2 = c2.body.getAngle(), pv = prev; prev = [a1, a2]; return pv ? Math.max(0, -(a1 - pv[0]) * wrap(a2 - pv[1])) * 1e3 : 0; }, 0.001);
    }
    const ex = Math.max(Math.abs(A[0]) + r1, B[0] + r2) + 8;
    m.setView(Math.min(-40, -ex), Math.min(-36, -Math.max(r1, r2) - 10), Math.max(40, ex), Math.max(36, Math.max(r1, r2) + 10));
    m.measure('Output speed', () => mode === 'rocker' ? 'the driven crank only rocks' : 'faster and slower in each turn');
    // transmission angle: between the link and the driven crank at their pin, as a departure from a straight line (90° is best)
    const trans = () => { const [p, q] = pins(), u = [p[0] - q[0], p[1] - q[1]], v = [B[0] - q[0], B[1] - q[1]];
      const mu = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))))) * deg; return Math.min(mu, 180 - mu); };
    m.analysis = {
      input: { label: 'Driving crank', unit: '°', fn: () => c1.body.getAngle() * deg },
      outputs: [{ label: 'Driven crank', unit: '°', fn: () => c2.body.getAngle() * deg }],
      keys: mode === 'rocker' ? ['travel', 'quickReturn', 'ratio', 'accel'] : ['ratio', 'accel'], // no 'ma' row: the force block gives the mechanical advantage over the turn
      extra: [{ label: 'Transmission angle, least', unit: '°', reduce: 'min', fn: trans,
        warn: v => v < 30 ? `The link and the driven crank come within ${v.toFixed(0)}° of a straight line: under load it will bind or knock there.` : null }],
      notes: mode === 'rocker' ? ['The driving crank is now the shortest bar, so the driven crank only rocks to and fro: a crank and rocker, not a drag link.'] : []
    };
  };
  S[231].params = [
    { key: 'g', label: 'Distance between the shafts', min: 2, max: 30, step: 0.5, value: 10, unit: 'mm' },
    { key: 'r1', label: 'Driving crank', min: 6, max: 40, step: 0.5, value: 24, unit: 'mm' },
    { key: 'l', label: 'Link', min: 10.5, max: 44, step: 0.5, value: 27, unit: 'mm' },
    { key: 'r2', label: 'Driven crank', min: 8, max: 40, step: 0.5, value: 24, unit: 'mm' }
  ];
  S[231].feasible = p => ({
    locks: 'These lengths can’t make a full turn: the longest bar is too long for the others (shortest + longest must not exceed the other two), so the linkage locks part way round.',
    change: 'On the change point: shortest + longest equals the other two, so the bars fold into one line once a turn and the driven crank may go either way there. Make one a little different.',
    drivenShort: 'The driven crank is now the shortest bar: it could turn fully, but the driving crank can only rock, so it can’t be driven round from here.',
    linkShort: 'The link is the shortest bar: neither crank can go right round (a double rocker).'
  })[kind(p)] || null;
})();
