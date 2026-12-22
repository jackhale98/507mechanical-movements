/* No. 5: tightening pulley pressing on the slack side of a belt. Parametric (Tune panel): pulley radii, how far the tightener presses in. */
(function () {
  'use strict';
  const { S, PI, TAU, arcPts, band, loopPath, pulleyAt, smooth, tangentLine } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  // one cycle, in turns of the upper pulley: B pressed on 1.5, drawn back 0.3, held off 0.9, pressed on again 0.3
  const T1 = 1.5, T2 = 0.3, T3 = 0.9, CY = T1 + 2 * T2 + T3;
  const half = x => x * x * x - x * x * x * x / 2; // the integral of smooth()
  S[5] = m => { // tightening pulley B presses the slack side of the belt inward; drawn back, it leaves the belt slack and the lower pulley stands
    const { rA, rD, rb, push } = m.params, A = [0, 26], Dp = [0, -26];
    // pressed on, B stands with its rim `push` inside the straight line the slack side would take between the pulleys (Brown: 2.8)
    const xLine = (Dp[0] - rD) + (0 - Dp[1]) / (A[1] - Dp[1]) * ((A[0] - rA) - (Dp[0] - rD)), B0 = [xLine + push - rb, 0];
    const P = [B0[0] - 13, -17], L = Math.hypot(B0[0] - P[0], B0[1] - P[1]), a0 = Math.atan2(B0[1] - P[1], B0[0] - P[0]), back = (push + 5) / (B0[1] - P[1]); // B's lever, and how far it swings back
    m.baseSpeed = 1.3;
    const loop = loopPath([{ c: A, r: rA, s: 1 }, { c: B0, r: rb, s: -1 }, { c: Dp, r: rD, s: 1 }]);
    const tight = loop.pts.concat([loop.pts[0]]);
    // drawn back: the belt, no shorter than before, hangs on the slack side in a slack bow from pulley to pulley
    const slack = (() => { const [Q1, Q2] = tangentLine(A, rA, Dp, rD), [Q3, Q4] = tangentLine(Dp, rD, A, rA), arc = (c, r, u, v) => { const a1 = Math.atan2(u[1] - c[1], u[0] - c[0]); let d = Math.atan2(v[1] - c[1], v[0] - c[0]) - a1; while (d < 0) d += TAU; return arcPts(c[0], c[1], r, a1, a1 + d, 24); };
      const bow = h => Array.from({ length: 33 }, (_, i) => { const u = i / 32; return [Q1[0] + (Q2[0] - Q1[0]) * u + h * Math.sin(PI * u) ** 2, Q1[1] + (Q2[1] - Q1[1]) * u]; });
      const path = h => bow(h).concat(arc(Dp, rD, Q2, Q3), arc(A, rA, Q4, Q1)), len = q => q.reduce((s, z, i) => i ? s + Math.hypot(z[0] - q[i - 1][0], z[1] - q[i - 1][1]) : 0, 0);
      let lo = 0, hi = 40; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (len(path(mid)) < loop.len) lo = mid; else hi = mid; }
      const pts = path(hi); return { pts, len: len(pts), from: pts.slice(0, 33).map(([x, y]) => { let i = 0; while (loop.pts[i + 2] && loop.pts[i + 1][1] > y) i++; const p = loop.pts[i], q = loop.pts[i + 1]; return [p[0] + (q[0] - p[0]) * Math.max(0, Math.min(1, (p[1] - y) / (p[1] - q[1] || 1))), y]; }) }; })();
    // as B leaves, the bend it made eases out into the bow (k from 0 to 1)
    const easing = k => slack.pts.map(([x, y], i) => i < 33 ? [slack.from[i][0] + (x - slack.from[i][0]) * k, y] : [x, y]);
    // u: turns of the upper pulley into the cycle. off: how far B is drawn back (0 to 1); grip(t): turns the lower pulley has been driven through
    // (it runs down as the belt slackens in the first part of B's way back, and picks up again in the last part of its way in)
    const at = t => { const c = Math.floor(t / TAU / CY), u = t / TAU - c * CY, cl = x => Math.max(0, Math.min(1, x)), g = 0.12, on = T1 + g;
      return { off: u < T1 ? 0 : u < T1 + T2 ? smooth((u - T1) / T2) : u < T1 + T2 + T3 ? 1 : 1 - smooth((u - T1 - T2 - T3) / T2),
        v: u < T1 ? 1 : u < T1 + g ? 1 - smooth((u - T1) / g) : u < CY - g ? 0 : smooth((u - CY + g) / g),
        turns: c * on + Math.min(u, T1) + g * (cl((u - T1) / g) - half(cl((u - T1) / g))) + g * half(cl((u - CY + g) / g)) }; };
    const driven = mm => at(mm.phase()).v > 0.999, sv = ph => at(ph).turns * TAU * rA; // the belt's travel; it stops with the lower pulley, and the upper one turns in it
    const angA = ph => ph, angD = ph => sv(ph) / rD, angB = ph => -sv(ph) / rb;
    const bAt = ph => { const a = a0 + back * at(ph).off; return { a, c: [P[0] + L * Math.cos(a), P[1] + L * Math.sin(a)] }; };
    m.drawOver(R => { const ph = m.phase(), q = at(ph), B = bAt(ph);
      band(R, q.off === 0 ? tight : easing(smooth(q.off / 0.4)), sv(ph));
      pulleyAt(R, A[0], A[1], rA, angA(ph), 'iron', 4); pulleyAt(R, Dp[0], Dp[1], rD, angD(ph), 'iron', 4);
      // B on its lever, the handle reaching out to the lower left
      const g = R.g; R.mount(P[0], P[1], 'down');
      g.save(); g.translate(P[0], P[1]); g.rotate(B.a); g.translate(-9, 0); R.link(L + 9, 2.6, 'iron', [], null, []); g.restore();
      pulleyAt(R, B.c[0], B.c[1], rb, angB(ph), 'steel', 0); R.pinAt(P[0], P[1]);
      R.text('B', B.c[0] - 2, B.c[1] + rb + 3, { size: 12 });
      R.text(q.off === 0 ? 'B pressed on: the belt drives the lower pulley' : q.off < 1 && ph / TAU % CY < T1 + T2 ? 'B drawn back: the belt goes slack' : q.off < 1 ? 'B pressed on again' : 'B held off: the slack belt slips, the lower pulley stands', 0, Dp[1] - rD - 6, { size: 10.5 }); });
    const ph = mm => mm.phase();
    m.rel('open belt: with B pressed on, the lower pulley turns the same way, rA/rD as fast', mm => angA(ph(mm)), mm => angD(ph(mm)), rA / rD, 0.03, driven);
    m.rel('B, pressing on the outside of the belt, turns against the pulleys', mm => angA(ph(mm)), mm => angB(ph(mm)), -rA / rb, 0.03, driven);
    m.rel('with B held off the lower pulley stands', mm => angA(ph(mm)), mm => angD(ph(mm)), 0, 0.03, mm => at(ph(mm)).off === 1);
    m.touch('the belt keeps its length, tight or slack', () => slack.len - loop.len, 0.02);
    // B presses on the outside of the slack side: its inner rim stands inside the straight run from A to D, so the belt is bent inward
    m.touch('pressed on, B deflects the slack side inward', () => Math.max(0, xLine + 1 - (B0[0] + rb)), 0.01);
    m.touch('drawn back, B is clear of the belt', mm => { if (at(ph(mm)).off < 1) return 0; const c = bAt(ph(mm)).c; return Math.max(0, rb + 0.8 - Math.min(...slack.pts.map(q => Math.hypot(q[0] - c[0], q[1] - c[1])))); }, 0.01);
    m.setView(...grow([-42, -44, 30, 40], [P[0] - 10, Dp[1] - rD - 10, Math.max(rA, rD) + 8, A[1] + rA + 4]));
    // the arc of contact on the lower pulley: from where the run from B arrives to where the run to A leaves (anticlockwise)
    const wrapD = (() => { const t1 = tangentLine(B0, -rb, Dp, rD)[1], t2 = tangentLine(Dp, rD, A, rA)[0];
      let a = Math.atan2(t2[1] - Dp[1], t2[0] - Dp[0]) - Math.atan2(t1[1] - Dp[1], t1[0] - Dp[0]); while (a < 0) a += TAU; return a; })();
    m.measure('Lower pulley', () => { const v = at(m.phase()).v; return v === 0 ? 'stands: the belt is slack' : v === 1 ? (rA / rD).toFixed(2) + ' × the upper pulley' : 'slipping'; });
    m.analysis = {
      input: { label: 'Upper pulley', unit: '°', fn: mm => angA(ph(mm)) * deg },
      outputs: [{ label: 'Lower pulley', unit: '°', fn: mm => angD(ph(mm)) * deg, driven }, { label: 'Tightening pulley B', unit: '°', fn: mm => angB(ph(mm)) * deg, force: false /* no force block: an idler pressed on the slack side; it carries no load */ }],
      keys: ['ratio', 'dwell'], cycle: CY * TAU,
      extra: [{ label: 'Lower pulley’s speed while B presses', unit: '× the upper', reduce: 'value', fn: () => rA / rD, digits: 2 }, { label: 'Arc of contact on the lower pulley, B pressing', unit: '°', reduce: 'value', fn: () => wrapD * deg, digits: 0 },
        { label: 'Belt length', unit: 'mm', reduce: 'value', fn: () => loop.len }]
    };
  };
  S[5].params = [
    { key: 'rA', label: 'Upper (driving) pulley radius', min: 5, max: 16, step: 0.5, value: 10, unit: 'mm' },
    { key: 'rD', label: 'Lower pulley radius', min: 4, max: 16, step: 0.5, value: 8, unit: 'mm' },
    { key: 'rb', label: 'Tightening pulley B radius', min: 2, max: 7, step: 0.5, value: 4, unit: 'mm' },
    { key: 'push', label: 'How far B presses the belt in', min: 1, max: 10, step: 0.1, value: 2.8, unit: 'mm' }
  ];
})();
