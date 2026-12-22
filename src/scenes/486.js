/* No. 486: horizontal windmill on an upright shaft (plan): sails hinged on the arms are pressed flat against them going with the wind and swing edge-on returning against it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure is a plan: the upright shaft (square), six arms, a sail near the end of each, the wind's arrow coming up from the
     bottom. He says only that the sails are pivoted so as to give their faces to the wind going with it and their edges coming back.
     Worked out here as a sail hung on an upright hinge at the end of each arm (on the side the wind comes from), free to swing on that
     side only, the arm being its stop: on the half where the arms move with the wind (the right, turning anticlockwise) the wind presses each
     sail flat against its arm, square to the wind as the arm crosses it; on the other half the sail swings free and trails straight
     downwind like a vane, edge-on. As an arm comes to point downwind its sail, lying back along it, is caught by the wind on its back
     and swings over through half a turn to trail. The sails' own speed is taken as small beside the wind's (a drag mill). */
  S[486] = m => {
    const { n, R, Ls } = m.params, Ra = R, wa = 1.8, Du = 0.5;
    const rot = t => t;                                                                            // anticlockwise, as Brown's sails lie
    const armA = (k, t) => k * TAU / n + PI / 2 - rot(t);                                          // angles worked in the mirror (x to the left)
    const delta = a => { const u = K.mod(PI / 2 - a, TAU); if (u >= PI) return PI; if (u >= Du) return u; const f = K.smooth(u / Du); return PI * (1 - f) + u * f; };
    const closed = a => K.mod(PI / 2 - a, TAU) >= PI;
    m.baseSpeed = 0.5;
    const rotor = m.kin(0, 0, 0, 1); rotor.label = 'arms on the upright shaft';
    m.draw(rotor, R => { for (let k = 0; k < n; k++) { R.g.save(); R.g.rotate(k * TAU / n + PI / 2); R.rect(3, -wa / 2, Ra - 3, wa, 'wood', 1); R.g.restore(); } R.rect(-4.5, -4.5, 9, 9, 'iron', 1.2); R.rect(-2.2, -2.2, 4.4, 4.4, 'steel', 1); });
    m.script(rotor, t => ({ x: 0, y: 0, a: rot(t) }));
    const sails = [];
    for (let k = 0; k < n; k++) { const sp = m.kin(0, 0, 0, 2); sp.label = 'sail';
      m.draw(sp, R2 => { R2.rect(0, -0.5, Ls, 1.0, 'paper', 1.2); R2.circle(0, 0, 0.8, 'iron', 0.8); });
      m.script(sp, t => { const a = armA(k, t), H = [R * Math.cos(a) - wa / 2 * Math.sin(a), R * Math.sin(a) + wa / 2 * Math.cos(a)], d = delta(a); return { x: -H[0], y: H[1], a: PI - a - d }; }); sails.push(sp); }
    m.drawUnder(R2 => { const g = R2.g; g.save(); g.setLineDash([R2.lw(3), R2.lw(3)]); R2.circle(0, 0, R, null, 0.6); g.restore();
      R2.line(0, -R - 16, 0, -R - 6, 1.4, 'accent'); R2.poly([[0, -R - 4], [-1.4, -R - 7], [1.4, -R - 7]], 'accent', 0.2); R2.text('wind', 3, -R - 12, { size: 9, align: 'left' }); });
    m.drawOver(R2 => { R2.arrowArc(0, 0, 7.5, PI * 0.1, PI * 0.6); R2.text('faces to the wind', R - 2, R + 5, { size: 8.5 }); R2.text('edges to the wind', -R + 2, R + 5, { size: 8.5 }); });
    // ---- what must hold
    m.rel('the arms turn anticlockwise (seen from above), driven by the sails on the right', mm => mm.phase(), rotor, 1, 1e-6);
    m.touch('a free sail trails straight downwind (edge to the wind)', mm => { const t = mm.phase(); let e = 0; sails.forEach((sp, k) => { const a = armA(k, t), u = K.mod(PI / 2 - a, TAU); if (u >= Du && u <= PI) e = Math.max(e, Math.abs(K.wrap(sp.body.getAngle() - PI / 2))); }); return e; }, 1e-9);
    m.touch('a sail lies flat on its arm only while the arm moves with the wind', mm => { const t = mm.phase(); let e = 0; for (let k = 0; k < n; k++) { const a = armA(k, t); if (closed(a)) e = Math.max(e, Math.max(0, Math.cos(a))); } return e; }, 1e-9);
    // the wind's push on a sail lying on its arm, less than its full push as the arm leans, over that on one square to the wind (cos² of the lean)
    const effort = (k, t) => { const a = armA(k, t); return closed(a) ? Math.cos(a) ** 2 : 0; }, torque = t => { let q = 0; for (let k = 0; k < n; k++) q += effort(k, t); return q; };
    m.measure('Sails driving', () => { let c = 0; for (let k = 0; k < n; k++) if (closed(armA(k, m.phase()))) c++; return c + ' of ' + n; });
    m.setView(-R - Ls - 8, -R - 18, R + Ls * 0.2 + 8, R + Ls + 6);
    m.analysis = {
      input: { label: 'Arms', unit: '°', fn: mm => rot(mm.phase()) * 180 / PI }, cycle: TAU,
      outputs: [{ label: 'Turning effort of one sail, ÷ its most', unit: '×', fn: mm => effort(0, mm.phase()) }, { label: 'Turning effort of all the sails, ÷ the most of one', unit: '×', fn: mm => torque(mm.phase()) }],
      keys: ['travel'],
      notes: ['Each sail drives only on the half of its round that goes with the wind, and pushes hardest as its arm stands square across the wind.', n % 2 ? 'With ' + n + ' arms (an odd number) the sum still rises and falls a little, ' + 2 * n + ' times a turn.' : 'With an even number of arms the sails’ efforts add up to the same at every moment, ' + (n / 4).toFixed(n % 4 ? 1 : 0) + ' times the most of one sail: as one fails the next makes it good. An odd number leaves a small ripple.', 'A mill of this kind can never go faster than the wind at its sails, and its returning sails, edge-on, still drag a little: it is far less effective than the common windmill (No. 485) for its size.']
    };
  };
  S[486].params = [
    { key: 'n', label: 'Number of arms', min: 4, max: 8, step: 1, value: 6, unit: '' },
    { key: 'R', label: 'Arms, to the sails’ hinges', min: 18, max: 34, step: 1, value: 28, unit: 'mm' },
    { key: 'Ls', label: 'Width of each sail', min: 6, max: 16, step: 1, value: 11, unit: 'mm' }
  ];
  S[486].feasible = p => p.Ls > p.R - 6 ? 'The sails would reach the shaft when lying back on their arms.' : null;
  S[486].note = 'Brown does not say how the sails are pivoted. Here each hangs on an upright hinge at the end of its arm, the arm itself being the stop: the wind holds it flat against the arm on the half going with the wind and lets it trail edge-on on the other.';
})();
