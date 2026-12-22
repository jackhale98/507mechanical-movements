/* No. 161. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): arm length, link length, arm angle at the mean speed, swing of the engine's speed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  // a ring of hatching: a shaft or spindle cut through, as Brown draws it
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };
  /* ---------------- 161: Watt's governor ----------------
     Brown: the spindle is driven from the engine by the bevel-gears at the top (the driving wheel seen face-on, the spindle's bevel edge-on
     under it); the arms hang from a joint at the spindle's head, links from their middles go down to the slide, which rises as the balls fly out
     and works the regulating-valve lever. Side view, as Brown's: the balls go round with the spindle, so they move across and back.
     Ball height from the speed: a ball of arm L hung at e from the axis, at angle θ from the vertical, turns steadily when
     ω²·(e + L·sinθ) = g·tanθ (with e = 0 this is cos θ = g / (ω²·L)). The engine speed varies slowly, so the balls rise and fall. */
  S[161] = m => {
    const P0 = m.params, e = 1.5, yP = 20, L = P0.L ?? 30, aa = 16 * L / 30, l = P0.l ?? 22, e2 = 1.6, rs = 4, Rf = 8, yb = 30, yc = yb + Rf, zs = 10, zf = 20, mm = 0.8;
    const w0 = 3.4, eps = (P0.eps ?? 7) / 100, nu = 0.33, thm = deg(P0.thm ?? 35);
    const om = t => w0 * (1 + eps * Math.sin(nu * t)), phi = t => w0 * (t - eps / nu * Math.cos(nu * t)); // phi' = om exactly
    const g = w0 * w0 * (e + L * Math.sin(thm)) / Math.tan(thm); // the arms stand at thm at the mean speed (Brown's drawing: 35°)
    const theta = t => { const w2 = om(t) ** 2; let lo = 0.01, hi = 1.45; for (let i = 0; i < 44; i++) { const mid = (lo + hi) / 2; if (g * Math.tan(mid) - w2 * (e + L * Math.sin(mid)) > 0) hi = mid; else lo = mid; } return (lo + hi) / 2; };
    const geo = t => { const th = theta(t), xa = e + aa * Math.sin(th), ya = yP - aa * Math.cos(th); return { th, rb: e + L * Math.sin(th), yb: yP - L * Math.cos(th), xa, ya, ys: ya - Math.sqrt(l * l - (xa - e2) ** 2) }; };
    const psi = t => phi(t) * rs / Rf; // the driving wheel, behind the spindle, turns anticlockwise as seen; its bottom runs on the back of the spindle's bevel
    const oF = window.MechKit.gearOutline(zf, Rf, mm, false), lv = 17, Lv = [17, 0];
    // the slide lever stands level a little under the mean speed's place; its collar hangs dc below the links, far enough for the balls to pass above
    let dc = 5.1; const ysM = yP - aa * Math.cos(thm) - Math.sqrt(l * l - (e + aa * Math.sin(thm) - e2) ** 2) - 0.8, over = q => Math.max(ysM, q.ys, 2 * ysM - q.ys) - dc + 1.2 - (q.yb - 5);
    dc += Math.max(0, ...[-1, -0.5, 0, 0.5, 1].map(u => over(geo(u * PI / 2 / nu)) + 0.4)); Lv[1] = ysM - dc;
    m.baseSpeed = 1;
    const arm = (R, q, cph, front) => { const g2 = R.g; void g2; void front;
      const P0 = [e * cph, yP], Bc = [q.rb * cph, q.yb], A = [q.xa * cph, q.ya], Sl = [e2 * cph, q.ys];
      R.line(A[0], A[1], Sl[0], Sl[1], 2.6); R.line(A[0], A[1], Sl[0], Sl[1], 1.2, 'steel');
      R.line(P0[0], P0[1], Bc[0], Bc[1], 3.2); R.line(P0[0], P0[1], Bc[0], Bc[1], 1.6, 'steel');
      R.circle(Bc[0], Bc[1], 5, 'brass', 1.2); R.circle(Bc[0] - 1.6, Bc[1] + 1.6, 1.2, 'paper', 0);
      R.circle(A[0], A[1], R.lw(2.8), 'paper', 1); };
    m.drawOver(R => { const t = m.phase(), f = phi(t), q = geo(t), gg = R.g;
      // the driving bevel wheel, face-on, on a shaft from the engine pointing at us; behind the spindle
      gg.save(); gg.translate(0, yc); gg.rotate(psi(t) + PI / zf); R.gearBody(oF, Rf, mm, 'brass', 'solid', 1.2); gg.restore(); shaftSection(R, 0, yc, 1.2);
      // the arm whose ball is behind the spindle first
      const ks = [0, PI].map(k => ({ c: Math.cos(f + k), sfront: Math.sin(f + k) })).sort((A, B) => A.sfront - B.sfront);
      arm(R, q, ks[0].c, false);
      R.rect(-1.2, -44, 2.4, yb - 2 + 44, 'steel', 1);
      for (let k = 0; k < 3; k++) { const x = 1.2 * Math.cos(f + k * TAU / 3); if (Math.sin(f + k * TAU / 3) > 0) R.line(x, -40, x, yb - 4, 0.6); } // flats on the spindle show it turning
      K.drumSide(R, 0, yb - 1.8, 3.6, 2 * rs + 2, -f, { vertical: true, taper: 0.55, r: rs, fill: 'brass', teeth: true, pitch: TAU * rs / zs, shaft: false });
      R.rect(-3, yP - 2, 6, 5, 'iron', 1); // the head that carries the arm joints
      R.rect(-2.6, q.ys - dc + 2.1, 5.2, dc - 0.7, 'iron', 1); R.rect(-3.6, q.ys - dc - 2.1, 7.2, 1.4, 'iron', 1); R.rect(-3.6, q.ys - dc + 0.7, 7.2, 1.4, 'iron', 1); // slide and its grooved collar
      R.rect(-4, -46, 8, 2, 'iron', 1); R.hatchRect(-6, -48, 12, 2, 1.2);
      arm(R, q, ks[1].c, true);
      for (const c of [1, -1]) R.circle(e * c * Math.cos(f), yP, R.lw(2.6), 'paper', 1);
      // the slide lever: its fork rides in the collar's groove; its other end works the regulating valve
      const yc2 = q.ys - dc, la = Math.asin(clamp((yc2 - Lv[1]) / lv, -1, 1)), fx = Lv[0] - lv * Math.cos(la);
      gg.save(); gg.translate(Lv[0], Lv[1]); gg.rotate(PI - la); R.link(lv, 2.4, 'iron', [lv], null, []); gg.restore();
      gg.save(); gg.translate(Lv[0], Lv[1]); gg.rotate(-la); R.link(10, 2.4, 'iron', [10], null, []); gg.restore();
      const Er = [Lv[0] + 10 * Math.cos(la), Lv[1] - 10 * Math.sin(la)];
      R.line(Er[0], Er[1], Er[0], -44, 1.4); R.pinAt(Lv[0], Lv[1]); R.circle(fx, yc2, R.lw(3), 'paper', 1);
      R.text('to the', Er[0] - 1.5, -33, { size: 9.5, align: 'right' }); R.text('regulating valve', Er[0] - 1.5, -38, { size: 9.5, align: 'right' });
      R.text(q.th > thm + deg(1.5) ? 'faster: balls fly out, slide rises, valve closes' : q.th < thm - deg(1.5) ? 'slower: balls fall, slide drops, valve opens' : '', 0, -52, { size: 9.5 });
    });
    const omNum = t => (phi(t + 1e-3) - phi(t - 1e-3)) / 2e-3;
    m.rel('spindle turns Rf/rs = 2 times the driving wheel', mm2 => psi(mm2.phase()), mm2 => phi(mm2.phase()), Rf / rs, 0.01);
    m.touch('balls ride where the speed puts them: ω²·r = g·tanθ (θ, r measured from the drawn arm)', mm2 => { const t = mm2.phase(), q = geo(t), r = q.rb, tn = (q.rb - e) / (yP - q.yb), w = omNum(t);
      return w * w * r / (g * tn) - 1; }, 0.005);
    m.touch('links from the arms to the slide keep their length', mm2 => { const q = geo(mm2.phase()); return Math.hypot(q.xa - e2, q.ya - q.ys) - l; }, 0.01);
    m.touch('the slide lever’s fork stays at the spindle (in the collar groove)', mm2 => { const q = geo(mm2.phase()), la = Math.asin(clamp((q.ys - dc - Lv[1]) / lv, -1, 1)); return Math.max(0, Math.abs(Lv[0] - lv * Math.cos(la)) - 3.6); }, 0.001);
    m.touch('the balls swing round clear of the slide lever', mm2 => { const q = geo(mm2.phase()), top = Math.max(Lv[1], 2 * Lv[1] - (q.ys - dc), q.ys - dc) + 1.2; return Math.max(0, top - (q.yb - 5)); }, 0.02);
    m.measure('Arm angle', () => (geo(m.phase()).th * 180 / PI).toFixed(1) + '°');
    m.setView(Math.min(-38, -e - L - 8), -55, Math.max(40, e + L + 8), 48);
    // the governor's sensitivity at the mean speed: how far the slide moves for a 1% change of speed
    const ysAt = w => { let lo = 0.01, hi = 1.45; for (let i = 0; i < 44; i++) { const mid = (lo + hi) / 2; if (g * Math.tan(mid) - w * w * (e + L * Math.sin(mid)) > 0) hi = mid; else lo = mid; } const th = (lo + hi) / 2, xa = e + aa * Math.sin(th), ya = yP - aa * Math.cos(th); return ya - Math.sqrt(l * l - (xa - e2) ** 2); };
    m.analysis = {
      input: { label: 'Spindle speed', unit: 'rad/s', fn: mm2 => om(mm2.phase()) },
      outputs: [{ label: 'Slide', unit: 'mm', fn: mm2 => geo(mm2.phase()).ys }, { label: 'Arms, from upright', unit: '°', fn: mm2 => geo(mm2.phase()).th * 180 / PI }],
      keys: ['travel'],
      cycle: TAU / nu,
      extra: [{ label: 'Slide travel for 1% more speed, at the mean', unit: 'mm', reduce: 'value', fn: () => (ysAt(w0 * 1.005) - ysAt(w0 * 0.995)), digits: 3 },
        { label: 'Height of the cone (pivot to ball plane) at the mean speed', unit: 'mm', reduce: 'value', fn: () => L * Math.cos(thm) }],
      notes: ['The engine’s speed is made to wander ±' + (eps * 100).toFixed(0) + '% about its mean, slowly, so the curves show how the slide follows it. A simple governor’s balls stand at a height set by the speed alone (h = g/ω²), so the slide moves little for a small change of speed at high speed: it is not very sensitive.']
    };
  };
  S[161].params = [
    { key: 'L', label: 'Arm, pivot to ball centre', min: 20, max: 40, step: 0.5, value: 30, unit: 'mm' },
    { key: 'l', label: 'Links from the arms to the slide', min: 16, max: 30, step: 0.5, value: 22, unit: 'mm' },
    { key: 'thm', label: 'Arms’ angle from upright at the mean speed', min: 15, max: 60, step: 1, value: 35, unit: '°' },
    { key: 'eps', label: 'Swing of the engine’s speed, each way', min: 1, max: 20, step: 1, value: 7, unit: '%' }
  ];
  S[161].feasible = p => {
    const aa = 16 * p.L / 30, th1 = Math.min(1.4, (p.thm + 25) * PI / 180);
    if (aa * Math.sin(th1) + 1.5 - 1.6 > p.l - 2) return 'The links are too short for the arms to fly so far out.';
    if (20 - aa * Math.cos(0.15) - p.l < -40) return 'The links are so long that the slide would run down onto the frame below.';
    return null;
  };
})();
