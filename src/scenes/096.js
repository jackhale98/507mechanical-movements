/* No. 96. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, TAU, mod } = window.SceneKit;
  S[96] = m => { // heart cam: the follower's roller rises and falls at uniform speed. Brown's bar is horizontal; here it is upright (same
    // motion, turned a quarter). Brown's construction gives the path of the roller's centre (the pitch curve, radius R0 + lift x u, u
    // rising uniformly with the angle for half a turn and falling for the other half); the cam's working face is the curve the roller
    // touches, found as the boundary of all the roller's positions.
    const R0 = 10.6, lift = 18, rr = 2.6, C = [0, -6], N = 1440;
    const uOf = t => { t = mod(t, TAU); return t < PI ? t / PI : 2 - t / PI; };
    const pitch = []; for (let j = 0; j < N; j++) { const t = j / N * TAU, rho = R0 + lift * uOf(t); pitch.push([rho * Math.cos(t + PI / 2), rho * Math.sin(t + PI / 2)]); }
    // cam outline: along each ray from the centre, the first point at distance rr from any roller position
    const prof = []; for (let i = 0; i < N; i++) { const al = i / N * TAU, ux = Math.cos(al), uy = Math.sin(al); let best = 1e9;
      for (const [px, py] of pitch) { const b = px * ux + py * uy, c = px * px + py * py - rr * rr, disc = b * b - c; if (disc >= 0) { const s = b - Math.sqrt(disc); if (s > 0 && s < best) best = s; } }
      prof.push([best * ux, best * uy]); }
    const cam = m.body(C[0], C[1], 0); m.hitCircle(cam, R0 + lift / 2, 0, 0); m.pivot(cam, C[0], C[1]); cam.label = 'heart cam';
    m.draw(cam, R => { R.poly(prof, 'iron'); R.circle(0, 0, 2, 'paper', 1); });
    const yOf = phi => C[1] + R0 + lift * uOf(-phi); // the roller sits straight above the shaft: cam-frame angle t = -phi
    const fol = m.kin(0, yOf(0), 0, 3); fol.label = 'follower';
    m.draw(fol, R => { R.rect(-2, 0, 4, 34, 'steel', 1.2); R.circle(0, 0, rr, 'brass', 1.1); R.circle(0, 0, 0.8, 'ink', 0.4); });
    m.script(fol, phi => ({ x: 0, y: yOf(phi), a: 0 }));
    m.drawUnder(R => { R.guide(-4, 38, -4, 48, -1); R.guide(4, 38, 4, 48, 1); });
    m.drive(cam, 1.2);
    m.trail(fol, 0, 34, { max: 2 });
    // checks: uniform speed both ways (lift/PI per radian), and the roller always touching the cam's face (roller centre rr from the outline)
    const tt = mm => mod(-mm.phase(), TAU), away = (mm, a, b) => { const t = tt(mm); return t > a + 0.15 && t < b - 0.15; };
    m.rel('follower falls uniformly for half a turn', cam, mm => fol.body.getPosition().y, -lift / PI, 0.01, mm => away(mm, 0, PI));
    m.rel('follower rises uniformly for the other half', cam, mm => fol.body.getPosition().y, lift / PI, 0.01, mm => away(mm, PI, TAU));
    m.touch('roller touches the cam', mm => { const a = cam.body.getAngle(), q = fol.body.getPosition(), dx = q.x - C[0], dy = q.y - C[1], c = Math.cos(-a), s = Math.sin(-a), x = dx * c - dy * s, y = dx * s + dy * c;
      let best = 1e9; for (let i = 0; i < N; i++) { const [x1, y1] = prof[i], [x2, y2] = prof[(i + 1) % N], ex = x2 - x1, ey = y2 - y1, u = Math.max(0, Math.min(1, ((x - x1) * ex + (y - y1) * ey) / (ex * ex + ey * ey))); best = Math.min(best, Math.hypot(x - x1 - u * ex, y - y1 - u * ey)); }
      return best - rr; }, 0.06); // exactly 0 except at the heart's point, where the uniform rise turns straight into the uniform fall: the
    // pitch curve has a corner there and the roller stands off the face by rr (1 / sin(half the corner angle) - 1), about 0.05, for an instant
    m.setView(-36, -34, 36, 54);
    m.measure('Follower motion', () => 'uniform speed both ways');
  };
})();
