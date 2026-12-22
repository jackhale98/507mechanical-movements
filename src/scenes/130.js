/* No. 130: plate shears: an eccentric cam lifts the long arm of the upper jaw to close it; the arm's weight opens it again. Parametric (Tune panel): throw of the cam, cam radius, long arm. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };

  /* Brown's figure, side view: the lower jaw is fixed on the bed and carries the pivot; the upper jaw is a lever whose long arm runs
     to the left and lies by its own weight on a round cam (an eccentric disk) turning beside the bed. As the cam rises it lifts the
     long arm and the short jaw comes down past the lower one; as it falls the arm follows it down and the jaws open.
     The arm's straight underside always touches the cam: its angle is solved from that contact exactly.
     Parameters: cam radius rc, eccentricity e, cam shaft position S0, the arm's underside h0 below the pivot. */
  const plateShears = (o = {}) => m => {
    const P0 = m.params, rc = P0.rc ?? o.rc ?? 9, e = P0.e ?? o.e ?? 4.5, La = P0.La ?? 60, S0 = [-46 - (La - 60) * 46 / 60, -8], h0 = o.h0 ?? 3, Lj = 36; // the cam stays under the same point of the arm
    const Cc = t => [S0[0] + e * Math.cos(t), S0[1] + e * Math.sin(t)];
    // the underside is the line p . n = -h0 with n = (-sin b, cos b); the cam lies below it, touching: Cc . n = -h0 - rc. Solve for b,
    // choose the root near zero (arm nearly level)
    const b0 = t => { const [x, y] = Cc(t), A = y, B = -x, R0 = Math.hypot(A, B), g = Math.atan2(B, A), c = Math.acos((-h0 - rc) / R0); const r1 = g + c, r2 = g - c; const w = v => Math.atan2(Math.sin(v), Math.cos(v)); return Math.abs(w(r1)) < Math.abs(w(r2)) ? w(r1) : w(r2); };
    const tip = b => Lj * Math.sin(b) + 2 * Math.cos(b) + 4.6; // the opening between the jaws' tips
    // the cam-shaft is set at the height that just brings the jaws together at the top of the cam's throw (about 8 below the pivot at Brown's)
    const least = y => { S0[1] = y; let g = 1e9; for (let i = 0; i < 60; i++) g = Math.min(g, tip(b0(PI / 2 + (i - 30) / 60))); return g; };
    { let lo = -40, hi = 6; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (least(mid) > 0) lo = mid; else hi = mid; } least((lo + hi) / 2); }
    const yG = Math.min(-26, S0[1] - e - rc - 2); // the floor under the cam, lower than the bench if the cam needs it
    m.baseSpeed = 1.0;
    const cam = m.kin(S0[0], S0[1], 0, 1); cam.label = 'cam';
    m.draw(cam, R => { R.circle(e, 0, rc, 'iron', 1.2); R.circle(e, 0, rc - 1.4, null, 0.5); R.circle(0, 0, 2.6, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(2.6, 20), 0.8); R.circle(0, 0, 2.6, null, 1); });
    m.script(cam, t => ({ x: S0[0], y: S0[1], a: t }));
    m.addPin(cam, m.ground, S0[0], S0[1]);
    const lower = [[-7, -15], [42, -15], [42, -9], [38, -4.6], [7, -2.6], [5, 2.4], [0, 5], [-4.6, 2.4], [-6, -6]];
    m.drawUnder(R => { R.rect(-12, -26, 66, 11, 'iron', 1.2); R.hatchRect(-12, -26, 66, 11, 1.8); R.rect(-12, -26, 66, 11, null, 1.2); if (yG < -26) { R.line(-12, yG, -12, -26, 1.2); R.hatchRect(-12, yG, 66, -26 - yG, 1.5); } R.ground(Math.min(-70, S0[0] - rc - e - 4), yG, yG < -26 ? -12 : 56, yG);
      R.poly(lower, 'steel', 1.2); R.rect(S0[0] - 2, yG, 4, S0[1] - yG, 'iron', 1); });
    const upper = m.kin(0, 0, 0, 3); upper.label = 'upper jaw';
    m.draw(upper, R => { R.poly([[-La, -h0], [0, -h0], [5, -1.2], [Lj, 2], [Lj - 2, 6], [22, 8.4], [5, 7], [-8, 4.6], [-La + 4, 1.2], [-La, 0]], 'steel', 1.2); R.circle(0, 0, 3, 'steel', 1); });
    m.script(upper, t => ({ x: 0, y: 0, a: b0(t) }));
    m.addPin(upper, m.ground, 0, 0);
    m.drawOver(R => { R.text(Math.cos(m.phase()) > 0 ? 'cam rising: it lifts the arm and the jaws close' : 'cam falling: the arm\'s weight opens the jaws', -8, 19, { size: 10.5 }); });
    m.touch('the arm\'s underside lies on the cam', mm => { const c = Cc(mm.phase()), b = upper.body.getAngle(), n = [-Math.sin(b), Math.cos(b)]; return (c[0] * n[0] + c[1] * n[1]) + h0 + rc; }, 0.01);
    m.rel('the jaw moves opposite to the long arm\'s end, as Lj : La', mm => wp(upper, -La, 0)[1], mm => wp(upper, Lj, 0)[1], -Lj / La, 0.01, mm => Math.cos(mm.phase()) > 0.05); // while the cam rises: up and down sum to nothing
    m.measure('Jaw opening at the tip', () => Math.max(0, tip(b0(m.phase()))).toFixed(1) + ' mm');
    m.setView(Math.min(-66, -La - 6, S0[0] - e - rc - 4), yG - 4, 50, 24);
    const gap = () => tip(upper.body.getAngle());
    m.touch('the jaws’ tips come together and never pass through each other', mm => Math.max(0, -tip(b0(mm.phase()))), 0.01);
    m.analysis = {
      input: { label: 'Cam', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Opening at the jaw tip', unit: 'mm', fn: gap, driven: mm => { const g = t => tip(b0(t)); return g(mm.phase() + 1e-4) < g(mm.phase() - 1e-4); } /* closing */ }, { label: 'Upper jaw', unit: '°', fn: () => upper.body.getAngle() * 180 / PI, force: false /* no force block: the same jaw as the opening at its tip, which is where the cut is made */ }],
      keys: ['travel', 'ratio', 'accel'],
      extra: [{ label: 'Force at the jaw tip ÷ force at the arm’s end (long arm ÷ jaw)', unit: '', reduce: 'value', fn: () => La / Lj, digits: 2 },
        { label: 'Height of the cam-shaft below the jaws’ pivot', unit: 'mm', reduce: 'value', fn: () => -S0[1], digits: 1 }]
    };
    m.analysis.notes = ['The cam closes the jaws; they open again under the long arm’s weight. Only the closing half of each turn is a working stroke: the force figures are for it alone.'];
  };
  S[130] = plateShears();
  S[130].params = [
    { key: 'e', label: 'Throw of the cam (eccentricity)', min: 1, max: 7, step: 0.25, value: 4.5, unit: 'mm' },
    { key: 'rc', label: 'Cam radius', min: 6, max: 14, step: 0.5, value: 9, unit: 'mm' },
    { key: 'La', label: 'Long arm, pivot to end', min: 48, max: 80, step: 1, value: 60, unit: 'mm' }
  ];
  S[130].feasible = p => p.e > p.rc - 3.5 ? 'The cam must take its shaft inside it: its radius must exceed the throw by the shaft and some metal.' : null;
})();
