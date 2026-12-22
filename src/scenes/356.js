/* No. 356: Bohnenberger's machine: a heavy ball spinning in three rings pivoted at right angles keeps its axis pointing the same way however the rings are moved. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const mul = (A, B) => A.map((r, i) => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const app = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2], A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2], A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2]];
  const tr = A => [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]];
  const Rx = a => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]], Ry = a => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
  const hull = pts => { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = q => { const o = []; for (const c of q) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (c[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (c[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(c); } o.pop(); return o; }; return half(p).concat(half(p.reverse())); };
  /* Brown's figure: the outer ring A on its stand; inside it A¹, pivoted to A top and bottom; inside that A², pivoted to A¹ at
     the sides; in A² the bearings of the heavy ball B's axis, square to A²'s pivots. Three rings at right angles let the ball's
     axis take any direction relative to the stand, so the spinning ball keeps it fixed in space while the stand is turned
     about and tilted (here, as if by hand: turned to and fro about the upright and rocked about the level). The rings' angles
     follow from that: with the axis s fixed and the stand at R, v = Rᵀs and A¹ turns atan2(v_x, v_z), A² turns −asin(v_y).
     Drawn as a 3D view (the eye a little above), ring segments and ball sorted by depth. */
  S[356] = m => {
    const { turn, rock, sEl } = m.params, R0 = 30, R1 = 25, R2 = 20.5, Rb = 13.5, e = 0.17, yaw = 0.25;
    m.baseSpeed = 0.5;
    const s = (() => { const el = sEl * PI / 180, az = 0.7; return [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]; })();
    const stand = t => mul(Ry(turn * PI / 180 * Math.sin(t)), Rx(rock * PI / 180 * Math.sin(2 * t + 0.6)));
    const angles = t => { const v = app(tr(stand(t)), s); return { a1: Math.atan2(v[0], v[2]), a2: -Math.asin(Math.max(-1, Math.min(1, v[1]))) }; };
    const pr = P => { const x1 = P[0] * Math.cos(yaw) + P[2] * Math.sin(yaw), z1 = -P[0] * Math.sin(yaw) + P[2] * Math.cos(yaw); return [x1, P[1] * Math.cos(e) - z1 * Math.sin(e), z1 * Math.cos(e) + P[1] * Math.sin(e)]; };
    const circ = (M, r, plane) => { const o = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, c = r * Math.cos(a), sn = r * Math.sin(a); o.push(app(M, plane === 'xy' ? [c, sn, 0] : [c, 0, sn])); } return o; };
    m.drawOver(R => { const t = m.phase(), Ms = stand(t), { a1, a2 } = angles(t), M1 = mul(Ms, Ry(a1)), M2 = mul(M1, Rx(a2));
      // the stand: a column and foot under ring A
      const disc = (r, y) => { const o = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, p = pr(app(Ms, [r * Math.cos(a), y, r * Math.sin(a)])); o.push([p[0], p[1]]); } return o; };
      R.poly(hull(disc(9.5, -R0 - 14.6).concat(disc(9, -R0 - 13))), 'iron', 1.1); R.poly(disc(9, -R0 - 13), 'iron', 0.8);
      const ax = [0, 1].map(k => pr(app(Ms, [0, k ? -R0 - 13 : -R0 - 0.5, 0]))), al = Math.hypot(ax[1][0] - ax[0][0], ax[1][1] - ax[0][1]) || 1, ux = (ax[1][0] - ax[0][0]) / al, uy = (ax[1][1] - ax[0][1]) / al;
      const prof = [[0, 3], [0.14, 3], [0.2, 2.1], [0.62, 2.4], [0.85, 4], [1, 7]], side = s => prof.map(([f, w]) => [ax[0][0] + ux * al * f - s * uy * w, ax[0][1] + uy * al * f + s * ux * w]);   // the turned column, down to its foot
      R.poly(side(1).concat(side(-1).reverse()), 'iron', 1.1);
      // ring segments, sorted by depth around the ball
      const segs = [];
      const ring = (M, r, w, plane, fill) => { const a = circ(M, r, plane).map(pr), b = circ(M, r - w, plane).map(pr); for (let i = 0; i < 64; i++) segs.push({ z: (a[i][2] + a[i + 1][2]) / 2, q: [a[i], a[i + 1], b[i + 1], b[i]], fill }); };
      ring(Ms, R0, 2.6, 'xy', 'brass'); ring(M1, R1, 1.8, 'xy', 'steel'); ring(M2, R2, 1.8, 'xz', 'brass');
      // pivots: A–A¹ on the stand's upright, A¹–A² on A¹'s level line, the ball's axis in A²
      const pins = [[Ms, [0, R0 - 1.3, 0], [0, R1 - 0.9, 0]], [Ms, [0, -R0 + 1.3, 0], [0, -R1 + 0.9, 0]], [M1, [R1 - 0.9, 0, 0], [R2 - 0.9, 0, 0]], [M1, [-R1 + 0.9, 0, 0], [-R2 + 0.9, 0, 0]], [M2, [0, 0, R2 - 0.9], [0, 0, Rb]], [M2, [0, 0, -R2 + 0.9], [0, 0, -Rb]]];
      for (const [M, p0, p1] of pins) { const a = pr(app(M, p0)), b = pr(app(M, p1)); segs.push({ z: (a[2] + b[2]) / 2, line: [a, b] }); }
      segs.sort((u, v) => u.z - v.z);
      const drawSeg = sg => { if (sg.line) { R.line(sg.line[0][0], sg.line[0][1], sg.line[1][0], sg.line[1][1], 1.6); return; } R.poly(sg.q.map(p => [p[0], p[1]]), sg.fill, 0.5); };
      let i = 0; for (; i < segs.length && segs[i].z < 0; i++) drawSeg(segs[i]);
      // the ball, with meridians turning about its axis (fixed in space)
      R.circle(0, 0, Rb * 1.0, 'iron', 1.2);
      const sx = s, ref = Math.abs(sx[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u0 = (() => { const c = [sx[1] * ref[2] - sx[2] * ref[1], sx[2] * ref[0] - sx[0] * ref[2], sx[0] * ref[1] - sx[1] * ref[0]], l = Math.hypot(...c); return c.map(x => x / l); })(), w0 = [sx[1] * u0[2] - sx[2] * u0[1], sx[2] * u0[0] - sx[0] * u0[2], sx[0] * u0[1] - sx[1] * u0[0]];
      for (let k = 0; k < 3; k++) { const ph = 6 * t + k * PI / 3, dir = [u0[0] * Math.cos(ph) + w0[0] * Math.sin(ph), u0[1] * Math.cos(ph) + w0[1] * Math.sin(ph), u0[2] * Math.cos(ph) + w0[2] * Math.sin(ph)], pts = [];
        for (let j = 0; j <= 24; j++) { const b2 = j / 24 * PI, P = [Rb * (sx[0] * Math.cos(b2) + dir[0] * Math.sin(b2)), Rb * (sx[1] * Math.cos(b2) + dir[1] * Math.sin(b2)), Rb * (sx[2] * Math.cos(b2) + dir[2] * Math.sin(b2))], q = pr(P); if (q[2] >= -0.5) pts.push([q[0], q[1]]); else if (pts.length > 1) { R.polyline(pts, 'paper', 0.7); pts.length = 0; } else pts.length = 0; }
        if (pts.length > 1) R.polyline(pts, 'paper', 0.7); }
      for (; i < segs.length; i++) drawSeg(segs[i]);
      R.text('B', -Rb * 0.45, Rb * 0.35, { size: 11, color: 'paper' });
      const la = pr(app(Ms, [-R0 * 0.72, R0 * 0.72, 0])); R.text('A', la[0] - 3, la[1] + 3, { size: 11 });
      // A¹ and A², each led to the right-hand side of its ring
      const right = ps => ps.map(pr).reduce((p, q) => q[0] > p[0] ? q : p), c = Math.cos(0.6) * (R1 - 0.9), h = Math.sin(0.6) * (R1 - 0.9);
      const l1 = right([app(M1, [c, h, 0]), app(M1, [-c, h, 0])]), l2 = right(circ(M2, R2 - 0.9, 'xz'));
      for (const [s2, p, y] of [['A¹', l1, 21], ['A²', l2, -20]]) { R.line(p[0], p[1], R0 + 2.5, y, 0.7); R.text(s2, R0 + 5, y, { size: 11 }); } });
    // ---- what must hold
    const t = () => m.phase();
    m.touch('the ball’s axis (stand × A¹ × A²) points the same way in space all the time', () => { const T = t(), { a1, a2 } = angles(T), M2 = mul(mul(stand(T), Ry(a1)), Rx(a2)), z = app(M2, [0, 0, 1]); return Math.hypot(z[0] - s[0], z[1] - s[1], z[2] - s[2]); }, 1e-9);
    m.touch('each pair of pivots stays square: A¹’s pivots on A’s upright, A²’s on A¹’s level line, the ball’s axis square to A²’s pivots', () => { const T = t(), { a1, a2 } = angles(T), Ms = stand(T), M1 = mul(Ms, Ry(a1)), M2 = mul(M1, Rx(a2));
      const d = (p, q) => Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]); return d(app(Ms, [0, 1, 0]), app(M1, [1, 0, 0])) + d(app(M1, [1, 0, 0]), app(M2, [0, 0, 1])); }, 1e-9);
    m.touch('the rings never come into line (gimbal lock): the axis stays well off A¹’s pivots', () => Math.max(0, Math.abs(app(tr(stand(t())), s)[1]) - 0.97), 1e-9);
    m.setView(-R0 - 10, -R0 - 18, R0 + 10, R0 + 8);
    m.analysis = {
      force: false, // no force block: an instrument: the rings move with the stand and carry no load
      input: { label: 'Time', unit: '°', fn: () => t() * 180 / PI },
      outputs: [{ label: 'Ring A¹ (relative to A)', unit: '°', fn: () => angles(t()).a1 * 180 / PI }, { label: 'Ring A² (relative to A¹)', unit: '°', fn: () => angles(t()).a2 * 180 / PI }],
      keys: ['travel'],
      notes: ['The rings take up whatever the stand does, so the ball feels no turning moment and its axis stays put; pressing on A² to turn the axis meets the gyroscopic resistance Brown mentions (it moves the axis at right angles to the push instead).']
    };
  };
  S[356].params = [
    { key: 'turn', label: 'Stand turned each way about its upright', min: 0, max: 80, step: 1, value: 45, unit: '°' },
    { key: 'rock', label: 'Stand rocked each way', min: 0, max: 35, step: 1, value: 20, unit: '°' },
    { key: 'sEl', label: 'Ball’s axis above level', min: -50, max: 50, step: 1, value: 25, unit: '°' }
  ];
  S[356].note = 'The stand is shown being turned and rocked as by hand, which is what alters the rings’ positions; the ball’s axis is shown held fixed in space, as the figure’s text describes.';
})();
