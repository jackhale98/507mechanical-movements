/* No. 178: a slotted crank and a fixed eccentric circular slot together carry the end of the connecting-rod round on a circle off the shaft's centre, so the effective crank is short (and the tool slow) near the bottom. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };

  /* Brown's view: the fixed disk face on, its circular slot struck from a centre above the driving shaft; the shaft (cut through) comes through
     an opening in the disk and carries the slotted crank; the slide fits both the crank's slot and the circular slot, and the connecting-rod
     to the tool-slide (here at the left, on level guides) is pinned to its outer end. As the crank turns (uniformly, the phase) the slide is
     carried round the circular slot, sliding out and in along the crank: near the bottom it is closest to the shaft, so the crank is in effect
     shortest and the rod (and the tool) move slowest, as Brown says; near the top it is longest and the return is quick. Exact, closed form:
     the slide is where the crank's line meets the slot's circle. Parameters: e (eccentricity), rho (slot radius), Lc rod, yT tool-slide line. */
  const eccentricSlot = (o = {}) => m => {
    const e = o.e ?? 20, rho = o.rho ?? 44, Lc = o.Lc ?? 80, yT = o.yT ?? 40, Rd = o.Rd ?? rho + 8 /* the disk */, ro = Math.max(e + 7, Math.min(27, rho - 10)) /* its opening, clear of the shaft */, sw = o.sw ?? 2.8, a0 = o.a0 ?? PI / 2;
    const C = [0, e];
    m.baseSpeed = o.speed ?? 0.6;
    const th = t => a0 - t;                           // the crank turns clockwise (the slide goes over the top towards the rod, comes back under)
    const dist = t => { const a = th(t), u = [Math.cos(a), Math.sin(a)], b = u[0] * C[0] + u[1] * C[1]; return b + Math.sqrt(rho * rho - (C[0] * C[0] + C[1] * C[1]) + b * b); };
    const Sp = t => { const a = th(t), d = dist(t); return [d * Math.cos(a), d * Math.sin(a)]; };
    const xT = t => { const s = Sp(t); return s[0] - Math.sqrt(Lc * Lc - (s[1] - yT) ** 2); };
    let xa = Infinity, xb = -Infinity; for (let i = 0; i < 720; i++) { const x = xT(i / 720 * TAU); xa = Math.min(xa, x); xb = Math.max(xb, x); }
    m.drawUnder(R => { // the fixed disk with its eccentric circular slot and the opening for the shaft
      R.circle(C[0], C[1], Rd + 2, 'paper', 1.2); R.circle(C[0], C[1], Rd - 2, null, 0.7); R.circle(C[0], C[1], rho + sw, 'paper', 1.2); R.circle(C[0], C[1], rho - sw, 'paper', 1.2);
      R.circle(C[0], C[1], ro, 'paper', 1.2);
      R.guide(xa - 10, yT + 4.4, xb + 12, yT + 4.4, -1); R.guide(xa - 10, yT - 4.4, xb + 12, yT - 4.4, 1); R.ground(-Rd - 4, Rd + e + 8, Rd + 4, Rd + e + 8); });
    const crank = m.kin(0, 0, 0, 2); crank.label = 'slotted crank';
    m.draw(crank, R => { const L = rho + e + 6, g = R.g; g.beginPath(); g.arc(0, 0, 6, PI / 2, 3 * PI / 2); g.lineTo(L, -4.6); g.arc(L, 0, 4.6, -PI / 2, PI / 2); g.closePath(); R.fillStroke('paper', 1.2);
      g.beginPath(); g.moveTo(rho - e - 3, 1.6); g.lineTo(rho + e + 3, 1.6); g.arc(rho + e + 3, 0, 1.6, PI / 2, -PI / 2, true); g.lineTo(rho - e - 3, -1.6); g.arc(rho - e - 3, 0, 1.6, -PI / 2, PI / 2, true); g.closePath(); R.fillStroke('paper', 1);
      shaftSection(R, 0, 0, 4); });
    m.script(crank, t => ({ x: 0, y: 0, a: th(t) }));
    const slide = m.kin(0, 0, 0, 3); slide.label = 'slide';
    m.draw(slide, R => { R.rect(-2.6, -2.6, 5.2, 5.2, 'brass', 1); R.circle(0, 0, 2.6, 'brass', 1.1); R.circle(0, 0, 1, 'paper', 1); });
    m.script(slide, t => { const s = Sp(t); return { x: s[0], y: s[1], a: th(t) }; });
    const rod = m.kin(0, 0, 0, 4); rod.label = 'connecting-rod';
    m.draw(rod, R => R.link(Lc, 3, 'steel', [0, Lc], null, []));
    m.script(rod, t => { const s = Sp(t), x = xT(t); return { x: s[0], y: s[1], a: Math.atan2(yT - s[1], x - s[0]) }; });
    const tool = m.kin(0, yT, 0, 3); tool.label = 'tool-slide';
    m.draw(tool, R => { R.rect(-12, -4, 14, 8, 'iron', 1.1); R.poly([[-12, -4], [-15, -4], [-14, -9], [-12, -8]], 'steel', 1); });
    m.script(tool, t => ({ x: xT(t), y: yT, a: 0 }));
    m.drawOver(R => { const t = m.phase(), sy = Sp(t)[1]; R.text(sy < 0 ? 'slide below the shaft: crank short, tool slow' : 'slide above: crank long, quick return', (xa - 18 + Rd + 6) / 2, Math.min(-Rd + e - 9, -Lk - 6), { size: 10 }); });
    // checks
    m.touch('the slide is in the circular slot', mm => { const s = slide.body.getPosition(); return Math.hypot(s.x - C[0], s.y - C[1]) - rho; }, 1e-3);
    m.touch('the slide is in the crank’s slot', mm => { const s = slide.body.getPosition(), a = crank.body.getAngle(); return -s.x * Math.sin(a) + s.y * Math.cos(a); }, 1e-3);
    m.touch('the rod keeps its length to the tool-slide on its guide', () => { const s = slide.body.getPosition(), q = tool.body.getPosition(); return Math.hypot(q.x - s.x, q.y - s.y) - Lc; }, 1e-3);
    m.rel('the crank turns with the shaft', mm => -mm.phase(), crank, 1, 0.01);
    const dBot = rho - e, dTop = rho + e;
    m.touch('the effective crank is shortest at the bottom', () => Math.max(0, dBot - dTop), 1e-9);
    m.measure('Effective crank', () => dist(m.phase()).toFixed(1) + ' mm (from ' + dBot + ' at the bottom to ' + dTop + ' at the top)');
    m.analysis = { input: { label: 'Driving shaft', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Tool-slide', unit: 'mm', fn: mm => xT(mm.phase()) }, { force: false /* no force block: a dimension of the motion, not a load */, label: 'Effective crank', unit: 'mm', fn: mm => dist(mm.phase()) }], keys: ['travel', 'quickReturn', 'accel'] };
    const Lk = rho + e + 11; // the crank's outer end
    m.setView(Math.min(xa - 18, -Lk), Math.min(-Rd + e - 14, -Lk - 10), Math.max(Rd + 6, Lk), Math.max(Rd + e + 12, Lk));
  };
  S[178] = m => eccentricSlot(m.params)(m);
  S[178].params = [
    { key: 'e', label: 'Circular slot off the shaft by', min: 0, max: 30, step: 1, value: 20, unit: 'mm' },
    { key: 'rho', label: 'Circular slot radius', min: 30, max: 55, step: 1, value: 44, unit: 'mm' },
    { key: 'Lc', label: 'Connecting-rod', min: 60, max: 110, step: 2, value: 80, unit: 'mm' }
  ];
  S[178].feasible = p => p.Lc < 40 - p.e + p.rho + 4 ? 'The connecting-rod is too short to reach the tool-slide when the slide is at the bottom.' : p.e > p.rho - 12 ? 'The shaft would be outside the circular slot’s opening: the slot must be struck round the shaft.' : null;
})();
