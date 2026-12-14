/* No. 318: watch regulator: curb pins on an index lever fix where the balance spring is held, and so its acting length. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown 318: "The balance-spring is attached at its outer end to a fixed stud, R, and at its inner end to staff of balance. A neutral point
     is formed in the spring at P by inserting it between two curb-pins in the lever, which is fitted to turn on a fixed ring concentric with
     staff of balance, and the spring only vibrates between this neutral point and staff of balance. By moving lever to the right, the
     curb-pins are made to reduce the length of acting part of spring, and the vibrations of balance are made faster..." His figure: the
     balance, the spiral spring S at its middle, the stud R to the left, the curb pins P below the centre on the index lever, whose point
     runs over a scale SLOW ... FAST below the balance.
     Shown here: the balance swings while the index is moved slowly from SLOW to FAST and back. The spring is an Archimedean spiral wound
     clockwise outwards from the staff to the stud; only its part inside the curb pins works: each point of it turns with the balance in
     proportion to its distance (along the spring) from the pins, the rest lies still. The balance's rate goes as 1/√(acting length)
     (the spring's stiffness is inversely as its length), worked out exactly along the index's motion. */
  const cache = {};
  function geom(p) {
    const key = JSON.stringify(p); if (cache[key]) return cache[key];
    const { r0, r1, n, lam } = p, phiEnd = TAU * n, rOf = f => r0 + (r1 - r0) * f / phiEnd, a0 = PI + phiEnd;        // angle at f: a0 − f; the stud end at 180°
    const N = 1200, sArr = new Float64Array(N + 1);                                                                 // arc length along the spring
    for (let i = 1; i <= N; i++) { const f0 = phiEnd * (i - 1) / N, f1 = phiEnd * i / N, fm = (f0 + f1) / 2, r = rOf(fm), dr = (r1 - r0) / phiEnd; sArr[i] = sArr[i - 1] + Math.sqrt(r * r + dr * dr) * (f1 - f0); }
    const sOf = f => { const u = Math.max(0, Math.min(N, f / phiEnd * N)), i = Math.min(N - 1, Math.floor(u)), v = u - i; return sArr[i] * (1 - v) + sArr[i + 1] * v; };
    const fP = l => phiEnd - (PI / 2 + l);                       // the pins at angle −90° + l on the outer coil: the coil from there to the stud
    const Lact = l => sOf(fP(l)), L0 = Lact(0);
    // the index: λ(t) over one slow cycle (period Tl, in units of phase); the balance's phase Φ = ∫ ω0 √(L0/Lact) dt, tabulated over a cycle
    const Tl = 6, lamAt = t => p.lam * Math.sin(TAU * t / Tl) * PI / 180, w0 = TAU / 1.0, M = 1200, tab = new Float64Array(M + 1);
    const w = t => w0 * Math.sqrt(L0 / Lact(lamAt(t)));
    for (let i = 1; i <= M; i++) { const ta = Tl * (i - 1) / M, tb = Tl * i / M; tab[i] = tab[i - 1] + (tb - ta) / 6 * (w(ta) + 4 * w((ta + tb) / 2) + w(tb)); }
    const Phi = t => { const k = Math.floor(t / Tl), u = (t / Tl - k) * M, i = Math.min(M - 1, Math.floor(u)), v = u - i;
      // within a step, integrate exactly-enough with the local rate (the step is 1/200 of a beat)
      return k * tab[M] + tab[i] * (1 - v) + tab[i + 1] * v; };
    return (cache[key] = { rOf, a0, phiEnd, sOf, fP, Lact, L0, Tl, lamAt, w, Phi });
  }
  S[318] = m => {
    const p = m.params, G = geom(p), { rOf, a0, phiEnd, sOf, fP, Lact, L0, lamAt, Phi } = G, Rb = p.Rb, A = 0.9;
    m.baseSpeed = 1;
    const th = t => A * Math.sin(Phi(t));
    const bal = m.kin(0, 0, 0, 1); bal.label = 'balance';
    m.draw(bal, R => { R.g.beginPath(); R.g.arc(0, 0, Rb, 0, TAU); R.g.arc(0, 0, Rb - 2.6, 0, TAU, true); R.fillStroke('brass', 1.2);
      for (let i = 0; i < 3; i++) { R.g.save(); R.g.rotate(i * TAU / 3 + PI / 6); R.rect(0, -0.9, Rb - 2.4, 1.8, 'brass', 1); R.g.restore(); }
      R.circle(0, 0, 3.2, 'brass', 1); });
    m.script(bal, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(bal, m.ground, 0, 0);
    // the spring, drawn in the world from the balance's angle and the index's place
    const springPts = t => { const l = lamAt(t), fp = fP(l), L = Lact(l), b = th(t), pts = [];
      for (let i = 0; i <= 900; i++) { const f = phiEnd * i / 900, r = rOf(f), s = sOf(f), turn = f < fp ? b * (1 - s / L) : 0, a = a0 - f + turn; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
      return pts; };
    const pinPos = l => { const a = -PI / 2 + l, r = rOf(fP(l)); return [r * Math.cos(a), r * Math.sin(a)]; };
    const lever = m.kin(0, 0, 0, 3); lever.label = 'index lever';
    m.draw(lever, R => { R.g.beginPath(); R.g.arc(0, 0, 5.6, 0, TAU); R.g.arc(0, 0, 4.2, 0, TAU, true); R.fillStroke('steel', 1);
      R.poly([[-2.2, -5], [2.2, -5], [1.6, -Rb - 5], [0, -Rb - 8.5], [-1.6, -Rb - 5]], 'steel', 1.1);
      const r = rOf(fP(0));
      for (const d of [-0.75, 0.75]) R.circle(0, -(r + d), 0.45, 'ink', 0.5); });
    m.script(lever, t => ({ x: 0, y: 0, a: lamAt(t) }));
    m.drawUnder(R => { // the scale, SLOW to the left, FAST to the right (fast = lever to the right)
      const r0 = Rb + 2.5, r1 = Rb + 8.5, span = (p.lam + 8) * PI / 180;
      R.polyline(K.arcPts(0, 0, r0, -PI / 2 - span, -PI / 2 + span, 30), 'ink', 0.9); R.polyline(K.arcPts(0, 0, r1, -PI / 2 - span, -PI / 2 + span, 30), 'ink', 0.9);
      for (let i = -8; i <= 8; i++) { const a = -PI / 2 + span * i / 8; R.line(r0 * Math.cos(a), r0 * Math.sin(a), r1 * Math.cos(a), r1 * Math.sin(a), 0.6); }
      R.text('SLOW', -(Rb + 4) * Math.sin(span) - 5, -(Rb + 4) * Math.cos(span) + 1, { size: 10, italic: false }); R.text('FAST', (Rb + 4) * Math.sin(span) + 5, -(Rb + 4) * Math.cos(span) + 1, { size: 10, italic: false });
    });
    m.drawOver(R => { const t = m.phase(), pts = springPts(t), fp = fP(lamAt(t)), k = Math.round(fp / phiEnd * 900);
      R.polyline(pts.slice(0, k + 1), 'ink', 1.3); R.polyline(pts.slice(k), 'faint', 1.3);
      R.circle(0, 0, 1.6, 'steel', 0.9); R.circle(0, 0, 0.5, 'paper', 0.6);
      const e = pts[900]; R.rect(e[0] - 2.4, e[1] - 1.4, 2.4, 2.8, 'steel', 1); R.text('R', e[0] - 4.2, e[1], { size: 11 });
      R.text('S', 3.4, rOf(phiEnd * 0.55) + 1, { size: 11 });
      const q = pinPos(lamAt(t)); R.text('P', q[0] + 2.4, q[1] - 1.6, { size: 11 }); });
    // ---- what must hold
    m.touch('the spring passes between the curb pins (it is held at P)', mm => { const t = mm.phase(), l = lamAt(t), fp = fP(l), r = rOf(fp), a = a0 - fp, q = pinPos(l); return Math.hypot(r * Math.cos(a) - q[0], r * Math.sin(a) - q[1]); }, 1e-9);
    m.touch('the spring’s inner end turns with the balance', mm => { const t = mm.phase(), pts = springPts(t), a = Math.atan2(pts[0][1], pts[0][0]); return K.wrap(a - (a0 + th(t))); }, 1e-9);
    let rateErr = 0; for (let i = 1; i < 600; i++) { const t = G.Tl * i / 600, h = 1e-4, d = (Phi(t + h) - Phi(t - h)) / (2 * h); rateErr = Math.max(rateErr, Math.abs(d / G.w(t) - 1)); }
    m.touch('the balance’s rate goes as 1/√(acting length): faster with the index towards FAST', () => rateErr, 1e-3);
    m.measure('Rate against the middle setting', mm => { const r = Math.sqrt(L0 / Lact(lamAt(mm.phase()))); return ((r - 1) * 100 >= 0 ? '+' : '') + ((r - 1) * 100).toFixed(1) + '% (' + ((r - 1) * 86400).toFixed(0) + ' s a day)'; });
    m.analysis = { force: false /* no force block: a regulator setting. The curb pins carry no load */,
      input: { label: 'Index lever', unit: '°', fn: mm => lamAt(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Rate against the middle setting', unit: '%', fn: mm => (Math.sqrt(L0 / Lact(lamAt(mm.phase()))) - 1) * 100 }, { label: 'Acting length of the spring', unit: 'mm', fn: mm => Lact(lamAt(mm.phase())) }],
      keys: ['travel', 'ratio'], cycle: G.Tl,
      notes: ['The spring’s stiffness is taken as inversely as its acting length, so the rate goes as 1/√length.']
    };
    m.setView(-Rb - 12, -Rb - 13, Rb + 12, Rb + 4);
  };
  S[318].params = [
    { key: 'Rb', label: 'Balance radius', min: 15, max: 35, step: 0.5, value: 24, unit: 'mm' },
    { key: 'r0', label: 'Spring’s inner radius (collet)', min: 1.5, max: 4, step: 0.1, value: 2.4, unit: 'mm' },
    { key: 'r1', label: 'Spring’s outer radius (at the stud)', min: 6, max: 14, step: 0.1, value: 10.5, unit: 'mm' },
    { key: 'n', label: 'Turns of the spring', min: 3, max: 10, step: 0.5, value: 6, unit: '' },
    { key: 'lam', label: 'Travel of the index each way', min: 5, max: 60, step: 1, value: 30, unit: '°' }
  ];
  S[318].feasible = p => p.r1 <= p.r0 + 2 ? 'The spring’s outer radius must exceed its inner one.' : p.r1 + 4 > p.Rb ? 'The spring would not fit inside the balance.' : null;
})();
