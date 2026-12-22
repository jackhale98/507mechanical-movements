/* No. 416: helping a treadle crank over its dead centres: a spring A pulls the crank pin B toward a position at right angles to the dead centres, so the crank never comes to rest on one. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the crank (on the fly-wheel's shaft, right), the rod from its pin B down to the end of the treadle, the treadle
     pivoted near that end; to the left the spring A, its cord running to the pin. Taken here as a spring barrel A (a coiled spring
     inside winds the cord in), as his drawing suggests. The cord's pull is greatest about the rod's line (the dead centres are
     where the rod's line passes through the shaft) and draws the crank round toward the side facing A, so a treadle left alone
     stops with the crank across the dead centres, ready to start. The crank is shown turning steadily, worked by the treadle. */
  S[416] = m => {
    const { r, L, k } = m.params, O = [0, 0], Cd = [-26, 2], rd = 4.5, T = [-13, -L], a = 12, lf = 26;   // shaft, spring barrel, treadle pivot, treadle's short arm and its foot arm
    const B = t => [r * Math.cos(t), r * Math.sin(t)];
    const J = t => K.cc(B(t), L, T, a, 1);                                                // the treadle's end (rod joint)
    let gy = 0; for (let i = 0; i < 120; i++) { const j = J(i / 120 * TAU), s = (j[1] - T[1]) / a; gy = Math.max(gy, lf * s, -a * s); } gy = T[1] - gy - 2.5;   // the floor, clear of either end of the treadle at its lowest
    const tan = t => K.tangentLine(Cd, rd, B(t), 0);                                       // the cord: off the barrel's top, to the pin
    const free = t => { const [p, q] = tan(t); return Math.hypot(q[0] - p[0], q[1] - p[1]); };
    const aT = t => { const p = tan(t)[0]; return Math.atan2(p[1] - Cd[1], p[0] - Cd[0]); };
    const sg = (() => { const [p, q] = tan(0); return Math.sign((p[0] - Cd[0]) * (q[1] - p[1]) - (p[1] - Cd[1]) * (q[0] - p[0])); })();   // the barrel's turn when it pays out
    const fMin = (() => { let v = 1e9; for (let i = 0; i < 360; i++) v = Math.min(v, free(i / 360 * TAU)); return v; })();
    const psi = t => aT(t) + sg * (free(t) - fMin) / rd;                                   // barrel's angle (cord inextensible, wound on it)
    const pull = t => k * (1 + (free(t) - fMin) / 6);                                     // the spring's pull (preloaded, rising as the cord is drawn out)
    const torque = t => { const b = B(t), [p] = tan(t), d = Math.hypot(p[0] - b[0], p[1] - b[1]); return pull(t) * (b[0] * (p[1] - b[1]) - b[1] * (p[0] - b[0])) / d; };
    // dead centres: the rod's line through the shaft
    const dc = t => { const b = B(t), j = J(t); return (b[0] - j[0]) * (O[1] - j[1]) - (b[1] - j[1]) * (O[0] - j[0]); };
    const dcs = []; for (let i = 0; i < 720; i++) { const t0 = i / 720 * TAU, t1 = (i + 1) / 720 * TAU; if (dc(t0) * dc(t1) <= 0) { let lo = t0, hi = t1; for (let j = 0; j < 40; j++) { const mid = (lo + hi) / 2; if (dc(lo) * dc(mid) <= 0) hi = mid; else lo = mid; } dcs.push(lo); } }
    let rest = 0, best = 1e9; for (let i = 0; i < 720; i++) { const t0 = i / 720 * TAU; if (free(t0) < best) { best = free(t0); rest = t0; } }
    m.baseSpeed = 1.1;
    const crank = m.kin(0, 0, 0, 2); crank.label = 'crank';
    m.draw(crank, R => { R.pulley(r + 9, 'iron', 6); R.arm(r, 3.4, 'steel'); R.circle(r, 0, 1.4, 'steel', 1); });
    m.script(crank, t => ({ x: 0, y: 0, a: t }));
    m.addPin(crank, m.ground, 0, 0);
    const rod = m.kin(0, 0, 0, 3); rod.label = 'treadle rod';
    m.draw(rod, R => R.link(L, 1.8, 'wood', [0, L], null, []));
    m.script(rod, t => { const b = B(t), j = J(t); return { x: b[0], y: b[1], a: Math.atan2(j[1] - b[1], j[0] - b[0]) }; });
    const tr = m.kin(T[0], T[1], 0, 3); tr.label = 'treadle';
    m.draw(tr, R => { R.poly([[a, -1], [a, 1], [-lf, 1.2], [-lf, -1.2]], 'wood', 1.1); R.circle(0, 0, 1.3, 'paper', 0.9); R.circle(a, 0, 1, 'paper', 0.8); });
    m.script(tr, t => { const j = J(t); return { x: T[0], y: T[1], a: Math.atan2(j[1] - T[1], j[0] - T[0]) }; });
    m.addPin(tr, m.ground, T[0], T[1]);
    const bar = m.kin(Cd[0], Cd[1], 0, 2); bar.label = 'spring barrel A';
    m.draw(bar, R => { R.circle(0, 0, rd, 'brass', 1.1); const sp = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a2 = u * 3 * TAU; sp.push([(1 + 2.6 * u) * Math.cos(a2), (1 + 2.6 * u) * Math.sin(a2)]); } R.polyline(sp, 'ink', 0.6); R.circle(0, 0, 1, 'iron', 0.8); });
    m.script(bar, t => ({ x: Cd[0], y: Cd[1], a: psi(t) }));
    m.addPin(bar, m.ground, Cd[0], Cd[1]);
    m.drawUnder(R => { R.ground(-46, gy, 20, gy); R.poly([[T[0] - 1.6, T[1]], [T[0] + 1.6, T[1]], [T[0] + 3.5, gy], [T[0] - 3.5, gy]], 'iron', 1);
      R.text('dead centres', (r + 13) * Math.cos(dcs[0] || 0), (r + 13) * Math.sin(dcs[0] || 0) + 3, { size: 8.5 }); });
    m.drawOver(R => { for (const d of dcs) R.dash(0, 0, (r + 12) * Math.cos(d), (r + 12) * Math.sin(d)); const t = m.phase(), [p, q] = tan(t); R.line(p[0], p[1], q[0], q[1], 1.1, 'accent'); R.text('A', Cd[0] - rd - 3, Cd[1] + 3, { size: 11 }); const b = B(t); R.text('B', b[0] - 3, b[1] + 3, { size: 11 }); });
    // ---- what must hold
    m.touch('the rod keeps its length (crank pin B to the treadle’s end)', mm => { const b = B(mm.phase()), j = J(mm.phase()); return Math.hypot(j[0] - b[0], j[1] - b[1]) - L; }, 1e-9);
    m.touch('the treadle’s end keeps to its arc about the treadle’s pivot', mm => { const j = J(mm.phase()); return Math.hypot(j[0] - T[0], j[1] - T[1]) - a; }, 1e-9);
    m.touch('the cord leaves the barrel on a true tangent', mm => { const [p, q] = tan(mm.phase()); return ((p[0] - Cd[0]) * (q[0] - p[0]) + (p[1] - Cd[1]) * (q[1] - p[1])) / free(mm.phase()); }, 1e-9);
    m.touch('the spring is always pulling (cord never slack)', mm => Math.max(0, -pull(mm.phase())), 1e-9);
    m.touch('the spring turns the crank at each dead centre (its turning moment is not zero there)', () => Math.max(0, 0.3 * k * r - Math.min(...dcs.map(d => Math.abs(torque(d))))), 1e-9);
    m.measure('Rests with the crank at', () => (rest * 180 / PI).toFixed(0) + '° (dead centres at ' + dcs.map(d => (K.mod(d, TAU) * 180 / PI).toFixed(0)).join('° and ') + '°)');
    m.setView(-46, gy - 3, r + 14, r + 18);
    m.touch('neither end of the treadle meets the floor', mm => { const j = J(mm.phase()), s = (j[1] - T[1]) / a; return Math.max(0, gy + 1.2 - Math.min(j[1] - 1, T[1] - lf * s)); }, 1e-9);
    const foot = t => { const j = J(t); return T[1] - (lf - 3) * Math.sin(Math.atan2(j[1] - T[1], j[0] - T[0])); };   // the foot, near the treadle's long end
    m.analysis = {
      input: { label: 'Crank', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Spring’s turning moment on the crank', unit: 'N·mm', fn: mm => torque(mm.phase()) },
        { label: 'Foot on the treadle (height)', unit: 'mm', fn: mm => foot(mm.phase()), reverse: true, effort: { value: 300, label: 'Foot on the treadle' }, driven: mm => foot(mm.phase() + 1e-4) < foot(mm.phase() - 1e-4) },
        { label: 'Treadle', force: false /* the same motion as the foot: its force block is there */, unit: '°', fn: mm => { const j = J(mm.phase()); return Math.atan2(j[1] - T[1], j[0] - T[0]) * 180 / PI; } }],
      keys: ['travel'],
      extra: [{ label: 'Spring’s moment at the dead centres, least', unit: 'N·mm', reduce: 'value', fn: () => Math.min(...dcs.map(d => Math.abs(torque(d)))) }],
      notes: ['Left to itself the crank settles where the cord is shortest, the pin toward A, about a right angle from the dead centres. The spring takes back on one half-turn what it gives on the other: it moves the resting place, it adds no work.', 'The foot presses on the down stroke only, so the force block for the foot counts the down strokes alone: it takes the foot’s force and gives the torque on the crank from the foot (the spring’s moment, shown on its own, comes on top of it and nets to nothing over a turn).']
    };
  };
  S[416].params = [
    { key: 'r', label: 'Crank radius', min: 3, max: 8, step: 0.5, value: 5, unit: 'mm' },
    { key: 'L', label: 'Rod length', min: 30, max: 44, step: 1, value: 36, unit: 'mm' },
    { key: 'k', label: 'Spring’s pull (preload)', min: 1, max: 10, step: 0.5, value: 4, unit: 'N' }
  ];
  S[416].feasible = p => { const d = Math.hypot(13, p.L); return p.r + d > p.L + 12 ? 'The treadle cannot follow the crank round (not a crank-and-rocker).' : null; };
})();
