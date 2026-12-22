/* No. 500: diaphragm ("Magdeburg") pressure gauge: a corrugated disk bulges under the pressure, and its centre, by a link, turns a toothed sector and the pointer's pinion. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, GO = window.MechKit.gearOutline;
  /* Brown gives a face view and a section: the corrugated disk A clamped between the flanges of a chamber under the dial case,
     the pressure let in below it, and the deflection of its centre passed to a toothed sector e gearing with a pinion on the pointer's
     spindle. Drawn here as one view: the dial (its centre cut away to show the movement behind it) and, below it, the disk's
     chamber in section, the disk lying flat with the gauge standing on its pipe. A rod rises from the disk's centre; a short link
     from its top lifts the tail of the sector, which turns the pinion clockwise. The disk's centre rises in proportion to the
     pressure (a thin plate within its elastic range); the dial is graduated where the pointer stands. */
  const memo = new Map(), outline = (z, r, md) => { const k = [z, r, md].join(); if (!memo.has(k)) { memo.set(k, GO(z, r, md)); if (memo.size > 20) memo.delete(memo.keys().next().value); } return memo.get(k); };
  const mph = (thA, zA, zB, ang) => ang + PI - (PI - zA * (ang - thA)) / zB;
  S[500] = m => {
    const { wmax, at, Rs } = m.params, zp = 10, rp = 2, md = 2 * rp / zp, zs = Math.round(2 * Rs / md), Rsx = md * zs / 2, Ll = 3.2;
    const pmax = 100, p = t => pmax * (0.5 - 0.5 * Math.cos(t)), dp = t => Math.sin(t);
    const Q = [(Rsx + rp) * Math.cos(-2 * PI / 3), (Rsx + rp) * Math.sin(-2 * PI / 3)], T0 = [Q[0] + at * Math.cos(-PI / 6), Q[1] + at * Math.sin(-PI / 6)];
    const xr = T0[0], yd = -40, ad = 15, w = pr => wmax * pr / pmax, yR = pr => T0[1] - Ll + w(pr);   // the rod (over the disk's centre); the disk's level and rise; the rod's top
    const Tof = pr => K.cc([xr, yR(pr)], Ll, Q, at, -1), psi = pr => { const T = Tof(pr); return Math.atan2(T[1] - Q[1], T[0] - Q[0]); }, psi0 = psi(0);
    const angQO = Math.atan2(-Q[1], -Q[0]), S0 = 0, P0 = mph(S0, zs, zp, angQO);
    const sect = pr => S0 + (psi(pr) - psi0), pinA = pr => P0 - zs / zp * (sect(pr) - S0), ptr = pr => pinA(pr) - P0;
    m.baseSpeed = 0.45;
    const tailA = psi0 - S0;
    const secPts = (() => { const o = [[0, 0]], a0 = angQO - S0 - 0.8, a1 = angQO - S0 + 0.8; for (let i = 0; i <= 20; i++) { const a = a0 + (a1 - a0) * i / 20; o.push([(Rsx + 2 * md) * Math.cos(a), (Rsx + 2 * md) * Math.sin(a)]); } return o; })();
    const sector = m.kin(Q[0], Q[1], 0, 3); sector.label = 'toothed sector e';
    m.draw(sector, R => { const g = R.g; g.save(); R.path(secPts); g.clip(); R.gearBody(outline(zs, Rsx, md), Rsx, md, 'brass', 'solid', 0.1); g.restore(); R.poly(secPts.slice(1).concat([[0, 0]]), null, 0.8);
      g.save(); g.rotate(tailA); R.link(at, 1.8, 'brass', [0, at], null, []); g.restore(); R.circle(0, 0, 0.9, 'steel', 0.9); });
    m.script(sector, t => ({ x: Q[0], y: Q[1], a: sect(p(t)) }));
    const pinion = m.kin(0, 0, 0, 3); pinion.label = 'pinion (on the pointer’s spindle)';
    m.draw(pinion, R => R.gearBody(outline(zp, rp, md), rp, md, 'steel', 'solid', 0.4));
    m.script(pinion, t => ({ x: 0, y: 0, a: pinA(p(t)) }));
    const Rd = 27, Rc = 15, aZero = PI * 1.25;
    const disk = (pr) => { const o = []; for (let i = 0; i <= 60; i++) { const r = -ad + 2 * ad * i / 60, u = Math.abs(r) / ad; o.push([xr + r, yd + w(pr) * (1 - u * u) ** 2 + 0.45 * Math.sin(u * 5 * PI) * (1 - u)]); } return o; };
    m.drawUnder(R => { const t = m.phase(), pr = p(t), g = R.g;
      // the dial: its ring and graduations, its centre cut away
      R.circle(0, 0, Rd + 3, 'iron', 1.2); g.beginPath(); g.arc(0, 0, Rd, 0, TAU); g.arc(0, 0, Rc, 0, TAU, true); R.fillStroke('paper', 1);
      g.save(); g.globalAlpha = 0.35; R.circle(0, 0, Rc, 'paper', 0.6); g.restore(); R.text('cut away', 0, Rc - 3, { size: 7 });
      for (let k = 0; k <= 50; k++) { const a = aZero + ptr(k * pmax / 50), r0 = k % 5 === 0 ? Rd - 4 : Rd - 2.2; R.line(r0 * Math.cos(a), r0 * Math.sin(a), (Rd - 0.6) * Math.cos(a), (Rd - 0.6) * Math.sin(a), k % 5 === 0 ? 0.9 : 0.5);
        if (k % 10 === 0) R.text(String(k * 2), (Rd - 7.5) * Math.cos(a), (Rd - 7.5) * Math.sin(a), { size: 7.5, italic: false }); }
      // the neck and the disk's chamber, in section
      g.save(); g.translate(xr, 0);
      const yc = yd, fl = 2.2; R.rect(-3.4, yc + 2.4, 1.4, -Rd - 3 - yc - 2.4, 'iron', 1); R.rect(2, yc + 2.4, 1.4, -Rd - 3 - yc - 2.4, 'iron', 1);
      R.poly([[-ad - 4, yc + 0.8], [ad + 4, yc + 0.8], [ad + 4, yc + 0.8 + fl], [3.4, yc + 0.8 + fl], [3.4, yc + 2.4 + 0.6], [-3.4, yc + 2.4 + 0.6], [-3.4, yc + 0.8 + fl], [-ad - 4, yc + 0.8 + fl]], 'iron', 1); R.hatchRect(-ad - 4, yc + 0.8, 2 * ad + 8, fl, 1.4);
      const bowl = [[-ad - 4, yc - 0.8], [-ad - 4, yc - 3], [-ad + 2, yc - 3], [-3, yc - 7], [-3, yc - 16], [3, yc - 16], [3, yc - 7], [ad - 2, yc - 3], [ad + 4, yc - 3], [ad + 4, yc - 0.8]];
      g.save(); g.globalAlpha = 0.15 + 0.45 * pr / pmax; R.poly([[-ad, yc - 0.6], [ad, yc - 0.6], [ad - 2, yc - 2.4], [-1.8, yc - 6.6], [-1.8, yc - 16], [1.8, yc - 16], [1.8, yc - 6.6], [-ad + 2, yc - 2.4]], 'accent', 0.1); g.restore();
      R.poly(bowl.concat([[ad + 4 - 0.01, yc - 0.8]]), null, 1.1); R.polyline([[-1.8, yc - 16], [-1.8, yc - 6.6], [-ad + 2, yc - 2.2], [-ad, yc - 0.6]], 'ink', 0.8); R.polyline([[1.8, yc - 16], [1.8, yc - 6.6], [ad - 2, yc - 2.2], [ad, yc - 0.6]], 'ink', 0.8);
      R.text('from the boiler', 5, yc - 14, { size: 8, align: 'left' }); R.text('A', -ad + 5, yc + 5, { size: 10 }); g.restore();
    });
    m.drawOver(R => { const t = m.phase(), pr = p(t), g = R.g, T = Tof(pr), yr = yR(pr);
      R.polyline(disk(pr), 'ink', 2.2); R.polyline(disk(pr), 'steel', 1.2);
      R.rect(xr - 0.7, yd + w(pr), 1.4, yr - yd - w(pr), 'steel', 0.8); R.circle(xr, yr, 0.7, 'paper', 0.6);
      R.line(xr, yr, T[0], T[1], 1.8, 'ink'); R.line(xr, yr, T[0], T[1], 1, 'steel'); R.circle(T[0], T[1], 0.6, 'paper', 0.6);
      g.save(); g.rotate(aZero + ptr(pr)); R.line(-5, 0, Rd - 5, 0, 1.6); R.poly([[Rd - 3, 0], [Rd - 6.5, 1.1], [Rd - 6.5, -1.1]], 'ink', 0.2); g.restore(); R.circle(0, 0, 1.3, 'iron', 1);
      R.text('e', Q[0] - 3, Q[1] + 3, { size: 9 }); R.text(pr.toFixed(0) + ' lb/in²', 0, Rd + 7, { size: 9 }); });
    // ---- what must hold
    m.touch('the link keeps its length between the rod’s top and the sector’s tail', mm => { const pr = p(mm.phase()), T = Tof(pr); return Math.abs(Math.hypot(T[0] - xr, T[1] - yR(pr)) - Ll) + Math.abs(Math.hypot(T[0] - Q[0], T[1] - Q[1]) - at); }, 1e-9);
    m.rel('the rod rises with the disk’s centre', mm => w(p(mm.phase())), mm => yR(p(mm.phase())), 1, 1e-9, mm => dp(mm.phase()) > 0.05);
    m.rel('the pinion turns the sector’s radius ÷ its own as fast, the other way', sector, pinion, -zs / zp, 1e-6, mm => dp(mm.phase()) > 0.05);
    m.touch('the pointer moves clockwise as the pressure rises', mm => { const pr = p(mm.phase()); return Math.max(0, ptr(Math.min(pmax, pr + 0.5)) - ptr(Math.max(0, pr - 0.5))); }, 1e-12);
    const tooth = (thA, zA, thB, zB, ang) => { const f = zA * (ang - thA) / TAU + zB * (ang + PI - thB) / TAU - 0.5; return Math.abs(K.mod(f + 0.5, 1) - 0.5); };
    m.touch('the sector’s teeth interleave with the pinion’s and stay in mesh', mm => { const pr = p(mm.phase()); return tooth(sect(pr), zs, pinA(pr), zp, angQO) + Math.max(0, Math.abs(sect(pr) - S0) - 0.72); }, 1e-6);
    m.measure('Pointer travel, 0 to 100 lb', () => (-ptr(pmax) * 180 / PI).toFixed(0) + '°');
    m.setView(Math.min(-Rd - 8, xr - ad - 8), yd - 20, Math.max(Rd + 8, xr + ad + 8), Rd + 11);
    m.analysis = {
      input: { label: 'Pressure', unit: 'lb/in²', fn: mm => p(mm.phase()) }, cycle: TAU,
      outputs: [{ label: 'Pointer', unit: '°', fn: mm => -ptr(p(mm.phase())) * 180 / PI }, { label: 'Disk’s centre rises', unit: 'mm', fn: mm => w(p(mm.phase())) }],
      keys: ['ratio'],
      extra: [{ label: 'Pointer travel for the full pressure', unit: '°', reduce: 'value', fn: () => -ptr(pmax) * 180 / PI, warn: v => v > 330 ? 'The pointer would go more than a full turn round the dial.' : null }],
      notes: ['The corrugations let the disk bulge further, and more nearly in proportion to the pressure, than a flat plate would for the same stress.', 'The short tail of the sector and the sector-and-pinion multiply the disk’s small movement many times over.']
    };
  };
  S[500].params = [
    { key: 'wmax', label: 'Rise of the disk’s centre at full pressure', min: 0.8, max: 1.8, step: 0.1, value: 1.6, unit: 'mm' },
    { key: 'at', label: 'Sector’s tail, pivot to link', min: 2.4, max: 4, step: 0.1, value: 2.6, unit: 'mm' },
    { key: 'Rs', label: 'Sector, pitch radius', min: 8, max: 13, step: 0.5, value: 11, unit: 'mm' }
  ];
})();
