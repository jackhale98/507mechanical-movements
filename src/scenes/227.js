/* No. 227: chain and chain pulley: the links lie alternately flat and on edge, and the pulley's teeth enter the spaces of the edge links. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;

  /* Brown's figure: a six-toothed chain pulley with the chain over its top and hanging down on both sides. The links are in different planes
     (one lying flat, the next on edge), so each edge link leaves a space for a tooth to enter, and the flat links lie on the flats between.
     Exact: the chain's joints sit on the pulley's pitch polygon (12 joints, two links to a tooth) while it is on the pulley; each hanging run
     falls plumb from the joint that is farthest out on its side, so as a joint comes round the run steps sideways and its speed varies a
     little (the chordal action of every chain on a polygon). The pulley is turned anticlockwise: the left run goes down, the right comes up. */
  const chainPulley = (o = {}) => m => {
    const q = Object.assign({}, o, m.params), nT = q.teeth ?? 6, nJ = 2 * nT, p = q.pitch ?? 9, Rp = p / (2 * Math.sin(PI / nJ)), step = TAU / nJ, c0 = o.c0 ?? step / 2;
    const yBot = o.yBot ?? -Rp - 34;
    m.baseSpeed = o.speed ?? 0.45;
    const vAng = (th, k) => th + c0 + k * step;
    const pins = th => { // returns [{k, x, y}] for the pins in view
      const kR = Math.round(-(th + c0) / step), kL = Math.round((PI - th - c0) / step), out = [];
      const V = k => [Rp * Math.cos(vAng(th, k)), Rp * Math.sin(vAng(th, k))], vR = V(kR), vL = V(kL), N = Math.ceil((vR[1] - yBot) / p) + 1;
      for (let k = kR - N; k <= kL + N; k++) {
        if (k < kR) out.push({ k, x: vR[0], y: vR[1] - (kR - k) * p }); else if (k > kL) out.push({ k, x: vL[0], y: vL[1] - (k - kL) * p }); else { const v = V(k); out.push({ k, x: v[0], y: v[1], on: true }); } }
      return { out, kR, kL };
    };
    // the pulley: a disc with six pointed teeth standing where the edge links are (between joints 2i+1 and 2i+2)
    const Rt = Rp + (q.tip ?? 7), wt = step * 0.55, Rb = (Rp * Math.cos(PI / nJ) - 2.3) / Math.cos(step - wt), pul = []; // straight flats between the teeth, on which the flat links (half as wide: 2.3) lie
    for (let i = 0; i < nT; i++) { const at = c0 + (2 * i + 1.5) * step;
      for (let j = 0; j <= 8; j++) { const u = j / 8, a = at - wt + wt * u * 1, r = Rb + (Rt - Rb) * Math.pow(u, 1.6); pul.push([r * Math.cos(a), r * Math.sin(a)]); } // concave flank up to the point
      for (let j = 1; j <= 8; j++) { const u = 1 - j / 8, a = at + wt - wt * u, r = Rb + (Rt - Rb) * Math.pow(u, 1.6); pul.push([r * Math.cos(a), r * Math.sin(a)]); } }
    const wh = m.kin(0, 0, 0, 0); wh.label = 'chain pulley';
    m.draw(wh, R => { R.poly(pul, 'iron', 1.2); R.circle(0, 0, Rp * 0.36, 'iron', 1.1); R.circle(0, 0, Rp * 0.2, 'steel', 1); R.circle(0, 0, Rp * 0.08, 'paper', 0.8); });
    m.script(wh, ph => ({ x: 0, y: 0, a: ph }));
    m.addPin(wh, m.ground, 0, 0);
    const flat = (R, a, b) => { const g = R.g, L = Math.hypot(b.x - a.x, b.y - a.y), an = Math.atan2(b.y - a.y, b.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(an);
      g.beginPath(); g.arc(0, 0, 2.3, PI / 2, 3 * PI / 2); g.lineTo(L, -2.3); g.arc(L, 0, 2.3, -PI / 2, PI / 2); g.closePath(); R.fillStroke('steel', 1.1); g.restore(); };
    const edge = (R, a, b) => { const g = R.g, L = Math.hypot(b.x - a.x, b.y - a.y), an = Math.atan2(b.y - a.y, b.x - a.x); g.save(); g.translate(a.x, a.y); g.rotate(an);
      R.rect(-1.9, -1.15, L + 3.8, 2.3, 'steel', 1.1); g.restore(); };
    m.drawOver(R => { const { out } = pins(m.phase());
      for (let i = 0; i + 1 < out.length; i++) if ((out[i].k & 1) === 0) flat(R, out[i], out[i + 1]); // flat links (lying on the pulley's flats)
      for (let i = 0; i + 1 < out.length; i++) if ((out[i].k & 1) === 1) edge(R, out[i], out[i + 1]); // edge links, straddling the teeth
      for (const q of out) { R.circle(q.x, q.y, 0.95, 'paper', 0.8); } });
    // checks
    m.touch('every link keeps its pitch', mm => { const { out } = pins(mm.phase()); let w = 0; for (let i = 0; i + 1 < out.length; i++) w = Math.max(w, Math.abs(Math.hypot(out[i + 1].x - out[i].x, out[i + 1].y - out[i].y) - p)); return w; }, 1e-9);
    m.touch('joints on the pulley sit on its pitch polygon, the edge links over the teeth', mm => { const th = mm.phase(), { out } = pins(th); let w = 0;
      for (const q of out) if (q.on) { w = Math.max(w, Math.abs(Math.hypot(q.x, q.y) - Rp), Math.abs(K.wrap(Math.atan2(q.y, q.x) - vAng(th, q.k)))); } return w; }, 1e-9);
    m.touch('each hanging run falls plumb from the joint farthest out on its side', mm => { const { out, kR, kL } = pins(mm.phase()); let w = 0, xr = out.find(q => q.k === kR).x, xl = out.find(q => q.k === kL).x;
      for (const q of out) { if (q.k < kR) w = Math.max(w, Math.abs(q.x - xr)); if (q.k > kL) w = Math.max(w, Math.abs(q.x - xl)); for (const v of out) if (v.on && (v.x > xr + 1e-9 || v.x < xl - 1e-9)) w = Math.max(w, 1); } return w; }, 1e-9);
    // the left run goes down at the pulley's pitch speed on average: one joint per twelfth of a turn
    const yOf = (th, k) => { const r = pins(th).out.find(q => q.k === k); return r ? r.y : NaN; };
    m.touch('turning anticlockwise the left run descends, the right run rises', mm => { const th = mm.phase(), P = pins(th), kL = P.kL + 2, kR = P.kR - 2, h = 1e-4;
      return Math.max(0, yOf(th + h, kL) - yOf(th - h, kL)) + Math.max(0, yOf(th - h, kR) - yOf(th + h, kR)); }, 1e-12);
    m.touch('the pulley’s outline never doubles back on itself', () => pul.some((q, i) => { const u = pul[(i + 1) % pul.length]; return q[0] * u[1] - q[1] * u[0] < -1e-9; }) ? 1 : 0, 0);
    m.measure('Chain travel per turn', () => nJ + ' links (' + (nJ * p).toFixed(0) + ')');
    // the left run's descent, for the analysis: a joint that hangs on the left throughout the turn
    const k0 = pins(0).kL + 1, yL = th => { const kL = Math.round((PI - th - c0) / step); return Rp * Math.sin(vAng(th, kL)) - (k0 - kL) * p; };
    m.analysis = {
      input: { label: 'Pulley', unit: '°', fn: () => m.phase() * 180 / PI },
      outputs: [{ label: 'Left run, lowered by', unit: 'mm', fn: () => -yL(m.phase()) }, { force: false /* no force block: the chordal sway of the chain: not a load */, label: 'Left run, sideways', unit: 'mm', fn: () => { const th = m.phase(), kL = Math.round((PI - th - c0) / step); return Rp * Math.cos(vAng(th, kL)); } }],
      keys: ['travel', 'ratio', 'accel'],
      extra: [{ label: 'Pitch radius', unit: 'mm', reduce: 'value', fn: () => Rp }, { label: 'Chordal speed change', unit: '%', reduce: 'value', fn: () => 100 * (1 - Math.cos(PI / nJ)), digits: 1 }]
    };
    const s = Rt + 6; m.setView(-s, yBot + 2, s, Rt + 4);
  };
  S[227] = chainPulley();
  S[227].params = [
    { key: 'teeth', label: 'Teeth on the pulley', min: 4, max: 12, step: 1, value: 6, unit: '' },
    { key: 'pitch', label: 'Link pitch', min: 5, max: 14, step: 0.5, value: 9, unit: 'mm' },
    { key: 'tip', label: 'Teeth stand out past the joints', min: 2, max: 10, step: 0.5, value: 7, unit: 'mm' }
  ];
})();
