/* No. 392: gig-saw: the blade's lower end is worked up and down by a crank below the table; its upper end hangs from a spring overhead that keeps it strained, so no gate (frame) is needed. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the crank wheel under the bench, the pitman up to a cross-head in a guide below the table, the blade up
     through the table into a guide above it, and a flat spring overhead, fast at its right end, whose free end holds the
     blade's top. The crank pulls the blade down (the cutting stroke) and pushes it up; the spring, always bent down by the
     blade, keeps the blade in tension the whole stroke. The spring's tip is taken to follow the beam curve of a cantilever
     loaded at its end. */
  S[392] = m => {
    const { r, l, Ls, pre } = m.params, yC = -46, yTab = 0, Lb = 40;                // crank centre, table top, blade length (cross-head to spring)
    const yLow = th => yC + r * Math.sin(th) + Math.sqrt(l * l - r * r * Math.cos(th) ** 2);   // the blade's lower end (on the line x = 0)
    const yMax = yC + r + l, yMin = yC - r + l, yFree = yMax + Lb + pre;              // the spring's free tip lies above the highest the blade reaches
    m.baseSpeed = 1.3;
    const wheel = m.kin(0, yC, 0, 1); wheel.label = 'crank wheel';
    m.draw(wheel, R => { R.pulley(Math.max(r + 5, 13), 'iron', 4); R.arm(r, 3.2, 'steel'); R.circle(r, 0, 1.4, 'steel', 1); });
    m.script(wheel, t => ({ x: 0, y: yC, a: t }));
    m.addPin(wheel, m.ground, 0, yC);
    const pin = t => [r * Math.cos(t), yC + r * Math.sin(t)];
    const rod = m.kin(0, 0, 0, 2); rod.label = 'pitman';
    m.draw(rod, R => R.link(l, 2.6, 'wood', [0, l], null, []));
    m.script(rod, t => { const p = pin(t), y = yLow(t); return { x: p[0], y: p[1], a: Math.atan2(y - p[1], -p[0]) }; });
    const saw = m.kin(0, yLow(0), 0, 3); saw.label = 'saw blade';
    m.draw(saw, R => {
      R.rect(-3, -2.5, 6, 5, 'iron', 1.1);                                              // the lower cross-head
      R.rect(-0.7, 2.5, 1.4, Lb - 5, 'steel', 0.9);
      const g = R.g; g.beginPath(); for (let y = 4; y < Lb - 3; y += 1.6) { g.moveTo(-0.7, y); g.lineTo(-1.6, y + 0.8); g.lineTo(-0.7, y + 1.6); } g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(0.8); g.stroke();
      R.rect(-2.2, Lb - 2.5, 4.4, 5, 'iron', 1.1);                                       // the upper cross-head
    });
    m.script(saw, t => ({ x: 0, y: yLow(t), a: 0 }));
    // the spring: a flat spring fast at xS, its free end over the blade
    const xS = Ls, spring = t => { const d = yFree - (yLow(t) + Lb), pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([xS - Ls * u, yFree - d * (3 * u * u - u * u * u) / 2]); } return pts; };
    m.drawUnder(R => {
      R.rect(-34, yTab - 3, 68, 3, 'wood', 1.1); R.hatchRect(-34, yTab - 3, 68, 3, 1.4); R.rect(-1.2, yTab - 3, 2.4, 3, 'paper', 0.6);   // the table with the blade's hole
      for (const s of [-1, 1]) { R.rect(s * 3 - (s > 0 ? 0 : 1.6), yMin - 4, 1.6, yTab - 3 - yMin + 4, 'iron', 1); R.rect(s * 2.2 - (s > 0 ? 0 : 1.6), yMin + Lb - 4, 1.6, yMax + Lb - yMin + 6, 'iron', 1); }   // the guides
      R.rect(xS - 1, yFree - 6, 8, 10, 'wood', 1.1); R.rect(xS - 1, yFree - 18, 4, 12, 'wood', 1.1);                   // the spring's post
      R.ground(-34, yC - 20, 34, yC - 20); R.poly([[-3, yC], [3, yC], [6, yC - 20], [-6, yC - 20]], 'wood', 1.1);
    });
    m.drawOver(R => { const t = m.phase(), sp = spring(t);
      R.g.save(); R.g.setLineDash([R.lw(3), R.lw(3)]); R.line(xS, yFree, 0, yFree, 0.7, 'faint'); R.g.restore();
      R.polyline(sp, 'ink', 3.2); R.polyline(sp, 'steel', 1.6);
      R.line(0, sp[30][1], 0, yLow(t) + Lb + 2.5, 1.2);
      R.text('spring', xS * 0.55, yFree + 4, { size: 10 }); R.text('crank', 18, yC - 4, { size: 10, align: 'left' });
      R.arrowArc(0, yC, Math.max(r + 5, 13) + 3, 0.2, 1.1);
    });
    // ---- what must hold
    const lowP = mm => yLow(mm.phase());
    m.touch('the pitman keeps its length (crank pin to the cross-head)', mm => { const p = pin(mm.phase()); return Math.hypot(p[0], lowP(mm) - p[1]) - l; }, 1e-9);
    m.touch('the blade keeps to its guides (x = 0)', () => saw.body.getPosition().x, 1e-9);
    m.touch('the spring is always bent down by the blade, so the blade is always in tension', mm => Math.max(0, yLow(mm.phase()) + Lb - yFree + pre * 0.5), 1e-9);
    m.touch('the spring’s tip stays on the blade’s top', mm => { const sp = spring(mm.phase()); return sp[30][1] - (yLow(mm.phase()) + Lb); }, 1e-9);
    m.measure('Stroke', () => (2 * r).toFixed(1) + ' mm');
    m.setView(-36, yC - 22, xS + 10, yFree + 14);
    m.analysis = {
      input: { label: 'Crank', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Blade (height)', unit: 'mm', fn: lowP }, { label: 'Spring’s pull (as its bend)', force: false /* the spring is not a load the crank drives: it keeps the blade strained */, unit: 'mm', fn: mm => yFree - yLow(mm.phase()) - Lb }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The blade travels twice the crank radius. The spring pulls hardest at the bottom of the stroke and least at the top; it must be set so it is still bent at the top, or the blade goes slack and buckles on the up stroke.']
    };
  };
  S[392].params = [
    { key: 'r', label: 'Crank radius', min: 3, max: 9, step: 0.5, value: 6, unit: 'mm' },
    { key: 'l', label: 'Pitman length', min: 20, max: 34, step: 0.5, value: 28, unit: 'mm' },
    { key: 'Ls', label: 'Spring, length', min: 26, max: 50, step: 1, value: 42, unit: 'mm' },
    { key: 'pre', label: 'Spring’s bend at the top of the stroke', min: 1, max: 8, step: 0.5, value: 3, unit: 'mm' }
  ];
  S[392].feasible = p => p.l < p.r * 2.5 ? 'The pitman is too short for the crank.' : null;
})();
