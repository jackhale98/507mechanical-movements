/* No. 132: press: turning the top disk brings two oblique bars toward upright, forcing the lower disk (and platen) down. Parametric (Tune panel): radius of the bar holes, bar length, the bars' slant open and closed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, deg } = K;

  /* Brown's view is an elevation: the top disk turns about the press's upright axis and stays at its height; the lower disk cannot turn,
     only slide down between the columns. Each bar's ends sit in holes at radius rho in the two disks, half a turn apart from the other
     bar's. Seen from the front the two bars cross in an X. In 3D a bar spans a chord 2 rho sin(D/2) across (D = the angle between its
     two holes) and h down, with h^2 + chord^2 = L^2; as the lever turns the top disk and D shrinks, h grows and the lower disk is forced
     down. Everything here is the exact projection of that 3D geometry onto the front view.
     Parameters: hole radius rho, bar length L, the turning of the top disk from D0 (open) to D1 (pressed). */
  const barPress = (o = {}) => m => {
    const P0 = m.params, rho = P0.rho ?? o.rho ?? 14, L = P0.L ?? o.L ?? 28, D0 = deg(P0.D0 ?? o.D0 ?? 70), D1 = deg(P0.D1 ?? o.D1 ?? 4), g0 = PI / 2 - D0 / 2; // bottom holes at g0 and g0 + PI
    const Yt = 22, Dt = 7, Rd = 20, Rp = 36; // underside of the top disk, its depth, disk radius, platen radius
    const Dl = t => D1 + (D0 - D1) * (0.5 + 0.5 * Math.cos(t)); // the angle between a bar's holes
    const h = t => Math.sqrt(L * L - 2 * rho * rho * (1 - Math.cos(Dl(t))));
    const Yb = t => Yt - h(t); // top face of the lower disk
    m.baseSpeed = 0.9;
    // the frame: two columns, the head, the base
    m.drawUnder(R => { for (const s of [-1, 1]) R.rect(s * 44 - 2.5, -40, 5, Yt + Dt + 46, 'iron', 1.1);
      R.rect(-52, Yt + Dt + 3, 104, 6, 'iron', 1.2); R.rect(-56, Yt + Dt + 9, 112, 3, 'iron', 1.1); R.rect(-52, -46, 104, 6, 'iron', 1.2); R.ground(-60, -46, 60, -46); R.rect(-14, -40, 28, 4, 'wood', 1); });
    const top = m.kin(0, Yt, 0, 2); top.label = 'top disk';
    const lower = m.kin(0, 0, 0, 2); lower.label = 'lower disk and platen';
    // a disk seen edge-on: a band with marks on its near half at angles a0 + k*2PI/8, x = r cos(a), so its turning shows
    const disk = (R, y, r, d, ang, fill) => { R.rect(-r, y, 2 * r, d, fill, 1.2); for (let k = 0; k < 12; k++) { const a = ang + k * TAU / 12; if (Math.sin(a) > 0.05) R.line(r * Math.cos(a), y, r * Math.cos(a), y + d, 0.6); } };
    const ph = t => Dl(t) - D0; // the top disk's turn from its open position
    m.script(top, t => ({ x: 0, y: Yt, a: 0 }));
    m.script(lower, t => ({ x: 0, y: Yb(t), a: 0 }));
    m.drawOver(R => {
      const t = m.phase(), a = ph(t), yb = Yb(t);
      // back bar first (its holes on the far side), then the lower disk, the front bar, the top disk and its lever
      const bar = k => { const ta = g0 + D0 + a + k * PI, ba = g0 + k * PI; return [[rho * Math.cos(ta), Yt], [rho * Math.cos(ba), yb], Math.sin(ta) + Math.sin(ba)]; };
      const bars = [bar(0), bar(1)].sort((p, q) => p[2] - q[2]);
      const drawBar = ([A, B]) => { const g = R.g, ang = Math.atan2(B[1] - A[1], B[0] - A[0]), len = Math.hypot(B[0] - A[0], B[1] - A[1]); g.save(); g.translate(A[0], A[1]); g.rotate(ang); R.rect(-1, -2.2, len + 2, 4.4, 'steel', 1.1); g.restore(); };
      drawBar(bars[0]);
      // lower disk: a hub with the holes, on the platen, which slides between the columns
      R.rect(-Rp, yb - 16, 2 * Rp, 8, 'wood', 1.2); R.hatchRect(-Rp, yb - 16, 2 * Rp, 8, 2.2); R.rect(-Rp, yb - 16, 2 * Rp, 8, null, 1.2);
      R.poly([[-Rd, yb - 8], [Rd, yb - 8], [Rd - 2, yb], [-Rd + 2, yb]], 'iron', 1.2);
      drawBar(bars[1]);
      disk(R, Yt, Rd, Dt, a, 'iron');
      R.poly([[-Rd + 4, Yt + Dt], [Rd - 4, Yt + Dt], [Rd - 7, Yt + Dt + 3], [-Rd + 7, Yt + Dt + 3]], 'iron', 1.1);
      // the lever on the top disk's hub, pointing out at angle a - 20 degrees from the viewer's right (its length foreshortens)
      const la = a + deg(-20), lx = 40 * Math.cos(la); R.rect(Math.min(0, lx), Yt + Dt - 4.5, Math.abs(lx), 3.4, 'wood', 1);
      R.rect(-6, Yt + Dt, 12, 3, 'steel', 1); R.rect(-2.5, Yt + Dt + 3, 5, 9.5, 'steel', 1);
      R.text(Math.sin(t) > 0 ? 'pressing: the bars come upright' : 'turned back: the platen rises', 0, -52, { size: 10 });
    });
    // checks: each bar keeps its length in 3D, and the platen goes down as the bars come upright
    const len3 = (t, k) => { const ta = g0 + D0 + ph(t) + k * PI, ba = g0 + k * PI, yb = lower.body.getPosition().y; return Math.hypot(rho * (Math.cos(ta) - Math.cos(ba)), rho * (Math.sin(ta) - Math.sin(ba)), Yt - yb) - L; };
    m.touch('front bar keeps its length (3D)', mm => len3(mm.phase(), 0), 0.01);
    m.touch('back bar keeps its length (3D)', mm => len3(mm.phase(), 1), 0.01);
    m.touch('platen moves down whenever the bars come toward upright', mm => { const t = mm.phase(), e = 1e-3, dY = Yb(t + e) - Yb(t), dD = Dl(t + e) - Dl(t); return dY * dD < -1e-12 ? 1 : 0; }, 0.01);
    const hD = D => Math.sqrt(L * L - 2 * rho * rho * (1 - Math.cos(D)));
    m.measure('Platen stroke', () => (hD(D1) - hD(D0)).toFixed(1) + ' for ' + Math.round((D0 - D1) * 180 / PI) + ' degrees of the lever');
    m.setView(-62, -56, 62, 46);
    m.analysis = {
      input: { label: 'Top disk', unit: '°', fn: mm => ph(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Platen', unit: 'mm', fn: () => lower.body.getPosition().y }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Platen stroke', unit: 'mm', reduce: 'value', fn: () => hD(D1) - hD(D0) },
        { label: 'Platen travel per degree of the disk at the end of the stroke', unit: 'mm', reduce: 'value', fn: () => (hD(D1) - hD(D1 + 1e-3)) / (1e-3 * 180 / PI), digits: 4 }],
      notes: ['As the bars come upright the platen moves less and less for each degree of the disk, so the pressure rises steeply at the end of the stroke: the closer the bars end to upright, the greater it is.']
    };
  };
  S[132] = barPress();
  S[132].params = [
    { key: 'rho', label: 'Radius of the circle of holes', min: 6, max: 18, step: 0.5, value: 14, unit: 'mm' },
    { key: 'L', label: 'Length of the bars', min: 16, max: 42, step: 0.5, value: 28, unit: 'mm' },
    { key: 'D0', label: 'Bars’ spread when open (angle between their holes)', min: 20, max: 120, step: 1, value: 70, unit: '°' },
    { key: 'D1', label: 'Bars’ spread when pressing', min: 0, max: 40, step: 1, value: 4, unit: '°' }
  ];
  S[132].feasible = p => {
    const ch = D => 2 * p.rho * Math.sin(D * PI / 360);
    if (p.D1 >= p.D0 - 5) return 'The bars must slant more when open than when pressing.';
    if (ch(p.D0) > p.L - 4) return 'The bars are too short for so wide a spread: they would lie nearly flat between the disks.';
    if (22 - Math.sqrt(p.L * p.L - ch(p.D1) ** 2) - 16 < -36) return 'The bars are so long that the platen would come down onto the bed.';
    return null;
  };
})();
