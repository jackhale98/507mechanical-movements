/* No. 491: capstan: the rope is hauled in on the barrel by bars in the head; a pawl on its foot, working in a circular ratchet on the deck, stops it turning back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure, in elevation: the head with its bar-holes and a bar through it, the waisted barrel with the rope's turns on it and the
     rope leading off to the right, the foot with its pawl, and the ratchet ring on the deck, its teeth on top. Here the crew walk the
     bars round so the front of the barrel moves to the left, hauling the rope in (rb per radian); then they rest, the rope's pull turns
     the capstan back until a pawl drops against a tooth's upright face, and they walk on. The pawls (four, at quarter turns) ride on the
     sloping backs of the fixed teeth: each tip is put on the tooth surface by solving its length from its pivot on the foot. A point at
     angle psi round the axis shows at x = r sin(psi) and is in front when cos(psi) > 0; the rope leads off obliquely (away to the right),
     so it leaves the barrel's front at x = rb sin 60°. */
  S[491] = m => {
    const { nt, rb, Lb } = m.params, np = 4, P = TAU / nt, Hn = 2.2, Rr = 17, y0 = 2.6, yp = y0 + 5.2, Lp = Math.hypot(5.2, 5.2) * 1.02;
    const h = psi => Hn * (1 - K.mod(psi, P) / P);                                           // tooth surface: rises as psi falls, upright face at multiples of P
    const tip = psiP => { let d = 0.25; for (let k = 0; k < 30; k++) { const dz = yp - (y0 + h(psiP + d)), c = Math.sqrt(Math.max(1e-9, Lp * Lp - dz * dz)); d = 2 * Math.asin(Math.min(1, c / (2 * Rr))); } return { psi: psiP + d, y: y0 + h(psiP + d) }; };
    const d0 = (() => { let d = 0.25; for (let k = 0; k < 30; k++) { const dz = yp - y0, c = Math.sqrt(Lp * Lp - dz * dz); d = 2 * Math.asin(c / (2 * Rr)); } return d; })();   // the tip's lead at the foot of a face
    const haul = 1.7, Th = 1.0, Tr = 0.35, Tc = Th + Tr;                                         // per stroke: radians hauled; time hauling, resting
    const starts = [0], NB = 2;                                                                            // capstan angle at the start of each stroke (angles fall as it hauls)
    const backOff = th => { let best = 1e9; for (let k = 0; k < np; k++) { const pp = th + k * TAU / np, tgt = Math.ceil((pp + d0) / P - 1e-9) * P - d0; best = Math.min(best, tgt - pp); } return best; };
    const startOf = c => { while (starts.length <= c) { const s = starts[starts.length - 1] - haul; starts.push(s + backOff(s)); } return starts[c]; };
    const st = t => { const tt = t / 1.0, c = Math.floor(tt / Tc), u = tt - c * Tc, s0 = startOf(Math.max(0, c + NB));   // NB strokes are taken as done before t = 0
      if (u < Th) { const f = u / Th, w = f < 0.15 ? f * f / 0.3 : f > 0.85 ? 0.85 - (1 - f) * (1 - f) / 0.3 : f - 0.075; return { th: s0 - haul * w / 0.85, haul: true, back: false }; }
      const e = s0 - haul, b = backOff(e); return { th: e + b * K.smooth((u - Th) / (Tr * 0.6)), haul: false, back: u - Th < Tr * 0.6 }; };
    const th = t => st(t).th;
    const ybot = yp + 1, yb0 = 9, yb1 = 34, yh = 38, rh = rb + 4.5, yr = 22;
    const rAt = y => rb + 3.2 * Math.pow(Math.abs(y - (yb0 + yb1) / 2) / ((yb1 - yb0) / 2), 2);  // the waisted barrel
    m.baseSpeed = 0.55;
    const cap = m.kin(0, 0, 0, 0); cap.label = 'capstan'; m.script(cap, t => ({ x: 0, y: 0, a: th(t) }));   // its pose, for the checker
    m.drawUnder(R => { const t = m.phase(), a = th(t), g = R.g;
      R.ground(-Lb - 6, 0, Lb + 8, 0);
      // the ratchet ring on the deck, teeth on top (fixed)
      const top = []; for (let i = 0; i <= 360; i++) { const ps = -PI / 2 + i / 360 * PI; top.push([Rr * Math.sin(ps), y0 + h(ps)]); }
      R.poly([[-Rr - 1.5, 0], [-Rr - 1.5, y0]].concat(top, [[Rr + 1.5, y0], [Rr + 1.5, 0]]), 'iron', 1);
      // bars behind the head
      for (let k = 0; k < 4; k++) { const ph = a + k * PI / 2; if (Math.cos(ph) < 0) R.rect(Math.min(0, Lb * Math.sin(ph)), yh + 2.4, Math.abs(Lb * Math.sin(ph)), 2.6, 'wood', 1); }
    });
    m.drawOver(R => { const t = m.phase(), s = st(t), a = s.th, g = R.g;
      // the foot, the barrel (waisted, with its whelps turning) and the head
      R.poly([[-Rr + 1, ybot], [Rr - 1, ybot], [rAt(yb0) + 0.5, yb0], [-rAt(yb0) - 0.5, yb0]], 'wood', 1.1);
      const out = []; for (let i = 0; i <= 20; i++) { const y = yb0 + (yb1 - yb0) * i / 20; out.push([rAt(y), y]); } const bar = out.concat(out.slice().reverse().map(([x, y]) => [-x, y]));
      R.poly(bar, 'wood', 1.1);
      g.save(); R.path(bar); g.clip(); for (let k = 0; k < 8; k++) { const ph = a + k * TAU / 8; if (Math.cos(ph) > 0) R.polyline(out.map(([x, y]) => [x * Math.sin(ph), y]), 'ink', 0.6); }
      // the rope's turns, and the rope leading off
      for (let k = -3; k <= 3; k++) { const y = yr + k * 1.6; R.line(-rAt(y), y - 0.5, rAt(y), y + 0.5, 1.7, 'ink'); R.line(-rAt(y), y - 0.5, rAt(y), y + 0.5, 1.0, 'band'); } g.restore();
      const xr = rAt(yr) * Math.sin(PI / 3), ry = yr - 3 * 1.6 - 0.5;
      g.save(); R.line(xr, ry, Lb + 8, ry, 2.2, 'ink'); R.line(xr, ry, Lb + 8, ry, 1.4, 'band'); g.setLineDash([R.lw(1.5), R.lw(5)]); g.lineDashOffset = R.lw(1) * 0 + (-a * rb) ; R.line(xr, ry, Lb + 8, ry, 1.4, 'ink'); g.restore();
      R.rect(-rh, yb1, 2 * rh, yh - yb1, 'wood', 1.1); R.poly([[-rh, yh + 5.6], [rh, yh + 5.6], [rh - 2, yh + 7.5], [-rh + 2, yh + 7.5]], 'wood', 1.1);
      R.rect(-rh, yh, 2 * rh, 5.6, 'wood', 1.1);
      for (let k = 0; k < 8; k++) { const ph = a + k * TAU / 8 + PI / 8; if (Math.cos(ph) > 0.3) R.rect(rh * Math.sin(ph) - 1.1 * Math.cos(ph), yh + 2.4, 2.2 * Math.cos(ph), 2.6, 'paper', 0.7); }
      for (let k = 0; k < 4; k++) { const ph = a + k * PI / 2; if (Math.cos(ph) >= 0) R.rect(Math.min(rh * Math.sin(ph), Lb * Math.sin(ph)), yh + 2.4, Math.abs((Lb - rh) * Math.sin(ph)), 2.6, 'wood', 1); }
      // the pawls on the foot (those in front)
      for (let k = 0; k < np; k++) { const pp = a + k * TAU / np, T = tip(pp); if (Math.cos(pp) < 0.05 && Math.cos(T.psi) < 0.05) continue;
        const A = [Rr * Math.sin(pp), yp], B = [Rr * Math.sin(T.psi), T.y]; R.line(A[0], A[1], B[0], B[1], 2.6, 'ink'); R.line(A[0], A[1], B[0], B[1], 1.6, 'steel'); R.circle(A[0], A[1], 0.9, 'steel', 0.8); }
      R.arrowArc(0, yh + 3.7, 6, s.haul ? -0.2 : 0.2, s.haul ? -1.2 : 1.2);
      R.text(s.haul ? 'hauling: the rope comes in, the pawls click over the teeth' : s.back ? 'the crew rest: the rope pulls it back…' : '…till a pawl drops against a tooth: held', 0, -5, { size: 9.5 }); });
    // ---- what must hold
    const ropeIn = t => (th(0) - th(t)) * rb;
    m.rel('the rope comes in rb for each radian the capstan turns (front of the barrel moving left)', mm => th(0) - th(mm.phase()), mm => ropeIn(mm.phase()), rb, 1e-6, mm => st(mm.phase()).haul && Math.abs(th(mm.phase() + 0.01) - th(mm.phase())) > 1e-5);
    m.touch('every pawl’s tip rests on the ratchet: on a tooth’s surface, its length from the pivot exact', mm => { const a = th(mm.phase()); let e = 0;
      for (let k = 0; k < np; k++) { const pp = a + k * TAU / np, T = tip(pp), ch = 2 * Rr * Math.sin((T.psi - pp) / 2); e = Math.max(e, Math.abs(Math.hypot(ch, yp - T.y) - Lp)); } return e; }, 1e-6);
    m.touch('it never turns back past a tooth’s face: at rest a pawl stands against one', mm => { const s = st(mm.phase()); if (s.haul || s.back) return 0; const a = s.th; let best = 1e9;
      for (let k = 0; k < np; k++) { const pp = a + k * TAU / np, f = (pp + d0) / P; best = Math.min(best, Math.abs(f - Math.round(f)) * P); } return best; }, 1e-6);
    m.measure('Rope hauled per stroke', () => (haul * rb).toFixed(1) + ' mm');
    m.setView(-Lb - 6, -8, Lb + 8, yh + 10);
    m.analysis = {
      // the input is the capstan's turn (was time, which is no effort); four men on the bars
      input: { label: 'Capstan (hauling)', unit: '°', fn: mm => (th(0) - th(mm.phase())) * 180 / PI, effort: { value: 4 * 200 * Lb / 1000, label: 'Four men on the bars, 200 N each at ' + Lb + ' mm' } }, cycle: Tc * 4,
      outputs: [{ label: 'Rope hauled in', unit: 'mm', fn: mm => ropeIn(mm.phase()), driven: mm => st(mm.phase()).haul }],
      keys: ['travel'],
      extra: [{ label: 'Purchase: pull on the rope ÷ push at the bars’ ends (no friction)', unit: '', reduce: 'value', fn: () => Lb / rb }, { label: 'Most it can run back before a pawl catches', unit: '°', reduce: 'value', fn: () => { let a = np, b = nt; while (b) [a, b] = [b, a % b]; return P * a / np * 180 / PI; } }],
      notes: ['With the four pawls a quarter-turn apart and an odd number of teeth, one pawl or another catches within a quarter of a tooth (an even number not divisible by four: half a tooth), so the capstan never runs back far.', 'The purchase is the bars’ length over the barrel’s radius; the waist keeps the rope’s turns from riding up or down the barrel.']
    };
  };
  S[491].params = [
    { key: 'nt', label: 'Teeth on the ratchet ring', min: 14, max: 40, step: 1, value: 27, unit: '' },
    { key: 'rb', label: 'Barrel radius (at the waist)', min: 6, max: 11, step: 0.5, value: 8, unit: 'mm' },
    { key: 'Lb', label: 'Bars, from the axis to the hands', min: 26, max: 50, step: 1, value: 40, unit: 'mm' }
  ];
  S[491].note = 'Four pawls are fitted round the foot where Brown mentions one, so one is always in front; they catch the capstan within a fraction of a tooth.';
})();
