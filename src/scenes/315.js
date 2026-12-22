/* No. 315. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  /* ---------------- 315: conical pendulum ----------------
     Brown: the rod hangs from a bracket by a short round wire; its lower end is carried round in a circle by an arm fixed on the top of an
     upright spindle (which has a disc and, below, the bevel wheel that drives it). The rod sweeps a cone. Side view, as Brown's. */
  S[315] = m => {
    const { L, rho } = m.params, Sp = [0, 46], yE = Sp[1] - Math.sqrt(L * L - rho * rho), fb = 0.7, w = 1.2, half = Math.asin(rho / L);   // half: the angle the rod keeps with the upright
    const phi = t => w * t;
    const end3 = t => [rho * Math.cos(phi(t)), yE, rho * Math.sin(phi(t))]; // x, y, z (z toward the viewer)
    m.baseSpeed = 1;
    m.drawUnder(R => { R.g.save(); R.g.setLineDash([R.lw(3), R.lw(4)]); R.line(Sp[0], Sp[1], -rho, yE, 0.7, 'faint'); R.line(Sp[0], Sp[1], rho, yE, 0.7, 'faint'); R.line(-rho, yE, rho, yE, 0.7, 'faint'); R.g.restore();
      R.rect(-9, 48, 18, 3, 'iron', 1); R.hatchRect(-12, 51, 24, 2, 1.2); R.rect(-2, 46, 4, 2, 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), f = phi(t), E = end3(t), front = E[2] >= 0, gg = R.g;
      const rod = () => { const Bx = fb * E[0], By = Sp[1] + fb * (yE - Sp[1]), ang = Math.atan2(yE - Sp[1], E[0]);
        R.line(Sp[0], Sp[1], Sp[0] + 0.06 * E[0], Sp[1] - 4, 0.8); // the round wire it hangs by
        R.line(0.06 * E[0], Sp[1] - 4, E[0], E[1] - 2.5, 1.8); // the rod, passing through the arm's eye
        gg.save(); gg.translate(Bx, By); gg.rotate(ang); R.rect(-6, -3.2, 12, 6.4, 'iron', 1.1); R.line(-6, 0, 6, 0, 0.5); gg.restore(); };
      const armD = () => { const r1 = rho + 5; R.rect(Math.min(0, r1 * Math.cos(f)) - 0.1, yE - 0.8, Math.abs(r1 * Math.cos(f)) + 0.2, 1.6, 'steel', 1); R.circle(E[0], yE, 1.2, 'paper', 1); };
      if (!front) { rod(); armD(); }
      // spindle, its head, the disc and the bevel wheel
      R.rect(-1.2, -50, 2.4, yE + 50, 'steel', 1); R.rect(-2.6, yE - 2.5, 5.2, 5, 'steel', 1);
      R.rect(-14, yE - 11, 28, 2.4, 'iron', 1.1);
      for (let k = 0; k < 4; k++) { const a = f + k * PI / 2; if (Math.sin(a) > 0) { const x = 12 * Math.cos(a); R.line(x, yE - 11, x, yE - 8.6, 1.4); } } // studs on the disc's rim
      K.drumSide(R, 0, yE - 18, 4, 14, -f, { vertical: true, taper: 0.55, r: 7, fill: 'brass', teeth: true, pitch: 1.8, shaft: false });
      R.rect(-4, -52, 8, 2.6, 'iron', 1); R.hatchRect(-6, -54, 12, 2, 1.2);
      if (front) { armD(); rod(); }
      R.circle(Sp[0], Sp[1], R.lw(3), 'paper', 1);
    });
    const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    m.rel('spindle turns steadily', mm2 => mm2.phase(), mm2 => phi(mm2.phase()), w, 0.01);
    m.touch('the rod end stays in the arm’s eye, at radius ρ on the arm', mm2 => { const t = mm2.phase(), E = end3(t), f = phi(t), u = [Math.cos(f), 0, Math.sin(f)], r = [E[0], E[1] - yE, E[2]], d = dot3(r, u);
      return Math.hypot(r[0] - d * u[0], r[1] - d * u[1], r[2] - d * u[2]) + Math.abs(d - rho); }, 0.01);
    m.touch('the rod keeps its length (sweeps a cone about the hanging point)', mm2 => { const E = end3(mm2.phase()); return Math.hypot(E[0] - Sp[0], E[1] - Sp[1], E[2]) - L; }, 0.01);
    // left to itself the rod would go round its cone once in 2 pi sqrt(h / g), h being how far the bob hangs below the bracket
    const hb = fb * L * Math.cos(half), T = TAU * Math.sqrt(hb / 9810);
    m.measure('Rod from the upright', () => (half * 180 / PI).toFixed(1) + '° all the way round');
    m.measure('Swinging freely it would go round in', () => T.toFixed(3) + ' s (bob ' + hb.toFixed(1) + ' mm below the bracket)');
    m.analysis = { input: { label: 'Spindle', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI }, cycle: TAU / w, force: false /* nothing is lifted or driven: the arm only keeps the pendulum going */,
      outputs: [{ label: 'Rod’s end, across', unit: 'mm', fn: mm => end3(mm.phase())[0] }, { label: 'Rod’s end, towards you', unit: 'mm', fn: mm => end3(mm.phase())[2] }],
      keys: ['travel'],
      notes: ['Seen from the side the rod swings to and fro, but its end goes round a circle at an even speed and never stops, which is why this pendulum suits clocks that must move without a beat.'] };
    m.setView(-40, -56, 40, 54);
  };
  S[315].params = [
    { key: 'rho', label: 'Radius of the circle at the arm', min: 6, max: 20, step: 0.5, value: 14, unit: 'mm' },
    { key: 'L', label: 'Length from the bracket to the arm', min: 60, max: 74, step: 1, value: 72, unit: 'mm' }
  ];
})();
