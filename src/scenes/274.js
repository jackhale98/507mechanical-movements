/* No. 274: parabolic governor: the balls run on parabolic arms fixed to the spindle, so they stand at any height at one speed; rods from their wheels work the sleeve. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's elevation: the spindle C D; two curved arms B fixed to its head and turning with it; on each, an anti-friction wheel L
     carrying a ball K; rods F from the wheels' axles down to the sleeve, which slides on the spindle. The wheel centres run on the
     parabola y = x²/(2c) about the spindle (the arm's working face is that curve set off by the wheel's radius). On a parabola the
     balls balance where ω²·x = g·dy/dx = g·x/c, i.e. at ω² = g/c whatever their height: the governor is isochronous, and the
     least change of speed sends the balls the whole way in or out. Here the engine's speed is made to wander a hair either side of
     that speed, and the balls run slowly out and in, raising and lowering the sleeve. As in the other governors, everything turns
     about the spindle, so in elevation each arm is seen at its own angle (its sideways reach times cos of the angle). */
  S[274] = m => {
    const { c, lF, x0, x1 } = m.params, rw = 1.9, rb = 4.6, yv = -4, yTop = 38, xs = 2.6, Om = 2.4, Tb = 9;
    m.baseSpeed = 1;                                                         // phase = seconds
    const xb = t => (x0 + x1) / 2 - (x1 - x0) / 2 * Math.cos(TAU * t / Tb);  // ball (wheel centre) distance from the spindle
    const yb = x => yv + x * x / (2 * c);
    const ySl = x => yb(x) - Math.sqrt(lF * lF - (x - xs) ** 2);             // the rods' lower pins, on the sleeve
    const phi = t => Om * t;
    // the arm: working face = the centre path offset outward-down by the wheel radius; then a sweep up to the head
    const xA0 = Math.max(1.5, x0 - 3), xA1 = x1 + 4, face = [];
    for (let i = 0; i <= 30; i++) { const x = xA0 + (xA1 - xA0) * i / 30, n = Math.hypot(x / c, 1); face.push([x + rw * (x / c) / n, yb(x) - rw / n]); }
    const top = [7.5, yTop - 1.5], end = face[face.length - 1], back = [];
    for (let i = 0; i <= 16; i++) { const u = i / 16, q = [end[0] + 8 * Math.sin(PI * u * 0.9) + (top[0] - end[0]) * u, end[1] + (top[1] - end[1]) * u]; back.push(q); }
    const armPts = face.concat(back), armOut = armPts.map(q => [q[0] + 1.6, q[1]]);   // a flat bar 1.6 wide (seen side on)
    const proj = (pts, s) => pts.map(q => [q[0] * s, q[1]]);
    m.drawOver(R => {
      const t = m.phase(), f = phi(t), x = xb(t), y = yb(x), ys = ySl(x);
      const sides = [0, PI].map(k => ({ cs: Math.cos(f + k), sn: Math.sin(f + k) })).sort((A, B) => A.sn - B.sn);  // far side first
      const arm = sd => { const s = sd.cs; const a = proj(armPts, s), b = proj(armOut, s).reverse(); R.poly(a.concat(b), 'iron', 1); };
      const ball = sd => { const s = sd.cs; R.circle(x * s, y, rb, 'iron', 1.2); R.circle(x * s, y, rw + 0.5, 'brass', 1); R.circle(x * s, y, rw - 0.6, null, 0.6); R.circle(x * s, y, 0.6, 'paper', 0.6); };
      const rod = sd => { const s = sd.cs; R.line(x * s, y, xs * s, ys, 2.6); R.line(x * s, y, xs * s, ys, 1.2, 'steel'); R.circle(xs * s, ys, R.lw(3), 'paper', 1); };
      arm(sides[0]); rod(sides[0]); ball(sides[0]);
      R.rect(-1.4, -50, 2.8, yTop + 52, 'steel', 1);                               // the spindle, C to D
      R.rect(-2.3, ys - 3, 4.6, 12, 'brass', 1); R.rect(-3.2, ys - 1.3, 6.4, 2.6, 'brass', 1);   // the sleeve and its collar
      R.rect(-2.6, 2, 5.2, 6, 'iron', 1);                                          // the block on the spindle at the arms' feet
      R.poly([[-9, yTop - 2.6], [9, yTop - 2.6], [9, yTop + 0.4], [2, yTop + 1.6], [-2, yTop + 1.6], [-9, yTop + 0.4]], 'iron', 1);  // the head
      for (const s of [-1, 1]) R.circle(top[0] * s * Math.abs(Math.cos(f)), yTop - 1.5, 1.2, 'paper', 1);
      R.circle(0, yTop + 3.4, 1.6, 'steel', 1);
      arm(sides[1]); rod(sides[1]); ball(sides[1]);
      R.text('C', 4, yTop + 4.5, { size: 11 }); R.text('D', 4.5, -48, { size: 11 }); R.text('B', -(x1 + 10), yTop - 8, { size: 11 });
      R.text('F', -(xs + 5), ys + 2, { size: 11 });
      const dx = xb(t + 0.05) - x; R.text(dx > 1e-6 ? 'a hair fast: balls run out, sleeve rises' : dx < -1e-6 ? 'a hair slow: balls run in, sleeve falls' : '', 0, -56, { size: 10 });
    });
    // ---- what must hold
    const st = mm => { const x = xb(mm.phase()); return { x, y: yb(x), ys: ySl(x) }; };
    m.touch('each wheel L runs on its arm (its centre one wheel radius from the arm’s face)', mm => { const s = st(mm); let d = 1e9;
      for (let i = 0; i + 1 < face.length; i++) { const a = face[i], b = face[i + 1], bx = b[0] - a[0], by = b[1] - a[1], u = Math.max(0, Math.min(1, ((s.x - a[0]) * bx + (s.y - a[1]) * by) / (bx * bx + by * by))); d = Math.min(d, Math.hypot(s.x - a[0] - u * bx, s.y - a[1] - u * by)); }
      return d - rw; }, 0.01);
    m.touch('each rod F keeps its length from the wheel’s axle to the sleeve', mm => { const s = st(mm); return Math.hypot(s.x - xs, s.y - s.ys) - lF; }, 1e-9);
    let last = null;
    m.touch('balls running out raise the sleeve, running in lower it', mm => { const s = st(mm), L = last; last = s; return L ? Math.max(0, -(s.x - L.x) * (s.ys - L.ys)) * 1e3 : 0; }, 1e-9);
    m.measure('Sleeve height', () => (ySl(xb(m.phase())) - ySl(x0)).toFixed(1) + ' mm above its lowest');
    m.measure('Balancing speed', () => 'the same at every height');
    m.setView(-50, -60, 50, 46);
    m.analysis = { force: false /* no force block: a governor. The balls are moved by their own centrifugal force and set the sleeve; the ball radius is not an effort put in, and the sleeve's force comes from the speed */,
      input: { label: 'Ball radius of turning', unit: 'mm', fn: mm => xb(mm.phase()) },
      outputs: [{ label: 'Sleeve height', unit: 'mm', fn: mm => ySl(xb(mm.phase())) - ySl(x0) }, { label: 'Ball height', unit: 'mm', fn: mm => yb(xb(mm.phase())) - yb(x0) }],
      keys: ['travel', 'ratio'], cycle: Tb,
      notes: ['On a parabola every height balances at the one speed ω² = g/c, so this governor has no fixed speed for each load: it is isochronous, and in practice so sensitive that it hunts. A smaller c means a higher speed.']
    };
  };
  S[274].params = [
    { key: 'c', label: 'Parabola parameter c (y = x²/2c)', min: 6, max: 30, step: 0.5, value: 12, unit: 'mm' },
    { key: 'lF', label: 'Rods F', min: 14, max: 40, step: 0.5, value: 25, unit: 'mm' },
    { key: 'x0', label: 'Balls in: radius', min: 4, max: 14, step: 0.5, value: 8.5, unit: 'mm' },
    { key: 'x1', label: 'Balls out: radius', min: 8, max: 22, step: 0.5, value: 16, unit: 'mm' }
  ];
  S[274].feasible = p => p.x1 <= p.x0 + 1 ? 'The balls need room to run out: make the outer radius larger than the inner.' : p.lF <= p.x1 - 2.6 + 2 ? 'The rods are too short to reach the sleeve when the balls are out.' : null;
  S[274].note = 'Each ball is taken to be on the axle of its wheel L (Brown draws it just beside the wheel), so the ball’s centre runs on the parabola; the arms are drawn with a working face that is the parabola set off by the wheel’s radius.';
})();
