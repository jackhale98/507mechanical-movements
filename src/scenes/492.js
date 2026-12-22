/* No. 492: boat-detaching hook: the tackle's hook is held in a tongue hinged to an upright on the boat; a pull on the lever's rope slips the lever's eye off the tongue, which swings free and lets the hook slip out. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the upright standard, bolted through the boat, the tongue hinged at its top, the lever pivoted at the standard's
     middle with an eye at its upper end round the tongue's free end, its lower end curving away to the rope; the tackle's hook hangs
     in the tongue. Laid out so it works: the tongue hangs down from its hinge at 45° and its end lies in the eye; the lever's arm from its
     fulcrum to the eye is square to the tongue, so turning the lever (by the rope, pulled to the right) carries the eye straight along
     the tongue and off its end. The hook pulls up on the tongue and the boat's weight down on the standard: once free, the tongue swings
     up about its hinge while the boat sinks, the hook sliding out along the tongue, until it slips off the end and the boat drops away.
     Then the same is gone through backwards: the boat is
     hoisted under the hook, the tongue put back through it, and the lever's eye slipped over the tongue's end. Positions are worked out from the hook staying put and touching the tongue. */
  S[492] = m => {
    const { Lt, sh, eng } = m.params, aT = PI * 1.25, dT = [Math.cos(aT), Math.sin(aT)], hc = 0.9, sE = Lt - eng + hc, E0 = [sE * dT[0], sE * dT[1]];   // the eye, a collar 2·hc long round the tongue, its middle sE from the hinge
    const yF = (E0[0] * dT[0] + E0[1] * dT[1]) / dT[1], F = [0, yF], le = Math.hypot(E0[0], E0[1] - yF);   // fulcrum on the standard, its arm square to the tongue
    const Ph = [sh * dT[0], sh * dT[1]];                                                               // where the hook bears (fixed in space)
    const z1 = Math.asin(Math.min(0.9, (eng + 0.15) / le)), hE = 1.1 + le * (1 - Math.cos(z1)) + hc * Math.sin(z1) + 0.1, aEnd = PI - Math.acos(Math.min(1, -Ph[0] / Lt));                     // the lever's turn to slip the eye off; the tongue's angle when the hook slips off its end
    const lens = [0.8, 1.0, 1.1, 0.9, 0.9, 1.1, 1.0], drop2 = 10;
    const st = t => { const [i, f] = K.stages(t, lens), s = K.smooth(f);
      if (i === 0) return { i, z: 0, a: aT, Hy: 0 };
      if (i === 1) return { i, z: z1 * s, a: aT, Hy: 0 };
      if (i === 2) { const a = aT + (aEnd - aT) * f * f, sl = Ph[0] / Math.cos(a); return { i, z: z1, a, Hy: Ph[1] - sl * Math.sin(a), s: sl }; }
      const HyE = Ph[1] - Lt * Math.sin(aEnd);
      if (i === 3) return { i, z: z1, a: aEnd, Hy: HyE - drop2 * f * f };
      if (i === 4) return { i, z: z1, a: aEnd, Hy: HyE - drop2 * (1 - s) };
      if (i === 5) { const a = aEnd + (aT - aEnd) * s, sl = Ph[0] / Math.cos(a); return { i, z: z1, a, Hy: Ph[1] - sl * Math.sin(a), s: sl }; }
      return { i, z: z1 * (1 - s), a: aT, Hy: 0 }; };
    m.baseSpeed = 1;
    const yLo = Ph[1] - Lt * Math.sin(aEnd) - drop2 - 36;                                                // the foot of the standard at the lowest
    const boat = m.kin(0, 0, 0, 1); boat.label = 'standard (on the boat)'; m.script(boat, t => ({ x: 0, y: st(t).Hy, a: 0 }));
    m.draw(boat, R => { R.rect(-1.6, -36, 3.2, 37, 'iron', 1.1); for (let k = 0; k < 6; k++) R.line(-1.6, -36 + k * 1.2, 1.6, -35.4 + k * 1.2, 0.6);
      R.rect(-14, -31, 28, 4, 'wood', 1.1); R.hatchRect(-14, -31, 28, 4, 1.6); R.rect(-3, -35, 6, 2, 'iron', 1); R.text('boat', 18.5, -29, { size: 8 });
      R.rect(-2.4, -1.4, 4.8, 2.8, 'iron', 1); });
    const tongue = m.kin(0, 0, 0, 3); tongue.label = 'tongue';
    m.draw(tongue, R => { R.link(Lt - 1.1, 2.2, 'steel', [0], null, []); });
    m.script(tongue, t => { const s = st(t); return { x: 0, y: s.Hy, a: s.a }; });
    const lever = m.kin(0, 0, 0, 4); lever.label = 'lever';
    const eArm = Math.atan2(E0[1] - yF, E0[0]), low = [[0, 0], [3, -6], [7, -11], [9.5, -13]];
    m.draw(lever, R => { const g = R.g; g.save(); g.rotate(eArm); R.link(le - hE - 0.4, 2, 'iron', [0], null, []); R.rect(le - hE - 0.6, -hc, 2 * hE + 1.2, 2 * hc, 'iron', 1); g.restore();
      R.polyline(low, 'ink', 2.8); R.polyline(low, 'iron', 1.8); R.circle(9.5, -13, 1.1, 'iron', 0.9); R.circle(9.5, -13, 0.45, 'paper', 0.5); R.circle(0, 0, 1, 'steel', 0.8); });
    m.script(lever, t => { const s = st(t); return { x: F[0], y: F[1] + s.Hy, a: s.z }; });
    const eye = t => { const s = st(t), a = eArm + s.z; return [F[0] + le * Math.cos(a), F[1] + s.Hy + le * Math.sin(a)]; };
    const ropeEnd = t => { const s = st(t), c = Math.cos(s.z), sn = Math.sin(s.z); return [F[0] + 9.5 * c + 13 * sn, F[1] + s.Hy + 9.5 * sn - 13 * c]; };
    m.drawOver(R => { const t = m.phase(), s = st(t), g = R.g;
      // the tackle: block above, its hook down through the tongue (fixed in space while it holds)
      const hx = Ph[0];
      R.rope([[hx - 2.4, 30], [hx - 2.4, 16]], 1.2); R.rope([[hx + 0.4, 30], [hx + 0.4, 16]], 1.2);
      R.rect(hx - 4, 10, 6, 6, 'wood', 1.1); R.circle(hx - 1, 13, 1.8, 'iron', 0.9);
      const hk = [[hx - 2.1, 10], [hx - 2.1, Ph[1] + 0.95]].concat(K.arcPts(Ph[0], Ph[1] + 0.55, 2.1, PI, TAU + 0.5, 16));
      R.polyline(hk, 'ink', 3.2); R.polyline(hk, 'steel', 2);
      const re = ropeEnd(t); R.rope([re, [re[0] + 28, re[1] + 4 + 8 * Math.sin(s.z)]], 1.2);
      if (s.i === 1) { R.line(re[0] + 20, re[1] + 9, re[0] + 26, re[1] + 9.5, 1.3, 'accent'); R.poly([[re[0] + 28, re[1] + 9.7], [re[0] + 25.5, re[1] + 10.8], [re[0] + 25.7, re[1] + 8.4]], 'accent', 0.2); }
      R.text(['the hook held in the tongue', 'the rope pulled: the eye slips off the tongue', 'the tongue swings free: the hook slides out', 'the boat drops away', 'the boat brought back under the hook', 'the tongue put back through the hook', 'the eye slipped over the tongue’s end'][s.i], 4, yLo - 5, { size: 9.5 }); });
    // ---- what must hold
    m.touch('while it holds, the tongue’s end lies in the lever’s eye, and the eye runs off along the tongue without its sides touching', mm => { const s = st(mm.phase()); if (s.i > 1 && s.i < 6) return 0; const E = eye(mm.phase()), v = [E[0], E[1] - s.Hy], along = v[0] * dT[0] + v[1] * dT[1], off = Math.abs(-v[0] * dT[1] + v[1] * dT[0]);
      return Math.max(0, off + hc * Math.sin(s.z) + 1.1 - hE) + (s.i === 0 ? Math.abs(Lt - (along - hc) - eng) : 0); }, 1e-6);
    m.touch('the eye has cleared the tongue’s end before the tongue moves', mm => { const s = st(mm.phase()); if (s.i !== 2 && s.i !== 5) return 0; const E = eye(mm.phase()), v = [E[0], E[1] - s.Hy]; return Math.max(0, Lt + hc - (v[0] * dT[0] + v[1] * dT[1])); }, 1e-6);
    m.touch('while the tongue swings, the hook stays put and on the tongue (within its length)', mm => { const s = st(mm.phase()); if (s.i !== 2 && s.i !== 5) return 0; const P = [s.s * Math.cos(s.a), s.Hy + s.s * Math.sin(s.a)]; return Math.hypot(P[0] - Ph[0], P[1] - Ph[1]) + Math.max(0, s.s - Lt - 1e-9); }, 1e-9);
    m.rel('pulling the rope turns the lever so the eye runs along the tongue (le per radian)', lever, mm => { const E = eye(mm.phase()), s = st(mm.phase()); return E[0] * dT[0] + (E[1] - s.Hy) * dT[1]; }, le, 0.05, mm => st(mm.phase()).i === 1);
    m.measure('Lever turned to release', () => (z1 * 180 / PI).toFixed(0) + '°');
    m.touch('the boat and the foot of the standard stay in the picture', mm => Math.max(0, yLo - (st(mm.phase()).Hy - 36)), 1e-9);
    m.setView(-30, yLo - 9, 40, 31);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: lens.reduce((a, b) => a + b, 0),
      outputs: [{ label: 'Boat (standard’s top)', unit: 'mm', fn: mm => st(mm.phase()).Hy }, { label: 'Lever', unit: '°', fn: mm => st(mm.phase()).z * 180 / PI }],
      keys: ['travel'],
      extra: [{ label: 'Load on the eye ÷ the boat’s pull on the hook', unit: '', reduce: 'value', fn: () => sh / Lt }],
      notes: ['The eye bears only part of the load (the hook’s distance from the hinge over the tongue’s length), and since the lever’s arm stands square to the tongue that load has no tendency to turn the lever: a light pull releases a heavy boat.', 'One apparatus at each end, both ropes pulled together, lets the boat go level.']
    };
  };
  S[492].params = [
    { key: 'Lt', label: 'Tongue, hinge to end', min: 8, max: 14, step: 0.5, value: 10, unit: 'mm' },
    { key: 'sh', label: 'Hook’s place on the tongue, from the hinge', min: 2.5, max: 6, step: 0.25, value: 4.5, unit: 'mm' },
    { key: 'eng', label: 'Length of tongue held in the eye', min: 1, max: 2.5, step: 0.25, value: 2, unit: 'mm' }
  ];
  S[492].feasible = p => p.sh > p.Lt - p.eng - 1.25 ? 'The hook would foul the lever’s eye: put it nearer the hinge, or make the tongue longer.' : null;
  S[492].note = 'Brown’s figure is too small to show how the parts lie; here the tongue hangs from its hinge at 45° and the lever’s upper arm stands square to it, the eye being a collar round the tongue; so the eye slips straight off the tongue’s end when the rope is pulled.';
})();
