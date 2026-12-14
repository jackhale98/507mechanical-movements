/* No. 229: a chain of plate links whose chamfered ends make notches at the joints, on a pulley whose teeth enter those notches. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;

  /* Brown's figure: a toothed pulley with a chain of flat plate links over it, hanging down on both sides; the links are notched to take the
     pulley's teeth. Built here as a pitched chain: each link spans one tooth pitch, its inner corners are chamfered so that two links meeting
     at a joint leave a V notch, and one pulley tooth stands in each notch, under the joint. Exact as No. 227: the joints sit on the pitch
     polygon while on the pulley, each hanging run falls plumb from the outermost joint on its side (Brown draws the runs splayed a little).
     The pulley turns anticlockwise. */
  const toothedChain = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), nJ = q.teeth ?? 16, p = q.pitch ?? 7, Rp = p / (2 * Math.sin(PI / nJ)), step = TAU / nJ, c0 = o.c0 ?? 0;
    const yBot = o.yBot ?? -Rp - 26;
    m.baseSpeed = o.speed ?? 0.45;
    const vAng = (th, k) => th + c0 + k * step;
    const pins = th => { // returns [{k, x, y}] for the pins in view
      const kR = Math.round(-(th + c0) / step), kL = Math.round((PI - th - c0) / step), out = [];
      const V = k => [Rp * Math.cos(vAng(th, k)), Rp * Math.sin(vAng(th, k))], vR = V(kR), vL = V(kL), N = Math.ceil((vR[1] - yBot) / p) + 1;
      for (let k = kR - N; k <= kL + N; k++) {
        if (k < kR) out.push({ k, x: vR[0], y: vR[1] - (kR - k) * p }); else if (k > kL) out.push({ k, x: vL[0], y: vL[1] - (k - kL) * p }); else { const v = V(k); out.push({ k, x: v[0], y: v[1], on: true }); } }
      return { out, kR, kL };
    };
    // the pulley: a tooth under each joint, its flanks the chamfers of the two links that meet there
    const hc = Rp * Math.cos(PI / nJ), Rb = hc - (q.depth ?? 2.4), Rtip = Rp - 1.5, w = step * 0.36, pul = [];
    for (let k = 0; k < nJ; k++) { const a = c0 + k * step; pul.push([Rb * Math.cos(a - w), Rb * Math.sin(a - w)], [Rtip * Math.cos(a), Rtip * Math.sin(a)], [Rb * Math.cos(a + w), Rb * Math.sin(a + w)]); }
    // a link in its own frame: joints at (0, 0) and (p, 0), the pulley's centre on the +y side at (p / 2, hc)
    const loc = (r, d) => [p / 2 + r * Math.sin(d), hc - r * Math.cos(d)], hO = 1.5, ee = 1.3, half = PI / nJ;
    const linkPts = [[-ee * 0.6, -hO], [p + ee * 0.6, -hO], [p + ee, -hO * 0.4], loc(Rtip + 0.25, half), loc(Rb - 0.25, half - w), loc(Rb - 0.25, -half + w), loc(Rtip + 0.25, -half), [-ee, -hO * 0.4]];
    const wh = m.kin(0, 0, 0, 0); wh.label = 'chain pulley';
    m.draw(wh, R => { R.poly(pul, 'iron', 1.2); R.circle(0, 0, Rb - 1.4, null, 0.5); R.circle(0, 0, Rp * 0.3, 'iron', 1.1); R.circle(0, 0, Rp * 0.2, 'steel', 1); R.circle(0, 0, Rp * 0.08, 'paper', 0.8); });
    m.script(wh, ph => ({ x: 0, y: 0, a: ph }));
    m.addPin(wh, m.ground, 0, 0);
    const link = (R, a, b, fill) => { const g = R.g; g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x)); R.poly(linkPts, fill, 1.1); g.restore(); };
    m.drawOver(R => { const { out } = pins(m.phase());
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i + 1 < out.length; i++) if ((out[i].k & 1) === pass) link(R, out[i], out[i + 1], pass ? 'steel' : 'brass');
      for (const q of out) { R.circle(q.x, q.y, 0.85, 'paper', 0.8); } });
    // checks
    m.touch('every link keeps its pitch', mm => { const { out } = pins(mm.phase()); let w = 0; for (let i = 0; i + 1 < out.length; i++) w = Math.max(w, Math.abs(Math.hypot(out[i + 1].x - out[i].x, out[i + 1].y - out[i].y) - p)); return w; }, 1e-9);
    m.touch('joints on the pulley sit on its pitch polygon, over the teeth', mm => { const th = mm.phase(), { out } = pins(th); let w = 0;
      for (const q of out) if (q.on) { w = Math.max(w, Math.abs(Math.hypot(q.x, q.y) - Rp), Math.abs(K.wrap(Math.atan2(q.y, q.x) - vAng(th, q.k)))); } return w; }, 1e-9);
    m.touch('each hanging run falls plumb from the joint farthest out on its side', mm => { const { out, kR, kL } = pins(mm.phase()); let w = 0, xr = out.find(q => q.k === kR).x, xl = out.find(q => q.k === kL).x;
      for (const q of out) { if (q.k < kR) w = Math.max(w, Math.abs(q.x - xr)); if (q.k > kL) w = Math.max(w, Math.abs(q.x - xl)); for (const v of out) if (v.on && (v.x > xr + 1e-9 || v.x < xl - 1e-9)) w = Math.max(w, 1); } return w; }, 1e-9);
    // the left run goes down at the pulley's pitch speed on average: one joint per twelfth of a turn
    const yOf = (th, k) => { const r = pins(th).out.find(q => q.k === k); return r ? r.y : NaN; };
    m.touch('turning anticlockwise the left run descends, the right run rises', mm => { const th = mm.phase(), P = pins(th), kL = P.kL + 2, kR = P.kR - 2, h = 1e-4;
      return Math.max(0, yOf(th + h, kL) - yOf(th - h, kL)) + Math.max(0, yOf(th - h, kR) - yOf(th + h, kR)); }, 1e-12);
    m.measure('Chain travel per turn', () => nJ + ' links');
    // the left run's descent, for the analysis: a joint that hangs on the left throughout the turn
    const k0 = pins(0).kL + 1, yL = th => { const kL = Math.round((PI - th - c0) / step); return Rp * Math.sin(vAng(th, kL)) - (k0 - kL) * p; };
    m.analysis = {
      input: { label: 'Pulley', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Left run, lowered by', unit: 'mm', fn: () => -yL(m.phase()) }, { force: false /* no force block: the chordal sway of the chain: not a load */, label: 'Left run, sideways', unit: 'mm', fn: () => { const th = m.phase(), kL = Math.round((PI - th - c0) / step); return Rp * Math.cos(vAng(th, kL)); } }],
      keys: ['travel', 'ratio', 'accel'],
      extra: [{ label: 'Pitch radius', unit: 'mm', reduce: 'value', fn: () => Rp }, { label: 'Chordal speed change', unit: '%', reduce: 'value', fn: () => 100 * (1 - Math.cos(PI / nJ)), digits: 1 }]
    };
    const s = Rp + 7; m.setView(-s, yBot + 2, s, Rp + 6);
  };
  S[229] = toothedChain();
  S[229].params = [
    { key: 'teeth', label: 'Teeth on the pulley', min: 8, max: 30, step: 1, value: 16, unit: '' },
    { key: 'pitch', label: 'Link pitch', min: 5, max: 12, step: 0.5, value: 7, unit: 'mm' },
    { key: 'depth', label: 'Depth of the notches', min: 1.2, max: 4, step: 0.1, value: 2.4, unit: 'mm' }
  ];
  S[229].feasible = p => p.depth > 0.6 * p.pitch ? 'The notches are deeper than the links can hold: make them shallower or the links longer.' : null;
})();
