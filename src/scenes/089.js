/* No. 89. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): throw, sheave radius, rod length. */
(function () {
  'use strict';
  const { S, TAU, PI } = window.SceneKit;
  S[89] = m => { // eccentric and strap
    const { ex, Rs, rodL } = m.params, c = m.body(-24, 0, 0); m.hitCircle(c, Rs, ex, 0); m.pivot(c, -24, 0, m.ground, { noMount: true });
    m.draw(c, R => { R.circle(ex, 0, Rs, 'iron', 1.2); R.circle(0, 0, 2.6, 'steel', 1); });
    const rod = m.body(-24 + ex, 0, 0); m.hitBox(rod, rodL / 2, 2, rodL / 2, 0, 0, 0.5);
    m.draw(rod, R => { const g = R.g; g.beginPath(); g.arc(0, 0, Rs + 3, 0, TAU); g.arc(0, 0, Rs + 0.3, 0, TAU, true); R.fillStroke('steel', 1.1); R.rect(Rs + 2.5, -1.8, rodL - Rs - 2.5, 3.6, 'steel', 1.1); });
    m.pin(c, rod, -24 + ex, 0, { hidden: true });
    const sl = m.slider({ x: -24 + ex + rodL, y: 0, w: 10, h: 6, guides: false });
    // the guides hold the slide from end to end of its stroke, and start clear of the strap at its furthest out
    const g0 = -24 + Math.max(rodL - ex - 8, ex + Rs + 4), g1 = -24 + rodL + ex + 8;
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(g0, 3.6 * s, g1, 3.6 * s, -s); });
    m.pin(rod, sl, -24 + ex + rodL, 0);
    m.drive(c, 1.5); c.label = 'eccentric'; rod.label = 'rod'; sl.label = 'slide';
    // checks: the strap stays concentric with the eccentric (centre ex from the shaft), and the slide is where the equivalent crank of
    // radius ex and rod rodL puts it: x = ex cos(a) + sqrt(rodL^2 - (ex sin(a))^2) from the shaft
    m.touch('strap concentric with the eccentric', () => { const a = c.body.getAngle(), q = rod.body.getPosition(); return Math.hypot(q.x - (-24 + ex * Math.cos(a)), q.y - ex * Math.sin(a)); }, 0.05);
    m.touch('slide at the crank-and-rod position', () => { const a = c.body.getAngle(), s = sl.body.getPosition(); return s.x - (-24 + ex * Math.cos(a) + Math.sqrt(rodL * rodL - (ex * Math.sin(a)) ** 2)); }, 0.05);
    const ym = Math.max(22, Rs + ex + 4);
    m.setView(-24 - ex - Rs - 7, -ym, Math.max(46, g1 + 3), ym);
    m.analysis = {
      input: { label: 'Eccentric', unit: '°', fn: () => c.body.getAngle() * 180 / PI },
      outputs: [{ label: 'Slide', unit: 'mm', fn: () => sl.body.getPosition().x + 24 }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel', 'ma'],
      ma: { label: 'Thrust ÷ force at the eccentric’s centre, least', scale: ex },
      extra: [{ label: 'Rubbing speed in the strap ÷ speed of an equal crank pin', unit: '', reduce: 'value', fn: () => Rs / ex, digits: 2 }]
    };
  };
  S[89].params = [
    { key: 'ex', label: 'Throw (eccentricity)', min: 2, max: 10, step: 0.5, value: 7, unit: 'mm' },
    { key: 'Rs', label: 'Sheave radius', min: 8, max: 22, step: 0.5, value: 11, unit: 'mm' },
    { key: 'rodL', label: 'Rod length, centre to centre', min: 30, max: 90, step: 1, value: 46, unit: 'mm' }
  ];
  S[89].feasible = p => {
    if (p.Rs < p.ex + 3.5) return 'The sheave must take the shaft inside it: its radius has to exceed the throw by the shaft’s radius and some metal (3.5 mm here).';
    if (p.rodL < 2 * p.ex + p.Rs + 5) return 'The rod is too short: the strap would run into the slide’s guides. It must be longer than twice the throw plus the sheave radius.';
    return null;
  };
})();
