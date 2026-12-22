/* No. 96: heart cam: the follower's roller rises and falls at uniform speed. Parametric (Tune panel): base radius, lift, roller. */
(function () {
  'use strict';
  const { S, PI, TAU, mod } = window.SceneKit;
  const deg = 180 / PI, N = 1440;
  // the pitch curve is two Archimedean spirals rho = R0 + k t (k = lift / PI); its sharpest bend is at the base circle, radius of curvature
  // (R0^2 + k^2)^1.5 / (R0^2 + 2 k^2). A roller bigger than that would need the cam undercut. Pressure angle atan(k / rho), worst at R0.
  const sharpest = p => { const k = p.lift / PI; return (p.R0 ** 2 + k * k) ** 1.5 / (p.R0 ** 2 + 2 * k * k); };
  let memo = null; // the cam outline for the last dimensions (rebuilt only when they change)
  function outline(R0, lift, rr, uOf) {
    const key = R0 + ',' + lift + ',' + rr; if (memo && memo.key === key) return memo.prof;
    const pitch = []; for (let j = 0; j < N; j++) { const t = j / N * TAU, rho = R0 + lift * uOf(t); pitch.push([rho * Math.cos(t + PI / 2), rho * Math.sin(t + PI / 2)]); }
    // cam outline: along each ray from the centre, the first point at distance rr from any roller position
    // only roller positions within asin(rr / R0) of the ray can reach it (pitch point j lies at angle j/N TAU + PI/2)
    const w = Math.ceil(Math.asin(Math.min(1, rr / R0)) / TAU * N) + 3;
    const prof = []; for (let i = 0; i < N; i++) { const al = i / N * TAU, ux = Math.cos(al), uy = Math.sin(al), jc = Math.round(i - N / 4); let best = 1e9;
      for (let jj = jc - w; jj <= jc + w; jj++) { const [px, py] = pitch[mod(jj, N)], b = px * ux + py * uy; if (b <= 0) continue; const c = px * px + py * py - rr * rr, disc = b * b - c; if (disc >= 0) { const s = b - Math.sqrt(disc); if (s > 0 && s < best) best = s; } }
      prof.push([best * ux, best * uy]); }
    memo = { key, prof }; return prof;
  }
  S[96] = m => { // heart cam: the follower's roller rises and falls at uniform speed. Brown's bar is horizontal; here it is upright (same
    // motion, turned a quarter). Brown's construction gives the path of the roller's centre (the pitch curve, radius R0 + lift x u, u
    // rising uniformly with the angle for half a turn and falling for the other half); the cam's working face is the curve the roller
    // touches, found as the boundary of all the roller's positions.
    const { R0, lift, rr } = m.params, C = [0, -6];
    const uOf = t => { t = mod(t, TAU); return t < PI ? t / PI : 2 - t / PI; };
    const prof = outline(R0, lift, rr, uOf);
    const cam = m.body(C[0], C[1], 0); m.hitCircle(cam, R0 + lift / 2, 0, 0); m.pivot(cam, C[0], C[1]); cam.label = 'heart cam';
    m.draw(cam, R => { R.poly(prof, 'iron'); R.circle(0, 0, 2, 'paper', 1); });
    const yOf = phi => C[1] + R0 + lift * uOf(-phi); // the roller sits straight above the shaft: cam-frame angle t = -phi
    const g0 = C[1] + R0 + lift + rr + 3, stem = lift + rr + 15; // the guides start clear of the roller at the top of its rise; the stem still passes right through them at the bottom
    const fol = m.kin(0, yOf(0), 0, 3); fol.label = 'follower';
    m.draw(fol, R => { R.rect(-2, 0, 4, stem, 'steel', 1.2); R.circle(0, 0, rr, 'brass', 1.1); R.circle(0, 0, 0.8, 'ink', 0.4); });
    m.script(fol, phi => ({ x: 0, y: yOf(phi), a: 0 }));
    m.drawUnder(R => { R.guide(-4, g0, -4, g0 + 10, -1); R.guide(4, g0, 4, g0 + 10, 1); });
    m.drive(cam, 1.2);
    m.trail(fol, 0, stem, { max: 2 });
    // checks: uniform speed both ways (lift/PI per radian), and the roller always touching the cam's face (roller centre rr from the outline)
    const tt = mm => mod(-mm.phase(), TAU), away = (mm, a, b) => { const t = tt(mm); return t > a + 0.15 && t < b - 0.15; };
    m.rel('follower falls uniformly for half a turn', cam, mm => fol.body.getPosition().y, -lift / PI, 0.01, mm => away(mm, 0, PI));
    m.rel('follower rises uniformly for the other half', cam, mm => fol.body.getPosition().y, lift / PI, 0.01, mm => away(mm, PI, TAU));
    // gap between the roller (centre x, y in the cam's frame) and the cam's face; only the stretch of outline within
    // asin((rr + 0.2) / |roller centre|) of the roller's direction can be nearest to it
    const gap = (x, y) => { const rho = Math.hypot(x, y), w = Math.ceil(Math.asin(Math.min(1, (rr + 0.2) / rho)) / TAU * N) + 3, ic = Math.round(Math.atan2(y, x) / TAU * N);
      let best = 1e9; for (let ii = ic - w; ii <= ic + w; ii++) { const i = mod(ii, N), [x1, y1] = prof[i], [x2, y2] = prof[(i + 1) % N], ex = x2 - x1, ey = y2 - y1, u = Math.max(0, Math.min(1, ((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey))); best = Math.min(best, Math.hypot(x - x1 - u * ex, y - y1 - u * ey)); }
      return best - rr; };
    // exactly 0 except at the heart's point, where the uniform rise turns straight into the uniform fall: the pitch curve has a corner
    // there and the roller stands off the face for an instant, by about rr (1 / sin psi - 1), psi = atan((R0 + lift) / k) (0.05 for
    // Brown's); the tolerance allows exactly that stand-off, measured at the point itself
    const k = lift / PI, standoff = Math.max(0, gap(0, -(R0 + lift)));
    m.touch('roller touches the cam', mm => { const a = cam.body.getAngle(), q = fol.body.getPosition(), dx = q.x - C[0], dy = q.y - C[1], c = Math.cos(-a), s = Math.sin(-a);
      return gap(dx * c - dy * s, dx * s + dy * c); }, Math.max(0.06, standoff + 0.02));
    m.touch('the stem never leaves its guides', () => Math.max(0, g0 + 10 - (fol.body.getPosition().y + stem)), 0.001);
    const ext = R0 + lift + rr + 4;
    m.setView(Math.min(-36, -ext), Math.min(-34, C[1] - ext), Math.max(36, ext), Math.max(54, C[1] + R0 + lift + stem + 3));
    m.measure('Follower motion', () => 'uniform speed both ways');
    m.analysis = {
      input: { label: 'Cam angle', unit: '°', fn: () => cam.body.getAngle() * deg },
      outputs: [{ label: 'Follower lift', unit: 'mm', fn: () => fol.body.getPosition().y - (C[1] + R0) }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel'],
      extra: [{ label: 'Pressure angle, greatest', unit: '°', reduce: 'max', fn: () => Math.atan(k / (fol.body.getPosition().y - C[1])) * deg,
        warn: v => v > 30 ? `The roller is pushed at up to ${v.toFixed(0)}° from the line of the follower: it will bind in its guides. Use a larger prime circle or less lift.` : null },
        { label: 'Tightest curve of the roller path', unit: 'mm', reduce: 'value', fn: () => sharpest(m.params) }]
    };
  };
  S[96].params = [
    { key: 'R0', label: 'Prime circle radius', min: 4, max: 30, step: 0.2, value: 10.6, unit: 'mm' },
    { key: 'lift', label: 'Lift', min: 4, max: 40, step: 0.5, value: 18, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 0.8, max: 10, step: 0.2, value: 2.6, unit: 'mm' }
  ];
  S[96].feasible = p => {
    if (p.R0 - p.rr < 3) return 'The roller would rub on the cam’s shaft: the prime circle must be at least 3 mm bigger than the roller.';
    const rho = sharpest(p);
    if (p.rr >= rho * 0.95) return `The roller is too big for the heart’s sharpest bend (${rho.toFixed(1)} mm radius): the cam would be undercut and the follower couldn’t follow it. Use a smaller roller or a larger prime circle.`;
    return null;
  };
})();
