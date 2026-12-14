/* No. 384: helicograph: a small wheel, carried round a fixed centre on a screw-threaded axle, rolls on the paper and so screws itself along the axle, tracing a spiral. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure (an elevation): the centre point stuck in the board at the left, the threaded axle running from its head, and the
     small milled wheel on the thread, bearing on the paper. Carried round the centre, the wheel rolls on the paper; rolling, it turns
     on the thread and so travels along it. Its distance from the centre, rho, grows by the pitch p for each of its turns, and it turns
     rho/rw radians for each radian it is carried round: d(rho)/d(phi) = p rho / (2 pi rw). So the curve is the equiangular
     (logarithmic) spiral rho = rho0 exp(p phi / (2 pi rw)), not an even (Archimedean) one: Brown's "volute". Shown in plan, the axle
     going round several times outward and then back the same way (turned back, the wheel runs back along its own line). */
  S[384] = m => {
    const { p, rw, rho0 } = m.params, k = p / (TAU * rw), rmax = 34, Phi = Math.log(rmax / rho0) / k, Tc = 30, wid = 1.6;
    m.baseSpeed = 1;
    const phi = t => Phi * (0.5 - 0.5 * Math.cos(TAU * t / Tc));
    const rho = t => rho0 * Math.exp(k * phi(t));
    const sig = t => TAU * (rho(t) - rho0) / p;                       // the wheel's turns on the thread (radians)
    const trace = []; for (let i = 0; i <= 900; i++) { const f = Phi * i / 900, r = rho0 * Math.exp(k * f); trace.push([r * Math.cos(f), r * Math.sin(f)]); }
    const arm = m.kin(0, 0, 0, 2); arm.label = 'screw-threaded axle';
    m.draw(arm, R => { R.rect(0, -0.8, rmax + 5, 1.6, 'steel', 1); for (let x = 3; x < rmax + 5; x += 0.9) R.line(x, -0.8, x + 0.5, 0.8, 0.4); R.circle(0, 0, 2.6, 'steel', 1.1); R.circle(0, 0, 0.9, 'ink', 0.5); });
    m.script(arm, t => ({ x: 0, y: 0, a: phi(t) }));
    m.addPin(arm, m.ground, 0, 0);
    const wh = m.kin(0, 0, 0, 3); wh.label = 'milled wheel';
    m.draw(wh, R => { K.drumSide(R, 0, 0, wid, 2 * rw, sig(m.phase()), { r: rw, fill: 'brass', teeth: true, pitch: 0.9, shaft: false }); R.rect(wid / 2, -1.6, 2.4, 3.2, 'brass', 1); });
    m.script(wh, t => ({ x: rho(t) * Math.cos(phi(t)), y: rho(t) * Math.sin(phi(t)), a: phi(t) }));
    m.drawUnder(R => { R.rect(-rmax - 4, -rmax - 4, 2 * rmax + 8, 2 * rmax + 8, 'paper', 0.8);
      const t = m.phase(), u = mod(t, Tc), upto = u < Tc / 2 ? phi(t) : Phi, n = Math.max(2, Math.round(900 * upto / Phi)); R.polyline(trace.slice(0, n + 1), 'accent', 1.1); });
    m.drawOver(R => { const t = m.phase(); R.text(mod(t, Tc) < Tc / 2 ? 'carried round: the wheel works outward' : 'carried back: it runs in along its line', 0, -rmax - 8, { size: 10 }); });
    // ---- what must hold
    const outw = mm => Math.sin(TAU * mm.phase() / Tc) > 0.05;
    m.rel('the spiral is equiangular: ln(rho) grows p/(2 pi rw) per radian carried round', mm => phi(mm.phase()), mm => Math.log(rho(mm.phase())), k, 1e-9, outw);
    m.rel('the wheel travels one pitch along the axle per turn on it', mm => sig(mm.phase()) / TAU, mm => rho(mm.phase()), p, 1e-9, outw);
    m.touch('it rolls on the paper without slipping round the centre: rho d(phi) = rw d(sigma)', mm => { const t = mm.phase(), d = 1e-3, df = phi(t + d) - phi(t - d); if (Math.abs(df) < 1e-6) return 0; return (rho(t) * df - rw * (sig(t + d) - sig(t - d))) / Math.abs(df) / rho(t); }, 1e-4);
    m.touch('the wheel stays on the axle (within its threaded length)', mm => Math.max(0, rho(mm.phase()) - rmax - 0.01), 1e-9);
    m.measure('Spiral', () => 'rho = ' + rho0 + ' · e^(' + k.toFixed(4) + ' phi): grows ' + (100 * (Math.exp(k * TAU) - 1)).toFixed(1) + '% a turn');
    m.analysis = { cycle: Tc, input: { label: 'Carried round', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      force: false, // no force block: a drawing instrument: the wheel's track carries no load
      outputs: [{ label: 'The wheel’s track on the paper', kind: 'path', unit: 'mm', x: mm => rho(mm.phase()) * Math.cos(phi(mm.phase())), y: mm => rho(mm.phase()) * Math.sin(phi(mm.phase())), origin: [0, 0], originLabel: 'x, y in mm from the centre point' },
        { label: 'Distance from the centre', unit: 'mm', fn: mm => rho(mm.phase()) }],
      keys: ['travel'], extra: [{ label: 'Growth of the spiral per turn', unit: '%', reduce: 'value', fn: () => 100 * (Math.exp(k * TAU) - 1) }],
      notes: ['Each turn the spiral is the same ratio larger (an equiangular spiral, its crossing angle with every radius the same). An even (Archimedean) spiral would need the wheel driven from the centre, not rolled.'] };
    m.setView(-rmax - 5, -rmax - 11, rmax + 5, rmax + 5);
  };
  S[384].params = [
    { key: 'p', label: 'Pitch of the axle’s thread', min: 0.5, max: 2.5, step: 0.1, value: 1.2, unit: 'mm' },
    { key: 'rw', label: 'Radius of the wheel', min: 2, max: 6, step: 0.25, value: 4, unit: 'mm' },
    { key: 'rho0', label: 'Starting distance from the centre', min: 3, max: 12, step: 0.5, value: 5, unit: 'mm' }
  ];
  S[384].note = 'Shown in plan (Brown draws it from the side). Because the wheel turns in proportion to the distance it rolls, which grows with its distance from the centre, the curve is an equiangular (logarithmic) spiral rather than an evenly spaced one.';
})();
