/* No. 484: a broad screw-vane wound round a cylinder: a stream of water or wind along its axis turns it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the cylinder on its shaft between two standards, and the broad spiral vane wound once round it. The stream runs
     along the axis (here from left to right). The vane is a right-handed helicoid of pitch p: a point of its surface at axial place x
     and radius r stands at angle phi = theta + 2·pi·x/p round the axis (y = r·cos phi, z = r·sin phi towards the viewer). The stream
     presses on the vane's upstream face, whose normal has a forward and a sideways part, so the vane is pushed round: the front of the
     drum moves up. Like a screw in a nut that gives, the vane's pattern travels downstream p per turn but slower than the water (the
     slip), the difference being what drives it. Drawn from that geometry: strips of the vane behind the cylinder first, then the
     cylinder, then those in front, with the outer edge and lines across the vane that travel as it turns. */
  S[484] = m => {
    const { p, Rv, s } = m.params, rc = Rv * 0.32, x0 = -p / 2, x1 = p / 2, V = 9;
    const th = t => -TAU * V * (1 - s) / p * t;                                                     // the shaft turns negatively about +x
    const phi = (x, t) => th(t) + TAU * (x - x0) / p;
    m.baseSpeed = 1;
    const shaft = m.kin(0, 0, 0, 0); shaft.label = 'shaft and vane'; m.script(shaft, t => ({ x: 0, y: 0, a: th(t) }));
    const N = 90;
    m.drawUnder(R => { const t = m.phase(), g = R.g;
      // the standards and the shaft
      for (const x of [x0 - 14, x1 + 14]) { R.rect(x - 3, -Rv - 10, 6, Rv + 10, 'wood', 1.1); R.rect(x - 4, -1.8, 8, 3.6, 'iron', 1); }
      R.ground(x0 - 24, -Rv - 10, x1 + 24, -Rv - 10); R.rect(x0 - 17, -1, x1 - x0 + 34, 2, 'steel', 0.9);
      // the stream: marks running along the axis at V; the vane's pattern runs at V(1 − s)
      g.save(); g.fillStyle = R.col('water'); g.globalAlpha = 0.9; for (let i = 0; i < 26; i++) { const y = -Rv + (i * 7.3) % (2 * Rv), x = x0 - 22 + K.mod(i * 13.7 + V * t, x1 - x0 + 44); g.fillRect(x, y, 2.2, 0.35); } g.restore();
    });
    const strips = t => { const o = []; for (let i = 0; i < N; i++) { const xa = x0 + (x1 - x0) * i / N, xb = x0 + (x1 - x0) * (i + 1) / N, pa = phi(xa, t), pb = phi(xb, t);
      o.push({ z: Math.sin((pa + pb) / 2), q: [[xa, rc * Math.cos(pa)], [xa, Rv * Math.cos(pa)], [xb, Rv * Math.cos(pb)], [xb, rc * Math.cos(pb)]], lit: Math.cos((pa + pb) / 2) }); } return o; };
    const drawStrips = (R, list) => { const g = R.g; for (const st of list) { R.path(st.q); g.fillStyle = R.col(st.z > 0 ? 'iron' : 'steel'); g.fill(); g.lineWidth = R.lw(0.3); g.strokeStyle = g.fillStyle; g.stroke(); } };
    m.drawOver(R => { const t = m.phase(), g = R.g, list = strips(t);
      drawStrips(R, list.filter(q => q.z <= 0));
      // edges behind
      g.save(); g.setLineDash([R.lw(2), R.lw(2)]); const back = []; for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N, ph = phi(x, t); if (Math.sin(ph) <= 0) back.push([x, Rv * Math.cos(ph)]); else if (back.length) { R.polyline(back, 'ink', 0.7); back.length = 0; } } if (back.length) R.polyline(back, 'ink', 0.7); g.restore();
      // the cylinder
      R.rect(x0, -rc, x1 - x0, 2 * rc, 'wood', 1.1); for (let k = 0; k < 8; k++) { const a = th(t) + k * TAU / 8; if (Math.sin(a) > 0) R.line(x0, rc * Math.cos(a), x1, rc * Math.cos(a), 0.5); }
      drawStrips(R, list.filter(q => q.z > 0));
      // the vane's outer edge in front, and lines across the vane (they travel as it turns)
      const fr = []; for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N, ph = phi(x, t); if (Math.sin(ph) > 0) fr.push([x, Rv * Math.cos(ph)]); else if (fr.length) { R.polyline(fr, 'ink', 1.2); fr.length = 0; } } if (fr.length) R.polyline(fr, 'ink', 1.2);
      for (let k = 0; k < 24; k++) { const x = x0 + K.mod(-th(t) * p / TAU + k * p / 24, p); const ph = phi(x, t); if (Math.sin(ph) > 0.05) R.line(x, rc * Math.cos(ph), x, Rv * Math.cos(ph), 0.5, 'paper'); }
      R.line(x0 - 22, Rv + 5, x0 - 8, Rv + 5, 1.4, 'accent'); R.poly([[x0 - 6, Rv + 5], [x0 - 8.5, Rv + 6.2], [x0 - 8.5, Rv + 3.8]], 'accent', 0.2); R.text('stream', x0 - 15, Rv + 8, { size: 9 });
      R.text('front of the drum moves up; the vane’s turns run downstream slower than the stream', 0, -Rv - 15, { size: 8.5 }); });
    // ---- what must hold
    const crest = t => -th(t) * p / TAU;                                                              // where a given crest of the vane has got to along the axis
    m.rel('the vane’s pattern runs p along the axis per turn, downstream (the shaft turning negatively about the stream’s direction)', mm => -th(mm.phase()), mm => crest(mm.phase()), p / TAU, 1e-9);
    m.touch('the stream is faster than the vane’s pattern (slip > 0): the water does work on the vane', () => Math.max(0, V * (1 - s) - V), 1e-9);
    m.measure('Turns per unit of stream travel', () => ((1 - s) / p).toFixed(3) + ' (no slip: ' + (1 / p).toFixed(3) + ')');
    m.setView(x0 - 24, -Rv - 18, x1 + 24, Rv + 10);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: p / (V * (1 - s)),
      outputs: [{ label: 'Shaft', unit: '°', fn: mm => -th(mm.phase()) * 180 / PI }],
      keys: ['travel'],
      extra: [{ label: 'Shaft turns per pitch of stream travel', unit: '×', reduce: 'value', fn: () => 1 - s }, { label: 'Speed of the vane’s edge round ÷ the stream’s', unit: '×', reduce: 'value', fn: () => TAU * Rv * (1 - s) / p }, { label: 'Slope of the vane’s edge to the stream', unit: '°', reduce: 'value', fn: () => Math.atan(TAU * Rv / p) * 180 / PI }, { label: 'Stream’s area that the vane catches', unit: 'mm²', reduce: 'value', fn: () => PI * (Rv * Rv - rc * rc) }],
      notes: ['A fine pitch turns faster for a given stream but presses less round; a coarse one the reverse. The best work is got with a moderate slip, the vane’s pattern going at a good fraction of the stream’s speed.', 'The same vane turned by power becomes a screw propeller or an Archimedean screw pump (Nos. 488, and the water-raising screws).']
    };
  };
  S[484].params = [
    { key: 'p', label: 'Pitch of the vane (one turn)', min: 30, max: 80, step: 1, value: 56, unit: 'mm' },
    { key: 'Rv', label: 'Vane radius', min: 12, max: 26, step: 1, value: 20, unit: 'mm' },
    { key: 's', label: 'Slip (stream gains on the vane)', min: 0.1, max: 0.7, step: 0.05, value: 0.4, unit: '' }
  ];
})();
