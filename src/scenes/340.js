/* No. 340: parallel motion with a joggling pillar: the beam D C rests at B on a pillar that rocks about F; the radius bar E A makes the piston-rod end C go straight. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const bar = (R, a, b, w, fill) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); R.link(L, w, fill, [0, L], null, []); R.g.restore(); };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /* Brown's figure: the beam D C has no fixed centre; at B it rests on the top of a pillar that rocks about F at its foot, so
     B can go a little to and fro; the radius bar E A, from a fixed bracket E, holds the beam at A, between B and C; the piston
     rod hangs from C, the pump rod from D. As the beam rocks, A is held on its arc about E and B shifts on its arc about F so
     that C goes nearly straight up and down.
     Brown's lengths are kept (B A, B C, B D, the pillar, the radius bar); as he draws it, with the radius bar sloping up to its
     bracket, C does not go straight, so E is placed where it does: on the line of the beam at mid-stroke, beyond C. The beam is
     rocked steadily; the pillar's angle is found exactly from the radius bar's length. */
  S[340] = m => {
    const { BA, BC, EA, amp } = m.params, BD = 40.3, Lp = 62.3, F = [0, -Lp], E = [BA + EA, 0], A0 = amp * PI / 180;
    m.baseSpeed = 0.8;
    let memo = { t: NaN };
    const pose = t => { if (t === memo.t) return memo; const th = A0 * Math.sin(t), u = [Math.cos(th), Math.sin(th)];
      const f = ps => Math.hypot(F[0] + Lp * Math.cos(ps) + BA * u[0] - E[0], F[1] + Lp * Math.sin(ps) + BA * u[1] - E[1]) - EA;
      let lo = Math.acos(Math.min(0.55, 0.95 * EA / Lp)), hi = PI / 2 + 0.6, flo = f(lo); for (let i = 0; i < 52; i++) { const mid = (lo + hi) / 2, fm = f(mid); if (fm * flo > 0) { lo = mid; flo = fm; } else hi = mid; }
      const ps = (lo + hi) / 2, B = [F[0] + Lp * Math.cos(ps), F[1] + Lp * Math.sin(ps)];
      memo = { t, th, ps, B, A: [B[0] + BA * u[0], B[1] + BA * u[1]], C: [B[0] + BC * u[0], B[1] + BC * u[1]], D: [B[0] - BD * u[0], B[1] - BD * u[1]] }; return memo; };
    const okRange = (() => { const f0 = pose(0); let worst = 0; for (let i = 0; i <= 40; i++) { const q = pose(PI / 2 * i / 20 - PI / 2); worst = Math.max(worst, Math.abs(dist(q.A, E) - EA)); } memo = { t: NaN }; return worst; })();
    const beam = m.kin(0, 0, 0, 2); beam.label = 'beam D C';
    m.draw(beam, R => { R.poly([[-BD - 4, 3], [-BD, 4.2], [0, 6.5], [BC, 3.2], [BC + 3.4, 0], [BC, -3.2], [0, -6.5], [-BD, -4.2], [-BD - 4, -3]], 'iron', 1.2);
      R.circle(0, 0, 5, 'iron', 1.1); R.circle(0, 0, 2.6, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 2.6, 0, 2 * PI, 20), 0.9);
      for (const x of [-BD, BA, BC]) R.circle(x, 0, 1.3, 'paper', 1); });
    m.script(beam, t => { const q = pose(t); return { x: q.B[0], y: q.B[1], a: q.th }; });
    const pillar = m.kin(F[0], F[1], 0, 1); pillar.label = 'joggling pillar B F';
    m.draw(pillar, R => { R.poly([[0, -4.5], [Lp, -3.6], [Lp, 3.6], [0, 4.5]], 'iron', 1.2); R.circle(0, 0, 5.5, 'iron', 1.1); R.circle(0, 0, 3, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 3, 0, 2 * PI, 20), 0.9); });
    m.script(pillar, t => ({ x: F[0], y: F[1], a: pose(t).ps }));
    m.drawUnder(R => { R.rect(E[0] - 1, -2, 4.5, 8, 'iron', 1); R.ground(E[0] + 3.5, -8, E[0] + 3.5, 10); R.dash(-BD - 8, 0, E[0] + 4, 0, 0.6); R.dash(BC, -34, BC, 14, 0.6); });
    m.drawOver(R => { const q = pose(m.phase());
      bar(R, q.A, E, 2, 'steel'); R.pinAt(E[0], E[1]);
      R.rect(q.C[0] - 0.9, q.C[1] - 32, 1.8, 32, 'steel', 1); R.rect(q.D[0] - 0.9, q.D[1] - 30, 1.8, 30, 'steel', 1);
      R.circle(q.C[0], q.C[1], 1.3, 'paper', 1); R.circle(q.D[0], q.D[1], 1.3, 'paper', 1);
      R.text('D', q.D[0] - 4, q.D[1] + 4, { size: 11 }); R.text('B', q.B[0] + 1, q.B[1] + 8.5, { size: 11 }); R.text('A', q.A[0] - 1, q.A[1] - 5.5, { size: 11 }); R.text('C', q.C[0] + 4, q.C[1] - 4, { size: 11 }); R.text('E', E[0] + 1, E[1] + 7, { size: 11 }); R.text('F', F[0] + 7, F[1] - 3, { size: 11 }); });
    // ---- what must hold
    const at = () => pose(m.phase());
    m.touch('the radius bar holds A at its length from E (pillar angle solved exactly)', () => dist(at().A, E) - EA + okRange, 1e-6);
    m.touch('B stays on the pillar’s top (its arc about F)', () => dist(at().B, F) - Lp, 1e-9);
    const top = pose(PI / 2).C, bot = pose(-PI / 2).C, stroke = top[1] - bot[1]; memo = { t: NaN };
    // for small swings C leaves its line by (BA + BA²/EA − BC)·θ²/2: the radius bar pushes B on as A goes round its arc, while the beam’s slope draws C back
    const offLine = (BA + BA * BA / EA - BC) * A0 * A0 / 2, best = BA * BA / (BC - BA);
    m.touch('C leaves its straight line only by what the lengths of beam and radius bar give', () => Math.abs(at().th) < 0.12 ? at().C[0] - BC - offLine * (at().th / A0) ** 2 : 0, 0.05);
    m.measure('C off the line, at most', () => K.num(Math.max(...[-1, 1].map(s => Math.abs(pose(s * PI / 2).C[0] - BC))) / stroke * 100, 1) + '% of its stroke');
    m.measure('Radius bar for the straightest path', () => best.toFixed(1) + ' mm');
    m.rel('C rises as the beam turns up at that end, about BC per radian', () => at().th, () => at().C[1], stroke / (2 * A0), 0.08, () => Math.cos(m.phase()) > 0.3);
    m.measure('C off the line', () => K.num(at().C[0] - BC, 2) + ' mm');
    m.setView(-BD - 12, -Lp - 8, E[0] + 8, BD * Math.sin(A0) + 12);
    m.analysis = {
      input: { label: 'Beam', unit: '°', fn: () => at().th * 180 / PI },
      outputs: [{ label: 'Piston-rod end C', kind: 'path', unit: 'mm', x: () => at().C[0], y: () => at().C[1], origin: [BC, 0], originLabel: 'x, y in mm from C at mid-stroke', line: true },
        { force: false /* no force block: the pillar only lets the beam's centre move: not a load */, label: 'Top of the pillar B (to and fro)', unit: 'mm', fn: () => at().B[0] }],
      keys: ['travel'],
      notes: ['The pillar lets the beam’s centre go to and fro by ' + (pose(PI / 2).B[0] - pose(0).B[0]).toFixed(2) + ' mm in all, always to the same side: enough to take most of the arc out of C’s path.']
    };
    memo = { t: NaN };
  };
  S[340].params = [
    { key: 'BA', label: 'B to A (radius bar’s joint)', min: 15, max: 38, step: 0.5, value: 27.6, unit: 'mm' },
    { key: 'BC', label: 'B to C (piston rod)', min: 32, max: 60, step: 0.5, value: 43.6, unit: 'mm' },
    { key: 'EA', label: 'Radius bar E A', min: 12, max: 40, step: 0.5, value: 24.5, unit: 'mm' },
    { key: 'amp', label: 'Swing of the beam each way', min: 4, max: 20, step: 1, value: 12, unit: '°' }
  ];
  S[340].feasible = p => p.BA >= p.BC - 4 ? 'A must be between B and C.' : null;
  S[340].note = 'As Brown draws it, with the radius bar sloping up to its bracket, C does not go straight; here the bracket E is put on the line of the beam at mid-stroke, beyond C, which with his lengths keeps C within about 2% of its stroke.';
})();
