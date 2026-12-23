/* No. 233: two kinds of stop for a lantern-wheel: a roller on an arm that drops between the pins, and a click whose sloping end rides over them and whose face holds against them. */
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
  /* Brown's figure (units: a twentieth of his figure's width; the wheel's centre at the origin): a disc with fourteen pins near its
     rim; at the upper left an arm pivoted on the left carries a roller lying between two pins; at the upper right an arm pivoted on
     the right ends in a click with a slanting face, lying on the pins. Both stops fall by their weight. The wheel is turned (by
     whatever drives it, not drawn) a pin at a time anticlockwise, the way the click allows: the click's underside rides up on the
     next pin and drops behind it, its slanting face then stands against the pin and will not let it come back (pushing a pin back
     against that face only presses the click down harder); the roller is lifted over each pin and settles into the next space, so it
     holds the wheel at each pin either way until a definite force turns it. Each stop's angle is the lowest it can fall to without
     entering a pin (worked out by contact, at every position of the wheel). */
  const P = (x, y) => [(x - 270) / 10, -(y - 335) / 10];
  const zp = 14, Rp = 13.8, rp = 1.0, Rd = 16.5, pitch = TAU / zp, pin0 = 2 * D;
  const Q1 = P(30, 275), ROL = P(200, 200), Q2 = P(560, 237);
  const CLICK = [[375, 213], [575, 215], [586, 236], [570, 258], [345, 262]].map(([x, y]) => P(x, y));
  const memo = new Map();
  function design(p) {
    const key = [p.rr].join(); if (memo.has(key)) return memo.get(key);
    const rr = p.rr, Lr = hyp(ROL[0] - Q1[0], ROL[1] - Q1[1]), f1 = Math.atan2(ROL[1] - Q1[1], ROL[0] - Q1[0]);
    const clickL = CLICK.map(q => [q[0] - Q2[0], q[1] - Q2[1]]), f2 = 0;
    const pins = w => { const o = []; for (let k = 0; k < zp; k++) { const a = pin0 + w + k * pitch; o.push([Rp * Math.cos(a), Rp * Math.sin(a)]); } return o; };
    // overlaps (deep: how far in)
    const rolOver = (f, w) => { const c = [Q1[0] + Lr * Math.cos(f), Q1[1] + Lr * Math.sin(f)]; let d = 0; for (const q of pins(w)) d = Math.max(d, rr + rp - hyp(c[0] - q[0], c[1] - q[1])); return d; };
    const clickPts = f => clickL.map(q => { const r = rot(q, f); return [Q2[0] + r[0], Q2[1] + r[1]]; });
    const clkOver = (f, w) => { const C = clickPts(f); let d = 0; for (const q of pins(w)) { if (hyp(q[0] - 15, q[1] - 10) > 12) continue; const e = edgeDist(C, q[0], q[1]); d = Math.max(d, inPoly(C, q[0], q[1]) ? e + rp : rp - e); } return d; };
    // the lowest each falls to (roller: clockwise is down; click: anticlockwise is down), over one pitch of the wheel
    const fall = (over, start, dir, w) => { let a = start, k = 0; while (over(a + dir * 0.004, w) <= 0 && k++ < 400) a += dir * 0.004; let lo = a, hi = a + dir * 0.004; for (let i = 0; i < 30; i++) { const md = (lo + hi) / 2; if (over(md, w) > 0) hi = md; else lo = md; } return lo; };
    const NT = 240, R1 = new Float64Array(NT + 1), R2 = new Float64Array(NT + 1);
    for (let i = 0; i <= NT; i++) { const w = pitch * i / NT; R1[i] = fall(rolOver, f1 + 0.5, -1, w); R2[i] = fall(clkOver, f2 - 0.5, 1, w); }
    const R = { rr, Lr, f1, clickL, pins, rolOver, clkOver, clickPts, R1, R2, NT };
    memo.set(key, R); return R;
  }
  S[233] = m => {
    const G = design(m.params), { NT } = G, T = [1.0, 0.6], C = 1.6;
    m.baseSpeed = 1;
    const wAt = t => { const n = Math.floor(t / C), u = t - n * C; return (n + (u < T[0] ? smooth(u / T[0]) : 1)) * pitch; };
    // a stop's angle at wheel angle w: from its table (periodic in one pitch); where it drops off a pin, keep the higher neighbour
    const tab = (A, w, hiSide) => { const f = mod(w, pitch) / pitch * NT, i = Math.min(NT - 1, Math.floor(f)), v = f - i, a = A[i], b = A[i + 1];
      return Math.abs(a - b) > 0.02 ? (hiSide > 0 ? Math.max(a, b) : Math.min(a, b)) : a * (1 - v) + b * v; };
    const rolAng = t => tab(G.R1, wAt(t), 1), clkAng = t => tab(G.R2, wAt(t), -1);
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'lantern-wheel';
    m.draw(wheel, R => { R.circle(0, 0, Rd, 'iron', 1.2);
      for (let k = 0; k < zp; k++) { const a = pin0 + k * pitch; R.circle(Rp * Math.cos(a), Rp * Math.sin(a), rp, 'steel', 1); }
      R.circle(0, 0, 3.2, 'iron', 1.1); R.circle(0, 0, 1.6, 'paper', 1); R.line(3.2, 0, 8, 0, 1.4); });
    m.script(wheel, t => ({ x: 0, y: 0, a: wAt(t) }));
    m.addPin(wheel, m.ground, 0, 0);
    const rol = m.kin(Q1[0], Q1[1], 0, 2); rol.label = 'roller stop';
    m.draw(rol, R => { R.link(G.Lr, 2.4, 'steel', [0], null, []); R.circle(G.Lr, 0, G.rr, 'brass', 1.1); R.circle(G.Lr, 0, 0.8, 'paper', 1); });
    m.script(rol, t => ({ x: Q1[0], y: Q1[1], a: rolAng(t) }));
    m.addPin(rol, m.ground, Q1[0], Q1[1]);
    const clk = m.kin(Q2[0], Q2[1], 0, 2); clk.label = 'click';
    m.draw(clk, R => { R.poly(G.clickL, 'steel', 1.1); R.circle(0, 0, 0.6, 'paper', 1); });
    m.script(clk, t => ({ x: Q2[0], y: Q2[1], a: clkAng(t) }));
    m.addPin(clk, m.ground, Q2[0], Q2[1]);
    // turned back, the wheel gives only till the click's face meets the last pin it passed
    m.hold = t => { const n = Math.floor(t / C + 1e-9); return t - n * C < T[0] - 1e-6 ? n * C : n * C + T[0]; };
    m.drawOver(R => { const t = m.phase(), u = t - Math.floor(t / C) * C; R.text(m.held ? 'turned back: the click’s face holds the wheel' : u < T[0] ? 'the wheel is turned a pin on: the roller and the click ride over' : 'held: the roller between two pins, the click’s face against a pin', 4, -20.5, { size: 10 });
      if (u < T[0]) R.arrowArc(0, 0, Rd + 1.6, 1.0, 1.9); });
    // ---- what must hold
    m.touch('neither stop ever enters a pin', mm => { const t = mm.phase(), w = wAt(t); return Math.max(0, G.rolOver(rolAng(t), w), G.clkOver(clkAng(t), w)); }, 0.02);
    m.touch('the roller rests on the pins (touching)', mm => { const t = mm.phase(); return G.rolOver(rolAng(t) - 0.01, wAt(t)) > 0 ? 0 : 1; }, 1e-9);
    m.touch('the click rests on the pins (touching)', mm => { const t = mm.phase(), w = wAt(t), a = clkAng(t); // within one step of its table: at the instant it drops off a pin it is between two rests
      return [0, -1, 1].some(k => G.clkOver(a + 0.01, w + k * pitch / NT) > 0) ? 0 : 1; }, 1e-9);
    m.touch('the wheel only goes anticlockwise, a pin (' + (360 / zp).toFixed(1) + '°) at a time', mm => { const t = mm.phase(), n = Math.floor(t / C); return wAt(n * C + T[0]) - wAt(n * C) - pitch; }, 1e-9);
    m.measure('Wheel per step', () => (360 / zp).toFixed(1) + '° (one pin)');
    m.analysis = { force: false /* no force block: a stop. The click or detent is lifted by the teeth against its spring and carries no load, so the input does no useful work on it */, input: { label: 'Wheel', unit: '°', fn: mm => wAt(mm.phase()) / D }, outputs: [{ label: 'Roller arm', unit: '°', fn: mm => rolAng(mm.phase()) / D }, { label: 'Click', unit: '°', fn: mm => clkAng(mm.phase()) / D }], keys: ['travel'], cycle: C,
      notes: ['The click is a one-way stop: a pin pushed back against its slanting face presses it down harder. The roller holds both ways, but only up to the force that lifts it over a pin.'] };
    m.setView(-27, -22, 33, 20);
  };
  S[233].params = [{ key: 'rr', label: 'Radius of the roller', min: 2.6, max: 3.4, step: 0.05, value: 2.9, unit: 'mm' }];
  S[233].feasible = p => p.rr < 2.6 ? 'The roller would slip between the pins.' : null;
  S[233].note = 'Brown shows the stops at rest. Here the wheel is turned a pin at a time, anticlockwise, the only way the click allows; the roller is drawn a little larger than his so that it rests on two pins instead of slipping between them.';
})();
