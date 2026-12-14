/* No. 399: a link for mending or tightening a chain: two halves, each with a swivel nut on one arm and a screw on the other; each screw works in the other half's nut. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: an oval link made in two U-shaped halves. On the left the upper half's arm ends in a swivel nut and the
     lower half's arm in a screw entering it from below; on the right it is the other way about. Turning both nuts the same way
     (the threads are handed so that both draw in) brings the halves together one pitch per turn and so tightens the chain or guy;
     the chain's own links hang from the two ends. Here the nuts are turned in (tightening) and back out. */
  S[399] = m => {
    const { p, turns, W } = m.params, rr = W / 2, a = 10, hN = 7, wN = 6.4, e = 5.5, D0 = 2 * a + 0.8 + e + 4;   // arm length, nut height/width, screw's length beyond its arm, starting distance between the halves' centres
    const phi = t => turns * TAU * (0.5 - 0.5 * Math.cos(t));                                   // the nuts' turn: in, then back out
    const D = t => D0 - p * phi(t) / TAU;                                                      // one pitch per turn
    m.baseSpeed = 0.5;
    const halfShape = s => { const pts = K.arcPts(0, 0, rr + 1.6, s > 0 ? 0 : PI, s > 0 ? PI : TAU, 24).concat(K.arcPts(0, 0, rr - 1.6, s > 0 ? PI : TAU, s > 0 ? 0 : PI, 24));
      return pts; };
    // a half: its bow (centre at its origin), its arms; s = +1 the upper half (bow up), -1 the lower; nutSide: x side carrying the nut
    const mkHalf = (s, nutSide, label) => { const h = m.kin(0, 0, 0, 2); h.label = label;
      m.draw(h, R => { R.poly(halfShape(s), 'iron', 1.1);
        for (const x of [-rr, rr]) { const isNut = Math.sign(x) === nutSide;
          R.rect(x - 1.6, s > 0 ? -a : 0, 3.2, a, 'iron', 1.1);
          if (!isNut) { const y0 = s > 0 ? -a - e : a; R.rect(x - 1.1, y0, 2.2, e, 'steel', 0.9);   // the screw beyond the arm
            const g = R.g; g.save(); g.beginPath(); g.rect(x - 1.1, y0, 2.2, e); g.clip(); for (let y = y0 - 2; y < y0 + e + 2; y += 0.9) R.line(x - 1.1, y, x + 1.1, y + 0.5, 0.5); g.restore(); }
          else R.rect(x - 2.4, s > 0 ? -a - 0.8 : a, 4.8, 0.8, 'steel', 0.9); } });
      return h; };
    const top = mkHalf(1, -1, 'upper half'), bot = mkHalf(-1, 1, 'lower half');
    m.script(top, t => ({ x: 0, y: D(t) / 2, a: 0 }));
    m.script(bot, t => ({ x: 0, y: -D(t) / 2, a: 0 }));
    m.drawOver(R => { const t = m.phase(), d = D(t), f = phi(t);
      // the swivel nuts, turning on their arms: the left one on the upper half, the right one on the lower
      K.drumSide(R, -rr, d / 2 - a - 0.8 - hN / 2, hN, wN, f, { vertical: true, fill: 'steel', r: wN / 2, pitch: 1.6, shaft: false });
      K.drumSide(R, rr, -d / 2 + a + 0.8 + hN / 2, hN, wN, -f, { vertical: true, fill: 'steel', r: wN / 2, pitch: 1.6, shaft: false });
      // the chain: a link through each bow
      for (const s of [-1, 1]) { const y = s * (d / 2 + rr); R.g.save(); R.g.translate(0, y + s * 5); R.poly(K.arcPts(0, 0, 3.4, 0, TAU, 20).map(q => [q[0] * 0.9, q[1] * 1.7]), null, 2.2); R.g.restore();
        R.line(0, y + s * 11, 0, s * 60, 2.2); R.line(-1.2, s * 62, 1.2, s * 62, 0.8); }
      R.arrowArc(-rr, d / 2 - a - 0.8 - hN / 2, wN / 2 + 2, PI * 1.15, PI * 1.85); R.arrowArc(rr, -d / 2 + a + 0.8 + hN / 2, wN / 2 + 2, PI * 1.15, PI * 1.85);
      R.text(Math.sin(t) > 0 ? 'tightening' : 'slackening', -3, D0 / 2 + rr + 16, { size: 9, align: 'right' });
      R.text('pull', 6, D0 / 2 + rr + 16, { size: 9, align: 'left' }); R.text('pull', 6, -D0 / 2 - rr - 16, { size: 9, align: 'left' });
    });
    // ---- what must hold
    const gap = () => top.body.getPosition().y - bot.body.getPosition().y;
    m.rel('the halves close one pitch per turn of the nuts (turning in)', mm => phi(mm.phase()), gap, -p / TAU, 1e-6, mm => Math.sin(mm.phase()) > 0.02);
    const eng = d => 2 * a + hN + 0.8 + e - d;                                                 // how far each screw is into its nut
    m.touch('each screw stays at least 2.5 mm into its nut', () => Math.max(0, 2.5 - eng(gap())), 1e-9);
    m.touch('the screws never reach the far end of the nuts (the arms)', () => Math.max(0, 2 * a + 0.8 + e + 0.3 - gap()), 1e-9);
    m.measure('Halves closed', () => (D0 - gap()).toFixed(2) + ' mm');
    m.setView(-28, -D0 / 2 - rr - 28, 28, D0 / 2 + rr + 26);
    const tS = p / (PI * (2.2 - p / 2)), lamS = Math.atan(tS), effS = tS / Math.tan(lamS + Math.atan(0.1));
    m.analysis = {
      input: { label: 'Nuts', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI, effort: { value: 10, label: 'Torque on the two nuts together' } }, cycle: TAU,
      // the screws' efficiency, tan λ / tan(λ + φ), from their drawn diameter (2.2 mm) and pitch, μ = 0.1
      eff: effS, warns: lamS < Math.atan(0.1) ? ['The screws are self-locking (lead angle ' + (lamS * 180 / PI).toFixed(1) + '°, under the friction angle 5.7°): the pull cannot unscrew them.'] : [],
      outputs: [{ label: 'Link length taken up', unit: 'mm', fn: mm => D0 - D(mm.phase()) }],
      keys: ['travel', 'ratio', 'ma'], ma: { label: 'Pull ÷ force at the nut’s flats (ideal, no friction)', scale: wN / 2 * TAU / p },
      notes: ['The two sides are in parallel: both nuts must be turned alike, each taking up one pitch per turn. The nuts swivel on their arms, so the link need not be twisted to tighten it.', 'The screws’ friction is allowed for: thread μ = 0.1, efficiency tan λ / tan(λ + φ) = ' + (100 * effS).toFixed(0) + '% for the drawn screws (' + (2.2 - p / 2).toFixed(1) + ' mm mean diameter); the swivel nuts’ friction on their arms is not counted. The two sides share the pull.']
    };
  };
  S[399].params = [
    { key: 'p', label: 'Pitch of the screws', min: 0.6, max: 1.6, step: 0.1, value: 1.0, unit: 'mm' },
    { key: 'turns', label: 'Nuts turned in', min: 1, max: 4, step: 0.5, value: 3, unit: 'turns' },
    { key: 'W', label: 'Width of the link', min: 16, max: 26, step: 1, value: 20, unit: 'mm' }
  ];
  S[399].feasible = p => p.p * p.turns > 3.7 ? 'The screws would run out of their nuts’ travel.' : null;
})();
