/* No. 261: weight raised by an arm. A crank on the disk B rocks the arm A, whose pulley E carries the cord D; a drum on B winds the cord in, so W rises farther than it falls. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, cc } = K;
  /* Brown's arrangement: the disk B (with its drum) turns on a bracket; its crank pin drives the rod C, which rocks the arm A about G
     on the wall; A carries the pulley E. The cord D goes from the drum up over E and down to the weight W. Rocking E up and down
     alone would move W twice as far (both runs of the cord shorten or lengthen); the drum also winds the cord in, a drum's
     circumference each turn, so W rises a little farther on each up-stroke than it sinks on each down-stroke. Everything is exact:
     A's angle from the four-bar B-C-A-G, the cord from its fixed length (straight runs on true tangents, wrapped arcs on E and on
     the drum). To keep the scene repeating, B turns once one way (W climbs) and then back (W comes down);
     the turn starts and ends where W is lowest, so that each up-stroke is shown whole. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), rc = P.crank, rd = P.drum, rE = P.rE, RB = 7.3;
    const G = [16, 38.5], LG = 19.3, LE = 29.3, LC = 37.9, eOff = Math.atan2(1.8, -29.2) - Math.atan2(1.5, -19.2);   // E lies a little above the line G-joint
    const turns = o.turns ?? 1, T = o.period ?? 14;
    const pin = b => [rc * Math.cos(b), rc * Math.sin(b)];
    const joint = b => cc(pin(b), LC, G, LG, 1);                                 // C's upper end on A (the branch Brown draws)
    const armAng = b => { const j = joint(b); return Math.atan2(j[1] - G[1], j[0] - G[0]); };
    const Epos = b => { const a = armAng(b) + eOff; return [G[0] + LE * Math.cos(a), G[1] + LE * Math.sin(a)]; };
    // the cord: from W straight up to E's left side, over E (clockwise), down on a tangent to the drum's left side, round it (anticlockwise) to its end
    const cordFixed = b => { const E = Epos(b), path = K.loopPath([{ c: [E[0] - rE, E[1] - 10], r: 0 }, { c: E, r: rE, s: -1 }, { c: [0, 0], r: rd, s: 1 }], false);
      const tp = path.pts[path.pts.length - 1], th = Math.atan2(tp[1], tp[0]); return { E, path, len: path.len - 10, th }; };
    const wd0 = 2 * TAU * rd, c0 = cordFixed(0);   // two turns of cord kept on the drum at the start
    let L = 0;
    // what lies on the drum: its end goes round with B, the cord leaves it at the tangent point
    const state = b => { const c = cordFixed(b), wd = wd0 + rd * (b - K.wrap(c.th - c0.th)), hang = L - c.len - wd; return { E: c.E, c, hang, yW: c.E[1] - hang, xW: c.E[0] - rE, wd }; };
    // where in a turn W is lowest and highest: the turn shown runs from lowest to lowest; the cord is cut to let W come up close under E
    let b0 = 0, bTop = 0; { const y = b => state(b).yW, N = 720; let lo = Infinity, hi = -Infinity; for (let i = 0; i <= N; i++) { const b = (i / N - 1) * TAU, v = y(b); if (y(b + TAU / N) > v && y(b - TAU / N) >= v && v < lo) { lo = v; b0 = b; } }
      for (let i = 0; i <= N; i++) { const b = b0 + i / N * TAU, h = state(b).hang; if (-h > hi) { hi = -h; bTop = b; } } L = rE + 5 - state(bTop).hang; }
    const yLow = state(b0).yW - 6.5, floor = Math.min(-12, yLow - 1.5);
    const t0 = T / TAU * Math.acos(1 + b0 / (turns * PI));                      // phase 0 with the crank as Brown draws it
    const beta = t => b0 + turns * PI * (1 - Math.cos(TAU * (t + t0) / T));     // B's angle: out one turn, and back
    m.baseSpeed = 1;
    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk B';
    m.draw(disk, R => { R.circle(0, 0, RB, 'iron', 1.2); R.circle(0, 0, rd, 'iron', 1.1); R.circle(0, 0, 1, 'paper', 1); R.circle(rc, 0, 0.9, 'paper', 1); });
    m.script(disk, t => ({ x: 0, y: 0, a: beta(t) }));
    const arm = m.kin(G[0], G[1], 0, 2); arm.label = 'arm A';
    m.draw(arm, R => { const g = R.g; g.save(); g.rotate(eOff); R.link(LE, 1.6, 'steel', [0, LE], null, []); g.restore(); R.circle(LG, 0, 0.9, 'paper', 1); });
    m.script(arm, t => ({ x: G[0], y: G[1], a: armAng(beta(t)) }));
    const rod = m.kin(0, 0, 0, 3); rod.label = 'rod C';
    m.draw(rod, R => R.link(LC, 1.4, 'steel', [0, LC], null, []));
    m.script(rod, t => { const b = beta(t), p = pin(b), j = joint(b); return { x: p[0], y: p[1], a: Math.atan2(j[1] - p[1], j[0] - p[0]) }; });
    const pul = m.kin(0, 0, 0, 4); pul.label = 'pulley E';
    m.draw(pul, R => { R.circle(0, 0, rE, 'iron', 1.2); R.circle(0, 0, rE * 0.45, null, 0.8); R.circle(0, 0, 0.8, 'paper', 1); R.line(rE * 0.5, 0, rE * 0.9, 0, 1.4); });
    const s0 = state(beta(0));
    m.script(pul, t => { const st = state(beta(t)); return { x: st.E[0], y: st.E[1], a: (st.hang - s0.hang) / rE }; });
    const wt = m.kin(0, 0, 0, 2); wt.label = 'W';
    m.draw(wt, R => { R.rect(-3, -6.5, 6, 6.5, 'iron', 1.2); R.text('W', 0, -3.4, { size: 11 }); R.circle(0, 0.4, 0.5, null, 0.8); });
    m.script(wt, t => { const st = state(beta(t)); return { x: st.xW, y: st.yW, a: 0 }; });
    m.drawUnder(R => { R.rect(19, floor, 1.6, 44 - floor, 'wood', 1); R.hatchRect(20.6, floor, 1.4, 44 - floor, 1.2);
      R.rect(17.6, G[1] - 2.5, 1.4, 5, 'iron', 1); R.poly([[0, 1], [17.4, 1], [17.4, 5], [19, 5], [19, -12], [17.4, -12], [12, -5], [0, -3]], 'iron', 1.1); });
    m.drawOver(R => { const t = m.phase(), st = state(beta(t)), pts = [[st.xW, st.yW + 0.4]].concat(st.c.path.pts.slice(1));
      R.polyline(pts, 'ink', 1.3); R.pinAt(G[0], G[1]);
      R.text('A', (G[0] + st.E[0]) / 2 + 3, st.E[1] + 3.5, { size: 11 }); R.text('B', 0, RB + 2, { size: 11 }); R.text('E', st.E[0], st.E[1] + rE + 2, { size: 11 }); R.text('G', G[0] - 0.4, G[1] - 3.2, { size: 10 });
      const j = joint(beta(t)); R.text('C', (j[0] + pin(beta(t))[0]) / 2 + 2.4, j[1] / 2, { size: 11 }); R.text('D', st.xW - 2.2, (st.yW + st.E[1]) / 2, { size: 11 });
    });
    // checks
    const deg = 180 / PI;
    m.touch('the rod C keeps its length (A where the linkage closes)', mm => { const b = beta(mm.phase()), p = pin(b), j = joint(b); return Math.hypot(j[0] - p[0], j[1] - p[1]) - LC + Math.hypot(j[0] - G[0], j[1] - G[1]) - LG; }, 1e-6);
    m.touch('the cord keeps its length', mm => { const st = state(beta(mm.phase())); return st.hang + st.c.len + st.wd - L; }, 1e-6);
    m.touch('in each turn of B the drum takes up its circumference: W ends a turn that much higher', mm => { const b = beta(mm.phase()); return state(b + TAU).yW - state(b).yW - TAU * rd; }, 1e-6);
    m.touch('W hangs clear below E and above the floor', mm => { const st = state(beta(mm.phase())); return Math.max(0, st.yW - (st.E[1] - rE - 1)) + Math.max(0, floor - (st.yW - 6.5)); }, 1e-9);
    m.touch('the turn shown starts with W at its lowest, so the whole up-stroke is seen', () => { const y = state(b0).yW, d = 0.03; return Math.max(0, y - state(b0 + d).yW, y - state(b0 - d).yW); }, 1e-9);
    // over one turn, how far W rises and how far it falls
    let up = 0, dn = 0; { let prev = state(b0).yW; for (let i = 1; i <= 720; i++) { const y = state(b0 + i / 720 * TAU).yW; if (y > prev) up += y - prev; else dn += prev - y; prev = y; } }
    m.measure('Per turn of B', () => 'W rises ' + up.toFixed(1) + ' mm, sinks ' + dn.toFixed(1) + ' mm');
    m.analysis = { cycle: T, input: { label: 'Disk B', unit: '°', fn: mm => beta(mm.phase()) * deg }, outputs: [{ label: 'W, height', unit: 'mm', fn: mm => state(beta(mm.phase())).yW }, { force: false /* no force block: an intermediate part: W is the output */, label: 'Pulley E, height', unit: 'mm', fn: mm => state(beta(mm.phase())).E[1] }], keys: ['travel'],
      extra: [{ label: 'Up-stroke of W per turn of B', unit: 'mm', reduce: 'value', fn: () => up }, { label: 'Down-stroke of W per turn of B', unit: 'mm', reduce: 'value', fn: () => dn }] };
    m.setView(...(o.view || [-27, floor - 1, 24, 52]));
  };
  S[261] = fn();
  S[261].params = [
    { key: 'crank', label: 'Crank radius on B', min: 2, max: 7, step: 0.1, value: 5.2, unit: 'mm' },
    { key: 'drum', label: 'Drum radius', min: 2.2, max: 4.4, step: 0.1, value: 3.7, unit: 'mm' },
    { key: 'rE', label: 'Pulley E radius', min: 3, max: 8, step: 0.1, value: 6, unit: 'mm' }
  ];
  S[261].note = 'To keep the scene repeating, the disk B turns once round and then back; going forward W climbs as Brown describes (each up-stroke longer than the down-stroke), coming back it sinks.';
})();
