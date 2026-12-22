/* No. 262: eccentric cone and friction roller (end view). The cone, fast on a screw off its centre, turns and creeps along; the roller pressed on it rises and falls and is turned by it. */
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
     This is the end view: the cone is drawn as its section under the roller, which grows smaller as the cone creeps along. */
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
    // Brown's end view (No. 262): the cone's section under the roller, the screw D off its centre, the roller C on top, a pedestal below
    const cone = m.kin(0, 0, 0, 1); cone.label = 'cone B';
    m.draw(cone, R => { const f = phi(m.phase()), Rs = Rsec(f); R.circle(0, -e, Rs, 'iron', 1.2); R.circle(0, -e, R0 + 0.01, null, 0.4); R.line(0, -e + Rs * 0.35, 0, -e + Rs * 0.85, 1.4); R.circle(0, 0, 4.5, 'iron', 1.1); R.circle(0, 0, 1, 'paper', 1); });
    m.script(cone, t => ({ x: 0, y: 0, a: phi(t) }));
    const rol = m.kin(0, 0, 0, 2); rol.label = 'roller C';
    m.draw(rol, R => { R.circle(0, 0, rr, 'steel', 1.2); R.circle(0, 0, rr - 0.9, null, 0.6); R.circle(0, 0, 0.8, 'paper', 1); R.line(1.2, 0, rr - 1.2, 0, 1.3); });
    m.script(rol, t => { const f = phi(t); return { x: 0, y: hOf(f), a: rollA(f) }; });
    m.drawUnder(R => { const y0 = -e - R0 - 3; R.ground(-R0 - 4, y0, R0 + 4, y0); R.poly([[-7, y0], [7, y0], [7, y0 + 1], [3, y0 + 2], [3, 0], [-3, 0], [-3, y0 + 2], [-7, y0 + 1]], 'wood', 1); R.circle(0, 0, 3.6, 'wood', 1); });
    m.drawOver(R => { const t = m.phase(), f = phi(t), h = hOf(f); R.rect(-1, h + rr + 0.4, 2, 9, 'steel', 0.9); R.text('C', 2.6, h, { size: 11 }); const c = cen(f); R.text('B', c[0] + 2, c[1] + Rsec(f) * 0.55, { size: 11 }); R.text('D', 0, -3, { size: 10 });
      R.arrowArc(0, 0, 3.2, -0.6, 0.6); });
    m.setView(...(o.view || [-R0 - e - 6, -e - R0 - 6, R0 + e + 6, R0 + e + 2 * rr + 12]));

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
  S[262] = fn();
  S[262].params = [
    { key: 'R0', label: 'Cone, large end radius', min: 10, max: 20, step: 0.5, value: 15, unit: 'mm' },
    { key: 'R1', label: 'Cone, small end radius', min: 6, max: 12, step: 0.5, value: 7, unit: 'mm' },
    { key: 'e', label: 'Eccentricity (screw off the cone’s centre)', min: 0, max: 5.2, step: 0.1, value: 4.5, unit: 'mm' },
    { key: 'rr', label: 'Roller C radius', min: 2, max: 8, step: 0.1, value: 5, unit: 'mm' },
    { key: 'pitch', label: 'Pitch of the screw', min: 0.5, max: 3, step: 0.1, value: 1.9, unit: 'mm' }
  ];
  S[262].feasible = p => p.R1 >= p.R0 ? 'The cone must taper toward the screw’s nut.' : p.e > p.R1 - 2.5 ? 'The screw would come outside the cone’s small end.' : null;
  S[262].note = "Brown gives no text for this figure; it is the end view of No. 263. The screw is turned three turns one way and then back so the scene repeats; the screw is set a little less far off the cone’s centre than Brown draws it, so that it stays inside the small end.";
})();
