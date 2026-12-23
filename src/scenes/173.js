/* No. 173: silk-guide traverse: a screw on a turning disk is turned a little at each turn by a tappet-wheel striking a fixed tappet, so the nut and its wrist move along it and the guide-bar's stroke changes. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod } = K;
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* Brown's view: the disk face on; on it a screw in a frame across its middle with the tappet-wheel (seen edge on) at its upper end; the
     fixed tappet on a bracket at the upper right; the nut on the screw carries a wrist that works in the slot of the T-shaped end of the
     guide-bar, which runs off to the right. The disk turns anticlockwise. Each turn the tappet-wheel is carried past the tappet, which catches a
     tooth and turns the screw a fifth of a turn: the nut moves one fifth of the pitch, the wrist's radius changes, and so does the guide-bar's
     stroke (twice the radius). The tappet stands out from the disk's face at the height (ρ·cos(π/n) from the screw's axis) at which it turns the
     wheel exactly one tooth while the wheel goes by: worked out in the wheel's own plane, so the screw's turning is exact. The screw runs
     through the middle of the disk, so as the nut passes the centre the stroke falls to nothing and grows again. Brown's text stops before
     saying what happens at the end of the screw; here the tappet is then changed to the other side of the wheel, and the nut comes back.
     Parameters: n tappet-wheel teeth, p screw pitch, r0 the wrist's starting radius, Rw radius of the wheel. */
  const tappetScrew = (o = {}) => m => {
    const Rd = o.Rd ?? 44, Rw = o.Rw ?? 38, n = o.n ?? 5, rho = o.rho ?? 7, p = o.p ?? 5, r0 = o.r0 ?? 16, thF = o.thF ?? 30 * PI / 180, th0 = o.th0 ?? 0.2, rs = 2.2;
    const h = rho * Math.cos(PI / n), d0 = Math.asin(rho * Math.sin(PI / n) / Rw), N = Math.round(2 * r0 * n / p);
    m.baseSpeed = o.speed ?? 1.6;
    // pass count P (continuous): the wheel goes by the tappet once a turn, turning one tooth while |δ| < d0
    const passes = th => { const w = th0 + th - thF + PI, k = Math.floor(w / TAU), dl = w - k * TAU - PI; // dl: the wheel's angle past the tappet
      if (dl < -d0) return k; if (dl > d0) return k + 1; const u = -Rw * Math.sin(dl); return k + (Math.atan2(h, u) - (PI / 2 - PI / n)) / (TAU / n); };
    const steps = th => { const P = mod(passes(th), 2 * N); return P <= N ? P : 2 * N - P; }; // forward N teeth, then back
    const Psi = th => steps(th) * TAU / n;            // the screw's turn about its axis (outwards)
    const rN = th => r0 - p * steps(th) / n;          // the wrist's distance along the screw (right-handed: the nut comes in)
    const sA = th => th0 + th;                        // the screw's direction on the disk
    const wrist = th => rot([rN(th), 0], sA(th));
    const backward = th => mod(passes(th), 2 * N) > N;

    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    m.draw(disk, R => { R.circle(0, 0, Rd, 'paper', 1.3); R.rect(-Rw + 1, -5.5, 2 * Rw - 2, 11, 'paper', 1.1); R.rect(-Rw + 3, -3.4, 2 * Rw - 6, 6.8, 'iron', 0.8); R.rect(-Rw - 3, -1.4, 4, 2.8, 'steel', 1); });
    m.script(disk, th => ({ x: 0, y: 0, a: sA(th) }));
    m.addPin(disk, m.ground, 0, 0);
    const bar = m.kin(0, 0, 0, 4); bar.label = 'guide-bar';
    m.draw(bar, R => { const g = R.g; g.beginPath(); g.moveTo(-4, Rd - 6); g.arc(0, Rd - 6, 4, PI, 0, true); g.lineTo(4, 2.2); g.lineTo(Rd + 34, 2.2); g.lineTo(Rd + 34, -2.2); g.lineTo(4, -2.2); g.lineTo(4, -Rd + 6); g.arc(0, -Rd + 6, 4, 0, PI, true); g.closePath(); R.fillStroke('steel', 1.2);
      g.beginPath(); g.moveTo(-1.7, Rd - 6); g.arc(0, Rd - 6, 1.7, PI, 0, true); g.lineTo(1.7, -Rd + 6); g.arc(0, -Rd + 6, 1.7, 0, PI, true); g.closePath(); R.fillStroke('paper', 1); });
    m.script(bar, th => ({ x: wrist(th)[0], y: 0, a: 0 }));
    m.drawUnder(R => { R.guide(Rd + 6, 3.4, Rd + 60, 3.4, -1); R.guide(Rd + 6, -3.4, Rd + 60, -3.4, 1);
      const F = rot([Rw, 0], thF); R.rect(F[0] + 4, F[1] - 2, 26, 4, 'iron', 1.1); R.hatchRect(F[0] + 30, F[1] - 6, 3, 12, 1); });
    m.drawOver(R => { const th = m.phase(), a = sA(th), ps = Psi(th), r = rN(th), g = R.g;
      g.save(); g.rotate(a);
      // the screw: threads seen on the near side moving with its turning
      g.save(); g.beginPath(); g.rect(-Rw + 3, -rs, 2 * Rw - 6, 2 * rs); g.clip(); R.rect(-Rw + 3, -rs, 2 * Rw - 6, 2 * rs, 'steel', 0.9);
      for (let k = Math.floor((-Rw) / p) - 2; k <= Math.ceil(Rw / p) + 2; k++) { const pts = []; for (let i = 0; i <= 10; i++) { const b = i / 10 * PI, x = p * (b - ps) / TAU + k * p; pts.push([x, rs * Math.cos(b)]); } R.polyline(pts, 'ink', 0.6); }
      g.restore();
      // the nut and its wrist
      R.rect(r - 3.5, -4.2, 7, 8.4, 'brass', 1.1); R.circle(r, 0, 2.2, 'steel', 1); R.circle(r, 0, 0.8, 'paper', 0.8);
      // the tappet-wheel, edge on: n teeth round the screw's axis; those standing out towards us drawn darker
      R.rect(Rw - 1.4, -1.6, 2.8, 3.2, 'iron', 1);
      for (let i = 0; i < n; i++) { const al = ps + PI / 2 - PI / n + i * TAU / n, front = Math.sin(al) > 0, u = rho * Math.cos(al); if (!front) R.rect(Rw - 1, Math.min(0, u), 2, Math.abs(u) + 0.01, 'paper', 0.7); }
      for (let i = 0; i < n; i++) { const al = ps + PI / 2 - PI / n + i * TAU / n, front = Math.sin(al) > 0, u = rho * Math.cos(al); if (front) R.rect(Rw - 1, Math.min(0, u), 2, Math.abs(u) + 0.01, 'iron', 1); }
      g.restore();
      const F = rot([Rw, 0], thF); R.circle(F[0] + 2, F[1], 1.8, 'iron', 1.1);
      R.circle(0, 0, 2.6, 'steel', 1);
      R.text(backward(th) ? 'tappet changed over: the nut goes back out' : 'each turn the tappet moves the screw one tooth', 10, -Rd - 7, { size: 10 }); });
    // checks
    m.touch('the wrist stays in the guide-bar’s slot', mm => { const th = mm.phase(); return bar.body.getPosition().x - wrist(th)[0]; }, 1e-6);
    m.touch('the tappet stands where it turns the wheel exactly one tooth per pass', () => { const u0 = rho * Math.sin(PI / n); return (Math.atan2(h, -u0) - Math.atan2(h, u0)) - TAU / n; }, 1e-9);
    m.rel('the nut moves p/(2π) along the screw per radian the screw turns', mm => Psi(mm.phase()), mm => rN(mm.phase()), -p / TAU, 0.01, mm => !backward(mm.phase()) && !backward(mm.phase() - 0.05));
    m.touch('the guide-bar follows the wrist: x = r·cos θ (stroke twice the radius)', mm => bar.body.getPosition().x - rN(mm.phase()) * Math.cos(sA(mm.phase())), 1e-6);
    m.measure('Guide-bar stroke', () => (2 * Math.abs(rN(m.phase()))).toFixed(1) + ' mm (changes by ' + (2 * p / n).toFixed(1) + ' mm each turn)');
    m.analysis = { input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Guide-bar', unit: 'mm', fn: mm => wrist(mm.phase())[0] }, { force: false /* no force block: the nut's feed along the screw: a change of setting, not a load */, label: 'Wrist radius', unit: 'mm', fn: mm => rN(mm.phase()) }], keys: ['travel'], cycle: 2 * N * TAU, samples: 2 * N * 120 /* the cycle is many turns: 3° a sample */,
      notes: ['The whole cycle: the nut goes in to the far end of the screw and comes back.'] };
    m.setView(-Rd - 4, -Rd - 12, Rd + 62, Rd + 6);
  };
  S[173] = m => tappetScrew(m.params)(m);
  S[173].params = [
    { key: 'n', label: 'Teeth on the tappet-wheel', min: 3, max: 8, step: 1, value: 5, unit: '' },
    { key: 'p', label: 'Pitch of the screw', min: 2, max: 8, step: 0.5, value: 5, unit: 'mm' },
    { key: 'r0', label: 'Wrist’s starting radius', min: 6, max: 20, step: 1, value: 16, unit: 'mm' }
  ];
})();
