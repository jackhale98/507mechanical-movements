/* No. 191: scroll gears: two equal toothed scrolls (logarithmic spirals) roll together, the driven one gaining speed through each turn. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;

  /* Brown's figure: two equal wheels, one above the other, each toothed round a scroll that steps down where its ends meet.
     The pitch curve of each is a logarithmic spiral r = a e^(k phi), one turn long, rising by the factor q = e^(2 pi k). Two equal
     log spirals roll on each other exactly at the fixed centre distance d = a (1 + q): with r1 + r2 = d and r1 dphi1 = r2 dchi,
     dr2/dchi = -k r2, so the driven wheel's pitch curve is the same spiral. Each makes one turn per turn of the other, and the
     speed ratio r1/r2 rises steadily from 1/q to q through the turn, falling back at the step.
     The teeth are spaced evenly along the spiral; the length of one turn is made (z + 1/2) pitches so that a tooth of one wheel always
     meets a space of the other. Lower wheel driven clockwise; both poses are closed-form functions of the phase. */
  const scrollGears = (o = {}) => m => {
    const a = o.a ?? 15, q = o.q ?? 1.3, z = o.z ?? 34, k = Math.log(q) / TAU, d = a * (1 + q);
    const L = Math.sqrt(1 + k * k) / k * a * (q - 1), p = L / (z + 0.5), mo = p / PI;
    const D = [0, 0], F = [0, d];
    m.baseSpeed = o.speed ?? 0.8;
    const r = ph => a * Math.exp(k * ph);
    const sOf = ph => Math.sqrt(1 + k * k) / k * (r(ph) - a); // arc length along the spiral from the step
    const phOf = s => Math.log(1 + s * k / (Math.sqrt(1 + k * k) * a)) / k;
    // the toothed outline (local frame): teeth centred at (i + 1/2) p along the curve
    const prof = [];
    const N = 1400;
    for (let i = 0; i <= N; i++) {
      const s = i / N * L, ph = phOf(s), rr = r(ph), u = mod(s / p, 1);
      // trapezoid tooth: full addendum over the middle, flanks, root
      const w = u < 0.1 || u > 0.9 ? -1.25 : u < 0.25 ? -1.25 + 2.25 * (u - 0.1) / 0.15 : u > 0.75 ? -1.25 + 2.25 * (0.9 - u) / 0.15 : 1;
      const hgt = s < p * 0.05 || s > z * p + p * 0.45 ? -1.25 * mo : w * mo;
      // outward normal of the spiral: the radial direction turned back by the spiral's pitch angle
      const be = Math.atan(k), nx = Math.cos(ph - be), ny = Math.sin(ph - be);
      prof.push([rr * Math.cos(ph) + hgt * nx, rr * Math.sin(ph) + hgt * ny]);
    }
    const drawGear = fill => R => { R.poly(prof, fill, 1.1); R.circle(0, 0, a * 0.42, fill, 0.9); R.circle(0, 0, a * 0.2, 'paper', 1); R.line(a * 0.42, 0, a * 0.75, 0, 1.6);
    };
    // phase -> driver's local contact angle (unwrapped), follower's rolled angle chi (unwrapped)
    const phi1 = ph => ph + (o.phi0 ?? 0.35);
    const chi = ph => { const f = phi1(ph), n = Math.floor(f / TAU), u = f - n * TAU; return n * TAU + Math.log(a * q / (d - r(u))) / k; };
    const drv = m.kin(D[0], D[1], 0, 1); drv.label = 'lower scroll (driver)';
    m.draw(drv, drawGear('steel'));
    m.script(drv, ph => ({ x: D[0], y: D[1], a: PI / 2 - phi1(ph) }));
    const fol = m.kin(F[0], F[1], 0, 2); fol.label = 'upper scroll';
    m.draw(fol, drawGear('brass'));
    m.script(fol, ph => ({ x: F[0], y: F[1], a: -PI / 2 - TAU + chi(ph) }));
    m.addPin(drv, m.ground, D[0], D[1]); m.addPin(fol, m.ground, F[0], F[1]);
    m.drawUnder(R => { R.mount(D[0], D[1] - a * 0.5, 'down'); });
    m.drawOver(R => { const ph = m.phase(), f = mod(phi1(ph), TAU), rr = r(f); R.arrowArc(D[0], D[1], a * 0.62, PI * 0.9, PI * 0.55, 'accent'); R.arrowArc(F[0], F[1], a * 0.62, PI * 1.1, PI * 1.45, 'accent');
      R.text('speed ratio ' + (rr / (d - rr)).toFixed(2), 26, d / 2, { size: 11, align: 'left' }); });

    // checks, read back from the bodies: pitch curves meet on the line of centres; equal arcs roll off both (no slip); one turn each
    const loc1 = () => mod(PI / 2 - drv.body.getAngle(), TAU), loc2 = () => mod(-PI / 2 - fol.body.getAngle(), TAU);
    m.touch('the pitch spirals touch on the line of centres', () => r(loc1()) + r(loc2()) - d, 1e-6);
    const nearStep = mm => { const f = mod(phi1(mm.phase()), TAU); return f > 0.08 && f < TAU - 0.08; };
    m.rel('pure rolling: equal arcs of the two spirals pass the contact', () => sOf(loc1()), () => -sOf(loc2()), 1, 1e-4, nearStep);
    m.touch('the upper wheel makes exactly one turn for each turn of the lower', mm => chi(mm.phase() + TAU) - chi(mm.phase()) - TAU, 1e-9);
    m.rel('the upper wheel turns the other way to the lower', drv, fol, -1, 1, mm => { const f = mod(phi1(mm.phase()), TAU); return f > 0.08 && f < TAU - 0.08; });
    m.rel('in mid-turn the upper wheel turns r1/r2 times as fast (at loc 0.9 pi, ' + (r(0.9 * PI) / (d - r(0.9 * PI))).toFixed(3) + ')', drv, fol, -r(0.9 * PI) / (d - r(0.9 * PI)), 0.01,
      mm => Math.abs(mod(phi1(mm.phase()), TAU) - 0.9 * PI) < 0.02);
    m.measure('Speed ratio, upper : lower', () => { const rr = r(mod(phi1(m.phase()), TAU)); return (rr / (d - rr)).toFixed(2) + ' (rises from ' + (1 / q).toFixed(2) + ' to ' + q.toFixed(2) + ')'; });
    m.setView(-a * q - 6, -a * q - 6, a * q + 26, d + a * q + 6);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Lower scroll', unit: '°', fn: mm => phi1(mm.phase()) * deg },
      outputs: [{ label: 'Upper scroll', unit: '°', fn: mm => chi(mm.phase()) * deg }],
      keys: ['ratio', 'accel'],
      extra: [{ label: 'Speed ratio, upper : lower', unit: '', reduce: 'range', fn: mm => { const rr = r(mod(phi1(mm.phase()), TAU)); return rr / (d - rr); } },
        { label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => d }],
      notes: ['The ratio rises steadily through the turn and drops back where the steps meet.']
    };
  };
  S[191] = m => scrollGears(m.params)(m);
  S[191].params = [
    { key: 'a', label: 'Least pitch radius', min: 8, max: 22, step: 0.5, value: 15, unit: 'mm' },
    { key: 'q', label: 'Greatest ÷ least radius', min: 1.05, max: 2, step: 0.01, value: 1.3, unit: '' },
    { key: 'z', label: 'Teeth', min: 16, max: 60, step: 1, value: 34, unit: '' }
  ];
  S[191].feasible = p => { const k = Math.log(p.q) / (2 * Math.PI), L = Math.sqrt(1 + k * k) / k * p.a * (p.q - 1), pitch = L / (p.z + 0.5);
    return pitch < 1.2 ? 'The teeth would be too fine for the scroll: fewer teeth or a bigger scroll.' : pitch > p.a * 0.45 ? 'The teeth would be too coarse for so small a scroll.' : null; };
})();
