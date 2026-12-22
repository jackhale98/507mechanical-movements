/* No. 403: cyclograph of three rules: two rules fixed crossing at the apex at the angle the arc subtends, braced by a third; slid against pins at the chord's ends, the crossing describes the arc. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the chord on the paper, pins at its ends, two rules crossing at the top of the versed sine, laid to the lines
     from the chord's ends to it, and a third rule across them as a brace. The angle between the rules' lower edges is the angle
     every point of the arc subtends on the chord (angles in the same segment are equal), so with those edges kept against the
     pins the crossing (the pencil) stays on the arc. The rules are slid from one end of the arc to the other and back. */
  S[403] = m => {
    const { c, v, Lr } = m.params, gam = 2 * Math.atan(c / v), k = (v * v - c * c) / (2 * v), Rc = v - k, A = [-c, 0], B = [c, 0];
    const psiA = Math.abs(Math.atan2(-c, -k)), w = 3, Lb = Math.hypot(c, v) * 0.8;   // the brace, on top of the rules (the pins pass under it), this far down them from the apex
    const far = s => Math.hypot(Rc * Math.sin(s) + c, k + Rc * Math.cos(s));         // apex to the far pin, with the apex at angle s
    let psiM = 0.9 * psiA; while (psiM > 0.05 && far(psiM) > Lr - 3) psiM -= 0.005;   // as far each way as the rules reach both pins
    const psi = t => psiM * Math.sin(t), P = t => [Rc * Math.sin(psi(t)), k + Rc * Math.cos(psi(t))];
    const pose = t => { const p = P(t), a1 = Math.atan2(A[1] - p[1], A[0] - p[0]), a2 = Math.atan2(B[1] - p[1], B[0] - p[0]); return { p, a: (a1 + a2) / 2 + PI / 2 }; };
    m.baseSpeed = 0.5;
    const fr = m.kin(0, v, 0, 2); fr.label = 'the three rules (fixed together)';
    // local frame: the apex at the origin, the bisector down; each rule's lower (inner) edge runs from the apex at ±gam/2 off the bisector
    const dir = s => [Math.sin(s * gam / 2), -Math.cos(s * gam / 2)];
    const rule = s => { const d = dir(s), n = [s * Math.cos(gam / 2), Math.sin(gam / 2)];   // n: outward (away from the arc's inside)
      return [[-d[0] * 6, -d[1] * 6], [d[0] * Lr, d[1] * Lr], [d[0] * Lr + n[0] * w, d[1] * Lr + n[1] * w], [-d[0] * 6 + n[0] * w, -d[1] * 6 + n[1] * w]]; };
    const braceY = -Lb * Math.cos(gam / 2), braceX = Lb * Math.sin(gam / 2);
    m.draw(fr, R => { R.poly(rule(-1), 'wood', 1.1); R.poly(rule(1), 'wood', 1.1); R.poly([[-braceX - 3, braceY + 0.2], [braceX + 3, braceY + 0.2], [braceX + 3, braceY - w + 0.2], [-braceX - 3, braceY - w + 0.2]], 'wood', 1.1);
      R.circle(0, 0, 0.9, 'ink', 0.5); });
    m.script(fr, t => { const q = pose(t); return { x: q.p[0], y: q.p[1], a: q.a }; });
    const arcPts = []; for (let i = 0; i <= 60; i++) { const s = -psiM + 2 * psiM * i / 60; arcPts.push([Rc * Math.sin(s), k + Rc * Math.cos(s)]); }
    m.drawUnder(R => { R.line(-c - 14, 0, c + 14, 0, 0.6, 'faint'); R.dash(0, -4, 0, v + 6);
      const t = m.phase(), s0 = psi(t); R.polyline(arcPts.filter(q => true), 'faint', 0.7);
      const done = []; for (let i = 0; i <= 40; i++) { const s = -psiM + (s0 + psiM) * i / 40; done.push([Rc * Math.sin(s), k + Rc * Math.cos(s)]); } R.polyline(done, 'accent', 1.4); });
    m.drawOver(R => { for (const q of [A, B]) R.circle(q[0], q[1], 1.1, 'steel', 1); const p = P(m.phase()); R.circle(p[0], p[1], 0.8, 'accent', 0.8);
      R.text('pin', A[0] - 7, 5, { size: 9 }); R.text('pin', B[0] + 7, 5, { size: 9 }); R.text('versed sine', 2, v * 0.45, { size: 9, align: 'left' }); });
    // ---- what must hold, measured from the frame's actual pose
    const edgeOff = (s, q) => { const b = fr.body, p = b.getPosition(), a = b.getAngle(), d = dir(s), dw = [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)];
      return (q[0] - p.x) * dw[1] - (q[1] - p.y) * dw[0]; };
    m.touch('the left rule’s edge bears on the left pin', () => edgeOff(-1, A), 1e-9);
    m.touch('the right rule’s edge bears on the right pin', () => edgeOff(1, B), 1e-9);
    m.touch('the crossing (pencil) stays on the arc through the pins and the top of the versed sine', () => { const p = fr.body.getPosition(); return Math.hypot(p.x, p.y - k) - Rc; }, 1e-9);
    m.touch('both pins stay within the rules’ length', () => { const p = fr.body.getPosition(); return Math.max(0, Math.max(Math.hypot(p.x - A[0], p.y - A[1]), Math.hypot(p.x - B[0], p.y - B[1])) + 2 - Lr); }, 1e-9);
    m.measure('Angle between the rules', () => (gam * 180 / PI).toFixed(1) + '°; radius of the arc ' + Rc.toFixed(1) + ' mm');
    let vx0 = -c - 18, vx1 = c + 18, vy0 = -8, vy1 = v + 10;
    for (let i = 0; i < 24; i++) { const q = pose(i / 24 * TAU); for (const s of [-1, 1]) for (const pt of rule(s).concat([[s * (braceX + 3), braceY - w]])) { const x = q.p[0] + pt[0] * Math.cos(q.a) - pt[1] * Math.sin(q.a), y = q.p[1] + pt[0] * Math.sin(q.a) + pt[1] * Math.cos(q.a);
      vx0 = Math.min(vx0, x - 3); vx1 = Math.max(vx1, x + 3); vy0 = Math.min(vy0, y - 3); vy1 = Math.max(vy1, y + 3); } }
    m.setView(vx0, vy0, vx1, vy1);
    m.analysis = {
      input: { label: 'Rules slid (pencil’s angle about the arc’s centre)', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI }, cycle: TAU,
      outputs: [{ label: 'Pencil', kind: 'path', unit: 'mm', x: mm => P(mm.phase())[0], y: mm => P(mm.phase())[1], origin: [0, 0], originLabel: 'x, y in mm from the middle of the chord' }],
      keys: ['travel'],
      notes: ['With rules of this length one setting sweeps ' + (2 * psiM / (2 * psiA) * 100).toFixed(0) + '% of the arc; longer rules sweep more. Set the rules at 180° less twice the angle at the chord’s end: here ' + (gam * 180 / PI).toFixed(1) + '° for a radius of ' + Rc.toFixed(1) + ' mm (r = (c² + v²) / 2v). The arc’s centre is never needed.']
    };
  };
  S[403].params = [
    { key: 'c', label: 'Half the chord', min: 14, max: 34, step: 1, value: 28, unit: 'mm' },
    { key: 'v', label: 'Versed sine (rise)', min: 6, max: 26, step: 1, value: 13, unit: 'mm' },
    { key: 'Lr', label: 'Length of the rules (sets how much of the arc one setting sweeps)', min: 36, max: 90, step: 1, value: 50, unit: 'mm' }
  ];
  S[403].feasible = p => Math.hypot(p.c, p.v) + 4 > p.Lr ? 'The rules must reach past the pins.' : null;
})();
