/* No. 124. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pulley radius, stroke of the bow. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  // a ring of hatching: a shaft or spindle cut through, as Brown draws it
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };
  /* ---------------- 124: fiddle drill ----------------
     Brown's view: looking down the drill spindle. The pulley on the spindle is seen face-on (the spindle cut through, hatched at its centre),
     and the bow's string takes one turn round the pulley's groove. Stroking the bow along its string turns the pulley one way, then back. */
  S[124] = m => {
    const { rp, amp } = m.params, C = [12, -8], rs = rp + 0.5, al = deg(40), u = [Math.cos(al), Math.sin(al)], n = [-Math.sin(al), Math.cos(al)];
    const T = [C[0] + rs * n[0], C[1] + rs * n[1]], half = 36, sag = 15;
    const s = t => amp * Math.sin(t); // the bow's travel along its string
    const th = t => -s(t) / rs; // the string runs over the pulley's upper-left side: drawn up and to the right, it turns the pulley clockwise
    m.baseSpeed = 1.5;
    const pul = m.kin(C[0], C[1], 0, 1); pul.label = 'pulley';
    m.draw(pul, R => { R.circle(0, 0, rp + 2.2, 'wood', 1.2); R.circle(0, 0, rp, 'wood', 1); R.circle(0, 0, rp - 1.6, null, 0.6);
      R.line(3.2, 0, rp - 1.6, 0, 1.6); R.rect(-0.5, -rp + 0.6, 1, 2.2, 'ink', 0.3); });
    m.script(pul, t => ({ x: C[0], y: C[1], a: th(t) }));
    const bow = m.kin(T[0], T[1], al, 3); bow.label = 'bow';
    m.draw(bow, R => { const g = R.g; // the stave, bent away from the string, with the string's ends lashed round its tips
      g.beginPath(); g.moveTo(-half - 2, 0); g.quadraticCurveTo(0, 2 * sag + 2, half + 2, 0); g.quadraticCurveTo(0, 2 * sag - 1.6, -half - 2, 0); R.fillStroke('wood', 1.2);
      for (const sg of [-1, 1]) { R.circle(sg * half, 0.4, 1.5, 'band', 1); R.rect(sg * (half + 2) - 1.4, -0.9, 2.8, 2.6, 'wood', 1); } });
    m.script(bow, t => ({ x: T[0] + s(t) * u[0], y: T[1] + s(t) * u[1], a: al }));
    m.drawOver(R => { const t = m.phase(), sv = s(t), a0 = Math.atan2(n[1], n[0]);
      const E1 = [T[0] + (sv - half) * u[0], T[1] + (sv - half) * u[1]], E2 = [T[0] + (sv + half) * u[0], T[1] + (sv + half) * u[1]];
      // string: from the near tip to the pulley, once round the groove (clockwise as it runs), and on to the far tip
      const pts = [E1, T].concat(arcPts(C[0], C[1], rs, a0, a0 - TAU, 48), [E2]);
      band(R, pts, sv, 0.9);
      shaftSection(R, C[0], C[1], 2.4);
      R.text('looking down the spindle', 0, -36, { size: 10.5 });
      R.text(Math.cos(t) > 0.05 ? 'bow drawn up to the right: spindle turns clockwise' : Math.cos(t) < -0.05 ? 'bow drawn back: spindle turns anticlockwise' : '', 0, -43, { size: 10.5 });
    });
    // the string does not slip in the groove: groove surface speed = string speed
    m.rel('pulley turns -1/r radians per unit of bow travel (no slip)', mm => s(mm.phase()), pul, -1 / rs, 0.02, mm => Math.cos(mm.phase()) > 0.05); // one stroke: to and fro sum to nothing
    m.touch('string runs on a tangent to the groove', mm => { const b = wp(bow); return ((b[0] - C[0]) * n[0] + (b[1] - C[1]) * n[1]) - rs; }, 0.01);
    const dv = Math.max(0, amp - 14);
    m.setView(-44 - dv, -48 - dv, Math.max(50 + dv, T[0] + (amp + half + 4) * u[0] + 3), Math.max(30, T[1] + (amp + half + 4) * u[1] + 4)); // the bow's far tip stays in the picture
    m.analysis = {
      input: { label: 'Bow', unit: 'mm', fn: mm => s(mm.phase()) },
      outputs: [{ label: 'Drill spindle', unit: '°', fn: () => pul.body.getAngle() * 180 / PI }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Spindle turns per stroke of the bow', unit: '', reduce: 'value', fn: () => 2 * amp / (TAU * rs), digits: 2 }]
    };
  };
  S[124].params = [
    { key: 'rp', label: 'Pulley radius', min: 3, max: 14, step: 0.5, value: 7, unit: 'mm' },
    { key: 'amp', label: 'Half the stroke of the bow', min: 4, max: 24, step: 0.5, value: 14, unit: 'mm' }
  ];
})();
