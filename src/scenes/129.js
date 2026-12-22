/* No. 129: Chinese windlass, in front elevation as Brown draws it. */
(function () {
  'use strict';
  const { S, TAU, drumSide, clamp, pulleyAt } = window.SceneKit;
  // One shaft carries a large barrel (left) and a small one (right). The rope is wound on them in opposite senses: it comes down the front
  // of the large barrel, round the pulley that carries the hook, and up the back of the small barrel. Turning the crank winds rope onto the
  // large barrel while the small one pays it out, so the pulley rises by half the difference of the two circumferences per turn: a very slow,
  // powerful lift from a short crank. Turning back lowers it the same way.
  const windlass = (o = {}) => m => {
    const { R: rL, r: rS, h: crank } = m.params, d = 1.3, yD = 22, L0 = -20, L1 = -4, S0 = 5, S1 = 15;
    const lift = ph => ph * (rL - rS) / 2;           // pulley rise per radian of the crank
    const coil = ph => d * ph / TAU;                 // the rope's leaving point moves one rope's width along each barrel per turn
    const xL = ph => clamp(-12 + coil(ph), L0 + 1, L1 - 1), xS = ph => clamp(9 + coil(ph), S0 + 1, S1 - 1);
    const y0 = -6;
    m.baseSpeed = 1; m.swing = [-6, 6];
    m.drawUnder(R => { // the frame: two uprights on a sill, bearings at the top
      R.rect(-27, -40, 4, 66, 'wood', 1.1); R.rect(22, -40, 4, 66, 'wood', 1.1); R.rect(-32, -42, 63, 3, 'wood', 1.1); R.ground(-34, -42, 33, -42);
      R.rect(-29, yD - 1.4, 60, 2.8, 'steel', 1); });
    m.drawOver(R => { const ph = m.phase(), y = y0 + lift(ph), xl = xL(ph), xs = xS(ph), px = (xl + xs) / 2, pr = (xs - xl) / 2;
      // the back rope (up the back of the small barrel) is drawn first, the front one last
      R.rope([[xs, yD - rS], [xs, y]], 1.1);
      // barrels seen from the front: near faces move up as the crank turns forward (winding onto the large one)
      drumSide(R, (L0 + L1) / 2, yD, L1 - L0, 2 * rL, ph, { r: rL, fill: 'wood', shaft: false });
      drumSide(R, (S0 + S1) / 2, yD, S1 - S0, 2 * rS, ph, { r: rS, fill: 'wood', shaft: false });
      // rope coils: on the large barrel from its left flange to the leaving point, on the small one from the leaving point to its right flange
      const coils = (a, b, r, sh) => { const g = R.g; g.save(); g.beginPath(); g.rect(a, yD - r - 0.6, b - a, 2 * r + 1.2); g.clip(); R.rect(a, yD - r - 0.6, b - a, 2 * r + 1.2, 'band', 0.9);
        for (let x = a - 4 + ((sh % d) + d) % d; x < b + 4; x += d) R.line(x, yD - r - 0.6, x + d * 0.5, yD + r + 0.6, 0.5, 'paper'); g.restore(); };
      coils(L0, xl + 0.6, rL, coil(ph)); coils(xs - 0.6, S1, rS, coil(ph));
      for (const x of [L0, L1, S0, S1]) R.rect(x - 0.8, yD - rL - 2.5, 1.6, 2 * rL + 5, 'wood', 1);
      // the crank on the right-hand end of the shaft, seen edge on: its arm foreshortens as it turns
      const ay = crank * Math.cos(ph); R.rect(30, yD - 1.2, 3, 2.4, 'steel', 1); R.line(32, yD, 32, yD + ay, 2.6); R.rect(32, yD + ay - 1, 5, 2, 'wood', 1);
      R.rope([[xl, yD - rL], [xl, y]], 1.1);
      // the pulley in the bight, with its hook: its left side goes up with the front rope, its right side down, so it turns clockwise
      pulleyAt(R, px, y, pr - 0.4, -(ph * (rL + rS) / 2) / pr, 'iron', 4);
      R.rect(px - 1.2, y - pr - 4, 2.4, 4, 'iron', 1); R.weight(px, y - pr - 4, 10, 7);
    });
    m.rel('the pulley rises half the difference of the radii per radian', mm => mm.phase(), mm => y0 + lift(mm.phase()), (rL - rS) / 2);
    m.analysis = { input: { label: 'Crank angle', unit: '°', fn: () => m.phase() * 180 / Math.PI, effort: { force: 200, radius: crank, label: 'Hand on the crank handle' } }, outputs: [{ label: 'Load height', unit: 'mm', fn: () => lift(m.phase()) }],
      keys: ['travel', 'ratio'] }; // (load ÷ force at the handle is in the force block)
    m.setView(-36, -44, 40, Math.max(36, yD + crank + 4));
    m.measure('Rise per turn of the crank', () => (Math.PI * (rL - rS)).toFixed(1) + ' mm (π × (R − r))');
  };
  S[129] = windlass();
  S[129].params = [{ key: 'R', label: 'Large barrel radius', min: 6, max: 10, step: 0.5, value: 9, unit: 'mm' },
    { key: 'r', label: 'Small barrel radius', min: 3, max: 9.5, step: 0.5, value: 6, unit: 'mm' },
    { key: 'h', label: 'Crank, shaft to handle', min: 8, max: 24, step: 0.5, value: 14, unit: 'mm' }];
  S[129].feasible = p => p.r >= p.R ? 'The small barrel must be smaller than the large one, or the load would not rise.' : null;
})();
