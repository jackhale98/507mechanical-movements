/* No. 24: a pair of spur gears on fixed shafts. Parametric (Tune panel): teeth on each, module. */
(function () {
  'use strict';
  const { S, PI, wrap } = window.SceneKit;
  const deg = 180 / PI, PA = 20 * PI / 180; // pressure angle assumed for the analysis (standard full-depth involute teeth)
  // path of contact of a standard pair (addendum = module), each tip's share cut short at the interference point (where an
  // undercut flank begins), and the contact ratio it gives
  function contact(z1, z2, mo) {
    const r1 = mo * z1 / 2, r2 = mo * z2 / 2, a = r1 + r2, b1 = r1 * Math.cos(PA), b2 = r2 * Math.cos(PA), lim = a * Math.sin(PA);
    const t1 = Math.sqrt((r1 + mo) ** 2 - b1 * b1), t2 = Math.sqrt((r2 + mo) ** 2 - b2 * b2);
    return { cr: (Math.min(t1, lim) + Math.min(t2, lim) - lim) / (PI * mo * Math.cos(PA)), under1: t2 > lim, under2: t1 > lim };
  }
  S[24] = m => { // a pair of spur gears on fixed shafts, as Brown draws them: about 26 teeth on the left, 32 on the right
    // The large gear is driven; the pinion is placed exactly from its angle (kinematic) with the tooth phase of mesh() in mech.js.
    const { z1, z2, mo } = m.params, ra = mo * z1 / 2, rb = mo * z2 / 2, ax = -2.5 - rb; // the pair centred as Brown's
    const a = m.gear({ x: ax, y: 0, z: z1, m: mo, fill: 'brass' }); a.label = 'large gear';
    const bx = ax + ra + rb;
    const b = m.gear({ x: bx, y: 0, z: z2, m: mo, fill: 'steel', kin: true }); b.label = 'pinion';
    m.addPin(b, m.ground, bx, 0); m.mount(bx, 0);
    const bAng = phi => PI - (PI - z1 * (0 - phi)) / z2; // mesh(): th2 = ang + PI - (PI - z1 (ang - th1)) / z2, line of centres ang = 0
    m.script(b, phi => ({ x: bx, y: 0, a: bAng(phi) }));
    m.drive(a, 0.9);
    m.rel(`the pinion turns the other way, ${z1}/${z2} as fast`, a, b, -z1 / z2);
    m.touch('pitch circles touch: centres r1 + r2 apart', () => { const p = a.body.getPosition(), q = b.body.getPosition(); return Math.hypot(q.x - p.x, q.y - p.y) - (a.r + b.r); }, 0.02);
    // a tooth of one meets a gap of the other on the line of centres (the tooth-phase condition, as in mesh())
    m.touch('teeth interleave', () => { const p = a.body.getPosition(), q = b.body.getPosition(), ang = Math.atan2(q.y - p.y, q.x - p.x);
      return wrap(b.zt * (b.body.getAngle() - ang - PI) + PI - a.zt * (ang - a.body.getAngle())); }, 0.05);
    const x0 = Math.min(-46, ax - ra - mo - 6), x1 = Math.max(42, bx + rb + mo + 6), ym = Math.max(28, ra + mo + 4, rb + mo + 4);
    m.setView(x0, -ym, x1, ym);
    m.measure('Ratio', () => `${z1} : ${z2}`);
    const c = contact(z1, z2, mo);
    m.analysis = {
      input: { label: 'Driving gear', unit: '°', fn: () => a.body.getAngle() * deg },
      outputs: [{ label: 'Driven gear', unit: '°', fn: () => b.body.getAngle() * deg }],
      keys: ['ratio', 'ma'],
      ma: { label: 'Torque out ÷ torque in' },
      extra: [
        { label: 'Centre distance', unit: 'mm', reduce: 'value', fn: () => (ra + rb) },
        { label: 'Contact ratio (20° teeth)', unit: '', reduce: 'value', fn: () => c.cr, digits: 2 }
      ],
      notes: [c.under1 ? `With ${z1} teeth the driving gear’s flanks would be undercut by the driven gear’s tips (20° teeth): weaker roots.` : null,
        c.under2 ? `With ${z2} teeth the driven gear’s flanks would be undercut by the driving gear’s tips (20° teeth want about 17 or more): weaker roots, shorter contact.` : null].filter(Boolean)
    };
  };
  S[24].params = [
    { key: 'z1', label: 'Teeth on the driving gear', min: 6, max: 80, step: 1, value: 26, unit: '' },
    { key: 'z2', label: 'Teeth on the driven gear', min: 6, max: 80, step: 1, value: 32, unit: '' },
    { key: 'mo', label: 'Module (pitch diameter ÷ teeth)', min: 0.75, max: 3, step: 0.25, value: 1.5, unit: 'mm' }
  ];
  S[24].feasible = p => {
    const c = contact(p.z1, p.z2, p.mo);
    if (c.cr < 1.05) return `These wheels can’t keep their teeth in mesh: with so few teeth one pair lets go before the next takes up (contact ratio ${c.cr.toFixed(2)}, it must be over 1). Add teeth to either wheel.`;
    return null;
  };
})();
