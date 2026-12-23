/* No. 320: Huygens's endless rope (chain) maintaining power: the clock is wound by pulling the rope over a ratchet pulley, the going pulley never losing its drive. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown 320: "P is a pulley fixed to the great wheel of the going part, and roughened, to prevent a rope or chain hung over it from
     slipping. A similar pulley rides on another arbor, p, ... attached by a ratchet and click to that wheel, or to clock-frame. The weights
     are hung, as may be seen, the small one being only large enough to keep the rope or chain on the pulleys. If the part, b, of the rope
     or chain is pulled down, the ratchet-pulley runs under the click, and the great weight is pulled up by c, without taking its pressure
     off the going-wheel at all." His figure: p (with its ratchet and click) on the left, P on the right; one endless rope: b down from p
     to the small weight's pulley w, up by a over P, down by d to the great weight's pulley W, up by c over p.
     Shown here: P turns steadily clockwise all the time (the clock going: W sinks); for part of each cycle b is pulled down, p runs
     anticlockwise under its click and c lifts W by as much as it sank, while P goes on unchanged. The
     strands slope as in Brown's figure; the rope slips on no pulley, which fixes where each hanging pulley hangs and how it turns. */
  S[320] = m => {
    const { rp, rP, rW, rw, Th } = m.params, Yt = 30, xp = -14, xP = xp + rp + rP + 8, xW = xP - 1, xw = xp - 2, yW0 = Yt - 32, yw0 = Yt - 24;
    const zr = 12, Rr = rp * 0.72, hr = rp * 0.16;
    const wind = f => K.smooth((f - 0.62) / 0.3);                                     // b pulled down during this part of each cycle
    const thP = t => Th * t;                                                           // P's clockwise turn (steady)
    const thp = t => { const k = Math.floor(t); return Th * 1.0 * rP / rp * (k + wind(t - k)); };   // p's anticlockwise turn
    m.baseSpeed = 1 / 5;
    // ---- the rope: p (over, clockwise) -> c -> W (under, anticlockwise) -> d -> P (over, anticlockwise) -> a -> w (under, clockwise) -> b -> p.
    // It does not slip on any pulley, so the rope between a point of p's rim and a point of P's rim is the same length all the time, on
    // each side: that fixes the height of each hanging pulley (solved exactly), and the no-slip turns them.
    const ang = (q, c, near) => { let a = Math.atan2(q[1] - c[1], q[0] - c[0]); while (a - near > PI) a -= TAU; while (a - near < -PI) a += TAU; return a; };
    const P_ = [xp, Yt], PP_ = [xP, Yt];
    const sideW = (y, t) => { const W = [xW, y], s1 = K.tangentLine(P_, -rp, W, rW), s2 = K.tangentLine(W, rW, PP_, rP);
      let wr = ang(s2[0], W, 0) - ang(s1[1], W, 0); while (wr < 0) wr += TAU; while (wr > TAU) wr -= TAU;
      const sc = rp * (thp(t) - ang(s1[0], P_, 0)) + Math.hypot(s1[1][0] - s1[0][0], s1[1][1] - s1[0][1]);
      return { len: sc + rW * wr + Math.hypot(s2[1][0] - s2[0][0], s2[1][1] - s2[0][1]) + rP * (-thP(t) - ang(s2[1], PP_, 0)), sc, tW: ang(s1[1], W, -2) }; };
    const sidew = (y, t) => { const w = [xw, y], s3 = K.tangentLine(PP_, rP, w, -rw), s4 = K.tangentLine(w, -rw, P_, -rp);
      let wr = ang(s3[1], w, 0) - ang(s4[0], w, 0); while (wr < 0) wr += TAU; while (wr > TAU) wr -= TAU;
      const sa = rP * (ang(s3[0], PP_, PI) + thP(t)) + Math.hypot(s3[1][0] - s3[0][0], s3[1][1] - s3[0][1]);
      return { len: sa + rw * wr + Math.hypot(s4[1][0] - s4[0][0], s4[1][1] - s4[0][1]) + rp * (ang(s4[1], P_, PI) - thp(t)), sa, tw: ang(s3[1], w, -1) }; };
    const LW = sideW(yW0, 0).len, Lw = sidew(yw0, 0).len;
    // the hanging pulley's height that makes the rope's length right: the length falls steadily as the pulley rises, so regula falsi (Illinois) finds it in a few steps
    const solve = (f, L, y0) => { let a = y0 - 40, b = y0 + 18, fa = f(a) - L, fb = f(b) - L, y = y0;
      if (fa <= 0) return a; if (fb > 0) return b;
      for (let i = 0; i < 60; i++) { y = b - fb * (b - a) / (fb - fa); const v = f(y) - L; if (Math.abs(v) < 1e-10 || b - a < 1e-12) break; if (v > 0) { a = y; fa = v; fb /= 2; } else { b = y; fb = v; fa /= 2; } } return y; };
    const cacheT = { t: NaN };
    const pose = t => { if (cacheT.t === t) return cacheT; const yW = solve(y => sideW(y, t).len, LW, yW0), yw = solve(y => sidew(y, t).len, Lw, yw0), A = sideW(yW, t), B = sidew(yw, t);
      Object.assign(cacheT, { t, yW, yw, aW: A.tW - A.sc / rW, aw: B.tw + B.sa / rw }); return cacheT; };
    const W0 = pose(0), aW0 = W0.aW, aw0 = W0.aw;
    // ---- the ratchet on p: radius rising clockwise from each face, so the click stops p turning clockwise and lets it run anticlockwise
    const sawR = a => { const f = K.mod(-a, TAU / zr) / (TAU / zr); return Rr - hr + hr * f; };
    const ratchet = []; for (let i = 0; i < zr; i++) { const a0 = -i * TAU / zr; ratchet.push([Rr * Math.cos(a0), Rr * Math.sin(a0)]); for (let j = 0; j < 10; j++) { const a = a0 - 1e-4 - (TAU / zr - 2e-4) * j / 10; ratchet.push([sawR(a) * Math.cos(a), sawR(a) * Math.sin(a)]); } }
    const Pc = [xp - rp * 0.55, Yt + rp * 0.62], Lc = Math.hypot(xp + Rr * Math.cos(0.5) - Pc[0], Yt + Rr * Math.sin(0.5) - Pc[1]);
    const clickAng = W => { let r = Rr, tip = null; for (let k = 0; k < 14; k++) { tip = K.cc(Pc, Lc, [xp, Yt], r, 1); const a = Math.atan2(tip[1] - Yt, tip[0] - xp) - W; r = sawR(a); } return Math.atan2(tip[1] - Pc[1], tip[0] - Pc[0]); };
    const pp = m.kin(xp, Yt, 0, 2); pp.label = 'ratchet pulley p';
    m.draw(pp, R => { R.circle(0, 0, rp, 'brass', 1.2); R.poly(ratchet, 'steel', 1); R.circle(0, 0, 1.2, 'paper', 0.9); });
    m.script(pp, t => ({ x: xp, y: Yt, a: thp(t) }));
    const PP = m.kin(xP, Yt, 0, 2); PP.label = 'going pulley P';
    m.draw(PP, R => { R.circle(0, 0, rP, 'brass', 1.2); R.circle(0, 0, rP - 1.2, null, 0.6); for (const s of [-1, 1]) R.circle(s * rP * 0.45, 0, 0.7, 'ink', 0.5); R.circle(0, 0, 1.2, 'paper', 0.9); });
    m.script(PP, t => ({ x: xP, y: Yt, a: -thP(t) }));
    const click = m.kin(Pc[0], Pc[1], 0, 3); click.label = 'click';
    m.draw(click, R => { R.poly([[0, -0.7], [Lc - 1.2, -0.5], [Lc, 0], [Lc - 1.2, 0.5], [0, 0.7]], 'steel', 1); R.circle(0, 0, 0.8, 'paper', 0.9); });
    m.script(click, t => ({ x: Pc[0], y: Pc[1], a: clickAng(thp(t)) }));
    m.addPin(pp, m.ground, xp, Yt); m.addPin(PP, m.ground, xP, Yt); m.addPin(click, m.ground, Pc[0], Pc[1]);
    const hang = (x, r, lab, wh, ww) => { const b = m.kin(x, 0, 0, 2); m.draw(b, R => { R.circle(0, 0, r, 'iron', 1.2); R.circle(0, 0, r - 1.1, null, 0.6); R.rect(-0.3, r * 0.35, 0.6, r * 0.45, 'ink', 0.3); R.circle(0, 0, 0.9, 'paper', 0.9); }); return b; };
    const pW = hang(xW, rW), pw = hang(xw, rw); pW.label = 'great weight’s pulley'; pw.label = 'small weight’s pulley';
    m.script(pW, t => { const q = pose(t); return { x: xW, y: q.yW, a: q.aW - aW0 }; });
    m.script(pw, t => { const q = pose(t); return { x: xw, y: q.yw, a: q.aw - aw0 }; });
    m.drawUnder(R => { const q = pose(m.phase()), yW = q.yW, yw = q.yw;
      R.rect(xW - 1, yW - rW - 5, 2, 5, 'iron', 1); R.rect(xW - 9, yW - rW - 15, 18, 10, 'iron', 1.2); R.text('W', xW, yW - rW - 10, { size: 12 });
      R.rect(xw - 0.6, yw - rw - 4, 1.2, 4, 'iron', 1); R.rect(xw - 3.2, yw - rw - 11, 6.4, 7, 'iron', 1.2); R.text('w', xw, yw - rw - 7.5, { size: 12 }); });
    m.drawOver(R => { const t = m.phase(), q = pose(t), f = t - Math.floor(t);
      const loop = K.loopPath([{ c: P_, r: rp, s: -1 }, { c: [xW, q.yW], r: rW, s: 1 }, { c: PP_, r: rP, s: 1 }, { c: [xw, q.yw], r: rw, s: -1 }]);
      R.rope(loop.pts.concat([loop.pts[0]]), 0.9);
      R.text('p', xp + 1.8, Yt + 2.6, { size: 12 }); R.text('P', xP, Yt + 3.6, { size: 12 });
      const lab = [['b', xp - rp - 2.4, Yt - 12], ['c', xp + rp + 0.6, Yt - 9], ['a', xP - rP - 0.2, Yt - 9], ['d', xP + rP + 2.4, Yt - 12]]; for (const [l, x, y] of lab) R.text(l, x, y, { size: 12 });
      R.arrowArc(xP, Yt, rP + 2, PI * 0.75, PI * 0.35);
      if (f > 0.62 && f < 0.92) { R.text('b pulled down: winding', xp - rp - 4, Yt - 20, { size: 10, align: 'right' }); R.line(xp - rp - 3, Yt - 14, xp - rp - 3, Yt - 20, 1.3, 'accent'); R.line(xp - rp - 3, Yt - 20, xp - rp - 3.8, Yt - 18.6, 1.3, 'accent'); R.line(xp - rp - 3, Yt - 20, xp - rp - 2.2, Yt - 18.6, 1.3, 'accent'); } });
    // ---- what must hold
    m.rel('P (the going wheel) turns steadily clockwise, winding or not: its drive is never taken off', mm => mm.phase(), PP, -Th, 1e-6);
    let back = 0; for (let i = 1; i <= 400; i++) back = Math.max(back, thp((i - 1) / 200) - thp(i / 200));
    m.touch('p never turns clockwise (the click holds it)', () => back, 1e-12);
    const total = t => { const q = pose(t); return K.loopPath([{ c: P_, r: rp, s: -1 }, { c: [xW, q.yW], r: rW, s: 1 }, { c: PP_, r: rP, s: 1 }, { c: [xw, q.yw], r: rw, s: -1 }]).len; }, L0 = total(0);
    m.touch('the endless rope keeps its length', mm => total(mm.phase()) - L0, 0.02);
    m.touch('over a whole cycle W is wound up exactly as far as it sank', () => Math.abs(pose(1).yW - pose(0).yW) + Math.abs(pose(1).yw - pose(0).yw), 1e-6);
    m.touch('W sinks while the clock goes and is wound up while b is pulled', () => (pose(0.6).yW < pose(0).yW - 0.5 && pose(0.95).yW > pose(0.6).yW + 0.5) ? 0 : 1, 0.5);
    const edge = (pts, x, y) => { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0] - ax, by = pts[i][1] - ay;
      const u = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by))); d = Math.min(d, Math.hypot(x - ax - u * bx, y - ay - u * by)); } return d; };
    m.touch('the click’s tip rests on the ratchet (distance from its outline)', () => { const a = click.body.getAngle(), w = pp.body.getAngle(), c = Math.cos(-w), s = Math.sin(-w);
      const tx = Pc[0] + Lc * Math.cos(a) - xp, ty = Pc[1] + Lc * Math.sin(a) - Yt; return edge(ratchet, tx * c - ty * s, tx * s + ty * c); }, 0.02);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => mm.phase() },
      outputs: [{ label: 'Great weight W (height)', unit: 'mm', fn: mm => pose(mm.phase()).yW }, { label: 'Going pulley P (clockwise)', unit: '°', fn: mm => thP(mm.phase()) * 180 / PI }],
      keys: ['travel'], cycle: 1
    };
    m.setView(xw - rw - 22, yW0 - rW - 22, xP + rP + 8, Yt + rP + 4);
  };
  S[320].params = [
    { key: 'rp', label: 'Ratchet pulley p, radius', min: 4, max: 12, step: 0.5, value: 7, unit: 'mm' },
    { key: 'rP', label: 'Going pulley P, radius', min: 4, max: 14, step: 0.5, value: 9, unit: 'mm' },
    { key: 'rW', label: 'Great weight’s pulley, radius', min: 4, max: 14, step: 0.5, value: 9, unit: 'mm' },
    { key: 'rw', label: 'Small weight’s pulley, radius', min: 2, max: 8, step: 0.5, value: 4, unit: 'mm' },
    { key: 'Th', label: 'P’s turn per cycle', min: 0.3, max: 2, step: 0.05, value: 0.9, unit: 'rad' }
  ];
})();
