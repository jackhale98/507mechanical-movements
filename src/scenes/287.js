/* No. 287: Pickering's governor: the balls are carried on bowed flat springs between a collar fixed on the spindle and a sliding sleeve; as the speed rises they bow the springs out and draw the sleeve up. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's elevation: the spindle with a fixed collar at the top and a sliding sleeve below; flat springs run from collar to
     sleeve, each with a ball at its middle (three springs, two seen fully). Each spring keeps its length; bowed out by w at its
     middle its ends come together, so the sleeve rises. The balls stand where the spring's pull balances the centrifugal force:
     m ω² (r0 + w) = k w, so w = m ω² r0 / (k − m ω²). The spring is drawn as a half sine between its ends (length kept exact).
     The engine's speed is made to wander; everything turns with the spindle, so in elevation each spring is seen at its own angle. */
  const NS = 64, DS = [...Array(NS)].map((_, i) => Math.sin(PI * (i + 1) / NS) - Math.sin(PI * i / NS));
  const arcLen = (h, w) => { let L = 0; const y = h / NS; for (let i = 0; i < NS; i++) L += Math.sqrt((w * DS[i]) ** 2 + y * y); return L; };
  S[287] = m => {
    const { Ls, r0, sens } = m.params, yt = 22, w0 = sens * r0 / (1 - sens), Om = 3, nu = 0.35, eps = 0.06, rb = 3.4, ns = 3;
    m.baseSpeed = 1;                                                           // phase = seconds
    const om = t => 1 + eps * Math.sin(nu * t);                                // speed, as a fraction of the mean
    // spring rate chosen so that the bow is w0 at the mean speed; sens = m ω0² / k (how near the springs are to giving way)
    const wOf = t => { const q = sens * om(t) ** 2; return q * r0 / (1 - q); };
    const hOf = w => { let h = Math.sqrt(Math.max(4, Ls * Ls - 4 * w * w)); for (let k = 0; k < 12; k++) { let L = 0, d = 0; const y = h / NS; for (let i = 0; i < NS; i++) { const s = Math.sqrt((w * DS[i]) ** 2 + y * y); L += s; d += y / NS / s; } const e = (L - Ls) / d; h = Math.max(1, h - e); if (Math.abs(e) < 1e-9) break; } return h; };   // the height at which the bowed spring has its length (Newton)
    const az = t => Om * (t + eps / nu * (1 - Math.cos(nu * t)));             // spindle angle (speed om)
    m.drawOver(R => {
      const t = m.phase(), w = wOf(t), h = hOf(w), ys = yt - h, f = az(t);
      const items = []; for (let k = 0; k < ns; k++) { const a = f + k * TAU / ns; items.push({ c: Math.cos(a), s: Math.sin(a) }); }
      items.sort((A, B) => A.s - B.s);
      const spring = it => { const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([(r0 + w * Math.sin(PI * u)) * it.c, yt - h * u]); } R.polyline(pts, 'ink', 3.2); R.polyline(pts, 'steel', 1.6);
        R.g.save(); R.g.translate((r0 + w) * it.c, yt - h / 2); R.g.scale(1, 0.62); R.circle(0, 0, rb, 'iron', 1.2); R.g.restore(); };
      const back = items.filter(it => it.s < 0), front = items.filter(it => it.s >= 0);
      back.forEach(spring);
      R.rect(-1.1, -38, 2.2, yt + 48, 'steel', 1);                             // the spindle
      R.poly([[-2, yt + 10], [2, yt + 10], [0.8, yt + 13], [-0.8, yt + 13]], 'steel', 1); R.circle(0, yt + 13.6, 1.1, 'steel', 1);
      R.rect(-r0 - 1, yt - 0.6, 2 * r0 + 2, 3.2, 'brass', 1.1); R.rect(-r0 + 1, yt + 2.6, 2 * r0 - 2, 2.2, 'brass', 1);   // the fixed collar
      R.rect(-r0 - 1, ys - 2.6, 2 * r0 + 2, 3.2, 'brass', 1.1); R.rect(-2.4, ys - 11, 4.8, 8.4, 'brass', 1);               // the sliding sleeve
      for (let i = 0; i < 3; i++) R.rect(-3.6 + i * 0.4, ys - 11 - 2.2 * (i + 1), 7.2 - i * 0.8, 1.8, 'brass', 0.9);    // its grooved collar (to the valve lever)
      front.forEach(spring);
      const dw = wOf(t + 0.1) - w; R.text(dw > 1e-6 ? 'faster: springs bow out, sleeve rises' : dw < -1e-6 ? 'slower: springs straighten, sleeve falls' : '', 0, -44, { size: 10 });
    });
    // ---- what must hold
    m.touch('each spring keeps its length between collar and sleeve', mm => { const w = wOf(mm.phase()); return arcLen(hOf(w), w) - Ls; }, 1e-6);
    m.touch('the balls stand where the springs balance the centrifugal force: k·w = m·ω²·(r0 + w)', mm => { const t = mm.phase(), w = wOf(t); return w / (sens * om(t) ** 2 * (r0 + w)) - 1; }, 1e-9);
    let last = null;
    m.touch('faster raises the sleeve', mm => { const t = mm.phase(), y = yt - hOf(wOf(t)), o = om(t), L = last; last = [o, y]; return L ? Math.max(0, -(o - L[0]) * (y - L[1])) * 1e3 : 0; }, 1e-9);
    m.measure('Speed', () => (om(m.phase()) * 100).toFixed(1) + '% of the mean');
    m.measure('Sleeve', () => (yt - hOf(wOf(m.phase())) - (yt - hOf(w0))).toFixed(2) + ' mm from its mean place');
    m.setView(-30, -50, 30, 40);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() },
      outputs: [{ label: 'Sleeve height', unit: 'mm', fn: mm => yt - hOf(wOf(mm.phase())) }, { label: 'Speed', unit: '%', fn: mm => om(mm.phase()) * 100 }],
      keys: ['travel'], cycle: TAU / nu,
      notes: ['The nearer the springs are to giving way (m·ω²/k close to 1), the more the sleeve moves for a small change of speed: a more sensitive governor, but one that hunts more readily.']
    };
  };
  S[287].note = 'Each spring is drawn as a half sine of fixed length between the collar and the sleeve (Brown draws its bow but not its law), and the balls are placed where the spring’s pull equals the centrifugal force. Three springs are assumed; two are seen fully in Brown’s view.';
  S[287].params = [
    { key: 'Ls', label: 'Spring length', min: 30, max: 60, step: 0.5, value: 44, unit: 'mm' },
    { key: 'r0', label: 'Collar radius (where the springs are fixed)', min: 2, max: 8, step: 0.5, value: 4, unit: 'mm' },
    { key: 'sens', label: 'm·ω²/k at the mean speed', min: 0.2, max: 0.8, step: 0.05, value: 0.6, unit: '' }
  ];
  S[287].feasible = p => p.sens * (1.06) ** 2 >= 0.97 ? 'At the top speed the springs would give way entirely (m·ω² ≥ k).'
    : (w => arcLen(0.15 * p.Ls, w) > p.Ls)(p.sens * 1.06 ** 2 * p.r0 / (1 - p.sens * 1.06 ** 2)) ? 'At the top speed the balls would fly out so far that the springs could not reach: longer springs, a smaller collar or stiffer springs.' : null;
})();
