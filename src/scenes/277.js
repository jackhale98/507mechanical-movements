/* No. 277: Colt's revolver: cocking the hammer lifts the dog on its tumbler, which pushes the ratchet on the back of the cylinder round one chamber. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, clamp } = K;
  const D = PI / 180;
  /* Brown's side view (the cylinder at the left, the barrel off to the left, the hammer on its pivot at the right, the dog a pinned
     to the tumbler below and in front of the pivot, the spring c hanging from the frame and pressing the dog forward against the
     ratchet b on the back of the cylinder). His drawing shows the hammer cocked; cocking turns it clockwise (its spur goes back), which
     raises the dog. Read so: b is a face ratchet (its six teeth stand back from the cylinder's rear face, each a radial face with a
     sloping back), and the dog's point, held forward by c, lies among them. Going up it pushes a face and turns the cylinder one sixth;
     when the hammer falls the dog comes down over the next tooth's sloping back (c lets it ride rearward) and drops in behind its face.
     A rear view is added at the right: the cylinder seen from behind, turning anticlockwise, with the dog's point rising past the
     axis. Proportions from Brown's figure (units: a tenth of his figure's height). */
  // ---- geometry (side view; hammer pivot at the origin; Brown's pose, drawn cocked, = 0; the hammer falls until its nose is on the cylinder)
  const pinB = [-5, -0.83], eP = Math.hypot(pinB[0], pinB[1]), aP = Math.atan2(pinB[1], pinB[0]);
  const xRoot = -10.3, Hax = 1.5;                                   // cylinder's rear face (roots of the teeth); height of the teeth
  const HAM = [[420, 95], [470, 78], [560, 70], [700, 95], [760, 75], [840, 45], [880, 55], [860, 110], [790, 180], [735, 240], [700, 330], [660, 430], [630, 520], [700, 560],
    [720, 640], [690, 720], [600, 770], [470, 770], [380, 720], [345, 640], [355, 540], [400, 470], [480, 420], [550, 370], [575, 290], [555, 200], [510, 140], [470, 110]].map(([x, y]) => [(x - 520) / 30, -(y - 610) / 30]);
  const BLOCK = [[255, 205], [300, 210], [345, 300], [345, 355], [300, 330], [255, 250]].map(([x, y]) => [(x - 520) / 30, -(y - 610) / 30]);
  // the hammer's angle when down: the most it can turn without any of it passing into the cylinder's rear face
  const aFired = (() => { let lo = 0, hi = 1.2; const x = a => Math.min(...HAM.map(([p, q]) => p * Math.cos(a) - q * Math.sin(a))); for (let i = 0; i < 40; i++) { const md = (lo + hi) / 2; if (x(md) > xRoot + 0.02) lo = md; else hi = md; } return lo; })();
  function design(P) {
    const thC = P.cock * D, Ld = P.dog, aC = aFired - thC;                    // aC: the hammer at full cock
    const pin = a => [eP * Math.cos(aP + a), eP * Math.sin(aP + a)];          // hammer turned by a from Brown's (cocked) pose
    const tipY = (a, x) => { const q = pin(a); return q[1] + Math.sqrt(Math.max(0, Ld * Ld - (x - q[0]) ** 2)); };
    const y1 = tipY(aC, xRoot), y0 = tipY(aFired, xRoot), cl = 0.25, t30 = Math.tan(PI / 6);
    const xh = (y1 - y0 - cl) / (2 * t30), ya = y1 - xh * t30, Rr = 1.155 * xh + 0.45, rin = Math.max(0.6, xh - 0.55);
    return { thC, Ld, aC, pin, tipY, y1, y0, xh, ya, Rr, rin, ok: xh > 1 };
  }
  // axial height of the teeth at angle u (cylinder frame, rear view): faces at -30 + 60k degrees, full height just anticlockwise of a face
  const hA = u => Hax * (1 - mod(u + PI / 6, PI / 3) / (PI / 3));
  S[277] = m => {
    const P = m.params, G = design(P), { thC, Ld, aC, xh, ya, Rr, rin } = G;
    const T = [1.3, 0.5, 0.12, 0.7], C = T.reduce((a, b) => a + b, 0);
    m.baseSpeed = 1;
    const sc = t => { let n = Math.floor(t / C), u = t - n * C; if (u < 0) { n--; u += C; } if (u >= C) { n++; u -= C; } const [i, f] = K.stages(u, T); return { n, i, f }; };
    const ham = t => { const { i, f } = sc(t); return aC + (i === 0 ? thC * (1 - smooth(f)) : i === 1 ? 0 : i === 2 ? thC * f * f : thC); };   // from down to full cock, and falling
    const cyc = t => sc(t).n;
    const stage = t => sc(t).i;
    // the dog: its point is on the vertical through the teeth; seated among the teeth (x = xRoot) going up, riding the backs coming down
    const cylAng = t => { const n = cyc(t), i = stage(t); if (i !== 0) return (n + 1) * PI / 3;
      const y = G.tipY(ham(t), xRoot) - ya; return n * PI / 3 + clamp(Math.atan2(y, xh) + PI / 6, 0, PI / 3); };
    const tip = t => { const a = ham(t), w = cylAng(t), i = stage(t); if (i === 0) return [xRoot, G.tipY(a, xRoot)];
      // coming down: the point rests on the tooth's back where it stands (or seated if it is behind a face)
      const inT = x => { const u = Math.atan2(G.tipY(a, x) - ya, xh) - w; return x < xRoot + hA(u); };
      let lo = xRoot, hi = xRoot + Hax + 0.01; if (!inT(lo)) return [lo, G.tipY(a, lo)]; for (let k = 0; k < 40; k++) { const md = (lo + hi) / 2; if (inT(md)) lo = md; else hi = md; } return [hi, G.tipY(a, hi)]; };
    const XR = 27;                                                                   // the rear view's centre
    // ---- side view parts
    const hammer = m.kin(0, 0, 0, 3); hammer.label = 'hammer';
    m.draw(hammer, R => { R.poly(HAM, 'steel', 1.1); const g = R.g; g.save(); R.path(HAM.slice(4, 8)); g.restore(); R.circle(0, 0, 1.4, 'iron', 1); R.hatchPoly([[-1, -1], [1, -1], [1, 1], [-1, 1]], 0.7);
      R.circle(pinB[0], pinB[1], 0.55, 'paper', 1); R.circle(4.5, -2.8, 0.6, 'paper', 1); for (let k = 0; k < 6; k++) R.line(8.3 + k * 0.45, 17.9 + k * 0.167, 8.6 + k * 0.45, 17.1 + k * 0.167, 0.6); });   // the chequered spur
    m.script(hammer, t => ({ x: 0, y: 0, a: ham(t) }));
    m.addPin(hammer, m.ground, 0, 0);
    const cyl = m.kin(XR, ya, 0, 1); cyl.label = 'cylinder (rear view)';
    // rear view of the cylinder: six chambers with their nipples, the ratchet's six teeth (shaded by their slope)
    m.draw(cyl, R => { R.circle(0, 0, 10.3, 'iron', 1.2);
      for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3; R.circle(6.8 * Math.cos(a), 6.8 * Math.sin(a), 2.2, 'iron', 0.9); R.circle(6.8 * Math.cos(a), 6.8 * Math.sin(a), 0.9, 'steel', 0.8); }
      R.circle(0, 0, Rr, 'brass', 1);
      for (let k = 0; k < 6; k++) { const a0 = -PI / 6 + k * PI / 3; for (let j = 0; j < 6; j++) { const a = a0 + (j + 0.5) / 6 * PI / 3; R.line(rin * Math.cos(a), rin * Math.sin(a), Rr * Math.cos(a), Rr * Math.sin(a), 0.35 + 0.9 * (1 - j / 6)); }
        R.line(rin * Math.cos(a0), rin * Math.sin(a0), Rr * Math.cos(a0), Rr * Math.sin(a0), 1.6); }
      R.circle(0, 0, rin, 'steel', 1); R.circle(0, 0, 0.7, 'paper', 0.9); });
    m.script(cyl, t => ({ x: XR, y: ya, a: cylAng(t) }));
    m.addPin(cyl, m.ground, XR, ya);
    m.drawUnder(R => { const t = m.phase(), w = cylAng(t);
      // side view of the cylinder, its surface lines running with its turning (near side down as it turns anticlockwise seen from behind)
      K.drumSide(R, -13.3 - 0.0, ya, 6, 20.6, -w, { r: 10.3, fill: 'iron', pitch: 1.6, shaft: false });
      // the ratchet b seen from the side: its silhouette is the highest tooth along each line of sight
      const pts = [[xRoot, ya - Rr]]; for (let i = 0; i <= 48; i++) { const y = -Rr + 2 * Rr * i / 48; let h = 0;
        for (let j = 0; j <= 40; j++) { const x = -Rr + 2 * Rr * j / 40, r = Math.hypot(x, y); if (r < rin || r > Rr) continue; h = Math.max(h, hA(Math.atan2(y, -x) - w)); }
        pts.push([xRoot + h, ya + y]); }
      pts.push([xRoot, ya + Rr]); R.poly(pts, 'brass', 0.9);
      R.poly(BLOCK, 'iron', 1); R.hatchPoly(BLOCK, 1.0); });
    m.drawOver(R => { const t = m.phase(), a = ham(t), q = G.pin(a), tp = tip(t), g = R.g;
      // the dog a, from its pin on the tumbler to its point at the ratchet
      const L = Math.hypot(tp[0] - q[0], tp[1] - q[1]), ang = Math.atan2(tp[1] - q[1], tp[0] - q[0]);
      g.save(); g.translate(q[0], q[1]); g.rotate(ang); R.poly([[0, -0.9], [L - 0.6, -0.45], [L, 0], [L - 0.6, 0.55], [0, 0.9]], 'steel', 1); g.restore(); R.circle(q[0], q[1], 0.6, 'paper', 1);
      // the spring c: from the frame block down onto the back of the dog
      const s = [q[0] + (tp[0] - q[0]) * 0.62, q[1] + (tp[1] - q[1]) * 0.62], n = [-(tp[1] - q[1]) / L, (tp[0] - q[0]) / L], sp = [s[0] - n[0] * 0.9, s[1] - n[1] * 0.9];
      R.polyline([[-8.4, 11.9], [-7.9, 9], sp], 'ink', 0.9);
      R.text('a', q[0] - 1.6, q[1] - 0.4, { size: 10 }); R.text('b', xRoot + 0.9, ya - Rr - 1.5, { size: 10 }); R.text('c', -6.2, 8.6, { size: 10 });
      // rear view: the dog's point (seen end on, it rises past the axis on the right)
      const yr = tp[1], yp = q[1]; R.rect(XR + xh - 0.45, yp, 0.9, yr - yp, 'steel', 1); R.poly([[XR + xh - 0.45, yr], [XR + xh + 0.45, yr], [XR + xh + 0.45, yr - 0.5]], 'steel', 0.8);
      R.circle(XR + xh, yr, 0.18, 'accent', 0.5);
      R.text('side view', -4, -9, { size: 10 }); R.text('rear view', XR, -9, { size: 10 });
      const i = stage(t); R.text(i === 0 ? 'cocking: the dog turns the cylinder' : i === 1 ? 'cocked: a fresh chamber under the hammer' : i === 2 ? 'the hammer falls' : 'the dog has dropped behind the next tooth', 8, -11.8, { size: 10 });
      if (i === 0) R.arrowArc(XR, ya, 11.6, 0.7, 1.5); });
    // ---- what must hold
    const faceDist = t => { const tp = tip(t), w = cylAng(t), y = tp[1] - ya; let best = 1e9; for (let k = -1; k <= 1; k++) { const f = w - PI / 6 + k * PI / 3; best = Math.min(best, Math.abs(xh * Math.sin(f) - y * Math.cos(f))); } return best; };
    m.touch('while the cylinder turns, the dog’s point bears on a tooth’s face', mm => { const t = mm.phase(); return stage(t) === 0 && cylAng(t) > cyc(t) * PI / 3 + 1e-9 ? faceDist(t) : 0; }, 1e-6);
    m.touch('the dog’s point is never inside a tooth (riding the backs on the way down)', mm => { const t = mm.phase(), tp = tip(t), u = Math.atan2(tp[1] - ya, xh) - cylAng(t); return Math.max(0, xRoot + hA(u) - tp[0] - 1e-6) * (stage(t) === 0 ? 0 : 1); }, 1e-3);
    m.touch('the dog keeps its length (pin on the tumbler to point)', mm => { const t = mm.phase(), q = G.pin(ham(t)), tp = tip(t); return Math.hypot(tp[0] - q[0], tp[1] - q[1]) - Ld; }, 1e-3);
    m.touch('one chamber (60°) for each cocking, anticlockwise seen from behind', mm => { const t = mm.phase(), n = cyc(t); return cylAng(n * C + T[0] + 0.01) - cylAng(n * C) - PI / 3; }, 1e-9);
    m.touch('the hammer comes down on the cylinder’s rear face, not into it', mm => { const a = ham(mm.phase()); return Math.max(0, ...HAM.map(([p, q]) => xRoot - p * Math.cos(a) + q * Math.sin(a))); }, 1e-6);
    m.measure('Cylinder', () => 'one chamber per cocking');
    m.analysis = { cycle: C, input: { label: 'Hammer (back from fired)', unit: '°', fn: mm => (aFired - ham(mm.phase())) / D, effort: { value: 1.4, label: 'Thumb on the hammer’s spur, about 40 N at 35 mm (a full-size revolver)' } },
      outputs: [{ label: 'Cylinder (anticlockwise from behind)', unit: '°', fn: mm => cylAng(mm.phase()) / D }], keys: ['travel', 'dwell'],
      notes: ['The dog meets the tooth only after the hammer has come back a little (the clearance below the face), then turns the cylinder 60° by full cock. In Colt’s arms a bolt rising from the frame locks the cylinder at full cock; Brown does not show it.'] };
    m.setView(-18, -13, 39, 21);
  };
  S[277].params = [
    { key: 'cock', label: 'Hammer’s swing in cocking', min: 20, max: 45, step: 1, value: 26, unit: '°' },
    { key: 'dog', label: 'Length of the dog', min: 8, max: 11, step: 0.1, value: 9.4, unit: 'mm' }
  ];
  S[277].feasible = p => design(p).ok ? null : 'The dog would rise too little to turn the cylinder a whole chamber.';
  S[277].note = 'Brown shows only the side view, with the hammer cocked. The ratchet is taken to be a face ratchet of six teeth on the back of the cylinder (his b), which the dog, pressed forward by the spring c, pushes round; a rear view is added beside his to show the cylinder turning one chamber as the dog rises.';
})();
