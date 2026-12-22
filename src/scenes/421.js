/* No. 421: marine trunk engine: the connecting rod is pinned straight to the piston inside a trunk that works through the cylinder head; high-pressure steam on the annulus above, then used expansively below. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the cylinder in section, the trunk rising from the piston through the head (its stuffing-box in the head),
     the pitman pinned to the piston at the trunk's foot and running up through the trunk to the crank, which turns over the
     cylinder (the fly-wheel dotted). Here the crank turns steadily; the piston follows the slider-crank law exactly.
     Steam, as Brown describes: on the down-stroke fresh steam acts on the upper side (the annulus round the trunk, area A - a)
     while the space below exhausts to the condenser; on the up-stroke the steam above is passed to the space below and expands
     into it, the total volume growing from (A - a)s to A s. The valve changes over at the dead centres. */
  // the trunk's outside: room for the pitman at its mouth, with the crank square to it, its own walls, and dc over
  const trunk = p => 2 * (2.6 + p.r * (2 * p.r + 12.5) / Math.sqrt(p.L * p.L - p.r * p.r)) + p.dc;
  S[421] = m => {
    const { r, L, D, dc } = m.params, Yc = 40, R0 = D / 2, d = trunk(m.params), rt = d / 2, wt = 1.4, tp = 5, rodW = 2.4;
    const A = PI * R0 * R0, a = PI * rt * rt;
    const C = t => [r * Math.cos(t), Yc + r * Math.sin(t)];
    const yq = t => { const c = C(t); return c[1] - Math.sqrt(L * L - c[0] * c[0]); };
    const yMin = Yc - r - L, yMax = Yc + r - L, yBot = yMin - tp / 2 - 1.5, yHead = yMax + tp / 2 + 1.5, hH = 3, gl = 4;
    const Lt = (yHead + hH + gl + 1.5) - (yMin + tp / 2);            // trunk length above the piston: its mouth clears the gland at the bottom of the stroke
    const vel = t => (yq(t + 1e-4) - yq(t - 1e-4)) / 2e-4;
    const down = t => vel(t) < 0;
    m.baseSpeed = 0.9;
    const crank = m.kin(0, Yc, 0, 4); crank.label = 'crank';
    m.draw(crank, R2 => { R2.arm(r, 4, 'iron'); R2.circle(r, 0, 1.6, 'steel', 1); });
    m.script(crank, t => ({ x: 0, y: Yc, a: t }));
    m.addPin(crank, m.ground, 0, Yc);
    const piston = m.kin(0, 0, 0, 2); piston.label = 'piston and trunk';
    m.draw(piston, R2 => {
      R2.rect(-R0 + 0.2, -tp / 2, 2 * R0 - 0.4, tp, 'iron', 1.1); R2.hatchRect(-R0 + 0.2, -tp / 2, 2 * R0 - 0.4, tp, 1.4); R2.rect(-R0 + 0.2, -tp / 2, 2 * R0 - 0.4, tp, null, 1.1);
      for (const s of [-1, 1]) { const x = s > 0 ? rt - wt : -rt; R2.rect(x, tp / 2, wt, Lt, 'iron', 1); R2.hatchRect(x, tp / 2, wt, Lt, 1.2); R2.rect(x, tp / 2, wt, Lt, null, 1); }
      R2.poly([[-3.2, -0.6], [3.2, -0.6], [2.4, 2.6], [-2.4, 2.6]], 'iron', 1); });
    m.script(piston, t => ({ x: 0, y: yq(t), a: 0 }));
    const rod = m.kin(0, 0, 0, 3); rod.label = 'pitman (connecting rod)';
    m.draw(rod, R2 => R2.link(L, rodW, 'steel', [0, L], null, []));
    m.script(rod, t => { const c = C(t); return { x: 0, y: yq(t), a: Math.atan2(c[1] - yq(t), c[0]) }; });
    // the cylinder, head, stuffing-box and frame
    m.drawUnder(R2 => { const t = m.phase(), y = yq(t), dn = down(t);
      // steam: above (the annulus) and below the piston
      const Vtop = (A - a) * (yHead - y - tp / 2), Vbot = A * (y - tp / 2 - yBot), V0 = (A - a) * (yHead - yMin - tp / 2);
      const pTop = dn ? 1 : V0 / (Vtop + Vbot);
      for (const sg of [-1, 1]) fillA(R2, [[sg * rt, y + tp / 2], [sg * R0, y + tp / 2], [sg * R0, yHead], [sg * rt, yHead]], 'accent', 0.12 + 0.33 * pTop);
      if (dn) fillA(R2, [[-R0, yBot], [R0, yBot], [R0, y - tp / 2], [-R0, y - tp / 2]], 'faint', 0.35);
      else fillA(R2, [[-R0, yBot], [R0, yBot], [R0, y - tp / 2], [-R0, y - tp / 2]], 'accent', 0.12 + 0.33 * pTop);
      const wl = 3; for (const s of [-1, 1]) { const x = s > 0 ? R0 : -R0 - wl; R2.rect(x, yBot - wl, wl, yHead + hH - yBot + wl, 'iron', 1.1); R2.hatchRect(x, yBot - wl, wl, yHead + hH - yBot + wl, 1.5); R2.rect(x, yBot - wl, wl, yHead + hH - yBot + wl, null, 1.1); }
      R2.rect(-R0 - wl, yBot - wl, 2 * R0 + 2 * wl, wl, 'iron', 1.1); R2.hatchRect(-R0 - wl, yBot - wl, 2 * R0 + 2 * wl, wl, 1.5);
      R2.rect(-R0 - wl - 4, yBot - wl - 3, 2 * R0 + 2 * wl + 8, 3, 'iron', 1.1); R2.ground(-R0 - wl - 8, yBot - wl - 3, R0 + wl + 8, yBot - wl - 3);
      // the head: a cover with the stuffing-box round the trunk
      for (const s of [-1, 1]) { const x0 = s > 0 ? rt : -R0 - wl - 2, w = R0 + wl + 2 - rt; R2.rect(x0, yHead, w, hH, 'iron', 1.1); R2.hatchRect(x0, yHead, w, hH, 1.5); R2.rect(x0, yHead, w, hH, null, 1.1);
        const xg = s > 0 ? rt : -rt - 3; R2.rect(xg, yHead + hH, 3, gl, 'brass', 1); R2.rect(s > 0 ? rt : -rt - 4.5, yHead + hH + gl, 4.5, 1.4, 'iron', 1); }
      // the passages (left: to the top; right: to the bottom) with the valve's state
      const pw = 2.2, xL = -R0 - wl - pw - 1, xR = R0 + wl + 1;
      R2.poly([[xL, yHead - 1], [-R0, yHead - 1], [-R0, yHead - 1 - pw], [xL + pw, yHead - 1 - pw], [xL + pw, yBot - wl - 2], [xL, yBot - wl - 2]], dn ? 'paper' : 'paper', 0.8);
      R2.poly([[xR + pw, yBot + 1], [R0, yBot + 1], [R0, yBot + 1 + pw], [xR, yBot + 1 + pw], [xR, yBot - wl - 2], [xR + pw, yBot - wl - 2]], 'paper', 0.8);
      fillA(R2, [[xL, yHead - 1], [-R0, yHead - 1], [-R0, yHead - 1 - pw], [xL + pw, yHead - 1 - pw], [xL + pw, yBot - wl - 2], [xL, yBot - wl - 2]], 'accent', 0.12 + 0.33 * pTop);
      fillA(R2, [[xR + pw, yBot + 1], [R0, yBot + 1], [R0, yBot + 1 + pw], [xR, yBot + 1 + pw], [xR, yBot - wl - 2], [xR + pw, yBot - wl - 2]], dn ? 'faint' : 'accent', dn ? 0.5 : 0.12 + 0.33 * pTop);
      // the fly-wheel, dotted, and the frame lines, as Brown draws them
      const g = R2.g; g.save(); g.setLineDash([R2.lw(2), R2.lw(3)]); g.beginPath(); g.arc(0, Yc, r + 9, 0, TAU); g.strokeStyle = R2.col('ink'); g.lineWidth = R2.lw(1); g.stroke();
      g.beginPath(); g.moveTo(-(r + 8), Yc - 3); g.lineTo(-R0 + 2, yHead + hH); g.moveTo(r + 8, Yc - 3); g.lineTo(R0 - 2, yHead + hH); g.stroke(); g.restore();
      R2.centre(0, Yc, r + 12);
    });
    m.drawOver(R2 => { const t = m.phase(), dn = down(t);
      R2.arrowArc(0, Yc, r + 4, 0.15 * PI, 0.45 * PI);
      const [s1, s2] = dn ? ['down-stroke: fresh steam above, round the trunk;', 'the space below open to the condenser'] : ['up-stroke: the steam above', 'passes below and expands']; R2.text(s1, 0, yBot - 11, { size: 9 }); R2.text(s2, 0, yBot - 11 - 11 * R2.px, { size: 9 }); });
    // ---- what must hold
    m.touch('the pitman keeps its length (piston pin to crank-pin)', mm => { const t = mm.phase(), c = C(t), p = piston.body.getPosition(); return Math.hypot(c[0] - p.x, c[1] - p.y) - L; }, 1e-9);
    m.touch('the piston stays in the cylinder', mm => { const y = yq(mm.phase()); return Math.max(0, yBot - (y - tp / 2), y + tp / 2 - yHead); }, 1e-9);
    m.touch('the trunk’s mouth stays above the stuffing-box (it never draws into the cylinder)', mm => Math.max(0, yHead + hH + gl - (yq(mm.phase()) + tp / 2 + Lt)), 1e-9);
    const clear = t => { const c = C(t), y = yq(t), h = tp / 2 + Lt; return Math.abs(c[0]) * h / (c[1] - y) + rodW / 2 - (rt - wt); };
    m.touch('the pitman swings clear of the trunk’s inside (at the mouth, where it swings farthest)', mm => Math.max(0, clear(mm.phase())), 1e-9);
    m.touch('the crank-pin never comes down into the trunk', mm => { const t = mm.phase(), c = C(t); return Math.max(0, yq(t) + tp / 2 + Lt + 1.6 - c[1]); }, 1e-9);
    m.rel('on the up-stroke the space below grows A per unit of rise while the annulus above shrinks (A − a): expansion', () => yq(m.phase()), () => A * (yq(m.phase()) - yBot) - (A - a) * (yHead - yq(m.phase())), A + A - a, 1e-6, mm => !down(mm.phase()));
    m.measure('Trunk', () => d.toFixed(1) + ' mm across, to let the pitman swing');
    m.measure('Expansion below (A ÷ (A − a))', () => (A / (A - a)).toFixed(2));
    m.setView(-R0 - 14, yBot - 18, R0 + 14, Yc + r + 12);
    const wUp = Math.log(A / (A - a));   // work of the up-stroke ÷ that of the down-stroke (same steam, no back pressure)
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Piston (height)', unit: 'mm', fn: mm => yq(mm.phase()), reverse: true, effort: { value: 1000, label: 'Thrust on the piston' } }],
      keys: ['travel', 'accel'],
      extra: [{ label: 'Area of the annulus ÷ the piston’s area', unit: '', reduce: 'value', fn: () => (A - a) / A }, { label: 'Up-stroke work ÷ down-stroke work (ideal, isothermal)', unit: '', reduce: 'value', fn: () => wUp }],
      notes: ['The piston drives the crank through the pitman, on both strokes (the steam acting above on the down-stroke and below on the up-stroke): the force block takes a thrust on the piston, the same each way, and gives the torque on the crank. In this engine the up-stroke’s thrust is the less, as the next note says.', 'The trunk takes (d/D)² of the piston’s upper face. The steam that did the down-stroke on the annulus expands A/(A − a) = ' + (A / (A - a)).toFixed(2) + ' times on the up-stroke. With these proportions the up-stroke gets about ' + Math.round(100 * wUp) + '% of the down-stroke’s work; a wider trunk evens them out.',
        'The pitman is short for the stroke (no piston-rod or cross-head), which is why the trunk engine suited low engine-rooms: the trunk must be wide enough for the rod to swing in it.']
    };
  };
  S[421].params = [
    { key: 'r', label: 'Crank radius', min: 6, max: 10.5, step: 0.5, value: 9, unit: 'mm' },
    { key: 'L', label: 'Pitman length', min: 35, max: 56, step: 1, value: 42, unit: 'mm' },
    { key: 'D', label: 'Cylinder bore', min: 26, max: 40, step: 1, value: 30, unit: 'mm' },
    { key: 'dc', label: 'Trunk wider than the pitman needs, by', min: 0, max: 5, step: 0.25, value: 1.5, unit: 'mm' }
  ];
  S[421].feasible = p => trunk(p) > p.D - 5 ? 'The trunk, wide enough for the pitman to swing in, leaves too little of the cylinder round it for the steam.' : Math.sqrt(p.L * p.L - p.r * p.r) < 2 * p.r + 14.2 ? 'The pitman is too short: the crank-pin would come down into the trunk.' : null;
  S[421].note = 'Brown shows no valve gear; the valve’s state at each stroke (fresh steam above on the down-stroke, the steam above passed below on the up-stroke) is shown by the shading of the spaces and passages.';
})();
