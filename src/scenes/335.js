/* No. 335. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): beam half-length, place of the back link, link length, swing of the beam. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const lerp = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  /* ---------------- 335: Watt's parallel motion (beam engine) ----------------
     Brown 335: "a parallel motion commonly used for stationary beam engines". His figure: the beam (pivoted on the right) with links hanging
     from its end A and from a point B nearer the centre O; the parallel bar joins their lower ends D and C; the radius rod runs from C to a
     fixed pin F on the left; the piston rod hangs from D. O–B with F–C is Watt's straight-line linkage (point P on BC); the parallelogram
     A-B-C-D enlarges P's path to D in the ratio OA/OB, so D moves in a line very nearly straight.
     Proportions (Brown's very nearly): OB = 0.6·OA; P divides BC so BP/PC = FC/OB, which with D on line OP fixes FC = OB²/(OA − OB). */
  S[335] = m => {
    const { OA, k, h } = m.params, O = [34, 16], OB = k * OA, FC = OB * OB / (OA - OB); // FC from Watt's condition: P on BC stays in line with O and D
    const C0 = [O[0] - OB, O[1] - h], F = [C0[0] - FC, C0[1]], D0 = [O[0] - OA, O[1] - h];
    const amp = deg(m.params.amp);
    const pose = t => { const b = amp * Math.sin(t), A = [O[0] - OA * Math.cos(b), O[1] - OA * Math.sin(b)], B = [O[0] - OB * Math.cos(b), O[1] - OB * Math.sin(b)];
      const C = cc(B, h, F, FC, 1), D = [A[0] + C[0] - B[0], A[1] + C[1] - B[1]]; return { b, A, B, C, D, P: lerp(B, C, k) }; };
    if (pose(0).C[1] > O[1]) throw new Error('335: wrong circle solution');
    m.baseSpeed = 0.9;
    const beam = m.kin(O[0], O[1], PI, 1); beam.label = 'beam';
    m.draw(beam, R => { R.poly([[-6, -7], [OA + 1, -3], [OA + 1, 3], [-6, 7]], 'iron', 1.2); R.circle(0, 0, 9, 'iron', 1.2); R.circle(0, 0, 2.2, 'paper', 1); R.dash(-12, 0, OA + 6, 0); });
    m.script(beam, t => ({ x: O[0], y: O[1], a: PI + pose(t).b }));
    const lA = kbar(m, h, 2.6, 'steel', [0, h], 3), lB = kbar(m, h, 2.6, 'steel', [0, h], 3), rad = kbar(m, FC, 2.8, 'steel', [0, FC], 2), par = kbar(m, OA - OB, 2.6, 'steel', [0, OA - OB], 4);
    lA.label = 'main link'; lB.label = 'back link'; rad.label = 'radius rod'; par.label = 'parallel bar';
    const rod = m.kin(D0[0], D0[1], 0, 5); rod.label = 'piston rod';
    m.draw(rod, R => { R.rect(-1.1, -66, 2.2, 66, 'steel', 1); R.circle(0, 0, 1.8, 'steel', 1); });
    m.script(lA, t => { const q = pose(t); return between(q.A, q.D); });
    m.script(lB, t => { const q = pose(t); return between(q.B, q.C); });
    m.script(rad, t => { const q = pose(t); return between(F, q.C); });
    m.script(par, t => { const q = pose(t); return between(q.D, q.C); });
    m.script(rod, t => { const q = pose(t); return { x: q.D[0], y: q.D[1], a: 0 }; });
    m.mount(F[0], F[1], 'down'); (m.groundPins = m.groundPins || []).push(F, O);
    m.trail(rod, 0, 0, { max: 600 });
    m.drawUnder(R => { R.dash(D0[0], 34, D0[0], -42); R.rect(D0[0] - 8, -48, 16, 4, 'iron', 1); R.hatchRect(D0[0] - 8, -48, 16, 4, 1.2); R.rect(D0[0] - 3, -44, 6, 3, 'iron', 1);
      R.text('to the piston', D0[0] + 12, -46, { size: 10, align: 'left' }); R.rect(O[0] - 4, O[1] - 24, 8, 15, 'wood', 1); });
    const pathD = [], pathA = []; for (let i = 0; i <= 120; i++) { const q = pose(-PI / 2 + PI * i / 120); pathD.push(q.D); pathA.push(q.A); }
    m.drawOver(R => { const q = pose(m.phase()); R.polyline(pathD, 'accent', 1.2); R.g.save(); R.g.setLineDash([R.lw(2), R.lw(3)]); R.polyline(pathA, 'ink', 0.8); R.g.restore();
      for (const p of [q.A, q.B, q.C, q.D]) R.circle(p[0], p[1], R.lw(3.2), 'paper', 1); R.circle(q.P[0], q.P[1], 0.9, 'accent', 1);
      const lab = [['A', q.A, -4, 4], ['B', q.B, 3, 4], ['C', q.C, 4, -3], ['D', q.D, -4, -4], ['F', F, -1, 4], ['O', O, 0, 12]]; for (const [s2, p, dx, dy] of lab) R.text(s2, p[0] + dx, p[1] + dy, { size: 10.5 }); });
    // how straight: D's sideways wander over the whole stroke (worked out here, then declared)
    let dev = 0; for (let i = 0; i <= 400; i++) dev = Math.max(dev, Math.abs(pose(i / 400 * TAU).D[0] - D0[0]));
    m.touch('piston-rod end D keeps to a straight vertical line (within ' + (dev + 0.02).toFixed(2) + ' over a ' + (2 * OA * Math.sin(amp)).toFixed(0) + ' stroke)', mm2 => wp(rod)[0] - D0[0], dev + 0.02);
    m.touch('A, B, C, D stay a parallelogram (links equal and parallel)', mm2 => { const q = pose(mm2.phase()), a = wp(lA, h), c = wp(lB, h); return dist(a, q.D) + dist(c, q.C) + Math.abs(dist(q.D, q.C) - (OA - OB)); }, 0.01);
    m.touch('P (on BC), the beam centre O and D in one line: the parallelogram enlarges P’s path', mm2 => { const q = pose(mm2.phase()); return ((q.P[0] - O[0]) * (q.D[1] - O[1]) - (q.P[1] - O[1]) * (q.D[0] - O[0])) / dist(q.D, O); }, 0.01);
    m.measure('Sideways wander of D', () => dev.toFixed(2) + ' mm in a stroke of ' + (2 * OA * Math.sin(amp)).toFixed(0) + ' mm');
    m.setView(Math.min(-62, F[0] - 8, D0[0] - 14), Math.min(-50, D0[1] - OA * Math.sin(amp) - 12), 46, Math.max(40, O[1] + OA * Math.sin(amp) + 8));
    m.analysis = { notes: ['In the engine the piston drives the beam: the force block for the piston rod takes the thrust on it and gives the torque on the beam, the steam taken as pushing on both strokes (double-acting, as in Watt’s rotative engines).'],
      input: { label: 'Beam', unit: '°', fn: mm2 => pose(mm2.phase()).b * 180 / PI },
      outputs: [{ label: 'Piston-rod end D', kind: 'path', unit: 'mm', x: mm2 => pose(mm2.phase()).D[0], y: mm2 => pose(mm2.phase()).D[1], origin: D0, originLabel: 'x, y in mm from D at mid-stroke', line: { label: 'Off a straight line' } },
        { label: 'Piston rod', unit: 'mm', fn: mm2 => pose(mm2.phase()).D[1] - D0[1], reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' } }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Radius rod FC (from Watt’s condition)', unit: 'mm', reduce: 'value', fn: () => FC }]
    };
  };
  S[335].params = [
    { key: 'OA', label: 'Beam, centre O to the main link A', min: 40, max: 80, step: 1, value: 60, unit: 'mm' },
    { key: 'k', label: 'Back link B along the beam (OB ÷ OA)', min: 0.4, max: 0.7, step: 0.01, value: 0.6, unit: '' },
    { key: 'h', label: 'Links AD and BC', min: 10, max: 32, step: 0.5, value: 20, unit: 'mm' },
    { key: 'amp', label: 'Swing of the beam each way', min: 5, max: 25, step: 0.5, value: 15, unit: '°' }
  ];
})();
