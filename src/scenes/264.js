/* No. 264: two worm-wheels of 100 and 101 teeth on one worm: one gains a turn on the other in 10,100 turns of the worm. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's view: the two wheels side by side, edge on, loose on one shaft, both in gear with the worm above them (seen end on, cut
     through); a pointer on each wheel stands up beside them. Each turn of the worm moves each wheel one tooth: the 100-tooth wheel
     1/100 turn, the 101-tooth wheel 1/101 turn, so the first gains 1/10,100 of a turn on the second per turn of the worm, a whole
     turn in 10,100 turns. Both wheels are of one diameter (the 101 teeth a little finer). The worm turns two turns a second; the
     small dial beside shows both pointers face on, and the angle gained so far. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), z1 = Math.round(P.z1), z2 = z1 + Math.round(P.dz), R = 24, rw = 6.2, wW = 5, gap = 3, x1 = -(gap + wW) / 2, x2 = -x1, sp = o.speed ?? 2;
    const cyc = 10 / sp, phi = t => TAU * sp * t, th1 = t => -phi(t) / z1, th2 = t => -phi(t) / z2, gain = t => th1(t) - th2(t);
    const D = [21, 22], rD = 7.5;
    m.baseSpeed = 1;
    const worm = m.kin(0, R + rw, 0, 2); worm.label = 'worm';
    m.draw(worm, Rr => { Rr.circle(0, 0, rw, 'steel', 1.2); Rr.circle(0, 0, rw * 0.58, 'iron', 1); Rr.hatchPoly(window.MechKit.circlePts(rw * 0.58, 24), 0.8); Rr.circle(0, 0, rw * 0.58, null, 1); Rr.line(rw * 0.62, 0, rw * 0.95, 0, 1.6); });
    m.script(worm, t => ({ x: 0, y: R + rw, a: phi(t) }));
    m.drawOver(Rr => { const t = m.phase(), a1 = th1(t), a2 = th2(t), g = Rr.g;
      Rr.rect(-12, -0.9, 32, 1.8, 'steel', 1);
      K.drumSide(Rr, x1, 0, wW, 2 * R, -a1, { r: R, teeth: true, pitch: TAU * R / z1, slant: 0.6, shaft: false, fill: 'brass' });
      K.drumSide(Rr, x2, 0, wW, 2 * R, -a2, { r: R, teeth: true, pitch: TAU * R / z2, slant: 0.6, shaft: false, fill: 'brass' });
      // the pointers, edge on: each stands from the shaft at its wheel's angle (from upright), seen foreshortened
      const pl = 18; for (const [x, a] of [[x2 + wW / 2 + 2, a1], [x2 + wW / 2 + 4.5, a2]]) { const h = pl * Math.cos(a); Rr.line(x, 0, x, h, 1.4); Rr.rect(x - 0.9, -1.1, 1.8, 2.2, 'steel', 0.8); }
      Rr.text('100', x1, -R - 2.5, { size: 9 }); Rr.text('101', x2, -R - 2.5, { size: 9 });
      // the dial, face on
      Rr.circle(D[0], D[1], rD, 'paper', 1); for (let k = 0; k < 20; k++) { const a = k * TAU / 20; Rr.line(D[0] + rD * 0.86 * Math.sin(a), D[1] + rD * 0.86 * Math.cos(a), D[0] + rD * Math.sin(a), D[1] + rD * Math.cos(a), 0.6); }
      const hand = (a, L, w, col) => Rr.line(D[0], D[1], D[0] + L * Math.sin(-a), D[1] + L * Math.cos(-a), w, col);
      hand(a1, rD * 0.9, 1.6); hand(a2, rD * 0.9, 1.1, 'accent'); Rr.circle(D[0], D[1], 0.6, 'ink', 0.5);
      Rr.text('pointers, face on', D[0], D[1] - rD - 2.4, { size: 8 }); Rr.text('black: 100 teeth, red: 101', D[0], D[1] - rD - 4.8, { size: 8 }); Rr.text('gained: ' + (Math.abs(gain(t)) * 180 / PI).toFixed(2) + '°', D[0], D[1] - rD - 7.2, { size: 8 });
    });
    m.rel('the 100-tooth wheel turns a tooth per turn of the worm', worm, mm => th1(mm.phase()), -1 / z1, 1e-6);
    m.rel('the 101-tooth wheel turns a tooth per turn of the worm, the same way', worm, mm => th2(mm.phase()), -1 / z2, 1e-6);
    m.touch('the worm meets both wheels at their pitch circles', () => Math.abs(worm.body.getPosition().y - (R + rw)), 1e-9);
    m.touch('one wheel gains a whole turn on the other in z1 × z2 / (z2 − z1) turns of the worm', () => Math.abs(z1 * z2 / (z2 - z1) * (1 / z1 - 1 / z2) - 1), 1e-9);
    m.measure('Worm turns so far', () => (phi(m.phase()) / TAU).toFixed(0) + '; gain ' + (Math.abs(gain(m.phase())) / TAU * 360).toFixed(2) + '°');
    m.analysis = { force: false /* no force block: the gain of one wheel on the other is a count, not a load */, cycle: cyc, input: { label: 'Worm', unit: 'turns', fn: mm => phi(mm.phase()) / TAU }, outputs: [{ label: 'Gain of one wheel on the other', unit: '°', fn: mm => -gain(mm.phase()) * 180 / PI }], keys: ['travel'],
      // (the ratio, 1 in 10,100 for Brown’s wheels, is too small to quote as a decimal: it is given as turns of the worm for one gained)
      extra: [{ label: 'Gained per turn of the worm', unit: '°', digits: 4, reduce: 'value', fn: () => 360 * (z2 - z1) / (z1 * z2) }, { label: 'Worm turns for one turn gained', unit: '', reduce: 'value', fn: () => z1 * z2 / (z2 - z1) }] };
    m.setView(...(o.view || [-14, -R - 5, 30, R + 2 * rw + 2]));
  };
  S[264] = fn();
  S[264].note = "A small dial is added beside Brown's view to show the two pointers face on, so the slow gain of one wheel on the other can be read.";
  S[264].params = [
    { key: 'z1', label: 'Teeth on the first wheel', min: 20, max: 200, step: 1, value: 100, unit: '' },
    { key: 'dz', label: 'The second wheel has more by', min: 1, max: 5, step: 1, value: 1, unit: '' }
  ];
})();
