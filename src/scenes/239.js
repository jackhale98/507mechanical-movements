/* No. 239: stops for a spur-gear: a click with a claw that rides over the teeth one way and holds the other, and a detent whose tooth drops into each space. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  const D = PI / 180, hyp = Math.hypot;
  const rot = (q, a) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)];
  function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function edgeDist(pts, x, y) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0] - ax, by = pts[i][1] - ay;
    const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, hyp(x - ax - u * bx, y - ay - u * by)); } return d; }
  /* Brown's figure (the gear's centre at the origin; units: a twentieth of his figure's width): a spur-gear, and two stops lying on
     it, each an arm pivoted at its outer end and falling by its weight: on the left a click whose end is a claw with a steep face
     towards the gear's tooth on its right and a sloping back; on the right a detent ending in a tooth shaped to fill a space between
     two teeth. The gear is turned (by whatever drives it, not drawn) a tooth at a time clockwise, the way the claw allows: a tooth
     coming up behind the claw lifts it by its sloping back and it drops into the next space; turned back, a tooth would meet its steep
     face and push it endwise towards its pivot, which it cannot yield to. The detent's tooth is lifted out of its space by the flanks
     of the teeth either way and drops into the next: it holds the gear in place, both ways, until a definite force turns it. Each
     stop's angle is the lowest it can fall to without entering a tooth (worked out by contact at every position of the gear). */
  const z = 20, pitch = TAU / z, Rt = 17.5, Rr = 13.5;
  const gearPts = (() => { const o = []; for (let k = 0; k < z; k++) { const c = PI / 2 + k * pitch; for (const [a, r] of [[-0.5, Rr], [-0.3, Rr], [-0.2, Rt], [0.2, Rt], [0.3, Rr]]) o.push([r * Math.cos(c + a * pitch), r * Math.sin(c + a * pitch)]); } return o; })();
  const lerpPts = (a, b) => { const n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 0.12)); return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); };
  // the gear's outline tooth by tooth (5 corners each), closely dotted; and one tooth's sector, with the edges about it, for testing a point
  const teethD = Array.from({ length: z }, (_, k) => [0, 1, 2, 3, 4].flatMap(i => lerpPts(gearPts[5 * k + i], gearPts[(5 * k + i + 1) % gearPts.length])));
  const chain = [...gearPts.slice(-5), ...gearPts.slice(0, 11)], sector = [[0, 0], ...gearPts.slice(0, 6)];
  const inGear = (x, y, w) => { // how deep a point stands inside the gear turned by w: 0 outside
    const k = Math.floor((Math.atan2(y, x) - w - PI / 2) / pitch + 0.5), q = rot([x, y], -w - k * pitch); if (!inPoly(sector, q[0], q[1])) return 0;
    let d = 1e9; for (let i = 1; i < chain.length; i++) d = Math.min(d, edgeDist([chain[i - 1], chain[i]], q[0], q[1])); return d; };
  const pl = (r, d) => [r * Math.cos(d * D), r * Math.sin(d * D)];
  const Q1 = [-22, 8.5], Q2 = [30, 12];
  const memo = new Map();
  const last = f => { let w0 = NaN, v; return w => w === w0 ? v : (v = f(w), w0 = w, v); }; // the same instant is asked for several times over
  function design(p) {
    const key = [p.face].join(); if (memo.has(key)) return memo.get(key);
    const tipR = Rr + 0.6;
    // the claw: point in the space at 117 degrees, steep face up to the right (towards the tooth at 108), sloping back to the left
    const CLAW = [[-22.4, 7.3], pl(Rt + 1.8, 131), pl(Rt + 0.15, 121.9), pl(tipR, 117), pl(Rt + 1.8, 117 - p.face), [-22.4, 9.8]].map(q => [q[0] - Q1[0], q[1] - Q1[1]]);
    // the detent: a tooth filling the space at 81 degrees, where its arm lifts it straight out along the space
    const DET = [[30.3, 10.9], pl(Rt + 1.2, 75.2), pl(Rr + 0.5, 78.2), pl(Rr + 0.5, 83.8), pl(Rt + 1.2, 86.8), pl(Rt + 2.8, 87), [30.3, 13.2]].map(q => [q[0] - Q2[0], q[1] - Q2[1]]);
    const dens = P => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 0.12)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
    const mk = (shape, Q) => { const sD = dens(shape); return (f, w) => { // overlap depth of the stop (turned f about Q) with the gear (turned w)
      const W = shape.map(q => { const r = rot(q, f); return [Q[0] + r[0], Q[1] + r[1]]; }), WD = sD.map(q => { const r = rot(q, f); return [Q[0] + r[0], Q[1] + r[1]]; });
      let d = 0;
      for (const q of WD) { const r = hyp(q[0], q[1]); if (r > Rt || r < Rr - 1) continue; d = Math.max(d, inGear(q[0], q[1], w)); }
      const bx = Math.min(...W.map(q => q[0])) - 0.1, bX = Math.max(...W.map(q => q[0])) + 0.1, by = Math.min(...W.map(q => q[1])) - 0.1, bY = Math.max(...W.map(q => q[1])) + 0.1;
      for (let k = 0; k < z; k++) { const c = PI / 2 + k * pitch + w, cx = 15.5 * Math.cos(c), cy = 15.5 * Math.sin(c); if (cx < bx - 4 || cx > bX + 4 || cy < by - 4 || cy > bY + 4) continue; // a tooth far from the stop
        for (const q0 of teethD[k]) { const q = rot(q0, w); if (q[0] < bx || q[0] > bX || q[1] < by || q[1] > bY) continue; if (inPoly(W, q[0], q[1])) d = Math.max(d, edgeDist(W, q[0], q[1])); } }
      return d; }; };
    const clawOver = mk(CLAW, Q1), detOver = mk(DET, Q2);
    // where a stop comes to rest, let fall (dir) from the angle start: the least turn at which a corner of either meets an edge of the other
    const fall = (shape, Q, start, dir, w) => { let best = 1.2;
      const G = gearPts.map(q => { const r = rot(q, w); return [r[0] - Q[0], r[1] - Q[1]]; }), S1 = shape.map(q => rot(q, start)), box = P => [Math.min(...P.map(q => hyp(...q))) - 0.1, Math.max(...P.map(q => hyp(...q))) + 0.1];
      const sweep = (P, E, s) => { const [r0, r1] = box(E); for (const v of P) { const rr = v[0] * v[0] + v[1] * v[1], av = Math.atan2(v[1], v[0]); if (rr < r0 * r0 * 0.5 || rr > r1 * r1) continue; // corners v against edges E: v goes s round Q
        for (let i = 0, j = E.length - 1; i < E.length; j = i++) { const p = E[j], dx = E[i][0] - p[0], dy = E[i][1] - p[1], A = dx * dx + dy * dy, B = p[0] * dx + p[1] * dy, C = p[0] * p[0] + p[1] * p[1] - rr, d = B * B - A * C; if (d < 0) continue;
          for (const u of [(-B - Math.sqrt(d)) / A, (-B + Math.sqrt(d)) / A]) { if (u < 0 || u > 1) continue; const t = mod(s * (Math.atan2(p[1] + u * dy, p[0] + u * dx) - av), TAU); if (t < best) best = t; } } } };
      const lim = Math.max(...shape.map(q => hyp(...q))) + 0.1, near = G.filter(q => hyp(...q) < lim); sweep(S1, G, dir); sweep(near, S1, -dir); return start + dir * (best - 1e-7); };
    const R = { CLAW, DET, clawOver, detOver, claw: last(w => fall(CLAW, Q1, 0.25, -1, w)), det: last(w => fall(DET, Q2, -0.25, 1, w)) };
    memo.set(key, R); return R;
  }
  S[239] = m => {
    const G = m._G = design(m.params), T = [1.0, 0.6], C = 1.6;
    m.baseSpeed = 1;
    const wAt = t => { const n = Math.floor(t / C), u = t - n * C; return -(n + (u < T[0] ? smooth(u / T[0]) : 1)) * pitch; };      // clockwise
    const clawAng = t => G.claw(-mod(-wAt(t), pitch)), detAng = t => G.det(-mod(-wAt(t), pitch));
    const gear = m.kin(0, 0, 0, 1); gear.label = 'spur-gear';
    m.draw(gear, R => { R.poly(gearPts, 'brass', 1.2); R.circle(0, 0, 5, 'brass', 1.1); R.circle(0, 0, 3.6, 'paper', 1); R.line(5, 0, 10, 0, 1.4); });
    m.script(gear, t => ({ x: 0, y: 0, a: wAt(t) }));
    m.addPin(gear, m.ground, 0, 0);
    const claw = m.kin(Q1[0], Q1[1], 0, 2); claw.label = 'click (left)';
    m.draw(claw, R => { R.poly(G.CLAW, 'steel', 1.1); R.circle(0, 0, 0.6, 'paper', 1); });
    m.script(claw, t => ({ x: Q1[0], y: Q1[1], a: clawAng(t) }));
    m.addPin(claw, m.ground, Q1[0], Q1[1]);
    const det = m.kin(Q2[0], Q2[1], 0, 2); det.label = 'detent (right)';
    m.draw(det, R => { R.poly(G.DET, 'steel', 1.1); R.circle(0, 0, 0.6, 'paper', 1); });
    m.script(det, t => ({ x: Q2[0], y: Q2[1], a: detAng(t) }));
    m.addPin(det, m.ground, Q2[0], Q2[1]);
    // turned back, the wheel gives only till the click's face meets the last tooth it passed
    m.hold = t => { const n = Math.floor(t / C + 1e-9); return t - n * C < T[0] - 1e-6 ? n * C : n * C + T[0]; };
    m.drawOver(R => { const t = m.phase(), u = t - Math.floor(t / C) * C; R.text(m.held ? 'turned back: the click’s face holds the wheel' : u < T[0] ? 'turned a tooth on: the click and the detent ride over' : 'held: the detent fills a space, the click’s face stands against a tooth', 4, -20.5, { size: 10 });
      if (u < T[0]) R.arrowArc(0, 0, Rt + 3, 0.5, -0.4); });
    m.touch('neither stop ever enters a tooth', mm => { const t = mm.phase(), w = wAt(t); return Math.max(G.clawOver(clawAng(t), w), G.detOver(detAng(t), w)); }, 0.02);
    m.touch('the click rests on the gear (touching)', mm => { const t = mm.phase(); return G.clawOver(clawAng(t) - 0.01, wAt(t)) > 0 ? 0 : 1; }, 1e-9);
    m.touch('the detent rests on the gear (touching)', mm => { const t = mm.phase(); return G.detOver(detAng(t) + 0.01, wAt(t)) > 0 ? 0 : 1; }, 1e-9);
    m.touch('the gear only goes clockwise, a tooth (' + (360 / z) + '°) at a time', mm => { const t = mm.phase(), n = Math.floor(t / C); return wAt(n * C) - wAt(n * C + T[0]) - pitch; }, 1e-9);
    m.measure('Gear per step', () => 360 / z + '° (one tooth)');
    m.analysis = { force: false /* no force block: a stop. The click or detent is lifted by the teeth against its spring and carries no load, so the input does no useful work on it */, input: { label: 'Gear (clockwise)', unit: '°', fn: mm => -wAt(mm.phase()) / D }, outputs: [{ label: 'Click', unit: '°', fn: mm => clawAng(mm.phase()) / D }, { label: 'Detent', unit: '°', fn: mm => detAng(mm.phase()) / D }], keys: ['travel'], cycle: C,
      notes: ['The click is a one-way stop: a tooth pushed back against its steep face drives it endwise against its own pivot. The detent holds both ways, but only up to the force that lifts it out of its space.'] };
    m.setView(-26, -23, 33, 26);
  };
  S[239].params = [{ key: 'face', label: 'Lean of the click’s face (from the radius)', min: 0, max: 8, step: 0.5, value: 5, unit: '°' }];
  S[239].note = 'Brown shows the stops at rest. Here the gear is turned a tooth at a time, clockwise, the only way the left-hand click allows. The right-hand stop is read as a detent whose tooth fills a space; it is set to work one space nearer the top than he draws it, where its arm lifts it straight out along the space (lower down, the flank of the next tooth would bar it from dropping in).';
})();
