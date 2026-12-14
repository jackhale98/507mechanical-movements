/* No. 347: section of the disk engine: the disk piston, seen edgewise, wobbles like a spun coin settling; its ball works in seats in the conical heads, and the piston rod, square to the disk, turns the crank on the shaft at the left. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: a section through the axis. The chamber is a zone of a sphere closed by two cones whose points meet at the
     ball in the middle; the disk, fixed to the ball, always lies touching each cone along one line; the piston rod comes out
     of the ball square to the disk and its end works the crank-arm (or fly-wheel) on the shaft at the left. The disk does not
     turn: its tilt goes round, so the rod's end goes round a circle and turns the crank once for each round of the tilt.
     In 3D: the disk's normal n = (cos b, sin b sin(theta), sin b cos(theta)), b fixed, theta the crank's angle; the cones' half-angle is
     90° − b. The section plane is the plane of the figure: the disk shows as the line where it cuts that plane, its slope
     changing as the tilt goes round; the rod and the crank pin are shown in projection. */
  S[347] = m => {
    const { b: bd, Rd, Lr } = m.params, b = bd * PI / 180, al = PI / 2 - b, rb = Rd * 0.26, xc = -Lr * Math.cos(b), rho = Lr * Math.sin(b);
    const crank = m.body(xc, 0, 0); m.hitCircle(crank, 1); m.pivot(crank, xc, 0, m.ground, { hidden: true, noMount: true }); crank.label = 'crank-arm and shaft';
    m.drive(crank, 1.0);
    const nOf = th => [Math.cos(b), Math.sin(b) * Math.sin(th), Math.sin(b) * Math.cos(th)];
    const th = () => crank.body.getAngle();
    // the casing in section: the cone heads (lines at al from the axis, both ways) and the spherical wall between
    const wallL = Rd * Math.cos(al), wallH = Rd * Math.sin(al);
    m.drawUnder(R => { const t2 = 3.4;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {   // the cone heads: a wall along each generator, on the side away from the chamber
        const d = [sx * Math.cos(al), sy * Math.sin(al)], nv = [sx * Math.sin(al) * t2, -sy * Math.cos(al) * t2], a = [d[0] * (rb + 0.4), d[1] * (rb + 0.4)], c = [d[0] * (Rd + 0.3), d[1] * (Rd + 0.3)];
        const q = [a, c, [c[0] + nv[0], c[1] + nv[1]], [a[0] + nv[0], a[1] + nv[1]]]; R.poly(q, 'iron', 1); R.hatchPoly(q, 1.2); }
      for (const sy of [-1, 1]) { const a0 = sy > 0 ? al : -PI + al, a1 = sy > 0 ? PI - al : -al, q = K.arcPts(0, 0, Rd + 0.3, a0, a1, 24).concat(K.arcPts(0, 0, Rd + 3.4, a1, a0, 24));
        R.poly(q, 'iron', 1.1); R.hatchPoly(q, 1.2); }
      R.circle(0, 0, rb + 0.4, 'paper', 0.8);
      R.rect(xc - 30, -1.6, 27.5, 3.2, 'steel', 1); R.rect(xc - 30, -5, 4, 10, 'iron', 1); });
    m.drawOver(R => { const t = th(), n = nOf(t), g = R.g;
      // the crank-arm (fly-wheel) seen edgewise, its face running as it turns; the crank pin on it (dashed when behind)
      K.drumSide(R, xc, 0, 4.4, 2 * (rho + 4), t, { r: rho + 4, fill: 'iron', shaft: false, pitch: 2.4 });
      const pin = [xc + 2.2, rho * Math.sin(t)], front = Math.cos(t) > 0;
      // the piston rod in projection, from the ball to the pin
      const end = [-Lr * n[0], Lr * n[1]];
      const rodPts = [[-rb * n[0], rb * n[1]], end]; R.line(rodPts[0][0], rodPts[0][1], end[0], end[1], 3.4); R.line(rodPts[0][0], rodPts[0][1], end[0], end[1], 2.2, 'steel');
      R.circle(end[0], end[1], 1.6, front ? 'brass' : 'paper', 1);
      // the disk: its line in the section plane, square to (n_x, n_y), from the ball out to the spherical wall
      const dl = [n[1], -n[0]], L = Math.hypot(dl[0], dl[1]); dl[0] /= L; dl[1] /= L;
      const ex = Rd * 0.999; R.g.save(); R.line(-dl[0] * ex, -dl[1] * ex, dl[0] * ex, dl[1] * ex, 3.6); R.line(-dl[0] * ex, -dl[1] * ex, dl[0] * ex, dl[1] * ex, 2.2, 'brass'); R.g.restore();
      R.circle(0, 0, rb, 'brass', 1.1); R.circle(0, 0, rb * 0.3, null, 0.6);
      R.text('crank', xc, rho + 9, { size: 10 }); });
    // ---- what must hold
    const nn = () => nOf(th());
    m.touch('the disk keeps the same tilt to the axis (90° less the cones’ half-angle)', () => Math.acos(nn()[0]) - b, 1e-9);
    m.touch('the disk touches each cone along one line and cuts neither (most of the disk’s side beyond the cone: 0)', () => { const n = nn(); let worst = -1; for (let i = 0; i < 90; i++) { const ps = i / 90 * TAU; for (const sx of [-1, 1]) { const gq = [sx * Math.cos(al), Math.sin(al) * Math.sin(ps), Math.sin(al) * Math.cos(ps)]; worst = Math.max(worst, -sx * (gq[0] * n[0] + gq[1] * n[1] + gq[2] * n[2])); } } return Math.abs(worst); }, 2e-3);
    m.touch('the rod’s end is on the crank pin’s circle, at the crank’s angle', () => { const n = nn(), e = [-Lr * n[0], Lr * n[1], Lr * n[2]]; return Math.abs(e[0] - xc) + Math.hypot(e[1] - rho * Math.sin(th()), e[2] - rho * Math.cos(th())); }, 1e-9);
    m.rel('the crank turns once for each round of the disk’s tilt', crank, () => { const n = nn(); return Math.atan2(n[1], n[2]); }, 1, 1e-6, () => { const n = nn(); return Math.abs(Math.atan2(n[1], n[2])) < 2.8; });
    m.setView(xc - 32, -Rd - 6, Rd + 6, Rd + 6);
    m.analysis = {
      force: false, // no force block: the steam's moment on the disk is not taken by either output alone (the slope in the section is a projection, the pin's height one component); its effect on the crank is in the notes
      input: { label: 'Crank', unit: '°', fn: () => m.angleOf(crank) * 180 / PI },
      outputs: [{ label: 'Slope of the disk in the section', unit: '°', fn: () => { const n = nn(); return Math.atan2(n[1], n[0]) * 180 / PI; } }, { label: 'Crank pin (height)', unit: 'mm', fn: () => rho * Math.sin(th()) }],
      keys: ['travel'],
      notes: ['The disk drives the crank: the steam’s moment on it reaches the crank as a push of the rod’s end round the crank-pin circle, so the torque on the shaft is that push × the crank radius, ' + rho.toFixed(1) + ' mm. With the steam let in round the disk in turn the push never falls to nothing: the disk engine has no dead point.', 'Each side of the disk sweeps the space between the disk and one cone; steam let into the two sides in turn keeps the tilt going round. The disk itself does not turn about its own axis.']
    };
  };
  S[347].params = [
    { key: 'b', label: 'Tilt of the disk (90° − cone half-angle)', min: 8, max: 35, step: 1, value: 22, unit: '°' },
    { key: 'Rd', label: 'Disk, radius', min: 20, max: 40, step: 0.5, value: 30, unit: 'mm' },
    { key: 'Lr', label: 'Piston rod, ball to crank pin', min: 30, max: 70, step: 1, value: 50, unit: 'mm' }
  ];
  S[347].note = 'Brown’s figure is a section; the disk is shown where it cuts the plane of the section, and the rod and the crank pin in projection, so the tilt’s going round reads as the disk’s line rocking while the pin rises and falls.';
})();
