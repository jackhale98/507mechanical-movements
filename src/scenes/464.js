/* No. 464: Hiero's fountain: water poured into the open upper vessel compresses the air in the lower and middle vessels, which drives a jet up from the middle vessel. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the frame with the open upper vessel (the tray) along the top, the closed middle vessel (the bowl) under it, the
     lower vessel at the foot. The tube in the right-hand column runs from the tray down to near the bottom of the lower vessel; the
     tube in the left-hand column joins the air over the lower vessel's water to the air in the bowl; the jet pipe rises from near the
     bottom of the bowl up through the tray. Water poured into the tray runs down the right tube into the lower vessel; the air there,
     and so in the bowl, is pressed by the column from the tray's surface to the lower vessel's surface, and that pressure drives the
     bowl's water up the jet, as high above the bowl's surface as that column is tall (less friction, here left out). The jet's water
     falls back into the tray and goes round again, so the bowl empties into the lower vessel, and the jet sinks as it does. */
  S[464] = m => {
    const { rb, hL } = m.params, cb = 30, yLid = 30, yT = 34, ceilL = -4, floorL = ceilL - hL, xc = rb + 8, wL = 2 * xc + 4, Tplay = 8, Treset = 2.5, C = Tplay + Treset;
    const segA = y => { const h = K.clamp(y - (cb - rb), 0, rb), d = rb - h; return rb * rb * Math.acos(d / rb) - d * Math.sqrt(Math.max(0, rb * rb - d * d)); };   // bowl water below level y (2D)
    const yOfA = A => { let lo = cb - rb, hi = cb; for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (segA(md) < A) lo = md; else hi = md; } return (lo + hi) / 2; };
    const yB0 = cb - 5, A0 = segA(yB0), A1 = segA(cb - rb + 3);           // the bowl full, and nearly empty
    const yL0 = floorL + 3;
    const played = t => { const u = K.mod(t, C); return u < Tplay ? K.smooth(u / Tplay) * 0.5 + 0.5 * (u / Tplay) : 1 - K.smooth((u - Tplay) / Treset); };
    const st = t => { const u = K.mod(t, C), f = played(t), Ab = A0 + (A1 - A0) * f; return { play: u < Tplay, Ab, yB: yOfA(Ab), yL: yL0 + (A0 - Ab) / wL }; };
    const jetTop = q => q.yB + (yT - q.yL);
    m.baseSpeed = 1;
    m.drawUnder(R => { const q = st(m.phase()), g = R.g, W = c => { g.fillStyle = R.colors.water; g.fill(); };
      // the frame's columns (hollow: the tubes run in them) and feet
      for (const s of [-1, 1]) { R.rect(s * xc - 3, ceilL, 6, yLid - ceilL, 'wood', 1.1); R.rect(s * xc - 1, ceilL, 2, yLid - ceilL, 'paper', 0.6); }
      for (const s of [-1, 1]) R.poly([[s * (xc + 3) - 3, floorL - 4], [s * (xc + 3) + 3, floorL - 4], [s * (xc + 3) + 2, floorL - 6], [s * (xc + 3) - 2, floorL - 6]], 'wood', 1);
      // the lower vessel
      R.rect(-xc - 5, floorL - 4, 2 * xc + 10, ceilL - floorL + 7, 'wood', 1.1); R.rect(-wL / 2, floorL, wL, ceilL - floorL, 'paper', 0.8);
      g.fillStyle = R.colors.water; g.fillRect(-wL / 2, floorL, wL, q.yL - floorL);
      // the tray (upper vessel), its water
      R.poly([[-xc - 4, yLid - 2], [xc + 4, yLid - 2], [xc + 4, yLid + 7], [xc + 1, yLid + 7], [xc + 1, yLid + 1], [-xc - 1, yLid + 1], [-xc - 1, yLid + 7], [-xc - 4, yLid + 7]], 'wood', 1.1);
      g.fillStyle = R.colors.water; g.fillRect(-xc - 1, yLid + 1, 2 * xc + 2, yT - yLid - 1);
      // the bowl, hung under the tray: water below its level, air above
      const bowl = K.arcPts(0, cb, rb + 1.5, PI, TAU, 40).concat(K.arcPts(0, cb, rb, TAU, PI, 40)); R.poly(bowl, 'wood', 1.1);
      R.path(K.arcPts(0, cb, rb, PI, TAU, 40)); g.save(); g.clip(); g.fillStyle = R.colors.water; g.fillRect(-rb, cb - rb, 2 * rb, q.yB - (cb - rb)); g.restore();
      // the right tube: tray to near the lower vessel's floor, full of water; the left tube: air, lower vessel to the bowl
      g.fillStyle = R.colors.water; g.fillRect(xc - 1, floorL + 2, 2, yLid + 1 - floorL - 2); R.line(xc - 1.1, floorL + 2, xc - 1.1, ceilL, 0.9); R.line(xc + 1.1, floorL + 2, xc + 1.1, ceilL, 0.9);
      const ya = yLid - 3; R.line(-xc + 1, ya + 1, -Math.sqrt(rb * rb - (ya - cb) ** 2) - 1, ya + 1, 0.9); R.line(-xc + 1, ya - 1, -Math.sqrt(rb * rb - (ya - cb) ** 2) - 1, ya - 1, 0.9); R.rect(-xc - 1, ceilL - 1, 2, 2, 'paper', 0);
      // the jet pipe from near the bowl's bottom up through the tray
      g.fillStyle = R.colors.water; g.fillRect(-1, cb - rb + 1.5, 2, yLid + 12 - (cb - rb + 1.5)); R.line(-1.1, cb - rb + 1.5, -1.1, yLid + 12, 1); R.line(1.1, cb - rb + 1.5, 1.1, yLid + 12, 1);
      R.poly([[-2.2, yLid + 9], [2.2, yLid + 9], [1, yLid + 13], [-1, yLid + 13]], 'brass', 1); });
    m.drawOver(R => { const t = m.phase(), q = st(t), g = R.g, top = jetTop(q);
      if (q.play && top > yLid + 13) { g.save(); g.strokeStyle = R.colors.water; g.lineWidth = R.lw(2.2); R.line(0, yLid + 13, 0, top, 2.2, 'water');
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, top); g.quadraticCurveTo(s * 7, top + 2, s * 11, yT); g.lineWidth = R.lw(1); g.stroke(); } g.restore(); R.dash(-6, top, 6, top, 0.8); }
      if (q.play) { arrow(R, xc, yLid - 4, xc, yLid - 12); arrow(R, -xc, ceilL + 6, -xc, ceilL + 14, 'faint'); }
      R.text(q.play ? 'jet rises (tray level − lower level) above the bowl’s level' : 'the vessels are emptied and refilled to start again', 0, floorL - 12, { size: 9.5 });
      R.text('air', -wL / 2 + 6, (q.yL + ceilL) / 2, { size: 9 }); R.text('air', -rb * 0.45, (q.yB + cb) / 2 + 1, { size: 9 }); });
    // ---- what must hold
    const airL = q => wL * (ceilL - q.yL), airB = q => PI * rb * rb / 2 - q.Ab, air0 = airL(st(0)) + airB(st(0));
    m.touch('the closed air keeps its volume: what leaves the bowl arrives in the lower vessel', mm => (airL(st(mm.phase())) + airB(st(mm.phase())) - air0) / air0, 1e-6);
    m.touch('the jet pipe’s foot stays under the bowl’s water; the right tube’s foot under the lower vessel’s', mm => { const q = st(mm.phase()); return Math.max(0, cb - rb + 1.5 - q.yB) + Math.max(0, floorL + 2 - q.yL); }, 1e-9);
    m.touch('the air tube’s ends stay in air (above both waters)', mm => { const q = st(mm.phase()); return Math.max(0, q.yB - (yLid - 4)) + Math.max(0, q.yL - ceilL); }, 1e-9);
    m.touch('the jet plays above the tray while the fountain runs', mm => { const q = st(mm.phase()); return q.play ? Math.max(0, yLid + 14 - jetTop(q)) : 0; }, 1e-9);
    m.setView(-xc - 12, floorL - 18, xc + 12, jetTop(st(0)) + 6);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => K.mod(mm.phase(), C) }, cycle: C,
      outputs: [{ label: 'Jet top', unit: 'mm', fn: mm => jetTop(st(mm.phase())) }, { label: 'Bowl level', unit: 'mm', fn: mm => st(mm.phase()).yB }, { label: 'Lower vessel level', unit: 'mm', fn: mm => st(mm.phase()).yL }],
      keys: ['travel'],
      notes: ['The pressure in the closed air is the head from the tray’s surface down to the lower vessel’s; the jet rises that much above the bowl’s surface (friction takes some of it). As the bowl empties and the lower vessel fills, the jet sinks.']
    };
  };
  S[464].params = [
    { key: 'rb', label: 'Middle vessel (bowl) radius', min: 10, max: 18, step: 0.5, value: 14, unit: 'mm' },
    { key: 'hL', label: 'Lower vessel depth', min: 12, max: 30, step: 1, value: 20, unit: 'mm' }
  ];
  S[464].feasible = p => { const A = p.rb * p.rb * Math.PI / 2; return A * 0.9 / (2 * p.rb + 20) > p.hL - 5 ? 'The lower vessel is too small to take the bowl’s water.' : null; };
  S[464].note = 'The jet is drawn rising the full head (tray level less lower level, above the bowl’s level); friction in the pipes makes a real jet fall somewhat short.';
})();
