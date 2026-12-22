/* No. 147: fan governor: a weighted cross-head with fans, loose on the spindle and driven through rollers on two circular inclined planes;
   the faster it goes, the more the air holds the fans back, and the rollers run up the planes and lift the cross-head and the valve lever. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, clamp } = K;

  /* Brown's view is an elevation: the upright spindle, the cross-head across it with a fan at each end and the heavy ball above, and
     under it the dish carrying the two circular inclined planes, fixed to the spindle, on which the cross-head's two rollers bear.
     Everything turns about the spindle, so the front view shows it foreshortened: a part at angle f about the spindle and radius r is
     drawn at x = r cos f (a fan is seen flat when its arm points sideways and edge-on when it points at the viewer).
     The cross-head lags the spindle by an angle d; its rollers then stand up the planes, lifted h(d) = rho c d^2 / 2 (the planes steepen
     as they rise, tan a = c d). The lag is where the planes' push (weight W times tan a, at radius rho) balances the air's drag on the
     fans (k w^2), so d grows with the square of the speed. The engine's speed is made to rise and fall slowly to show this.
     Parameters: plane radius rho, greatest lift H, greatest lag dMax (at speed wMax), fan radii. */
  const fanGovernor = (o = {}) => m => {
    const rho = o.rho ?? 10, H = o.H ?? 9, w0 = o.w0 ?? 2.2, A = o.A ?? 0.45, nu = o.nu ?? 0.35, rr = 2;
    const lag0 = o.lag0 ?? 1.19, dMax = lag0 * (1 + A) ** 2; // the lag at the mean speed, and at the greatest
    const wMax = w0 * (1 + A), c = 2 * H / (rho * 2.5 * 2.5); // the planes stand H high 2.5 rad from the foot
    const w = t => w0 * (1 + A * Math.sin(nu * t)); // engine (spindle) speed
    const phiS = t => w0 * (t + A * (1 - Math.cos(nu * t)) / nu); // its angle: the integral of w
    const lag = t => dMax * (w(t) / wMax) ** 2; // where W rho tan(a) = k w^2, with tan a = c d
    const phiC = t => phiS(t) - lag(t);
    const hOf = d => rho * c * d * d / 2;
    const y0 = -6, yC = t => y0 + hOf(lag(t)); // underside of the cross-head (on top of the rollers)
    m.baseSpeed = 1;
    const spindle = m.kin(0, 0, 0, 0); spindle.label = 'spindle'; m.script(spindle, t => ({ x: 0, y: 0, a: phiS(t) }));
    const head = m.kin(0, 0, 0, 0); head.label = 'cross-head'; m.script(head, t => ({ x: 0, y: yC(t), a: phiC(t) }));
    // the inclined planes' top edge in the spindle's frame: each rises over nearly half a turn, then drops to the foot of the next
    const dTop = PI - 0.18, edgeH = psi => { const d = mod(-psi, PI); return d <= dTop ? hOf(d) : hOf(dTop) * (PI - d) / (PI - dTop); };
    const Lp = [44, 30], Lq = [22, 33]; // valve lever: fixed pivot, and its fork on the collar
    m.drawOver(R => {
      const t = m.phase(), fs = phiS(t), fc = phiC(t), yc = yC(t), g = R.g;
      const parts = []; // [depth, draw]
      // the cross-head's arms, fans and rollers, back to front
      for (const s of [0, PI]) { const f = fc + s, cs = Math.cos(f), dep = Math.sin(f);
        parts.push([dep, () => { R.rect(Math.min(0, 30 * cs), yc + 2, Math.abs(30 * cs), 2.6, 'iron', 1); // arm
          const x1 = 17 * cs, x2 = 31 * cs; R.rect(Math.min(x1, x2), yc - 6, Math.max(0.6, Math.abs(x2 - x1)), 18, 'paper', 1.1); // fan
          R.circle(rho * cs, yc - rr, rr, 'steel', 1); }]); }
      parts.sort((p, q) => p[0] - q[0]);
      // the far half of the planes' edge shows above the near half where it stands higher
      const yb0 = y0 - 2 * rr - 3, back = []; for (let i = 0; i <= 120; i++) { const a = PI + i / 120 * PI; back.push([rho * Math.cos(a), y0 - 2 * rr + edgeH(a - fs)]); }
      R.poly([[-rho, yb0]].concat(back, [[rho, yb0]]), 'brass', 1.1);
      for (const [d, fn] of parts) if (d < 0) fn();
      // the dish with the two planes (fixed to the spindle): its rim band, with the planes' top edge across the front
      const yb = y0 - 2 * rr - 3; R.poly([[-rho - 8, yb - 10], [rho + 8, yb - 10], [rho + 6, yb], [-rho - 6, yb]], 'iron', 1.2);
      const front = []; for (let i = 0; i <= 120; i++) { const f = i / 120 * PI, a = f; front.push([rho * Math.cos(a), y0 - 2 * rr + edgeH(a - fs)]); }
      R.poly([[rho, yb]].concat(front, [[-rho, yb]]), 'brass', 1.1);
      g.save(); R.path([[rho, yb]].concat(front, [[-rho, yb]])); g.clip();
      for (let k = 0; k < 16; k++) { const a = fs + k * TAU / 16; if (Math.sin(a) > 0.05) R.line(rho * Math.cos(a), yb, rho * Math.cos(a), y0 + 2 * H, 0.5); }
      g.restore();
      // the spindle
      R.rect(-1.8, yb - 22, 3.6, 62, 'steel', 1);
      R.rect(-4.5, yc, 9, 6.5, 'iron', 1.1); R.circle(0, yc + 6.5 + 9, 9, 'iron', 1.2); R.rect(-3, yc + 6.5 + 17, 6, 4, 'iron', 1); // hub, ball, collar
      for (const [d, fn] of parts) if (d >= 0) fn();
      // the valve lever: forked on the collar, pivoted on the frame
      const q = [0 + 3.5, yc + 25.5], a = Math.atan2(q[1] - Lp[1], q[0] - Lp[0]);
      g.save(); g.translate(Lp[0], Lp[1]); g.rotate(a); R.link(50, 3.4, 'wood', [0], [36, 47], []); g.restore(); R.pinAt(Lp[0], Lp[1]); R.circle(q[0], q[1], R.lw(3), 'paper', 1);
      // the spindle's turning: an arrow round it below the dish (the near side moves to the left)
      { const ya = yb - 16, rx = 9, ry = 2.4, pts = []; for (let i = 0; i <= 24; i++) { const f = 0.25 + (PI - 0.5) * i / 24; pts.push([rx * Math.cos(f), ya - ry * Math.sin(f)]); }
        R.polyline(pts, 'accent', 1.4); const e = pts[pts.length - 1], al = R.lw(7); R.poly([[e[0] - 0.4, e[1] + 0.1], [e[0] + al, e[1] + al * 0.45], [e[0] + al * 0.85, e[1] - al * 0.5]], 'accent', 0.5); }
      R.text('inclined planes', -26, yb - 17, { size: 9.5 }); R.line(-22, yb - 14, -rho + 1.5, yb + 3, 0.8, 'faint'); 
      R.text('valve lever', Lp[0] + 2, Lp[1] - 8, { size: 9.5 });
      // one plane unrolled, with a roller where the lag puts it: the faster, the further it stands up the slope
      { const X0 = 40, sx = 28 / PI, sy = 1.1, YB = y0 - 32, d = lag(t), pr = []; for (let i = 0; i <= 60; i++) { const u = dTop * i / 60; pr.push([X0 + u * sx, YB + hOf(u) * sy]); }
        R.poly([[X0, YB]].concat(pr, [[X0 + PI * sx, YB]]), 'brass', 1.1);
        const k = sy / sx * rho * c * d, L = Math.hypot(k, 1), px = X0 + d * sx - 2 * k / L, py = YB + hOf(d) * sy + 2 / L;
        R.line(px, py, px, py + 7, 1.6); R.rect(px - 4, py + 7, 8, 2.4, 'iron', 1); R.circle(px, py, 2, 'steel', 1.1);
        R.line(X0, YB - 2.5, X0 + d * sx, YB - 2.5, 1, 'accent'); R.line(X0, YB - 1.2, X0, YB - 3.8, 1, 'accent'); R.line(X0 + d * sx, YB - 1.2, X0 + d * sx, YB - 3.8, 1, 'accent');
        R.text('lag ' + Math.round(d * 180 / PI) + '°', X0 + Math.max(d * sx, 9) / 2, YB - 6, { size: 9.5, color: 'accent' });
        R.text('one plane unrolled', X0 + 14, YB + 31, { size: 9.5 });
        R.text('speed ' + (w(t) / w0).toFixed(2) + '×', X0 + 14, YB + 26, { size: 9.5 }); }
    });
    m.touch('the rollers stand on the inclined planes', mm => { const t = mm.phase(), d = mod(spindle.body.getAngle() - head.body.getAngle(), TAU); return head.body.getPosition().y - (y0 + hOf(Math.min(d, dMax))); }, 0.01);
    m.touch('the planes\' push balances the air\'s drag on the fans: c d proportional to w^2', mm => { const t = mm.phase(); return c * lag(t) - c * dMax * (w(t) / wMax) ** 2; }, 1e-9);
    m.rel('the cross-head is carried round with the spindle', spindle, head, 1, 0.12);
    const lift = t => hOf(lag(t));
    m.measure('Speed', () => (w(m.phase()) / w0 * 100).toFixed(0) + '% of the mean');
    m.measure('Cross-head lifted', () => lift(m.phase()).toFixed(1) + ' mm');
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() },
      outputs: [{ label: 'Cross-head, above the foot of the planes', unit: 'mm', force: false, fn: mm => lift(mm.phase()) }, { label: 'Cross-head behind the spindle', unit: '°', force: false, fn: mm => lag(mm.phase()) * 180 / PI }, { label: 'Speed', unit: '%', force: false, fn: mm => w(mm.phase()) / w0 * 100 }],
      keys: ['travel'], cycle: TAU / nu,
      extra: [{ label: 'Lift at the mean speed', unit: 'mm', reduce: 'value', fn: () => hOf(lag0), digits: 2 },
        { label: 'Lift for 1% more speed, at the mean', unit: 'mm', reduce: 'value', fn: () => hOf(lag0 * 1.005 ** 2) - hOf(lag0 * 0.995 ** 2), digits: 3 }],
      notes: ['The engine’s speed is made to wander slowly, ' + (A * 100).toFixed(0) + '% either way. The air’s drag on the fans grows as the square of the speed; the planes are curved so that their push on the rollers grows evenly with the lag. So the lag grows as the square of the speed, and the lift as its fourth power.'] };
    m.setView(-40, y0 - 4 - 34, 72, Math.max(36, y0 + hOf(dMax) + 6.5 + 23));
  };
  S[147] = m => fanGovernor({ H: m.params.H, lag0: m.params.lag * PI / 180, A: m.params.A / 100 })(m);
  S[147].params = [
    { key: 'H', label: 'Height of the inclined planes', min: 5, max: 12, step: 0.5, value: 9, unit: 'mm' },
    { key: 'lag', label: 'Lag of the cross-head at the mean speed (larger fans, more lag)', min: 30, max: 75, step: 1, value: 68, unit: '°' },
    { key: 'A', label: 'Swing of the engine’s speed, each way', min: 5, max: 50, step: 1, value: 45, unit: '%' }
  ];
})();
