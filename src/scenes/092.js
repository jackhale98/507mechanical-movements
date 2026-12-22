/* No. 92: crank and connecting rod driving a crosshead in straight guides. Parametric (Tune panel): crank radius, rod length, offset. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  const deg = 180 / PI;
  S[92] = m => {
    // The crank is the driven body; the rod and crosshead are placed exactly from the crank's angle (kinematic), so the drawing,
    // the checks and the Tune panel's curves all come from the same closed form. Brown's proportions: crank 12, rod 40, in line.
    const { r, l, e } = m.params, O = [-30, 0], w = 12, h = 8;
    const pinAt = a => [O[0] + r * Math.cos(a), O[1] + r * Math.sin(a)];
    const xOf = a => { const p = pinAt(a); return p[0] + Math.sqrt(Math.max(0, l * l - (e - p[1]) ** 2)); };
    const c = m.crank({ x: O[0], y: O[1], r, disc: r + 3, fill: 'iron' });
    const rod = m.kin(pinAt(0)[0], 0, 0, 1);
    m.draw(rod, R => R.link(l, 4, 'steel', [0, l], null, []));
    m.script(rod, ph => { const p = pinAt(ph); return { x: p[0], y: p[1], a: Math.atan2(e - p[1], xOf(ph) - p[0]) }; });
    const sl = m.kin(xOf(0), e, 0, 2);
    m.draw(sl, R => R.rect(-w / 2, -h / 2, w, h, 'brass'));
    m.script(sl, ph => ({ x: xOf(ph), y: e, a: 0 }));
    m.addPin(rod, c, pinAt(0)[0], pinAt(0)[1]); m.addPin(sl, rod, xOf(0), e);
    const xMin = O[0] + Math.sqrt(Math.max(0, (l - r) ** 2 - e * e)), xMax = O[0] + Math.sqrt((l + r) ** 2 - e * e);
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(xMin - w / 2 - 4, e + s * (h / 2 + 0.6), xMax + w / 2 + 4, e + s * (h / 2 + 0.6), -s); });
    m.drive(c, 1.6); c.label = 'crank'; rod.label = 'connecting rod'; sl.label = 'crosshead';
    // checks: the crosshead is where crank radius r and rod l put it; the rod keeps its length between the crank pin and the crosshead pin
    m.touch('crosshead at the crank-and-rod position', () => { const a = c.body.getAngle(), p = pinAt(a); return sl.body.getPosition().x - (p[0] + Math.sqrt(l * l - (e - p[1]) ** 2)); }, 0.05);
    m.touch('rod keeps its length', () => { const p = pinAt(c.body.getAngle()), q = sl.body.getPosition(); return Math.hypot(q.x - p[0], q.y - p[1]) - l; }, 0.05);
    m.touch('crosshead stays on its line', () => sl.body.getPosition().y - e, 0.02);
    m.drawUnder(R => R.centre(O[0], O[1], r + 8));
    const ym = Math.max(22, r + 7, Math.abs(e) + h + 4);
    m.setView(Math.min(-50, O[0] - r - 8), -ym, Math.max(46, xMax + w / 2 + 8), ym);
    m.measure('Crank : rod', () => `${r} mm : ${l} mm`);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: () => c.body.getAngle() * deg },
      outputs: [{ label: 'Crosshead', unit: 'mm', fn: () => sl.body.getPosition().x - O[0] }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel', 'ma'],
      extra: [{ label: 'Transmission angle, least', unit: '°', reduce: 'min', fn: () => 90 - Math.abs(rod.body.getAngle()) * deg,
        warn: v => v < 45 ? `The rod leans to ${(90 - v).toFixed(0)}° from the line of stroke: heavy side thrust on the guides.` : null }],
      ma: { label: 'Thrust ÷ crank-pin force, least', scale: r } // crosshead force per unit tangential force at the pin = r / (dx/dθ)
    };
  };
  S[92].params = [
    { key: 'r', label: 'Crank radius', min: 4, max: 30, step: 0.5, value: 12, unit: 'mm' },
    { key: 'l', label: 'Rod length', min: 10, max: 90, step: 0.5, value: 40, unit: 'mm' },
    { key: 'e', label: 'Offset of the line of stroke', min: -20, max: 20, step: 0.5, value: 0, unit: 'mm' }
  ];
  S[92].feasible = p => {
    if (p.r >= p.l) return 'The crank is longer than the rod: it can’t go round.';
    if (p.r + Math.abs(p.e) >= p.l) return 'The rod is too short for this offset: at the top of its turn the crank pin is further from the line of stroke than the rod can reach. The rod must be longer than the crank radius plus the offset.';
    return null;
  };
})();
