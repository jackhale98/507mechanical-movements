/* No. 362: alternating traverse of a shaft and its drum, by a pin on the shaft's end working in an oblique groove round a turning cylinder. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  /* Brown's elevation: the upper shaft, carrying the drum, slides endwise in its bearings; at its right end an arm comes down to the
     lower cylinder, and a pin on it works in a groove cut round the cylinder in an oblique plane. The cylinder turns steadily; the
     groove passing under the pin carries the pin, shaft and drum to and fro once a turn. The groove lies in a plane tilted by alpha
     from the cross-section, so at the cylinder's angle psi it stands A cos(psi) along the axis, A = R tan(alpha); the pin is at the top,
     so the shaft's travel is A sin(phi), a harmonic motion of stroke 2A. The upper shaft is taken not to turn (Brown says only that it traverses).
     Seen from the front a point of the cylinder at angle w (measured about the shaft line pointing right) is at height R sin w and in
     front when cos w < 0, so the near face moves down. */
  S[362] = m => {
    const { Rc, alpha } = m.params, A = Rc * Math.tan(alpha * PI / 180), yU = 22, yc = -10;
    const Lc = 2 * A + 10, xM = 6, xc = xM + 3 + Lc / 2, xR = xc + Lc / 2 + 3, xL = -24 - A, wD = 14, xD0 = (xL + xM) / 2;
    const w = 0.9;
    m.baseSpeed = 1;
    const phi = t => w * t, sx = t => A * Math.sin(phi(t));
    const cyl = m.kin(xc, yc, 0, 1); cyl.label = 'grooved cylinder';
    m.script(cyl, t => ({ x: xc, y: yc, a: phi(t) }));
    m.addPin(cyl, m.ground, xc, yc);
    const shaft = m.kin(0, yU, 0, 2); shaft.label = 'upper shaft and drum';
    m.script(shaft, t => ({ x: sx(t), y: yU, a: 0 }));
    m.drawUnder(R => { R.ground(xL - 12, -26, xR + 8, -26);
      R.rect(xL - 3, -26, 5, yU + 30, 'wood', 1.1); R.rect(xM - 2.5, -26, 5, yU + 30, 'wood', 1.1); R.rect(xR - 2.5, -26, 5, 22, 'wood', 1.1); });
    m.drawOver(R => {
      const t = m.phase(), f = phi(t), s = sx(t), g = R.g;
      // the lower cylinder's shaft, and the cylinder with its groove
      R.rect(xM - 6, yc - 1.2, xR - xM + 12, 2.4, 'steel', 1);
      K.drumSide(R, xc, yc, Lc, 2 * Rc, -f, { r: Rc, fill: 'iron', shaft: false, pitch: 3 });
      const vis = [], hid = []; let run = null;
      for (let i = 0; i <= 96; i++) { const psi = i / 96 * TAU, wa = psi + f, p = [xc + A * Math.cos(psi), yc + Rc * Math.sin(wa)], front = Math.cos(wa) < 0;
        if (!run || run.front !== front) { if (run) run.pts.push(p); run = { front, pts: [p] }; (front ? vis : hid).push(run); } else run.pts.push(p); }
      g.save(); g.setLineDash([R.lw(3), R.lw(2.5)]); for (const r of hid) R.polyline(r.pts, 'ink', 0.7); g.restore();
      for (const r of vis) { R.polyline(r.pts, 'ink', 3.4); R.polyline(r.pts, 'paper', 1.6); }
      // the upper shaft, drum, and the arm with its pin
      R.rect(xL - 14 + s, yU - 1.3, xc - xL + 14, 2.6, 'steel', 1);
      K.drumSide(R, xD0 + s, yU, wD, 26, 0, { r: 13, fill: 'iron', shaft: false, pitch: 2.2 });
      const xp = xc + s; R.rect(xp - 1.1, yc + Rc - 0.6, 2.2, yU - yc - Rc + 0.6, 'steel', 1); R.rect(xp - 1.8, yU - 1.8, 3.6, 3.6, 'steel', 1);
      R.rect(xp - 0.7, yc + Rc - 1.6, 1.4, 1.6, 'steel', 0.8);
      R.line(xD0 - A, yU + 17, xD0 + A, yU + 17, 0.8, 'accent'); for (const e of [-A, A]) R.line(xD0 + e, yU + 15.8, xD0 + e, yU + 18.2, 0.8, 'accent');
      R.circle(xD0 + s, yU + 17, 0.8, 'accent', 0.6);
      R.arrowArc(xR + 6, yc, 4, PI * 0.25, -PI * 0.6);
    });
    // what must hold
    const grooveAtTop = t => xc + A * Math.cos(PI / 2 - cyl.body.getAngle());
    m.touch('the pin sits in the groove where it passes the top of the cylinder', mm => (xc + shaft.body.getPosition().x) - grooveAtTop(mm.phase()), 1e-9);
    m.rel('the shaft travels A cos(phi) per unit of cylinder turn (going right)', mm => Math.sin(cyl.body.getAngle()), mm => shaft.body.getPosition().x, A, 1e-6, mm => Math.cos(phi(mm.phase())) > 0.05);
    m.touch('the drum stays between its bearings', mm => { const s = shaft.body.getPosition().x; return Math.max(0, xL + 2.5 - (xD0 + s - wD / 2), xD0 + s + wD / 2 - (xM - 2.5)); }, 1e-9);
    m.measure('Stroke', () => (2 * A).toFixed(1) + ' mm a turn (2R tan alpha)');
    m.analysis = { cycle: TAU / w, input: { label: 'Cylinder', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Shaft and drum', unit: 'mm', fn: mm => shaft.body.getPosition().x }], keys: ['travel', 'accel'],
      notes: ['A plane groove gives a simple harmonic traverse, slow at the ends of the stroke; a groove of another shape gives another law of motion.'] };
    m.setView(xL - 14, -28, xR + 12, yU + 22);
  };
  S[362].params = [
    { key: 'Rc', label: 'Cylinder radius', min: 6, max: 14, step: 0.5, value: 10, unit: 'mm' },
    { key: 'alpha', label: 'Tilt of the groove', min: 10, max: 45, step: 1, value: 33, unit: '°' }
  ];
  S[362].feasible = p => p.Rc * Math.tan(p.alpha * Math.PI / 180) > 10.5 ? 'The stroke would run the drum into its bearings.' : null;
  S[362].note = 'Brown says only that the upper shaft traverses; it is shown sliding without turning, and the groove is taken as a plane (oblique) one.';
})();
