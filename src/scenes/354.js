/* No. 354: crank and cross-head with an endless (figure-eight) groove shaped so that the reciprocating rod moves at a uniform speed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the crank disk on its shaft; the reciprocating rod (vertical, running in collars above and below, dotted
     where it passes behind the disk) carries at its top a cross-head plate with an endless groove in which the crank-wrist
     works. For the rod to move at a uniform speed (up through one half-turn, down through the other) its height must be
     y = (2r/pi)·asin(sin(theta)); the wrist is at r(cos(theta), sin(theta)), so relative to the plate it runs on
     (r cos(theta), r sin(theta) − y): two loops either side of a crossing, the figure eight Brown draws, which he shows with the wrist
     at the top of its circle and the plate at the top of its stroke. At each end of the stroke the rod reverses at once (an
     unbounded acceleration: the price of the uniform speed). */
  S[354] = m => {
    const { r, rw } = m.params, Rd = r + 5;
    const yOf = th => 2 * r / PI * Math.asin(Math.max(-1, Math.min(1, Math.sin(th))));
    const groove = []; for (let i = 0; i <= 400; i++) { const th = -PI / 2 + i / 400 * TAU; groove.push([r * Math.cos(th), r * Math.sin(th) - yOf(th)]); }
    const crank = m.body(0, 0, 0); m.hitCircle(crank, 2); m.pivot(crank, 0, 0, m.ground, { hidden: true, noMount: true }); crank.label = 'crank disk';
    m.draw(crank, R => { R.circle(0, 0, Rd, 'iron', 1.2); R.circle(0, 0, Rd - 2.5, null, 0.7); R.circle(0, 0, 3, 'iron', 1); R.circle(0, 0, 1.1, 'paper', 1); });
    crank.z = 0;
    m.drive(crank, 0.9);
    const yoke = m.kin(0, 0, 0, 2); yoke.label = 'cross-head with the endless groove';
    m.draw(yoke, R => { const g = R.g; g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
      R.path(groove, false); g.strokeStyle = R.col('ink'); g.lineWidth = 2 * rw + 7.6; g.stroke(); R.path(groove, false); g.strokeStyle = R.col('steel'); g.lineWidth = 2 * rw + 7.6 - R.lw(2.4); g.stroke();
      R.path(groove, false); g.strokeStyle = R.col('ink'); g.lineWidth = 2 * rw + 0.8; g.stroke(); R.path(groove, false); g.strokeStyle = R.col('paper'); g.lineWidth = 2 * rw + 0.8 - R.lw(2); g.stroke(); g.restore();
      R.rect(-2.2, 0.21 * r + rw + 3, 4.4, 2 * r + 16, 'steel', 1); });
    m.script(yoke, th => ({ x: 0, y: yOf(th), a: 0 }));
    const rodLo = -(2.45 * r + 16), yTopC = 1.21 * r + rw + 7, yBotC = -1.21 * r - rw - 10;
    m.drawUnder(R => { const y = yOf(crank.body.getAngle()); R.rect(-2.2, y + rodLo, 4.4, -rodLo, 'steel', 1); });
    m.drawOver(R => { const th = crank.body.getAngle(), y = yOf(th), g = R.g;
      // the rod behind the disk, dotted; the collars
      g.save(); g.setLineDash([R.lw(4), R.lw(3)]); R.line(-2.2, y + rodLo, -2.2, Math.min(y, Rd), 0.8); R.line(2.2, y + rodLo, 2.2, Math.min(y, Rd), 0.8); g.restore();
      for (const yc of [yTopC, yBotC]) R.rect(-7, yc, 14, 4, 'iron', 1.1);
      R.circle(r * Math.cos(th), r * Math.sin(th), rw, 'brass', 1); R.circle(r * Math.cos(th), r * Math.sin(th), rw * 0.35, 'paper', 0.8);
      R.arrowArc(0, 0, Rd + 2.5, -0.3, 0.25); });
    // ---- what must hold
    const th = () => crank.body.getAngle();
    const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
    m.touch('the wrist is always on the groove’s centre line (distance in the plate’s frame)', () => { const w = [r * Math.cos(th()), r * Math.sin(th()) - yoke.body.getPosition().y]; let d = 1e9; for (let i = 0; i < groove.length - 1; i++) d = Math.min(d, segD(w, groove[i], groove[i + 1])); return d; }, 0.02);
    m.touch('the cross-head keeps to the rod’s line', () => Math.abs(yoke.body.getPosition().x), 1e-12);
    m.rel('the rod rises at a uniform 2r/pi per radian through the rising half-turn', crank, () => yoke.body.getPosition().y, 2 * r / PI, 1e-6, () => Math.cos(th()) > 0.03);
    m.rel('… and falls as uniformly through the other', crank, () => yoke.body.getPosition().y, -2 * r / PI, 1e-6, () => Math.cos(th()) < -0.03);
    m.setView(-Rd - 6, yBotC - 4, Rd + 6, yTopC + 8);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => m.angleOf(crank) * 180 / PI },
      outputs: [{ label: 'Rod (height)', unit: 'mm', fn: () => yoke.body.getPosition().y }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['Uniform speed 2r/pi per radian each way; the stroke is still 2r. Compare No. 93, the plain slot, whose motion is harmonic.']
    };
  };
  S[354].params = [
    { key: 'r', label: 'Crank radius', min: 10, max: 30, step: 0.5, value: 20, unit: 'mm' },
    { key: 'rw', label: 'Wrist radius', min: 1, max: 3.5, step: 0.1, value: 1.8, unit: 'mm' }
  ];
})();
