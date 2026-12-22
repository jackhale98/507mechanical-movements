/* No. 334: an old single-acting beam engine's parallel motion: the piston rod is a straight rack geared with a toothed segment on the beam, its back running against a roller A. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const memo = new Map();
  /* Brown's figure: the beam's centre is at F (lower right, with its bearing); the toothed segment C, struck from F, gears with
     the rack B formed on the piston rod; the roller A behind the rack keeps it in gear; the arched head D, also struck from F,
     carries a chain to the rod that hangs from it. As the beam rocks, the rack goes up and down in a true straight line, its
     travel the segment's pitch radius times the beam's turn, and the segment and rack roll on their pitch lines.
     The beam is rocked steadily here (in the engine the piston drives it). */
  S[334] = m => {
    const { Rs, Rd, amp } = m.params, mm = 1.1, z = 2 * Math.round(Rs / mm), r = mm * z / 2, A0 = amp * PI / 180, p = PI * mm;
    const xr = -r, xb = xr - 1.25 * mm - 3.2, rA = 4.5, xA = xb - rA, yA = -2;
    m.baseSpeed = 0.8;
    const phi = t => A0 * Math.sin(t);
    // the segment: the gear's outline over the arc it covers (memoised: it depends only on z)
    const a0 = PI - 0.5, a1 = PI + 0.3;
    if (!memo.has(z)) { const full = window.MechKit.gearOutline(z, r, mm), seg = full.filter(q => { const a = K.mod(Math.atan2(q[1], q[0]), TAU); return a > a0 && a < a1; });
      // both ends cut at the root of a tooth, not through one
      const root = Math.min(...seg.map(q => Math.hypot(q[0], q[1]))) + 0.02, isR = q => Math.hypot(q[0], q[1]) < root; while (seg.length && !isR(seg[0])) seg.shift(); while (seg.length && !isR(seg[seg.length - 1])) seg.pop();
      memo.set(z, seg); }
    const seg = memo.get(z);
    const beam = m.kin(0, 0, 0, 2); beam.label = 'beam, with the segment C and the head D';
    m.draw(beam, R => {
      // the beam in one piece from its tail to the middle of the segment, a strut from it to the segment's foot, and the segment's rim over both
      const ab = PI - 0.16, ux = Math.cos(ab), uy = Math.sin(ab), at = (d, w) => [ux * d - uy * w, uy * d + ux * w], ri = r - 6.5;
      const foot = [(ri + 2) * Math.cos(a1 - 0.05), (ri + 2) * Math.sin(a1 - 0.05)], st = at(r * 0.42, 0), sl = Math.hypot(foot[0] - st[0], foot[1] - st[1]), nx = -(foot[1] - st[1]) / sl * 1.7, ny = (foot[0] - st[0]) / sl * 1.7;
      R.poly([[st[0] + nx, st[1] + ny], [foot[0] + nx, foot[1] + ny], [foot[0] - nx, foot[1] - ny], [st[0] - nx, st[1] - ny]], 'wood', 1.1);
      const head = [(ri + 2) * Math.cos(a0 + 0.05), (ri + 2) * Math.sin(a0 + 0.05)], hs = at(r * 0.62, 0), hl = Math.hypot(head[0] - hs[0], head[1] - hs[1]), hx = -(head[1] - hs[1]) / hl * 1.7, hy = (head[0] - hs[0]) / hl * 1.7;
      R.poly([[hs[0] + hx, hs[1] + hy], [head[0] + hx, head[1] + hy], [head[0] - hx, head[1] - hy], [hs[0] - hx, hs[1] - hy]], 'wood', 1.1);
      R.poly([at(ri + 2, 4.6), at(ri + 2, -4.6), [0, 6], [26, 4], [26, -4], [0, -6]], 'wood', 1.2);
      R.poly(seg.concat(K.arcPts(0, 0, ri, a1, a0, 30).slice(1, -1)), 'brass', 1.1);
      R.poly(K.arcPts(0, 0, Rd + 1.6, PI - 0.55, PI + 0.4, 24).concat(K.arcPts(0, 0, Rd - 1.6, PI + 0.4, PI - 0.55, 24)), 'iron', 1.1);
      R.circle(0, 0, 3.4, 'steel', 1.1); R.circle(0, 0, 1.2, 'paper', 1); });
    m.script(beam, t => ({ x: 0, y: 0, a: phi(t) }));
    // the rack (on the piston rod): teeth to the right; a space level with F when the beam is level
    const rack = m.kin(xr, 0, 0, 3); rack.label = 'rack B (piston rod)';
    const H = r * 1.25, rackPts = [[xb - xr, -H], [xb - xr, H]];
    for (let k = Math.ceil(H / p); k >= -Math.ceil(H / p); k--) { const yc = (k + 0.5) * p;   // a tooth centred half a pitch from a space
      rackPts.push([-1.25 * mm, yc + p * 0.39], [-0.0, yc + p * 0.25], [mm, yc + p * 0.155], [mm, yc - p * 0.155], [0, yc - p * 0.25], [-1.25 * mm, yc - p * 0.39]); }
    m.draw(rack, R => { R.poly(rackPts.filter(q => Math.abs(q[1]) <= H + 0.01), 'steel', 1.1); });
    m.script(rack, t => ({ x: xr, y: -r * phi(t), a: 0 }));
    // the roller A
    const roller = m.kin(xA, yA, 0, 2); roller.label = 'roller A';
    m.draw(roller, R => { R.circle(0, 0, rA, 'iron', 1.1); R.circle(0, 0, 1.4, 'paper', 1); });
    m.script(roller, t => ({ x: xA, y: yA, a: -r * phi(t) / rA }));
    m.addPin(roller, m.ground, xA, yA); m.addPin(beam, m.ground, 0, 0);
    m.drawUnder(R => { R.poly([[-3, -10], [3, -10], [5, -3.5], [-5, -3.5]], 'iron', 1.1); R.ground(-6, -10, 6, -10); R.ground(xA - 6, yA - rA - 1, xA + 4, yA - rA - 1);
      R.rect(xA - 0.8, yA - rA - 1, 1.6, rA + 1, 'iron', 0.8); });
    m.drawOver(R => { const f = phi(m.phase()), yD = -Rd * f;
      // the chain from the head D, and its rod
      const top = PI - 0.55 + f, ch = K.arcPts(0, 0, Rd, top, PI, 14); ch.push([-Rd, yD - 6]);
      R.polyline(ch, 'ink', 1.6); R.polyline(ch, 'steel', 0.9);
      R.rect(-Rd - 0.9, yD - 30, 1.8, 24, 'steel', 1);
      R.text('A', xA - rA - 2.6, yA + rA + 1.5, { size: 11 }); R.text('B', xr + 4, -r * f - H - 3, { size: 11 }); R.text('C', (r - 10) * Math.cos(a0 + 0.2 + f), (r - 10) * Math.sin(a0 + 0.2 + f), { size: 11 });
      R.text('D', (Rd + 5) * Math.cos(PI - 0.4 + f), (Rd + 5) * Math.sin(PI - 0.4 + f), { size: 11 }); R.text('F', 6, -6, { size: 11 }); });
    // ---- what must hold
    m.rel('the rack goes down the segment’s pitch radius per radian the beam turns (they roll on their pitch lines)', beam, () => rack.body.getPosition().y, -r, 1e-6, () => Math.cos(m.phase()) > 0.1);
    m.rel('the roller turns with the rack’s back, without slipping', () => rack.body.getPosition().y, roller, 1 / rA, 1e-6, () => Math.cos(m.phase()) > 0.1);
    m.touch('the rack’s pitch line lies on the segment’s pitch circle (tangent at the level of F)', () => Math.abs(rack.body.getPosition().x + r) + Math.abs(rack.body.getAngle()), 1e-9);
    m.touch('the teeth interleave: a space of the rack meets the segment’s tooth at the pitch point', () => { const y = rack.body.getPosition().y, w = beam.body.getAngle(); const s = K.mod(-y / p, 1), g = K.mod(r * w / p, 1); return Math.min(Math.abs(s - g), 1 - Math.abs(s - g)); }, 1e-6);
    m.touch('the roller bears on the rack’s back', () => (xb) - (xA + rA), 1e-9);
    m.touch('the rack stays in gear with the segment through the stroke', () => Math.max(0, r * A0 + 1.5 * p - H), 1e-9);
    m.setView(xA - rA - 6, -Math.max(r * Math.sin(0.3 + A0) + 5, Rd * A0 + 34), 30, r * Math.sin(0.5 + A0) + 5);
    m.analysis = {
      input: { label: 'Beam', unit: '°', fn: () => phi(m.phase()) * 180 / PI },
      outputs: [{ label: 'Piston rod (rack)', unit: 'mm', fn: () => rack.body.getPosition().y, reverse: true, effort: { value: 1000, label: 'Thrust on the piston rod' }, driven: mm => Math.cos(mm.phase()) > 0 }, { force: false /* the pump rod hung from the head D: the load, not the driver */, label: 'Rod from the head D', unit: 'mm', fn: () => -Rd * phi(m.phase()) }],
      keys: ['travel', 'ratio'],
      notes: ['In the engine the piston drives the beam. The engine is single-acting: the steam (or the atmosphere) pushes the piston down only, and the weight of the pump rods at the other end of the beam draws it up again, so the force block counts the down-strokes alone: it takes the thrust on the piston rod and gives the torque on the beam, thrust × the segment’s pitch radius (' + r.toFixed(1) + ' mm) all the stroke.', 'A rack and segment give an exact straight line with no linkage at all; the price is the teeth’s wear and the roller’s pressure on the rack. Segment ' + z + ' teeth to the full circle, module ' + mm + '.']
    };
  };
  S[334].params = [
    { key: 'Rs', label: 'Segment C, pitch radius', min: 40, max: 90, step: 1, value: 68, unit: 'mm' },
    { key: 'Rd', label: 'Head D, radius', min: 15, max: 40, step: 1, value: 29, unit: 'mm' },
    { key: 'amp', label: 'Swing of the beam each way', min: 5, max: 20, step: 1, value: 14, unit: '°' }
  ];
  S[334].note = 'The small lever at F in Brown’s figure is left out; F is taken as the beam’s centre, from which both the segment and the head D are struck.';
})();
