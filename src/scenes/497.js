/* No. 497: fan-blower: blades on a shaft whirl the air drawn in at the centre of the casing out round a widening scroll and through the spout under pressure. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the casing seen from the side, a scroll widening round from the tongue by the spout to the spout itself at the
     bottom right; the shaft at the centre, the round opening in the casing's side about it (the eye), and three curved blades; his
     arrow shows them turning anticlockwise. The air comes in at the eye, is flung out along the blades (its path curving forward as
     the blades carry it round), and runs on round the scroll, which widens as more air is added to it, to leave by the spout, which
     continues the scroll's outer wall on a tangent. The air particles drawn follow that path; the scroll's radius grows evenly from
     the tongue round to the spout. */
  S[497] = m => {
    const { Rb, R0, R1, ri } = m.params, nb = 3, ph0 = -PI / 2;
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
    const T1 = 0.7, w2 = 1.6, vS = 12;
    const air = (a0, age) => { if (age < T1) { const f = age / T1, r = ri * 0.5 + (Rb - ri * 0.5) * f, ph = a0 + 1.0 * f; return [r * Math.cos(ph), r * Math.sin(ph), ph]; }
      const phL = a0 + 1.0, phE = ph0 + TAU * Math.ceil((phL - ph0) / TAU - 1e-9) + 0 * TAU, phEnd = phE <= phL ? phE + TAU : phE, ph = phL + w2 * (age - T1);
      if (ph < phEnd) { const rr = (Rb + rS(ph0 + K.mod(ph - ph0, TAU) + (K.mod(ph - ph0, TAU) < 1e-9 ? TAU : 0))) / 2; return [rr * Math.cos(ph), rr * Math.sin(ph), ph]; }
      const tS = age - T1 - (phEnd - phL) / w2, y = -(Rb + R1) / 2; return [vS * tS, y, phEnd + tS]; };
    const NP = 18, life = T1 + TAU / w2 + 2.4;
    m.drawUnder(R => { const g = R.g;
      R.poly(wallPts.concat([[Ls, -R1], [Ls, -R0], [0.01, -R0]]), 'paper', 1.4);
      R.rect(Ls, -R1 - 2.5, 1.8, R1 - R0 + 5, 'iron', 1.1);
      g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.circle(0, 0, ri, null, 0.9); g.restore(); R.text('eye', ri * 0.7, ri + 2.5, { size: 8 });
    });
    m.drawOver(R => { const t = m.phase(), g = R.g; g.save(); g.fillStyle = R.col('accent'); g.globalAlpha = 0.75;
      for (let k = 0; k < NP; k++) { const age = K.mod(t + k * life / NP, life), a0 = K.mod(k * 2.39, TAU), q = air(a0, age); if (q[0] > Ls + 2) continue; g.beginPath(); g.arc(q[0], q[1], 0.7, 0, TAU); g.fill(); }
      g.restore(); R.arrowArc(0, 0, R1 + 4, PI * 0.15, PI * 0.45); R.text('air out under pressure', Ls - 6, -R1 - 6, { size: 8.5 }); });
    // ---- what must hold
    m.touch('the blades clear the casing all round (tips inside the tongue’s radius)', () => Math.max(0, Rb + 1 - R0), 1e-9);
    m.touch('the scroll widens steadily in the direction the fan turns, and the spout carries its outer wall on a tangent', () => { let e = 0; for (let i = 1; i < wallPts.length; i++) { const a = Math.hypot(...wallPts[i]), b = Math.hypot(...wallPts[i - 1]); e = Math.max(e, b - a); } return e + Math.abs(wallPts[wallPts.length - 1][1] + R1) + Math.abs(wallPts[wallPts.length - 1][0]); }, 1e-6);
    m.touch('the air goes round the same way as the fan, never back', mm => { const t = mm.phase(); let e = 0; for (let k = 0; k < 6; k++) { const a0 = k * 1.1, age = K.mod(t + k, life - 2.4); e = Math.max(e, air(a0, age)[2] - air(a0, age + 0.01)[2]); } return Math.max(0, e); }, 1e-9);
    m.rel('the fan turns anticlockwise, as Brown’s arrow', mm => mm.phase(), rotor, 1, 1e-6);
    m.measure('Tip speed ÷ shaft speed', () => Rb.toFixed(0) + ' mm per radian');
    m.setView(-R1 - 8, -R1 - 9, Ls + 6, R1 + 8);
    m.analysis = {
      force: false, // no force block: the output is the path of the air, not a part carrying a load; the fan's load is the air's pressure and flow
      input: { label: 'Fan', unit: '°', fn: mm => rot(mm.phase()) * 180 / PI },
      outputs: [{ label: 'An air particle’s distance from the shaft', unit: 'mm', fn: mm => { const q = air(0, K.mod(mm.phase(), life)); return Math.hypot(q[0], q[1]); } }],
      keys: ['travel'],
      extra: [{ label: 'Pressure at no flow ∝ (tip speed)²: tip radius squared', unit: 'mm²', reduce: 'value', fn: () => Rb * Rb }, { label: 'Scroll’s widening, tongue to spout', unit: 'mm', reduce: 'value', fn: () => R1 - R0 }],
      notes: ['The pressure a fan can raise goes as the square of the blades’ tip speed: twice the diameter at the same revolutions gives four times the pressure.', 'The scroll widens to take the air added along its length, so the air in it keeps roughly an even speed; the spout turns that speed into pressure.']
    };
  };
  S[497].params = [
    { key: 'Rb', label: 'Blade tips, radius', min: 10, max: 20, step: 0.5, value: 15, unit: 'mm' },
    { key: 'R0', label: 'Scroll at the tongue, radius', min: 14, max: 24, step: 0.5, value: 18, unit: 'mm' },
    { key: 'R1', label: 'Scroll at the spout, radius', min: 20, max: 34, step: 0.5, value: 28, unit: 'mm' },
    { key: 'ri', label: 'Eye (inlet), radius', min: 4, max: 10, step: 0.5, value: 7, unit: 'mm' }
  ];
  S[497].feasible = p => p.Rb + 1 > p.R0 ? 'The blades would strike the tongue: make the scroll larger or the blades shorter.' : p.R1 <= p.R0 + 2 ? 'The scroll must widen towards the spout.' : p.ri >= p.Rb - 3 ? 'The eye is as large as the fan.' : null;
})();
