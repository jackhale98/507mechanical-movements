/* No. 228: another chain and pulley: a ladder chain (two side chains joined by cross-bars) over a drum whose rim carries wedge-shaped teeth that enter between the bars; drawn in perspective, as Brown has it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU } = K;
  /* Brown's figure is a perspective view: a broad drum on its shaft (the shaft running back to the upper left, its stub towards us),
     its rim carrying wedge-shaped teeth; over it a ladder chain, two side chains of oval links joined by round cross-bars, hangs down on
     both sides. Each tooth stands between two cross-bars, so the drum drives the chain by the bars. Built in three dimensions and drawn
     in the same oblique view (a parallel projection, turned and tipped a little so that the face of the drum and the rim both show).
     The bars rest on the rim, so while on the drum they lie on a polygon of N sides (one bar per tooth); each hanging run falls plumb
     from the bar farthest out on its side, as in No. 227. The drum turns anticlockwise as seen: the left run goes down. */
  S[228] = m => {
    const q = m.params, N = Math.round(q.n), Rr = 20, rb = 0.65, Rp = Rr + rb, step = TAU / N, p = 2 * Rp * Math.sin(PI / N), w = q.w, ht = q.h, c0 = step / 2, yBot = -Rp - 30;
    m.baseSpeed = 0.35;
    const be = 32 * PI / 180, al = 14 * PI / 180, cb = Math.cos(be), sb = Math.sin(be), ca = Math.cos(al), sa = Math.sin(al);
    const proj = ([x, y, z]) => { const x1 = x * cb + z * sb, z1 = -x * sb + z * cb, y1 = y * ca - z1 * sa, z2 = y * sa + z1 * ca; return [x1, y1, z2]; };
    const vAng = (th, k) => th + c0 + k * step;
    const joints = th => { // the cross-bars' centres in the drum's plane (x, y), as in No. 227
      const kR = Math.round(-(th + c0) / step), kL = Math.round((PI - th - c0) / step), out = [];
      const V = k => [Rp * Math.cos(vAng(th, k)), Rp * Math.sin(vAng(th, k))], vR = V(kR), vL = V(kL), M = Math.ceil((vR[1] - yBot) / p) + 1;
      for (let k = kR - M; k <= kL + M; k++) { if (k < kR) out.push({ k, x: vR[0], y: vR[1] - (kR - k) * p }); else if (k > kL) out.push({ k, x: vL[0], y: vL[1] - (k - kL) * p }); else { const v = V(k); out.push({ k, x: v[0], y: v[1], on: true }); } }
      return { out, kR, kL }; };
    const P = (pts, z) => pts.map(([x, y]) => proj([x, y, z]));
    const poly2 = (R, pts, fill, lw) => R.poly(pts.map(v => [v[0], v[1]]), fill, lw);
    const sideLink = (R, a, b, z) => { // an oval link from bar a to bar b, lying in the side plane z
      const L = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, nx = -uy, ny = ux, o = [], ri = 1.05;
      for (let i = 0; i <= 10; i++) { const t = PI / 2 + PI * i / 10; o.push([a.x + ri * (Math.cos(t) * ux + Math.sin(t) * nx) * 1.0, a.y + ri * (Math.cos(t) * uy + Math.sin(t) * ny)]); }
      for (let i = 0; i <= 10; i++) { const t = -PI / 2 + PI * i / 10; o.push([b.x + ri * (Math.cos(t) * ux + Math.sin(t) * nx), b.y + ri * (Math.cos(t) * uy + Math.sin(t) * ny)]); }
      const g = R.g, pp = P(o, z); R.path(pp.map(v => [v[0], v[1]])); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(3.2); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = R.lw(1.6); g.stroke(); };
    const bar = (R, j) => { const A = proj([j.x, j.y, -w / 2 - 0.6]), B = proj([j.x, j.y, w / 2 + 0.6]); R.line(A[0], A[1], B[0], B[1], 4.2); R.line(A[0], A[1], B[0], B[1], 2.6, 'steel'); };
    const drum = m.kin(0, 0, 0, 0); drum.label = 'drum';
    m.script(drum, th => ({ x: 0, y: 0, a: th }));
    m.drawOver(R => { const th = m.phase(), { out } = joints(th);
      // the shaft behind, the back side chain, the rim and its teeth, the bars, the face, the front side chain, the stub
      const s0 = proj([0, 0, -w / 2]), s1 = proj([0, 0, -w / 2 - 22]); R.line(s0[0], s0[1], s1[0], s1[1], 9); R.line(s0[0], s0[1], s1[0], s1[1], 7.4, 'steel');
      for (let i = 0; i + 1 < out.length; i++) sideLink(R, out[i], out[i + 1], -w / 2 - 0.6);
      const rim = []; for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU; rim.push([Rr * Math.cos(a), Rr * Math.sin(a)]); }
      // the rim band: its outline is the hull of the two edge circles; drawn as quads, far ones first
      const quads = []; for (let i = 0; i < 72; i++) { const a0 = i / 72 * TAU, a1 = (i + 1) / 72 * TAU, c = [Rr * Math.cos(a0), Rr * Math.sin(a0)], d = [Rr * Math.cos(a1), Rr * Math.sin(a1)];
        const Q = [proj([c[0], c[1], -w / 2]), proj([d[0], d[1], -w / 2]), proj([d[0], d[1], w / 2]), proj([c[0], c[1], w / 2])]; quads.push({ Q, z: (Q[0][2] + Q[2][2]) / 2 }); }
      quads.sort((a, b) => a.z - b.z); for (const qd of quads) { const g = R.g; R.path(qd.Q.map(v => [v[0], v[1]])); g.fillStyle = R.col('iron'); g.fill(); g.strokeStyle = R.col('iron'); g.lineWidth = R.lw(0.6); g.stroke(); }
      const teeth = []; for (let k = 0; k < N; k++) { const a = th + c0 + (k + 0.5) * step, d = 0.3 * step, sec = [[Rr * Math.cos(a - d), Rr * Math.sin(a - d)], [(Rr + ht) * Math.cos(a), (Rr + ht) * Math.sin(a)], [Rr * Math.cos(a + d), Rr * Math.sin(a + d)]];
        const zt = w / 2 - 0.4, F = P(sec, zt), B = P(sec, -zt); teeth.push({ F, B, z: proj([sec[1][0], sec[1][1], 0])[2] }); }
      teeth.sort((a, b) => a.z - b.z);
      for (const t of teeth) { poly2(R, [t.B[0], t.B[1], t.F[1], t.F[0]], 'steel', 0.9); poly2(R, [t.B[1], t.B[2], t.F[2], t.F[1]], 'steel', 0.9); poly2(R, t.F, 'iron', 0.9); }
      for (const j of out) bar(R, j);
      const face = P(rim, w / 2); poly2(R, face, 'iron', 1.3);
      const hub = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; hub.push([3.4 * Math.cos(a), 3.4 * Math.sin(a)]); }
      poly2(R, P(hub, w / 2 + 1.4), 'steel', 1); const h0 = proj([0, 0, w / 2 + 1.4]), h1 = proj([0, 0, w / 2 + 6]); R.line(h0[0], h0[1], h1[0], h1[1], 6.4); R.line(h0[0], h0[1], h1[0], h1[1], 5, 'steel');
      const end = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; end.push([2.2 * Math.cos(a), 2.2 * Math.sin(a)]); } poly2(R, P(end, w / 2 + 6), 'steel', 0.9);
      const mk = proj([12 * Math.cos(th), 12 * Math.sin(th), w / 2]), mk0 = proj([4 * Math.cos(th), 4 * Math.sin(th), w / 2]); R.line(mk0[0], mk0[1], mk[0], mk[1], 1.2);
      for (let i = 0; i + 1 < out.length; i++) sideLink(R, out[i], out[i + 1], w / 2 + 0.6); });
    // ---- what must hold
    m.touch('every link keeps its pitch (bar to bar)', mm => { const { out } = joints(mm.phase()); let e = 0; for (let i = 0; i + 1 < out.length; i++) e = Math.max(e, Math.abs(Math.hypot(out[i + 1].x - out[i].x, out[i + 1].y - out[i].y) - p)); return e; }, 1e-9);
    m.touch('on the drum each bar rests on the rim, a tooth standing midway between each two bars', mm => { const th = mm.phase(), { out } = joints(th); let e = 0; for (const j of out) if (j.on) e = Math.max(e, Math.abs(Math.hypot(j.x, j.y) - Rp), Math.abs(K.wrap(Math.atan2(j.y, j.x) - vAng(th, j.k)))); return e; }, 1e-9);
    m.touch('each hanging run falls plumb from the bar farthest out on its side', mm => { const { out, kR, kL } = joints(mm.phase()); let e = 0; const xr = out.find(j => j.k === kR).x, xl = out.find(j => j.k === kL).x;
      for (const j of out) { if (j.k < kR) e = Math.max(e, Math.abs(j.x - xr)); if (j.k > kL) e = Math.max(e, Math.abs(j.x - xl)); } return e; }, 1e-9);
    const yOf = (th, k) => { const r = joints(th).out.find(j => j.k === k); return r ? r.y : NaN; };
    m.touch('turning anticlockwise (as seen) the left run goes down and the right run comes up', mm => { const th = mm.phase(), J = joints(th), kL = J.kL + 2, kR = J.kR - 2, h = 1e-4;
      return Math.max(0, yOf(th + h, kL) - yOf(th - h, kL)) + Math.max(0, yOf(th - h, kR) - yOf(th + h, kR)); }, 1e-12);
    m.measure('Chain per turn of the drum', () => N + ' bars (' + (N * p).toFixed(0) + ' mm)');
    m.analysis = { input: { label: 'Drum', unit: '°', fn: () => m.phase() * 180 / PI }, outputs: [{ label: 'Chain (left run, down)', unit: 'mm', fn: () => m.phase() / step * p }], keys: ['travel', 'ratio'],
      extra: [{ label: 'Link pitch', unit: 'mm', reduce: 'value', fn: () => p }],
      notes: ['The cross-bars ride on the rim and the teeth drive them; as each bar comes off the drum the hanging run steps sideways a little (the chordal action of a chain on a polygon).'] };
    m.setView(-36, yBot - 4, 36, Rr + ht + 10);
  };
  S[228].params = [
    { key: 'n', label: 'Teeth on the drum (bars per turn)', min: 10, max: 20, step: 1, value: 14, unit: '' },
    { key: 'w', label: 'Breadth of the rim', min: 4, max: 10, step: 0.5, value: 7, unit: 'mm' },
    { key: 'h', label: 'Height of the teeth', min: 1.5, max: 5, step: 0.25, value: 3, unit: 'mm' }
  ];
  S[228].note = 'Brown gives one line of text. The chain is read from his perspective drawing as a ladder chain: two side chains of oval links joined by round cross-bars, the drum’s wedge-shaped teeth entering between the bars.';
})();
