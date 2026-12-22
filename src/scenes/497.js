/* No. 497: fan-blower: blades on a shaft whirl the air drawn in at the centre of the casing out round a widening scroll and through the spout under pressure. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the casing seen from the side, a scroll widening round from the tongue by the spout to the spout itself at the
     bottom right; the shaft at the centre, the round opening in the casing's side about it (the eye), and three curved blades; his
     arrow shows them turning anticlockwise. The air comes in at the eye, passes out between the blades, carried round by them, and
     leaves their tips a little slower than the tips go; it runs on round the scroll, slower as it gets farther out (its speed × its
     distance from the shaft unchanged), which widens as more air is added to it, to leave by the spout, which
     continues the scroll's outer wall on a tangent. The air particles drawn follow that path; the scroll's radius grows evenly from
     the tongue round to the spout. */
  S[497] = m => {
    const { Rb, cl, wd, ri, q } = m.params, R0 = Rb + cl, R1 = R0 + wd, nb = 3, ph0 = -PI / 2;
    const rS = ph => R0 + (R1 - R0) * K.clamp((ph - ph0) / TAU, 0, 1);                              // the scroll's outer wall, from the tongue (−90°) round anticlockwise
    const rot = t => t;
    m.baseSpeed = 1.4;
    const rotor = m.kin(0, 0, 0, 2); rotor.label = 'fan';
    const blade = (() => { const o = [], ins = []; for (let i = 0; i <= 16; i++) { const f = i / 16, r = ri * 0.55 + (Rb - ri * 0.55) * f, a = -0.5 * f * f; o.push([r * Math.cos(a), r * Math.sin(a)]); ins.push([r * Math.cos(a - 0.08 * (1 - f) - 0.02), r * Math.sin(a - 0.08 * (1 - f) - 0.02)]); } return o.concat(ins.reverse()); })();
    m.draw(rotor, R => { for (let k = 0; k < nb; k++) { R.g.save(); R.g.rotate(k * TAU / nb); R.poly(blade, 'steel', 1); R.g.restore(); } R.circle(0, 0, ri * 0.6, 'iron', 1.1); R.circle(0, 0, 2.6, 'steel', 1); R.circle(0, 0, 1, 'paper', 0.8); });
    m.script(rotor, t => ({ x: 0, y: 0, a: rot(t) }));
    const Ls = R1 + 10;
    const wallPts = (() => { const o = []; for (let i = 0; i <= 120; i++) { const ph = ph0 + TAU * i / 120; o.push([rS(ph) * Math.cos(ph), rS(ph) * Math.sin(ph)]); } return o; })();
    // an air particle: out along the blade, round the scroll, out of the spout (positions as a function of its age)
    const r0 = ri * 0.55, tanB = (Rb - r0) / Rb, cr = q / 100 * Rb * tanB, T1 = (Rb * Rb - r0 * r0) / (2 * cr * Rb);
    // all per radian of the fan: cr the air's speed outward at the tips, tanB the slope of the blades there; Qf what passes, vS its speed in the spout
    const Qf = TAU * Rb * cr, vS = Qf / (R1 - R0), rA = ph => (Rb + rS(ph)) / 2, wA = ph => (1 - q / 100) * (Rb / rA(ph)) ** 2;
    const Tph = (() => { const o = [0]; for (let i = 1; i <= 120; i++) o.push(o[i - 1] + TAU / 120 / wA(ph0 + TAU * (i - 0.5) / 120)); return o; })();   // time from the tongue to each place in the scroll
    const tOf = u => { const x = u / TAU * 120, i = Math.min(119, Math.floor(x)); return Tph[i] + (x - i) * (Tph[i + 1] - Tph[i]); }, uOf = T => { let a = 0, b = 120; while (b - a > 1) { const c = (a + b) >> 1; if (Tph[c] <= T) a = c; else b = c; } return (a + (T - Tph[a]) / (Tph[b] - Tph[a])) / 120 * TAU; };
    const air = (a0, age) => { if (age < T1) { const r = Math.sqrt(r0 * r0 + 2 * cr * Rb * age), f = (r - r0) / (Rb - r0), ph = a0 + age - 0.5 * f * f; return [r * Math.cos(ph), r * Math.sin(ph), ph]; }
      const phL = a0 + T1 - 0.5, u0 = K.mod(phL - ph0, TAU), T = tOf(u0) + age - T1;
      if (T < Tph[120]) { const u = uOf(T), ph = phL + u - u0, near = Math.min(1, (age - T1) / 0.8), rr = Rb + (rA(ph0 + u) - Rb) * K.smooth(near); return [rr * Math.cos(ph), rr * Math.sin(ph), ph]; }
      const tS = T - Tph[120]; return [vS * tS, -(Rb + R1) / 2, phL + TAU - u0 + tS]; };
    const NP = 36, life = T1 + Tph[120] + (Ls + 4) / vS;
    const entry = k => (k % nb) * TAU / nb + 0.55 + 0.45 * (k * 0.618 % 1) * 2;                       // where a particle comes in, from the blade behind it
    m.drawUnder(R => { const g = R.g;
      R.poly(wallPts.concat([[Ls, -R1], [Ls, -R0], [0.01, -R0]]), 'paper', 1.4);
      R.rect(Ls, -R1 - 2.5, 1.8, R1 - R0 + 5, 'iron', 1.1);
      g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.circle(0, 0, ri, null, 0.9); g.restore(); R.text('eye', ri * 0.7, ri + 2.5, { size: 8 });
    });
    m.drawOver(R => { const t = m.phase(), g = R.g; g.save(); g.fillStyle = R.col('accent'); g.globalAlpha = 0.75;
      for (let k = 0; k < NP; k++) { const age = K.mod(t + k * life / NP, life), a = air(t - age + entry(k), age); if (a[0] > Ls + 1.5) continue; g.beginPath(); g.arc(a[0], a[1], 0.7, 0, TAU); g.fill(); }
      g.restore(); R.arrowArc(0, 0, R1 + 4, PI * 0.15, PI * 0.45); R.text('air out under pressure', Ls - 6, -R1 - 6, { size: 8.5 }); });
    // ---- what must hold
    m.touch('the blades clear the casing all round (tips inside the tongue’s radius)', () => Math.max(0, Rb + 1 - R0), 1e-9);
    m.touch('the scroll widens steadily in the direction the fan turns, and the spout carries its outer wall on a tangent', () => { let e = 0; for (let i = 1; i < wallPts.length; i++) { const a = Math.hypot(...wallPts[i]), b = Math.hypot(...wallPts[i - 1]); e = Math.max(e, b - a); } return e + Math.abs(wallPts[wallPts.length - 1][1] + R1) + Math.abs(wallPts[wallPts.length - 1][0]); }, 1e-6);
    m.touch('the air goes round the same way as the fan, never back', mm => { const t = mm.phase(); let e = 0; for (let k = 0; k < 6; k++) { const a0 = k * 1.1, age = K.mod(t + k, life - 0.02); e = Math.max(e, air(a0, age)[2] - air(a0, age + 0.01)[2]); } return Math.max(0, e); }, 1e-9);
    m.touch('the air never goes round faster than the blades that drive it', mm => { const t = mm.phase(); let e = 0; for (let k = 0; k < 6; k++) { const a0 = k * 1.1, age = K.mod(t + k, T1 + Tph[120] - TAU); const a = air(a0, age), b = air(a0, age + 0.01); if (b[0] < 0 || b[1] > -Rb) e = Math.max(e, (b[2] - a[2]) / 0.01 - 1); } return Math.max(0, e); }, 1e-6);
    m.touch('as much air leaves by the spout as passes the blades', () => vS * (R1 - R0) - TAU * Rb * cr, 1e-9);
    m.rel('the fan turns anticlockwise, as Brown’s arrow', mm => mm.phase(), rotor, 1, 1e-6);
    m.measure('Tip speed ÷ shaft speed', () => Rb.toFixed(0) + ' mm per radian');
    m.setView(-R1 - 8, -R1 - 9, Ls + 6, R1 + 8);
    m.analysis = {
      force: false, // no force block: the output is the path of the air, not a part carrying a load; the fan's load is the air's pressure and flow
      input: { label: 'Fan', unit: '°', fn: mm => rot(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Air delivered (for each mm of the fan’s width)', unit: 'mm²', fn: mm => Qf * mm.phase() }],
      keys: ['ratio'],
      extra: [{ label: 'Pressure raised, ÷ that with the spout shut', unit: '×', reduce: 'value', fn: () => 1 - q / 100 }, { label: 'Pressure raised at the same revolutions, ÷ that of a fan of 15 mm radius with the spout shut', unit: '×', reduce: 'value', fn: () => (Rb / 15) ** 2 * (1 - q / 100) },
        { label: 'Air’s speed in the spout ÷ blade tips’', unit: '×', reduce: 'value', fn: () => vS / Rb }],
      notes: ['The pressure a fan can raise goes as the square of the blades’ tip speed: twice the diameter at the same revolutions gives four times the pressure.', 'The scroll widens to take the air added along its length, so the air in it is not hurried; the spout turns part of what speed it has into pressure.', 'The more air is let through, the less the pressure: with blades leaning back, as here, it would fall to nothing at the most the fan could pass. This counts no losses in the casing.']
    };
  };
  S[497].params = [
    { key: 'Rb', label: 'Blade tips, radius', min: 13.5, max: 20, step: 0.5, value: 15, unit: 'mm' },
    { key: 'cl', label: 'Clearance between the blade tips and the tongue', min: 1.5, max: 6, step: 0.5, value: 3, unit: 'mm' },
    { key: 'wd', label: 'Widening of the scroll, tongue to spout', min: 6, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'ri', label: 'Eye (inlet), radius', min: 4, max: 10, step: 0.5, value: 7, unit: 'mm' },
    { key: 'q', label: 'Air let through, share of the most the fan could pass', min: 5, max: 20, step: 1, value: 12, unit: '%' }
  ];
})();
