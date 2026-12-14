/* No. 383: elements of cloth-dressing machinery: cloth wound from one roller to another over a cylinder armed with brushes or teasels. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp } = K;
  /* Brown's figure: in an A-shaped frame, a roller at the top and one at the bottom, the cloth wound from one to the other, and between
     them the cylinder with brushes (or teasels, or a smooth face) on which the cloth runs. Here the cloth leaves the lower roller,
     runs up round the left of the cylinder (which turns against it, raising or brushing the nap) and is wound on the upper roller;
     then the rollers are reversed and it runs back, as gig-mills work it. Each roller's radius follows from the cloth on it (one
     thickness h per turn: r^2 = r0^2 + h L/pi), so the turns of a roller are 2 pi (r - r0)/h; the lower roller gives off just what the
     upper takes up plus the change in the free length between them, worked out exactly from the tangents. */
  S[383] = m => {
    const { Rc, h } = m.params, U = [-6, 27], Lr = [-6, -27], M = [9, 0], rcore = 3.6, ru0 = 4.2, Lmax = 260, Tc = 16, wc = 2.4;
    const area = r => PI * (r * r - rcore * rcore) / h;               // cloth wound on a roller of radius r
    const rl0 = Math.sqrt(rcore * rcore + h * (area(ru0) + Lmax + 20) / PI);
    m.baseSpeed = 1;
    const Lw = t => Lmax * (0.5 - 0.5 * Math.cos(TAU * t / Tc));     // cloth taken onto the upper roller since the start
    const nodes = (ru, rl) => [{ c: Lr, r: rl, s: -1 }, { c: M, r: Rc + 0.3, s: -1 }, { c: U, r: ru, s: 1 }];
    const free = (ru, rl) => K.loopPath(nodes(ru, rl), false).len;
    const C0 = area(ru0) + free(ru0, rl0) + area(rl0);
    const memo = { t: NaN };
    const st = t => { if (memo.t === t) return memo; const ru = Math.sqrt(ru0 * ru0 + h * Lw(t) / PI); let rl = rl0;
      for (let i = 0; i < 6; i++) { const wl = C0 - area(ru) - free(ru, rl); rl = Math.sqrt(rcore * rcore + h * wl / PI); }
      Object.assign(memo, { t, ru, rl, thU: TAU * (ru - ru0) / h, thL: TAU * (rl - rl0) / h }); return memo; };
    const roll = (R, c, r, th, sense) => { R.circle(c[0], c[1], r, 'band', 1.1); const sp = [], n = (r - rcore) / h; for (let i = 0; i <= Math.max(2, n * 24); i++) { const ph = i / 24 * TAU, rr = rcore + h * ph / TAU; if (rr > r) break; const a = th + sense * ph; sp.push([c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)]); }
      R.polyline(sp, 'ink', 0.35); R.circle(c[0], c[1], rcore, 'wood', 1); R.circle(c[0], c[1], 1.2, 'steel', 0.9); R.line(c[0], c[1], c[0] + rcore * Math.cos(th), c[1] + rcore * Math.sin(th), 1); };
    m.drawUnder(R => { R.ground(-38, -40, 38, -40);
      R.poly([[-34, -40], [-26, -40], [-16, 34], [16, 34], [26, -40], [34, -40], [22, 40], [-22, 40]], 'iron', 1.2); R.poly([[-26, -40], [26, -40], [16, 34], [-16, 34]], 'paper', 0.8);
      for (const y of [U[1] - 12, Lr[1] + 12]) R.rect(-21, y - 1, 42, 2, 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), q = st(t), cyl = wc * t;
      // the cylinder with its brushes, turning against the cloth
      R.circle(M[0], M[1], Rc - 1.6, 'iron', 1.1); for (let k = 0; k < 16; k++) { const a = cyl + k / 16 * TAU, g = R.g; g.save(); g.translate(M[0], M[1]); g.rotate(a); R.rect(Rc - 2, -0.8, 2.3, 1.6, 'wood', 0.6); g.restore(); }
      R.circle(M[0], M[1], Rc * 0.45, 'steel', 1); for (let k = 0; k < 4; k++) { const a = cyl + k * PI / 2; R.line(M[0], M[1], M[0] + Rc * 0.45 * Math.cos(a), M[1] + Rc * 0.45 * Math.sin(a), 0.8); }
      roll(R, Lr, q.rl, q.thL, -1); roll(R, U, q.ru, q.thU, 1);
      const lp = K.loopPath(nodes(q.ru, q.rl), false); K.band(R, lp.pts, area(rl0) - area(q.rl), 0.9);
      R.arrowArc(M[0], M[1], Rc + 3, PI * 0.15, PI * 0.45);
      R.text(Math.sin(TAU * t / Tc) >= 0 ? 'cloth running up' : 'reversed: running back', 0, -44, { size: 10 });
    });
    // ---- what must hold
    m.touch('the cloth keeps its length (on the upper roller + between + on the lower)', mm => { const q = st(mm.phase()); return area(q.ru) + free(q.ru, q.rl) + area(q.rl) - C0; }, 1e-6);
    m.touch('the upper roller takes up its own radius of cloth per radian', mm => { const t = mm.phase(), d = 1e-3, a = st(t - d), ra = a.ru, ta = a.thU, la = Lw(t - d), b = st(t + d); const dth = b.thU - ta; return Math.abs(dth) < 1e-9 ? 0 : Math.abs((Lw(t + d) - la) / dth - (ra + b.ru) / 2) / ((ra + b.ru) / 2); }, 1e-3);
    m.touch('the rollers turn the ways the cloth runs: the upper anticlockwise as the lower goes clockwise', mm => { const t = mm.phase(), a = st(t), ua = a.thU, la = a.thL, b = st(t + 0.01); return Math.max(0, (b.thU - ua) * (b.thL - la)); }, 1e-12);
    m.rel('the brush cylinder turns steadily against the cloth', mm => mm.phase(), mm => wc * mm.phase(), wc, 1e-9);
    m.measure('Cloth on the upper roller', () => Lw(m.phase()).toFixed(0) + ' mm');
    m.analysis = { cycle: Tc, input: { label: 'Cloth run through', unit: 'mm', fn: mm => Lw(mm.phase()) },
      force: false, // no force block: which roller drives changes as the cloth goes to and fro, and the cloth is not an effort put in; the torque on either roller is the cloth's tension × its radius of winding (the notes)
      outputs: [{ label: 'Upper roller', unit: '°', fn: mm => st(mm.phase()).thU * 180 / PI }, { label: 'Lower roller', unit: '°', fn: mm => st(mm.phase()).thL * 180 / PI }],
      keys: ['travel'], notes: ['Driven at a steady speed, a roller takes up cloth faster as it fills; machines of this kind drive the rollers by friction or make up the speed by cones.', 'The torque on either roller is the cloth’s tension × the radius it winds at, which grows as the roller fills.'] };
    m.setView(-38, -46, 38, 42);
  };
  S[383].params = [
    { key: 'Rc', label: 'Brush cylinder radius', min: 6, max: 12, step: 0.5, value: 10, unit: 'mm' },
    { key: 'h', label: 'Thickness of the cloth', min: 0.2, max: 0.6, step: 0.05, value: 0.35, unit: 'mm' }
  ];
  S[383].feasible = p => { const rl = Math.sqrt(3.6 * 3.6 + p.h * (Math.PI * (4.2 * 4.2 - 3.6 * 3.6) / p.h + 280) / Math.PI); return rl > 15 ? 'So much cloth would not fit between the rollers and the cylinder.' : null; };
})();
