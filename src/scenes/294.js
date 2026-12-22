/* No. 294: the cylinder of the cylinder escapement (No. 295) seen from the side: a steel tube cut away to about half its round where the wheel's teeth pass through it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  const D = PI / 180;
  /* Brown's 294 is a drawing of the part, not a movement: the cylinder lying on its side, its pivots at the ends, the balance's seat
     (a collar) at the right, and in the middle the long cut through which the escape-wheel's teeth go in and out, with a deeper cut
     (the passage for the teeth's stalks) at one end of it. Here it turns to and fro as the balance swings it in No. 295, with the same
     swing and the same cut: at the level of the teeth's heads the cylinder keeps `span` degrees of its round, at the level of the
     stalks only 90 degrees. Drawn as the true side view of the tube: at each height the near wall is seen if it is there, else the
     inside of the far wall through the cut, else nothing (looking straight through). A small end view at the right shows the same. */
  S[294] = m => {
    const { Ab, span } = m.params, r = 2.6, x0 = -16, x1 = 14, ca = -3, cb = 8, pa = 3, phi0 = 90 * D;
    const th = t => Ab * D * Math.sin(TAU * t);
    m.baseSpeed = 1 / 2.6;
    // the wall kept at each section (cylinder frame angles): whole tube, the heads' level, the stalks' level
    const keptHead = u => mod(u - (phi0 - span / 2 * D), TAU) <= span * D, keptLow = u => mod(u - (phi0 + span / 2 * D - 90 * D), TAU) <= 90 * D;
    const kept = (x, u) => x < ca || x > cb ? true : x < pa ? keptHead(u) : keptLow(u);
    const cyl = m.kin(0, 0, 0, 1); cyl.label = 'cylinder';
    m.script(cyl, t => ({ x: 0, y: 0, a: 0 }));
    m.drawOver(R => { const t = m.phase(), a = th(t), g = R.g, N = 56;
      // the pivots and the collar (balance seat) at the right
      R.rect(x0 - 4, -0.45, 4, 0.9, 'steel', 1); R.rect(x1 + 3.4, -0.45, 3.6, 0.9, 'steel', 1);
      R.rect(x0, -r - 0.4, 2.2, 2 * r + 0.8, 'brass', 1); R.rect(x1, -r - 1.2, 1.6, 2 * r + 2.4, 'brass', 1.1); R.rect(x1 + 1.6, -r + 0.2, 1.8, 2 * r - 0.4, 'brass', 1);
      // the tube, strip by strip in height; three sections along it
      const secs = [[x0 + 2.2, ca], [ca, pa], [pa, cb], [cb, x1]];
      for (const [xa, xb] of secs) { const xm = (xa + xb) / 2;
        for (let i = 0; i < N; i++) { const y0 = -r + 2 * r * i / N, y1 = -r + 2 * r * (i + 1) / N, yc = (y0 + y1) / 2, s = Math.asin(yc / r);
          // in the tube's frame: the near point is at angle s from the front (z towards us), the far one at PI - s; the cylinder turned by a
          const near = kept(xm, s - a), far = kept(xm, PI - s - a);
          const shade = 0.55 + 0.45 * Math.cos(s);
          g.fillStyle = near ? R.col('steel') : far ? R.col('iron') : R.col('paper'); g.globalAlpha = near ? shade : 1; g.fillRect(xa, y0, xb - xa, y1 - y0 + 0.02); g.globalAlpha = 1; } }
      // lines running along the near wall, so its turning can be seen
      for (let k = 0; k < 12; k++) { const u = k / 12 * TAU, v = u + a; if (Math.cos(v) <= 0.05) continue; const yy = r * Math.sin(v); for (const [xa, xb] of secs) if (kept((xa + xb) / 2, u)) R.line(xa, yy, xb, yy, 0.35); }
      R.line(x0 + 2.2, r, x1, r, 1.1); R.line(x0 + 2.2, -r, x1, -r, 1.1);
      for (const x of [ca, pa, cb]) R.line(x, -r, x, r, 0.5);
      R.text('cut for the heads of the teeth', (ca + pa) / 2, r + 2.2, { size: 9.5 }); R.text('passage for the stalks', (pa + cb) / 2 + 1.5, -r - 2.2, { size: 9.5 });
      // end view: the same cylinder seen along its axis (heads' level solid, stalks' level dotted)
      const E = [x1 + 12, 0], k = 1.6, sh = (a0, a1) => { const o = []; for (let i = 0; i <= 30; i++) { const u = a0 + (a1 - a0) * i / 30; o.push([E[0] + k * r * Math.cos(u), E[1] + k * r * Math.sin(u)]); }
        for (let i = 30; i >= 0; i--) { const u = a0 + (a1 - a0) * i / 30; o.push([E[0] + k * (r - 0.55) * Math.cos(u), E[1] + k * (r - 0.55) * Math.sin(u)]); } return o; };
      g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.poly(sh(a + phi0 + span / 2 * D - 90 * D, a + phi0 + span / 2 * D), null, 0.8); g.restore();
      R.poly(sh(a + phi0 - span / 2 * D, a + phi0 + span / 2 * D), 'steel', 1); R.circle(E[0], E[1], 0.5, 'steel', 0.8);
      R.text('end view', E[0], -k * r - 2.4, { size: 9.5 }); const w = Math.cos(TAU * t); if (Math.abs(w) > 0.15) R.arrowArc(E[0], E[1], k * r + 1.2, w > 0 ? 0.3 : 1.2, w > 0 ? 1.2 : 0.3); });
    m.touch('the cylinder swings as the balance does in No. 295 (same swing each way)', mm => Math.abs(th(mm.phase())) > Ab * D + 1e-9 ? 1 : 0, 1e-9);
    m.measure('Cylinder swing', () => '±' + Ab + '°');
    m.analysis = { force: false /* no force block: an escapement. The wheel is driven by the clock's weight or spring; the swinging part only releases it (and takes impulse from it), so no power flows from the input to the wheel */, input: { label: 'Balance angle', unit: '°', fn: mm => th(mm.phase()) / D }, outputs: [{ label: 'Cylinder', unit: '°', fn: mm => th(mm.phase()) / D }], keys: ['travel'], cycle: 1,
      notes: ['The cylinder keeps ' + span + '° of its round where the teeth’s heads work and only 90° at the level of their stalks: the wheel’s tooth rests on the outside, enters through the cut, rests on the inside and leaves (No. 295).'] };
    m.setView(x0 - 5, -9, x1 + 18, 9);
  };
  S[294].params = [
    { key: 'Ab', label: 'Swing of the balance (each way)', min: 90, max: 170, step: 5, value: 120, unit: '°' },
    { key: 'span', label: 'Cylinder left standing (of its round)', min: 185, max: 215, step: 1, value: 200, unit: '°' }
  ];
  S[294].note = 'Brown’s 294 is a view of the cylinder of No. 295, not a separate movement; it is shown here turning to and fro with the swing and the cut of No. 295, with an end view beside it.';
})();
