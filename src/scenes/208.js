/* No. 208: pin-wheel and slotted pinion: shifting the pinion along its shaft to one of three circles of pins gives three speeds. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, stages } = K;

  /* Brown's figure: the face of the pin-wheel with three circles of pins, all at the same spacing; across its face runs the pinion's
     shaft, and on it at the left the slotted pinion, seen edge-on (a drum whose slots, across its rim, take the pins). Slid along its
     shaft (on a feather) to one circle or another, the pinion is driven by that circle: as many slots pass per turn of the wheel as the
     circle has pins, so the pinion turns N/n times per turn of the wheel, N = 18, 24 or 30 pins, n = 10 slots.
     Here the wheel turns steadily one turn on each circle and stands while the pinion is slid to the next (pins and slots are lined up
     for it then: every circle has a pin on the pinion's line at each whole turn). The pinion's rim at the back takes the pins, so its
     near side runs the other way. Kinematic, closed-form in the phase. */
  const pinWheel = (o = {}) => m => {
    const q = o.pitch ?? 5.2, Ns = o.slots ?? 10, Nk = o.pins ?? [o.n1 ?? 18, o.n2 ?? 24, o.n3 ?? 30], rk = Nk.map(n => n * q / TAU), rd = Ns * q / TAU, wd = 3.6, Rw = rk[2] + 4.5;
    const seq = [0, 1, 2, 1], Tturn = 1, Tshift = 0.45; // in phase units: one wheel turn per engaged stage
    m.baseSpeed = o.speed ?? 0.28;
    const lens = []; for (let i = 0; i < seq.length; i++) lens.push(Tturn, Tshift);
    const per = seq.length * (Tturn + Tshift);
    // wheel angle (clockwise), drum angle and pinion position, cumulated over whole periods
    const perDrum = seq.reduce((a, k) => a + Nk[k] / Ns, 0) * -TAU; // drum turn per period
    const state = ph => { const c = Math.floor(ph / per), u = ph - c * per; let th = -c * seq.length * TAU, psi = c * perDrum, t = 0;
      for (let i = 0; i < seq.length; i++) { const k = seq[i], k2 = seq[(i + 1) % seq.length];
        if (u < t + Tturn) { const f = (u - t) / Tturn; return { th: th - TAU * f, psi: psi - TAU * f * Nk[k] / Ns, x: -rk[k], k, on: true }; }
        th -= TAU; psi -= TAU * Nk[k] / Ns; t += Tturn;
        if (u < t + Tshift) { const f = smooth((u - t) / Tshift); return { th, psi, x: -rk[k] + (rk[k] - rk[k2]) * f, k, k2, on: false }; }
        t += Tshift; }
      return { th, psi, x: -rk[seq[0]], k: seq[0], on: true }; };
    let memo = null; const St = ph => { if (!memo || memo.ph !== ph) memo = { ph, v: state(ph) }; return memo.v; };
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'pin-wheel';
    m.draw(wheel, R => { R.circle(0, 0, Rw, 'iron', 1.3); R.circle(0, 0, 5, 'iron', 1); R.circle(0, 0, 2.2, 'paper', 1);
      for (let k = 0; k < 3; k++) for (let j = 0; j < Nk[k]; j++) { const a = PI + j * TAU / Nk[k]; R.circle(rk[k] * Math.cos(a), rk[k] * Math.sin(a), 1.05, 'steel', 1); } });
    m.script(wheel, ph => ({ x: 0, y: 0, a: St(ph).th }));
    m.addPin(wheel, m.ground, 0, 0);
    // the shaft across the face, the drum on it (edge-on), its slots on the near side
    m.drawOver(R => { const s = St(m.phase()), g = R.g, x = s.x;
      R.rect(-Rw - 8, -1.2, 2 * Rw + 14, 2.4, 'steel', 1.1);
      R.rect(x - wd / 2 - 1.6, -2, wd + 3.2, 4, 'steel', 1); // sleeve on the feather
      R.rect(x - wd / 2, -rd - 0.6, wd, 2 * rd + 1.2, 'brass', 1.2);
      g.save(); g.beginPath(); g.rect(x - wd / 2, -rd - 0.6, wd, 2 * rd + 1.2); g.clip();
      for (let j = 0; j < Ns; j++) { const f = s.psi + j * TAU / Ns, c = Math.cos(f); if (c <= 0.05) continue; const y = rd * Math.sin(f), hh = 0.42 * q * c;
        R.rect(x - wd / 2 + 0.7, y - hh / 2, wd - 1.4, hh, 'band', 0.6); }
      g.restore(); R.rect(x - wd / 2, -rd - 0.6, wd, 2 * rd + 1.2, null, 1.2);
      R.text(s.on ? 'on the ' + ['inner', 'middle', 'outer'][s.k] + ' circle: ' + Nk[s.k] + ' pins, the pinion turns ' + (Nk[s.k] / Ns).toFixed(1) + ' times per turn' : 'the wheel stands while the pinion is slid along', 0, Rw + 4.2, { size: 11 }); });
    m.drawUnder(R => { for (const x of [-Rw - 6, Rw + 4]) { R.rect(x - 1.5, -Rw - 1, 3, Rw, 'iron', 1); } });

    // checks
    for (let k = 0; k < 3; k++) m.rel('on the circle of ' + Nk[k] + ' pins the pinion turns ' + Nk[k] + '/' + Ns + ' times as fast as the wheel', mm => St(mm.phase()).th, mm => St(mm.phase()).psi, Nk[k] / Ns, 1e-6, mm => { const s = St(mm.phase()); return s.on && s.k === k; });
    m.rel('while the pinion is slid along, nothing turns', mm => mm.phase(), mm => St(mm.phase()).th, 0, 1e-6, mm => !St(mm.phase()).on);
    m.touch('in gear, the pinion is over its circle and a slot at its back meets each pin as it passes (arc rolled equal)', mm => { const s = St(mm.phase()); if (!s.on) return 0;
      const pinOff = mod(s.th + PI / Nk[s.k], TAU / Nk[s.k]) - PI / Nk[s.k], slotOff = mod(s.psi - PI + PI / Ns, TAU / Ns) - PI / Ns; // offsets from the contact line
      const dd = rk[s.k] * pinOff - rd * slotOff; return Math.abs(s.x + rk[s.k]) + Math.abs(mod(dd + q / 2, q) - q / 2); }, 1e-6);
    m.measure('Speeds of the pinion', () => Nk.map(n => (n / Ns).toFixed(1)).join(', ') + ' turns per turn of the wheel');
    m.setView(-Rw - 9, -Rw - 3, Rw + 7, Rw + 7);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Wheel', unit: '°', fn: mm => -St(mm.phase()).th * deg },
      outputs: [{ label: 'Pinion', unit: '°', fn: mm => -St(mm.phase()).psi * deg }, { force: false /* no force block: shifting the pinion selects the speed: not a drive */, label: 'Pinion along its shaft', unit: 'mm', fn: mm => St(mm.phase()).x }],
      keys: ['ratio'],
      extra: Nk.map((n, k) => ({ label: 'Speed on the ' + ['inner', 'middle', 'outer'][k] + ' circle', unit: '', reduce: 'value', fn: () => n / Ns, digits: 2 })),
      cycle: per, notes: ['A cycle: a turn of the wheel on each circle (inner, middle, outer, middle), the wheel standing while the pinion is slid.']
    };
  };
  S[208] = m => pinWheel(m.params)(m);
  S[208].params = [
    { key: 'n1', label: 'Pins in the inner circle', min: 8, max: 40, step: 1, value: 18, unit: '' },
    { key: 'n2', label: 'Pins in the middle circle', min: 10, max: 46, step: 1, value: 24, unit: '' },
    { key: 'n3', label: 'Pins in the outer circle', min: 12, max: 52, step: 1, value: 30, unit: '' },
    { key: 'slots', label: 'Slots in the pinion', min: 6, max: 16, step: 1, value: 10, unit: '' },
    { key: 'pitch', label: 'Spacing of the pins', min: 3.5, max: 7, step: 0.1, value: 5.2, unit: 'mm' }
  ];
  S[208].feasible = p => { const r = n => n * p.pitch / (2 * Math.PI);
    if (!(p.n1 < p.n2 && p.n2 < p.n3)) return 'The circles must have more pins the further out they are.';
    if (r(p.n2) - r(p.n1) < 2.6 || r(p.n3) - r(p.n2) < 2.6) return 'Two circles of pins are too close together for the pinion to take one without the other.';
    if (r(p.n1) - 3.6 < 6) return 'The inner circle is too near the hub for the pinion.'; return null; };
})();
