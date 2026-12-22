/* No. 481: wet gas meter: a drum of four compartments turning in water; the gas, let in at the centre above the water, fills each compartment as it rises out of the water and is driven out of it as it sinks again, turning the drum. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the case A, water above the centre; the drum of four compartments B with inlets round the central pipe a, which
     brings the gas in through the hollow journal and turns up to open above the water; the drum turning as his arrow shows
     (anticlockwise here). Worked out so the meter is honest: each compartment has its inlet slot in the inner wall, at the leading end
     of the partition ahead of it, and its outlet slot in the rim, at the trailing partition's outer end. A slot is open when it is above
     the water. The inner wall's radius and the partitions' slant are chosen so that a compartment's inlet is open exactly while it is
     rising out of the water (the gas filling the room above the water in it), its outlet exactly while it sinks (the gas being driven
     out to the case's top and away), and never both: no gas passes unmeasured. The gas's slight excess pressure on the rising side
     is what turns the drum. Each compartment passes its greatest gas volume once a turn; the dial-work counts the turns. */
  S[481] = m => {
    const { ri, h, nC } = m.params, Rc = 30, R = 26, ws = 0.04;
    // the partitions' slant follows from the water level: just enough for a compartment's outlet to come out of the water 3° after its inlet has gone under
    const Dr = PI - TAU / nC - Math.asin(h / R) - Math.asin(h / ri) + 0.05, hm = h + Math.min(3, (ri - h) * 0.35);   // hm: the gas pipe's mouth
    const th = t => t;
    const part = (a) => { const o = []; for (let i = 0; i <= 24; i++) { const s = i / 24, r = ri + (R - ri) * s, an = a + Dr / 2 - Dr * s; o.push([r * Math.cos(an), r * Math.sin(an)]); } return o; };
    const compPoly = k => { const a0 = k * TAU / nC, a1 = a0 + TAU / nC, P = part(a0).slice(); for (let i = 1; i < 16; i++) { const an = a0 - Dr / 2 + i / 16 * (a1 - a0); P.push([R * Math.cos(an), R * Math.sin(an)]); }
      P.push(...part(a1).reverse()); for (let i = 15; i > 0; i--) { const an = a0 + Dr / 2 + i / 16 * (a1 - a0); P.push([ri * Math.cos(an), ri * Math.sin(an)]); } return P; };
    const polys = Array.from({ length: nC }, (_, k) => compPoly(k));
    const rotP = (P, a) => { const c = Math.cos(a), s = Math.sin(a); return P.map(([x, y]) => [x * c - y * s, x * s + y * c]); };
    const clip = P => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = a[1] > h, ib = b[1] > h; if (ia) o.push(a); if (ia !== ib) { const f = (h - a[1]) / (b[1] - a[1]); o.push([a[0] + f * (b[0] - a[0]), h]); } } return o; };
    const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
    const gasA = (k, a) => area(clip(rotP(polys[k], a)));
    const inAng = k => (k + 1) * TAU / nC + Dr / 2 - ws / 2, outAng = k => k * TAU / nC - Dr / 2 + ws / 2;       // slot middles, in the drum
    const inOpen = (k, a) => ri * Math.sin(inAng(k) + a) > h, outOpen = (k, a) => R * Math.sin(outAng(k) + a) > h;
    let Amax = 0; for (let i = 0; i < 360; i++) Amax = Math.max(Amax, gasA(0, i / 360 * TAU));
    const passed = t => nC * Amax * th(t) / TAU;
    m.baseSpeed = 0.35;
    const drum = m.kin(0, 0, 0, 2); drum.label = 'drum';
    m.draw(drum, R2 => { const g = R2.g;
      for (let k = 0; k < nC; k++) { R2.polyline(part(k * TAU / nC), 'ink', 1.6); }
      // the rim and the inner wall, with their slots
      for (let k = 0; k < nC; k++) { const a0 = outAng(k) + ws / 2, a1 = a0 + TAU / nC - ws; g.beginPath(); g.arc(0, 0, R, a0, a1); g.strokeStyle = R2.col('ink'); g.lineWidth = R2.lw(2); g.stroke();
        const b0 = inAng(k) + ws / 2, b1 = b0 + TAU / nC - ws; g.beginPath(); g.arc(0, 0, ri, b0, b1); g.stroke(); }
      R2.circle(0, 0, 3, 'iron', 1); });
    m.script(drum, t => ({ x: 0, y: 0, a: th(t) }));
    m.drawUnder(R2 => { const g = R2.g; R2.circle(0, 0, Rc + 1.6, 'iron', 1.2); R2.circle(0, 0, Rc, 'paper', 1);
      g.save(); R2.path(K.arcPts(0, 0, Rc, 0, TAU, 72)); g.clip(); g.globalAlpha = 0.35; g.fillStyle = R2.col('water'); g.fillRect(-Rc, -Rc, 2 * Rc, Rc + h); g.restore();
      R2.line(-Rc, h, Rc, h, 0.8, 'water');
      R2.poly([[-12, -Rc - 1], [-14, -Rc - 6], [14, -Rc - 6], [12, -Rc - 1]], 'iron', 1); R2.text('A', -Rc - 2, -h - 11, { size: 11 });
      R2.rect(Rc * 0.55, Rc * 0.83, 3, 8, 'iron', 1); R2.text('out to the burners', Rc * 0.55 + 4, Rc * 0.83 + 7, { size: 8, align: 'left' }); });
    m.drawOver(R2 => { const t = m.phase(), a = th(t), g = R2.g;
      for (let k = 0; k < nC; k++) { const P = rotP(polys[k], a), gas = clip(P), io = inOpen(k, a), oo = outOpen(k, a);
        if (gas.length > 2) fillA(R2, gas, io ? 'accent' : oo ? 'band' : 'paper', io ? 0.4 : oo ? 0.25 : 0.5);
        const am = a + (k + 0.5) * TAU / nC, rm = (R + ri) / 2; R2.text('B', rm * Math.cos(am), rm * Math.sin(am) - 1, { size: 9 }); }
      // the gas pipe a: in through the journal, turned up to open above the water
      R2.rect(-Rc - 8, -1, Rc + 8, 2, 'steel', 0.9); R2.rect(-1, -1, 2, hm + 1, 'steel', 0.9); R2.text('a', -Rc - 6, 3, { size: 10 });
      const ya = Math.min(ri - 0.6, h + 8.4); R2.line(0, hm, 0, ya - 1.4, 1.2, 'accent'); R2.poly([[0, ya], [-0.9, ya - 1.8], [0.9, ya - 1.8]], 'accent', 0.2);
      R2.arrowArc(0, 0, Rc - 2, -0.55, -0.15);
      R2.text('gas measured: ' + passed(t).toFixed(0) + ' mm³ for each mm of drum length', 0, -Rc - 10, { size: 9 }); });
    // ---- what must hold
    m.touch('no compartment is ever open to the inlet and the outlet at once (no gas passes unmeasured)', mm => { const a = th(mm.phase()); let e = 0; for (let k = 0; k < nC; k++) if (inOpen(k, a) && outOpen(k, a)) e = 1; return e; }, 1e-9);
    m.touch('the gas room in a compartment grows only while its inlet is open and shrinks only while its outlet is open (in the 3° when both are under water it scarcely changes, by under 8% per radian: less than a half of one per cent)', mm => { const a = th(mm.phase()); let e = 0;
      for (let k = 0; k < nC; k++) { const d = (gasA(k, a + 0.01) - gasA(k, a - 0.01)) / 0.02 / Amax; e = Math.max(e, inOpen(k, a) ? Math.max(0, -d) : outOpen(k, a) ? Math.max(0, d) : Math.abs(d)); } return e; }, 0.08);
    m.rel('the dial counts every compartment’s worth of gas once a turn', drum, mm => passed(mm.phase()), nC * Amax / TAU, 1e-6);
    m.measure('Gas per turn', () => (nC * Amax).toFixed(0) + ' mm³ for each mm of drum length');
    m.setView(-Rc - 10, -Rc - 13, Rc + 22, Rc + 10);
    m.analysis = {
      input: { label: 'Drum', unit: '°', fn: mm => th(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Gas room in compartment 1', unit: 'mm²', fn: mm => gasA(0, th(mm.phase())) }],
      keys: ['travel'],
      extra: [{ label: 'Gas per turn, for each mm of drum length', unit: 'mm³', reduce: 'value', fn: () => nC * Amax }, { label: 'Slant of the partitions, inner end ahead', unit: '°', reduce: 'value', fn: () => Dr * 180 / PI }],
      notes: ['The water level must be kept exactly: higher, and each compartment holds less gas (the meter reads too much); lower, and the inlet and outlet can come above the water together and let gas through unmeasured. (Moving the level here re-cuts the partitions to suit it.)', 'The inner wall’s radius and the slant of the partitions settle when each slot comes out of the water; the slant is worked out here so that each compartment’s inlet is open just while it rises and its outlet just while it sinks.']
    };
  };
  S[481].params = [
    { key: 'h', label: 'Water level above the centre', min: 4, max: 9, step: 0.5, value: 6.5, unit: 'mm' },
    { key: 'ri', label: 'Inner wall (inlet slots), radius', min: 12, max: 20, step: 0.5, value: 15, unit: 'mm' },
    { key: 'nC', label: 'Compartments', min: 3, max: 6, step: 1, value: 4, unit: '' }
  ];
  S[481].note = 'Brown’s partitions curl in towards the centre; here they are straight slanting spirals, with the inner wall at about 0.6 of the drum’s radius, which is what makes each compartment’s inlet open exactly while it rises and its outlet while it sinks.';
})();
