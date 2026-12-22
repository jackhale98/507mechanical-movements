/* No. 263: eccentric cone and friction roller (side view). The cone, fast on a screw off its centre, turns and creeps along; the roller pressed on it rises and falls and is turned by it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's Nos. 262 and 263 are the end and side views of one mechanism: the cone B is fixed off-centre on the screw D, which turns
     in a nut E and so carries the cone along a pitch each turn; the roller C, on an axle parallel to D, is pressed down on the cone
     by a spring or weight. As the cone turns its eccentric section lifts and lowers C (once a turn), and as it creeps along, C bears
     on a different section each turn (it traces a spiral of the screw's pitch on the cone), so its rise and fall are not equal.
     C is turned by the cone without slipping: its angle is integrated from the rolling contact once, at build time, as a function of
     the screw's angle. To keep the scene repeating the screw turns three times one way and then back.
     This is the side view; seen from the side the eccentric cone rises and falls as it turns, and the screw\u2019s threads, screwing through the fixed nut, stand still while the screw goes along. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), R0 = P.R0, R1 = P.R1, Lc = 46, e = P.e, rr = P.rr, p = P.pitch, xC = 11, turns = o.turns ?? 3, T = o.period ?? 26;
    const phi = t => turns * PI * (1 - Math.cos(TAU * t / T));                     // the screw's angle
    const adv = f => p * f / TAU;                                                    // the cone's travel (to the right)
    const Rsec = f => { const u = xC - adv(f); return R0 + (R1 - R0) * u / Lc; };   // radius of the cone's section under C (u from the big end)
    const cen = f => [e * Math.cos(f - PI / 2), e * Math.sin(f - PI / 2)];           // that section's centre in the end view (D's axis at the origin); Brown's position at f = 0
    const hOf = f => { const c = cen(f), R = Rsec(f); return c[1] + Math.sqrt((R + rr) ** 2 - c[0] * c[0]); };   // C's centre, above D's axis
    // C's angle: no slip at the contact, integrated over the screw's angle once
    const Nn = 1440, fMax = turns * TAU, tab = new Float64Array(Nn + 1);
    const rate = f => { const df = 1e-5, c = cen(f), h = hOf(f), Q = [0, h], d = [Q[0] - c[0], Q[1] - c[1]], L = Math.hypot(d[0], d[1]), n = [d[0] / L, d[1] / L], tt = [-n[1], n[0]];
      const Pc = [c[0] + Rsec(f) * n[0], c[1] + Rsec(f) * n[1]], dh = (hOf(f + df) - hOf(f - df)) / (2 * df);
      return -((-Pc[1]) * tt[0] + Pc[0] * tt[1] - dh * tt[1]) / rr; };
    { let a = 0, prev = rate(0); for (let i = 1; i <= Nn; i++) { const f = i / Nn * fMax, r = rate(f); a += (prev + r) / 2 * fMax / Nn; tab[i] = a; prev = r; } }
    const rollA = f => { const x = Math.max(0, Math.min(Nn - 1e-9, f / fMax * Nn)), i = Math.floor(x), u = x - i; return tab[i] * (1 - u) + tab[Math.min(Nn, i + 1)] * u; };
    m.baseSpeed = 1;
    // Brown's side view (No. 263): the screw D across, the cone B on it (large end to the left), the nut E in its standard, the roller C on top
    const yA = 0, xE = Lc + turns * p + 4, gy = -R0 - e - 4;
    m.drawUnder(R => { R.ground(-12, gy, xE + 16, gy); R.poly([[xE - 4, gy], [xE + 4, gy], [xE + 2, gy + 2], [xE + 1, yA - 2.5], [xE - 1, yA - 2.5], [xE - 2, gy + 2]], 'wood', 1); });
    m.drawOver(R => { const t = m.phase(), f = phi(t), x = adv(f), g = R.g, c = cen(f), yc = c[1];   // the cone's axis is seen at height yc (end view's vertical)
      // the screw: threads (stand still, since it screws through the fixed nut), its plain end at the left
      R.rect(-10 + x, yA - 1.2, 10, 2.4, 'steel', 1); const x0 = Lc + x, x1 = xE + 15; R.rect(x0, yA - 2, x1 - x0, 4, 'steel', 1);
      g.save(); g.beginPath(); g.rect(x0, yA - 2, x1 - x0, 4); g.clip(); for (let k = 0; k < 60; k++) { const xx = mod(0, p) + k * p; R.line(xx - p * 0.3, yA + 2, xx + p * 0.3, yA - 2, 0.9); } g.restore();
      R.rect(xE - 1.6, yA - 3, 3.2, 6, 'iron', 1); R.text('E', xE + 3, yA + 4, { size: 10 });
      // the cone, eccentric: its outline, and lines along it that turn with it (near side only)
      const outl = [[x, yc + R0], [x + Lc, yc + R1], [x + Lc, yc - R1], [x, yc - R0]]; R.poly(outl, 'iron', 1.2);
      for (let k = 0; k < 12; k++) { const a = f + k * TAU / 12; if (Math.cos(a) < 0.05) continue; R.line(x, yc + R0 * Math.sin(a), x + Lc, yc + R1 * Math.sin(a), 0.6); }
      // the roller C, edge on, on the cone at xC; its slide rod and the cross-head of the spring above
      const h = hOf(f), rx = xC; R.rect(rx - 1.4, h - rr, 2.8, 2 * rr, 'steel', 1.1); R.rect(rx - 0.5, h + rr, 1, 10, 'steel', 0.9); R.rect(rx - 3, h + rr + 10, 6, 1.2, 'steel', 0.9);
      R.text('C', rx + 3.4, h + rr + 7, { size: 11 }); R.text('B', x + 6, yc + R0 * 0.4, { size: 11 }); R.text('D', xE + 10, yA + 4, { size: 10 });
    });
    m.setView(...(o.view || [-12, gy - 3, xE + 16, R0 + e + 2 * rr + 16]));

    // checks (the same for both views)
    m.rel('the cone goes along one pitch per turn of the screw', mm => phi(mm.phase()), mm => adv(phi(mm.phase())), p / TAU, 1e-6, mm => mod(mm.phase(), T) < T / 2); // checked on the way out: over the whole cycle (out and back) the turns sum to nothing
    m.touch('C bears on the cone (centres R + rr apart in the section under it)', mm => { const f = phi(mm.phase()), c = cen(f); return Math.hypot(c[0], hOf(f) - c[1]) - Rsec(f) - rr; }, 1e-9);
    m.touch('C is turned without slipping', mm => { const f = phi(mm.phase()); if (f < 0.01 || f > fMax - 0.01) return 0; return (rollA(f + 0.004) - rollA(f - 0.004)) / 0.008 - rate(f); }, 0.01);
    m.touch('C stays on the cone', mm => { const u = xC - adv(phi(mm.phase())); return Math.max(0, -u + 1, u - Lc + 1); }, 1e-9);
    let up = 0, dn = 0; { let prev = hOf(0); for (let i = 1; i <= 720; i++) { const h = hOf(i / 720 * TAU); if (h > prev) up += h - prev; else dn += prev - h; prev = h; } }
    m.measure('C in the first turn', () => 'rises ' + up.toFixed(2) + ' mm, falls ' + dn.toFixed(2) + ' mm');
    m.analysis = { cycle: T, input: { label: 'Screw D', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI }, outputs: [{ force: false /* no force block: C rises and falls on the cone against its spring; its turning is the output */, label: 'Roller C, height', unit: 'mm', fn: mm => hOf(phi(mm.phase())) }, { label: 'Roller C, turned', unit: '°', fn: mm => rollA(phi(mm.phase())) * 180 / PI }], keys: ['travel', 'ratio'],
      notes: ['C is turned by friction alone: the torque it can pass is at most μ × the pressure holding it on the cone × its radius (about a tenth of the pressure × radius, dry); beyond that it slips, whatever the figures here say.'] };
  };
  S[263] = fn();
  S[263].params = [
    { key: 'R0', label: 'Cone, large end radius', min: 10, max: 20, step: 0.5, value: 15, unit: 'mm' },
    { key: 'R1', label: 'Cone, small end radius', min: 6, max: 12, step: 0.5, value: 7, unit: 'mm' },
    { key: 'e', label: 'Eccentricity (screw off the cone’s centre)', min: 0, max: 5.2, step: 0.1, value: 4.5, unit: 'mm' },
    { key: 'rr', label: 'Roller C radius', min: 2, max: 8, step: 0.1, value: 5, unit: 'mm' },
    { key: 'pitch', label: 'Pitch of the screw', min: 0.5, max: 3, step: 0.1, value: 1.9, unit: 'mm' }
  ];
  S[263].feasible = p => p.R1 >= p.R0 ? 'The cone must taper toward the screw’s nut.' : p.e > p.R1 - 2.5 ? 'The screw would come outside the cone’s small end.' : null;
  S[263].note = "The screw is turned three turns one way and then back so the scene repeats; going forward, the roller traces Brown\u2019s spiral on the cone.";
})();
