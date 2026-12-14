/* No. 422: oscillating-piston engine: a vane on a rock-shaft swings in a sector-shaped cylinder, steam let to one side and the other by a slide-valve; the rock-shaft works a crank. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the sector cylinder A standing on its point, the vane-piston B fast on the rock-shaft C at the point, the
     slide-valve D in its chest on the top with passages along the top to the two ends of the sector. He leaves out the crank;
     it is added here below, worked by an arm on the rock-shaft (drawn in front) through a link. The crank's centre is put on
     the line through the two extreme places of the arm's pin, so the vane's two strokes take equal half-turns and its dead
     points fall exactly half a turn apart; the valve is worked from the crank-shaft by an eccentric a quarter-turn ahead (no lap),
     so it opens the end the vane is moving away from to steam and the other end to the exhaust, changing over at the dead points. */
  S[422] = m => {
    const { Rs, half, c, swing } = m.params, Phi = half * PI / 180, psiM = swing * PI / 180, tv = 2.6;
    const a = c * Math.sin(psiM), b = Math.max(2.6 * a + 8, 24), y0 = -c * Math.cos(psiM), A = [b, y0], Cc = [0, 0];
    const fb = t => K.fourBar(A, Cc, a, b, c, PI + t, 1);
    const armAng = t => fb(t).psi;                                     // the arm hangs down: about -PI/2
    const psi = t => armAng(t) + PI / 2;                               // the vane's lean from upright (anticlockwise +)
    const vt = t => (psi(t + 1e-4) - psi(t - 1e-4)) / 2e-4;            // its angular speed
    const pd = 6, pw = 2.6, e = pw, Lv = 2 * (pd + pw / 2), ci = pd - pw / 2;
    const sgn = Math.sign(vt(PI / 2)) || 1;                            // valve right of centre while the vane leans to the right (clockwise)
    const xv = t => -sgn * e * Math.sin(t);
    const steamLeft = t => xv(t) > 0;                                  // the valve's left edge uncovers the left port: steam to the left end
    m.baseSpeed = 0.9;
    const crank = m.kin(A[0], A[1], 0, 5); crank.label = 'crank';
    m.draw(crank, R => { R.arm(a, 3.4, 'iron'); R.circle(a, 0, 1.3, 'steel', 1); });
    m.script(crank, t => ({ x: A[0], y: A[1], a: PI + t }));
    m.addPin(crank, m.ground, A[0], A[1]);
    const vane = m.kin(0, 0, 0, 3); vane.label = 'vane-piston B and its arm';
    m.draw(vane, R => { R.rect(-tv / 2, 0, tv, Rs - 0.4, 'iron', 1.1); R.hatchRect(-tv / 2, 3, tv, Rs - 3.4, 1.2); R.rect(-tv / 2, 0, tv, Rs - 0.4, null, 1.1);
      R.circle(0, 0, 4.2, 'steel', 1.1); R.circle(0, 0, 1.8, 'iron', 0.8);
      R.g.save(); R.g.rotate(-PI / 2); R.link(c, 2.6, 'steel', [0, c], null, []); R.g.restore(); });
    m.script(vane, t => ({ x: 0, y: 0, a: psi(t) }));
    m.addPin(vane, m.ground, 0, 0);
    const link = m.kin(0, 0, 0, 4); link.label = 'link';
    m.draw(link, R => R.link(b, 2.2, 'steel', [0, b], null, []));
    m.script(link, t => { const f = fb(t); return { x: f.C[0], y: f.C[1], a: Math.atan2(f.B[1] - f.C[1], f.B[0] - f.C[0]) }; });
    const valve = m.kin(0, 0, 0, 3); valve.label = 'slide-valve D';
    const yS = Rs + 5;                                                 // the valve's seat
    m.draw(valve, R => { R.poly([[-Lv / 2, 0], [-ci, 0], [-ci, 2], [ci, 2], [ci, 0], [Lv / 2, 0], [Lv / 2 - 0.8, 4], [-Lv / 2 + 0.8, 4]], 'brass', 1.1); R.rect(Lv / 2 - 0.8, 2.2, 26, 1.1, 'steel', 0.8); });
    m.script(valve, t => ({ x: xv(t), y: yS, a: 0 }));
    const sec = (r0, r1, a0, a1, n = 24) => K.arcPts(0, 0, r1, a0, a1, n).concat(K.arcPts(0, 0, r0, a1, a0, n));
    const PL = PI / 2 + Phi, PR = PI / 2 - Phi;                       // the ends of the sector (directions from C)
    m.drawUnder(R => { const t = m.phase(), p = psi(t), sl = steamLeft(t), o = Math.abs(xv(t)) / e, tvA = (tv / 2 + 0.2) / Rs;
      // the cylinder walls, the passages over the top and the chest
      const wall = [[0, -7]].concat(K.arcPts(0, 0, 7, -PI / 2, PL, 12), K.arcPts(0, 0, Rs + 9, PL + 0.08, PR - 0.08, 40), K.arcPts(0, 0, 7, PR, -PI / 2 - TAU, 1));
      R.poly([[-12, -9], [12, -9], [12, -5], [7, -2]].concat(K.arcPts(0, 0, Rs + 9, PR - 0.1, PL + 0.1, 40), [[-7, -2], [-12, -5]]), 'iron', 1.2);
      R.poly([[0, 0]].concat(K.arcPts(0, 0, Rs, PR, PL, 40)), 'paper', 1.1);
      // left and right passages: from the ports in the seat round the top to the ends of the sector
      const pass = s => sec(Rs + 1.4, Rs + 3.8, PI / 2 - s * Math.asin(pd / (Rs + 3)), (s < 0 ? PL : PR) - s * 0.02, 20);
      for (const s of [-1, 1]) R.poly(pass(s), 'paper', 0.9);
      R.rect(-pd - pw / 2, Rs + 3, pw, yS - Rs - 3, 'paper', 0.8); R.rect(pd - pw / 2, Rs + 3, pw, yS - Rs - 3, 'paper', 0.8);
      R.rect(-pw / 2, Rs + 4.6, pw, yS - Rs - 4.6, 'paper', 0.8); R.circle(0, Rs + 4.6, 1.7, 'paper', 0.8); R.circle(0, Rs + 4.6, 0.5, 'ink', 0.4);
      // the passages' mouths into the ends of the chamber
      const mouth = sg => sg < 0 ? sec(Rs - 0.3, Rs + 3.8, PL - 0.07, PL, 4) : sec(Rs - 0.3, Rs + 3.8, PR, PR + 0.07, 4);
      for (const sg of [-1, 1]) R.poly(mouth(sg), 'paper', 0.6);
      // the chest over the valve
      R.poly([[-Lv / 2 - e - 3, yS], [-Lv / 2 - e - 3, yS + 9], [Lv / 2 + e + 3, yS + 9], [Lv / 2 + e + 3, yS + 6.5], [Lv / 2 + e + 5, yS + 6.5], [Lv / 2 + e + 5, yS + 4.6], [Lv / 2 + e + 3, yS + 4.6], [Lv / 2 + e + 3, yS]], 'iron', 1.1);
      R.rect(-Lv / 2 - e - 1.6, yS, Lv + 2 * e + 3.2, 7.6, 'paper', 0.8);
      fillA(R, [[-Lv / 2 - e - 1.6, yS], [Lv / 2 + e + 1.6, yS], [Lv / 2 + e + 1.6, yS + 7.6], [-Lv / 2 - e - 1.6, yS + 7.6]], 'accent', 0.45);
      R.rect(-pw / 2, yS + 7.6, pw, 4.4, 'paper', 0.8); fillA(R, [[-pw / 2, yS + 9], [pw / 2, yS + 9], [pw / 2, yS + 12], [-pw / 2, yS + 12]], 'accent', 0.45);
      // what is on each side of the vane: steam on the side it moves away from
      const left = [[0, 0]].concat(K.arcPts(0, 0, Rs, PI / 2 + p + tvA, PL, 20)), right = [[0, 0]].concat(K.arcPts(0, 0, Rs, PR, PI / 2 + p - tvA, 20));
      fillA(R, left, sl ? 'accent' : 'faint', sl ? 0.45 * o + 0.1 : 0.35); fillA(R, right, sl ? 'faint' : 'accent', sl ? 0.35 : 0.45 * o + 0.1);
      for (const sg of [-1, 1]) { const st = (sg < 0) === sl; fillA(R, pass(sg), st ? 'accent' : 'faint', 0.4); fillA(R, mouth(sg), st ? 'accent' : 'faint', 0.4); }
      fillA(R, [[-pw / 2, Rs + 4.6], [pw / 2, Rs + 4.6], [pw / 2, yS], [-pw / 2, yS]], 'faint', 0.5);
      R.text('exhaust: out through the side', -Lv / 2 - e - 4, yS + 2, { size: 7.5, align: 'right' }); R.line(-Lv / 2 - e - 3.6, yS + 1.4, -1.6, Rs + 4.8, 0.5, 'faint'); R.text('A', -Rs * 0.62, Rs * 0.35, { size: 12 });
      R.text('steam', pw + 1, yS + 11, { size: 8, align: 'left' });
    });
    m.drawOver(R => { const t = m.phase(); R.text('B', 2.6, Rs * 0.55, { size: 12 }); R.text('C', -6, -4, { size: 11 }); R.text('D', 0, yS + 13.4, { size: 11 });
      R.arrowArc(A[0], A[1], a + 3, 0.2 * PI, 0.55 * PI); });
    // ---- what must hold
    m.touch('the link keeps its length (crank-pin to the arm’s pin)', mm => { const f = fb(mm.phase()); return Math.hypot(f.B[0] - f.C[0], f.B[1] - f.C[1]) - b; }, 1e-9);
    m.touch('the vane stays inside the sector', mm => Math.max(0, Math.abs(psi(mm.phase())) + (tv / 2) / Rs - Phi), 1e-9);
    m.touch('steam is always on the side the vane is moving away from (valve right, steam left: vane going right)', mm => { const t = mm.phase(), v = vt(t), x = xv(t); return Math.abs(v) < 1e-3 || Math.abs(x) < 1e-3 ? 0 : (x * v * -1 < 0 ? 1 : 0); }, 0.5);
    // the dead points: half a turn apart, at crank angles 0 and PI
    const ends = [0, PI].map(t => Math.abs(vt(t)));
    m.touch('the vane stands at the ends of its swing exactly half a turn apart (no quick return)', () => ends[0] + ends[1], 1e-5);
    m.rel('the arm and the vane turn together on the rock-shaft (going one way)', mm => armAng(mm.phase()), vane, 1, 1e-6, mm => vt(mm.phase()) > 0);
    m.setView(-Rs - 6, y0 - 12, Math.max(A[0] + a + 6, Lv / 2 + e + 30), yS + 16);
    m.analysis = {
      input: { label: 'Crank angle', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Vane (lean from upright)', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI, reverse: true, effort: { value: 10, label: 'Steam’s turning moment on the vane' } }, { label: 'Valve', force: false /* worked by the eccentric: no load to speak of */, unit: 'mm', fn: mm => xv(mm.phase()) }],
      keys: ['travel', 'quickReturn', 'accel'],
      notes: ['The vane drives the crank on both strokes, the steam acting on one side and the other in turn: the force block takes the steam’s turning moment on the vane (the same each way) and gives the torque on the crank.', 'The vane’s face is a rectangle of area (radius × width); its thrust acts at half the radius, so the turning moment on the rock-shaft is p × width × radius² / 2.', 'Packing the vane’s three edges steam-tight is the weak point of every engine of this kind.']
    };
  };
  S[422].params = [
    { key: 'Rs', label: 'Radius of the sector', min: 24, max: 44, step: 1, value: 34, unit: 'mm' },
    { key: 'half', label: 'Half-angle of the sector', min: 24, max: 45, step: 1, value: 32, unit: '°' },
    { key: 'swing', label: 'Vane’s swing each way', min: 10, max: 40, step: 1, value: 25, unit: '°' },
    { key: 'c', label: 'Arm on the rock-shaft', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' }
  ];
  S[422].feasible = p => p.swing + 2.6 / 2 / p.Rs * 180 / Math.PI > p.half - 0.5 ? 'The vane would strike the ends of the sector: give it less swing or widen the sector.' : null;
  S[422].note = 'Brown leaves out the crank; it is added below, worked from an arm on the rock-shaft by a link, with its centre placed so the two strokes take equal half-turns.';
})();
