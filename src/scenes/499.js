/* No. 499: Bourdon gauge: a bent tube of flattened section, fixed at the middle, straightens a little under pressure; its free ends work a toothed sector and pinion that turn the pointer. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, GO = window.MechKit.gearOutline;
  /* Brown's figure: the dial with the tube B behind it, bent round in a near circle, fixed at its middle C at the top and open there to
     the pressure; its two closed ends come down either side to the movement at the bottom, where a toothed sector gears with a
     pinion on the pointer's spindle. The tube's curvature here falls in proportion to the pressure (1/R → (1 − c·p)/R, its length and
     its fixing at C unchanged), so its ends spread outward. They are joined by two equal links to a pin running in an upright guide,
     which therefore moves exactly up and down (the two halves being alike); the pin works in a slot in the sector's tail, and the
     sector turns the pinion. The dial is graduated where the pointer actually stands at each pressure, as a gauge-maker would. */
  const memo = new Map(), outline = (z, r, md) => { const k = [z, r, md].join(); if (!memo.has(k)) { memo.set(k, GO(z, r, md)); if (memo.size > 20) memo.delete(memo.keys().next().value); } return memo.get(k); };
  const mph = (thA, zA, zB, ang) => ang + PI - (PI - zA * (ang - thA)) / zB;
  S[499] = m => {
    const { c, ll, Rs } = m.params, Rt = 22, th0 = 145 * PI / 180, Sl = Rt * th0, Cp = [0, Rt], zp = 10, rp = 2.5, md = 2 * rp / zp, zs = Math.round(2 * Rs / md), Rsx = md * zs / 2;
    const pmax = 100, p = t => pmax * (0.5 - 0.5 * Math.cos(t)), dp = t => Math.sin(t);
    const end = (pr, sg) => { const k = (1 - c * pr / pmax) / Rt; return [sg * Math.sin(k * Sl) / k, Rt - (1 - Math.cos(k * Sl)) / k]; };
    const arc = (pr, sg, s) => { const k = (1 - c * pr / pmax) / Rt; return [sg * Math.sin(k * s) / k, Rt - (1 - Math.cos(k * s)) / k]; };
    const pin = pr => { const E = end(pr, 1); return [0, E[1] + Math.sqrt(ll * ll - E[0] * E[0])]; };
    const Q = [(Rsx + rp) * Math.cos(-PI / 3), (Rsx + rp) * Math.sin(-PI / 3)];
    const psi = pr => { const P = pin(pr); return Math.atan2(P[1] - Q[1], P[0] - Q[0]); }, psi0 = psi(0);
    const angQO = Math.atan2(-Q[1], -Q[0]), S0 = 0.2, P0 = mph(S0, zs, zp, angQO);                 // sector and pinion phases
    const sect = pr => S0 + (K.mod(psi(pr) - psi0 + PI, TAU) - PI), pinA = pr => P0 - zs / zp * (sect(pr) - S0), ptr = pr => pinA(pr) - P0;
    m.baseSpeed = 0.45;
    const sector = m.kin(Q[0], Q[1], 0, 3); sector.label = 'toothed sector';
    const secPts = (() => { const o = []; const a0 = angQO - S0 - 1.1, a1 = angQO - S0 + 0.35; o.push([0, 0]); for (let i = 0; i <= 20; i++) { const a = a0 + (a1 - a0) * i / 20; o.push([(Rsx + 2 * md) * Math.cos(a), (Rsx + 2 * md) * Math.sin(a)]); } return o; })();
    const tailA = psi0 - S0, tailL = Math.hypot(pin(0)[0] - Q[0], pin(0)[1] - Q[1]);
    m.draw(sector, R => { const g = R.g; g.save(); R.path(secPts); g.clip(); R.gearBody(outline(zs, Rsx, md), Rsx, md, 'brass', 'solid', 0.1); g.restore(); R.poly(secPts.slice(1).concat([[0, 0]]), null, 0.8);
      g.save(); g.rotate(tailA); R.link(tailL + 3.5, 2.6, 'brass', [0], [tailL - 3, tailL + 2.5], []); g.restore(); R.circle(0, 0, 1.2, 'steel', 1); });
    m.script(sector, t => ({ x: Q[0], y: Q[1], a: sect(p(t)) }));
    const pinion = m.kin(0, 0, 0, 3); pinion.label = 'pinion (on the pointer’s spindle)';
    m.draw(pinion, R => R.gearBody(outline(zp, rp, md), rp, md, 'steel', 'solid', 0.5));
    m.script(pinion, t => ({ x: 0, y: 0, a: pinA(p(t)) }));
    const Rd = 34, aZero = PI * 1.25;                                                               // the pointer at 0 points down-left
    m.drawUnder(R => { const t = m.phase(), pr = p(t), g = R.g;
      R.circle(0, 0, Rd + 3, 'iron', 1.2); R.circle(0, 0, Rd, 'paper', 1);
      // the dial, graduated where the pointer stands
      for (let k = 0; k <= 50; k++) { const a = aZero + ptr(k * pmax / 50); const r0 = k % 5 === 0 ? Rd - 4 : Rd - 2.2; R.line(r0 * Math.cos(a), r0 * Math.sin(a), (Rd - 0.6) * Math.cos(a), (Rd - 0.6) * Math.sin(a), k % 5 === 0 ? 0.9 : 0.5);
        if (k % 10 === 0) R.text(String(k * 2), (Rd - 6.6) * Math.cos(a), (Rd - 6.6) * Math.sin(a), { size: 7.5, italic: false }); }
      // the tube: fixed in its socket at C, both halves bending round; tinted by the pressure in it
      for (const sg of [-1, 1]) { const pts = []; for (let i = 0; i <= 40; i++) pts.push(arc(pr, sg, Sl * i / 40)); R.polyline(pts, 'ink', 4.4); R.polyline(pts, 'steel', 3.2); g.save(); g.globalAlpha = 0.15 + 0.5 * pr / pmax; R.polyline(pts, 'accent', 1.2); g.restore();
        const E = end(pr, sg); R.circle(E[0], E[1], 1.3, 'steel', 1); }
      R.rect(-3, Rt - 2.5, 6, 6, 'brass', 1.1); R.text('C', 0, Rt + 0.5, { size: 10 }); R.text('B', 19, 8, { size: 10 });
      g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.line(-3.6, Rt, -3.6, -Rd - 6, 0.7); R.line(3.6, Rt, 3.6, -Rd - 6, 0.7); g.restore();
      R.rect(-3, -Rd - 14, 6, 11, 'brass', 1.1); R.rect(-1.6, -Rd - 26, 3.2, 12, 'steel', 1); R.text('from the boiler', 4, -Rd - 22, { size: 8, align: 'left' });
      // the upright guide for the links' pin
      const P = pin(0); R.rect(-1.3, P[1] - 7, 2.6, 9, 'paper', 0.7);
    });
    m.drawOver(R => { const t = m.phase(), pr = p(t), P = pin(pr), g = R.g;
      for (const sg of [-1, 1]) { const E = end(pr, sg); R.line(E[0], E[1], P[0], P[1], 2.4, 'ink'); R.line(E[0], E[1], P[0], P[1], 1.4, 'steel'); }
      R.circle(P[0], P[1], 0.9, 'paper', 0.8);
      g.save(); g.rotate(aZero + ptr(pr)); R.line(-5, 0, Rd - 5, 0, 1.6); R.poly([[Rd - 3, 0], [Rd - 6.5, 1.1], [Rd - 6.5, -1.1]], 'ink', 0.2); g.restore(); R.circle(0, 0, 1.4, 'iron', 1);
      R.text(pr.toFixed(0) + ' lb/in²', -6, -Rd - 14, { size: 10, align: 'right' }); });
    // ---- what must hold
    m.touch('the links stay their length and meet on the upright line (the pin in its guide)', mm => { const pr = p(mm.phase()), P = pin(pr); return Math.max(Math.abs(Math.hypot(end(pr, 1)[0] - P[0], end(pr, 1)[1] - P[1]) - ll), Math.abs(Math.hypot(end(pr, -1)[0] - P[0], end(pr, -1)[1] - P[1]) - ll), Math.abs(P[0])); }, 1e-9);
    m.touch('the pin stays in the sector’s slot', mm => { const pr = p(mm.phase()), P = pin(pr), a = sect(pr) + tailA, v = [P[0] - Q[0], P[1] - Q[1]], al = v[0] * Math.cos(a) + v[1] * Math.sin(a);
      return Math.abs(-v[0] * Math.sin(a) + v[1] * Math.cos(a)) + Math.max(0, tailL - 3 - al, al - tailL - 2.5); }, 1e-9);
    m.rel('the pinion turns the sector’s radius ÷ its own as fast, the other way', sector, pinion, -zs / zp, 1e-6, mm => dp(mm.phase()) > 0.05);
    m.touch('the pointer always moves clockwise as the pressure rises', mm => { const pr = p(mm.phase()); return Math.max(0, ptr(Math.min(pmax, pr + 0.5)) - ptr(Math.max(0, pr - 0.5))); }, 1e-12);
    const tooth = (thA, zA, thB, zB, ang) => { const f = zA * (ang - thA) / TAU + zB * (ang + PI - thB) / TAU - 0.5; return Math.abs(K.mod(f + 0.5, 1) - 0.5); };
    m.touch('the sector’s teeth interleave with the pinion’s', mm => { const pr = p(mm.phase()); return tooth(sect(pr), zs, pinA(pr), zp, angQO); }, 1e-6);
    m.touch('the sector’s teeth stay in mesh (it turns less than its toothed arc)', mm => Math.max(0, Math.max(sect(p(mm.phase())) - S0 - 1.05, S0 - sect(p(mm.phase())) - 0.3)), 1e-9);
    m.measure('Pointer travel, 0 to 100 lb', () => (-ptr(pmax) * 180 / PI).toFixed(0) + '°');
    m.setView(-Rd - 6, -Rd - 28, Rd + 6, Rd + 5);
    m.analysis = {
      input: { label: 'Pressure', unit: 'lb/in²', fn: mm => p(mm.phase()) }, cycle: TAU,
      outputs: [{ label: 'Pointer', unit: '°', fn: mm => -ptr(p(mm.phase())) * 180 / PI }, { label: 'Spread of the tube’s ends', unit: 'mm', fn: mm => 2 * end(p(mm.phase()), 1)[0] }],
      keys: ['ratio'],
      extra: [{ label: 'Pointer travel for the full pressure', unit: '°', reduce: 'value', fn: () => -ptr(pmax) * 180 / PI, warn: v => v > 330 ? 'The pointer would go more than a full turn round the dial.' : null }],
      notes: ['A tube of flattened section tends to round out under pressure, and in doing so to straighten; the movement of its ends is small, so the links (a toggle) and the sector and pinion multiply it many times.', 'The toggle makes the reading uneven; the dial is marked where the pointer stands at each pressure, not evenly.']
    };
  };
  S[499].params = [
    { key: 'c', label: 'Tube’s straightening at full pressure (fall in curvature)', min: 0.01, max: 0.045, step: 0.005, value: 0.04, unit: '' },
    { key: 'll', label: 'Links, tube end to the pin', min: 15.5, max: 22, step: 0.5, value: 15.5, unit: 'mm' },
    { key: 'Rs', label: 'Sector, pitch radius', min: 7.5, max: 12, step: 0.5, value: 11, unit: 'mm' }
  ];
  S[499].feasible = p => { const Rt = 22, k = (1 - p.c) / Rt, x = Math.sin(k * Rt * 145 * PI / 180) / k; return x >= p.ll - 0.2 ? 'The links are too short to reach across from the tube’s ends to the middle.' : null; };
})();
