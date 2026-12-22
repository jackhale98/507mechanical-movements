/* No. 440: tipping trough (water meter): a trough divided across the middle rocks on an axis; the side under the stream fills, tips down and empties, bringing the other side under the stream. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  /* Brown's figure: a long trough on an axis at the top of a frame, a raised partition across its middle, its ends open; the
     stream falls from a spout on to the raised half, close by the partition; the lowered half spills out at its end. Worked by
     statics: the raised half's water lies against the partition (its surface level); the empty trough, its weight above the axis
     and shifted to the lowered side, holds it on that side's stop; the trough tips when the water's moment about the axis exceeds
     the trough's, which fixes how much water each tip passes. The partition's ridge passes under the stream as it tips, so the
     stream changes sides; the half now lowered empties out at its open end. */
  S[440] = m => {
    const { alD, L, hb } = m.params, al = alD * PI / 180, Hw = 4.5, mt = 150, q = 40, Tt = 0.45;
    // the water held against the partition in the raised half: run l along the floor, depth d = l tan(al) up the partition
    const pool = l => ({ A: l * l * Math.tan(al) / 2, mom: (l * l * Math.tan(al) / 2) * ((l / 3) * Math.cos(al) - (hb + l * Math.tan(al) / 3) * Math.sin(al)) });
    const hold = mt * (hb + Hw / 2) * Math.sin(al);                      // the trough's own moment towards the lowered side
    let lo = 0, hi = L * 3; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (pool(mid).mom < hold) lo = mid; else hi = mid; }
    const lS = hi, AS = pool(lS).A, dS = lS * Math.tan(al), Hd = Math.max(7, dS + 1.2);   // the partition stands clear above the water
    const tCross = Tt * Math.SQRT1_2, Tf = Math.max(0.2, AS / q - (Tt - tCross)), Th = Tf + Tt;
    // the state in one half-cycle (raised side +1: the right side is raised; it alternates)
    const st = t => { const n = Math.floor(t / Th), f = t - n * Th, side = n % 2 === 0 ? 1 : -1; let phi, Ar, Ad;
      if (f < Tf) { phi = side * al; Ar = q * ((Tt - tCross) + f); Ad = Math.max(0, AS * (1 - (f + Tt - tCross) / (Tt + 0.9 - tCross))); }
      else { const u = (f - Tf) / Tt; phi = side * al * (1 - 2 * u * u); const fx = f - Tf; Ar = fx < tCross ? AS + q * fx : q * (fx - tCross); Ad = fx < tCross ? 0 : AS * (1 - (fx - tCross) / (Tt + 0.9 - tCross)) ; }
      return { n, f, side, phi, Ar, Ad: Math.max(0, Ad) }; };
    // NB in the filling stage Ar is the water on the raised side; Ad what is still running out of the lowered side
    m.baseSpeed = 1;
    const trough = m.kin(0, 0, 0, 2); trough.label = 'trough';
    const outline = [[-L - 0.6, hb - 1], [L + 0.6, hb - 1], [L + 0.6, hb + Hw], [L, hb + Hw], [L, hb], [0.5, hb], [0.5, hb + Hd - 0.6], [0, hb + Hd], [-0.5, hb + Hd - 0.6], [-0.5, hb], [-L, hb], [-L, hb + Hw], [-L - 0.6, hb + Hw]];
    m.draw(trough, R => { R.poly(outline, 'wood', 1.2); R.poly([[-L, hb + Hw], [L, hb + Hw], [L - 3, hb + Hw + 2.2], [-L + 3, hb + Hw + 2.2]], null, 0.6);
      R.poly([[-3, hb - 1], [3, hb - 1], [1.6, -1.6], [-1.6, -1.6]], 'wood', 1); R.circle(0, 0, 1.4, 'iron', 1); R.circle(0, 0, 0.5, 'paper', 0.6); });
    m.script(trough, t => ({ x: 0, y: 0, a: st(t).phi }));
    m.addPin(trough, m.ground, 0, 0);
    const xs = 0.9, ys = hb + Hd + 12;                                   // the stream comes down just beside the axis
    m.drawUnder(R => { R.poly([[-2, 0], [2, 0], [5, -16], [-5, -16]], 'wood', 1.1); R.rect(-L, -19, 2 * L, 3, 'wood', 1.1); R.ground(-L - 8, -19, L + 8, -19);
      for (const s of [-1, 1]) { const tip = rot([s * L, hb - 1], -s * al); R.rect(tip[0] - 1, -16, 2, tip[1] + 16 - 0.2 * 0, 'wood', 0.9); }   // the stops
      R.poly([[xs - 1.2, ys], [xs + 18, ys + 7], [xs + 18, ys + 10], [xs - 1.2, ys + 3]], 'wood', 1.1); fillA(R, [[xs - 0.6, ys + 1], [xs + 18, ys + 7.8], [xs + 18, ys + 9], [xs - 0.6, ys + 2.2]], 'water', 0.9); });
    m.drawOver(R => { const t = m.phase(), s = st(t), g = R.g, a = s.phi;
      // the water: in the raised half against the partition (level surface), and running out of the lowered half
      const P = q => rot(q, a);
      const lake = (side, A) => { if (A <= 1e-6) return; const ang = Math.abs(a); if (ang < 0.03) { const l = Math.min(L, A / 1.5); fillA(R, [P([side * 0.5, hb]), P([side * (0.5 + l), hb]), P([side * (0.5 + l), hb + 1.5]), P([side * 0.5, hb + 1.5])], 'water', 0.9); return; }
        const l = Math.min(L - 0.5, Math.sqrt(2 * A / Math.tan(ang))), d = l * Math.tan(ang); fillA(R, [P([side * 0.5, hb]), P([side * (0.5 + l), hb]), P([side * 0.5, hb + d])], 'water', 0.9); };
      if (s.f < Tf) { lake(s.side, s.Ar); } else { const fx = s.f - Tf; if (fx < tCross) lake(s.side, s.Ar); else lake(-s.side, s.Ar); }
      // the lowered half emptying: a thin sheet running to its open end and off it
      const low = s.f < Tf ? -s.side : (s.f - Tf < tCross ? -s.side : s.side), Ad = s.Ad;
      if (Ad > 0.05) { const th = Math.min(1.4, Ad / L * 0.9 + 0.3); fillA(R, [P([low * 0.5, hb]), P([low * L, hb]), P([low * L, hb + th]), P([low * 0.5, hb + th * 1.6])], 'water', 0.85);
        const e = P([low * L, hb]); g.save(); g.fillStyle = R.col('water'); for (let i = 0; i < 14; i++) { const f = K.mod(i * 0.21 + t * 1.7, 1); g.globalAlpha = Math.min(1, Ad / AS * 2); g.beginPath(); g.arc(e[0] + low * (1 + 3 * f), e[1] - f * f * (e[1] + 18), 0.5, 0, TAU); g.fill(); } g.restore(); }
      // the stream from the spout to whichever half lies under it
      const top = ys + 0.6, lx = (xs + hb * Math.sin(a)) / Math.cos(a), hitY = lx * Math.sin(a) + hb * Math.cos(a) + 0.3;
      g.save(); g.strokeStyle = R.col('water'); g.lineWidth = R.lw(3); g.beginPath(); g.moveTo(xs, top); g.lineTo(xs, hitY); g.stroke(); g.restore();
      R.text('tips so far: ' + (2 * Math.floor(t / (2 * Th)) + (K.mod(t, 2 * Th) >= Th ? 1 : 0)) + ' × ' + AS.toFixed(0) + ' mm² of water', 0, -23, { size: 9 }); });
    // ---- what must hold
    m.touch('the trough tips when the water’s moment about the axis just exceeds the trough’s own', () => Math.abs(pool(lS).mom - hold) / hold, 1e-6);
    m.touch('the raised half holds the water till then: it neither runs out at the open end nor over the partition', () => Math.max(0, lS - (L - 0.5), dS - (Hd - 0.6)), 1e-9).why = 'The raised half would run over at its open end before its water outweighed the trough.';
    m.touch('the stream always falls into the raised half (the partition’s ridge passes under it only while tipping)', mm => { const s = st(mm.phase()); if (s.f >= Tf) return 0; const pk = rot([0, hb + Hd], s.phi); return (xs - pk[0]) * s.side > 0 ? 0 : 1; }, 0.5);
    m.rel('the trough rocks only while tipping (between, it rests on a stop)', mm => mm.phase(), trough, 0, 1e-9, mm => st(mm.phase()).f < Tf - 0.01);
    m.measure('Water passed each tip', () => AS.toFixed(0) + ' mm² (section)');
    m.setView(-L - 9, -25, L + 21, ys + 12);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => K.mod(mm.phase(), 2 * Th) }, cycle: 2 * Th,
      outputs: [{ label: 'Trough (tilt)', unit: '°', fn: mm => st(mm.phase()).phi * 180 / PI }],
      keys: ['travel', 'dwell'],
      extra: [{ label: 'Water passed each tip (cross-section)', unit: 'mm²', reduce: 'value', fn: () => AS }],
      notes: ['As a meter: every tip passes the same quantity, set by the trough’s weight and the height of its floor above the axis, so counting the tips measures the water whatever the rate. A fast stream adds a little during the tip itself, so it reads slightly low.']
    };
  };
  S[440].params = [
    { key: 'alD', label: 'Tilt each way', min: 8, max: 25, step: 1, value: 15, unit: '°' },
    { key: 'L', label: 'Half-length of the trough', min: 20, max: 34, step: 1, value: 28, unit: 'mm' },
    { key: 'hb', label: 'Floor above the axis', min: 1, max: 6, step: 0.5, value: 3, unit: 'mm' }
  ];
})();
