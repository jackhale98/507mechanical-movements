/* No. 249: ball-and-socket joint for tubing. The ball on one pipe turns in a socket bolted together round it on the other, the bore staying open. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp } = K;
  const rotP = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  /* Brown's section: a socket cast in two halves, bolted at the lugs, its lower half on the lower pipe; inside it the ball, a hollow
     sphere on the end of the upper pipe, cut off flat at the bottom so the water passes down into the lower pipe. The upper pipe
     comes out through a hole in the socket's top; that hole is made just wide enough for the swing shown (Brown draws it closed
     round the pipe). Here the lower pipe stands and the upper pipe is swung to and fro; the ball turns about the socket's centre. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), Rb = P.Rb, rp = P.rp, rb = rp * 0.65, sw = P.swing * PI / 180, th = Rb * 0.12, Ro = Rb + 2.5, w = o.w ?? 0.9;
    const beta = Math.asin(rp / Rb) + sw + 3 * PI / 180;          // half-angle of the hole in the socket's top
    const yCut = -0.72 * Rb, Ri = Rb - th, L = 3.2 * Rb, lugX = 2 * Rb + 3, lugH = 0.23 * Rb;
    const ang = t => sw * Math.sin(w * t);
    // the ball and its pipe (right half; the left is its mirror), in the ball's own frame
    const ballHalf = s => { const aB = Math.atan2(yCut, Math.sqrt(Rb * Rb - yCut * yCut)), aT = Math.acos(rp / Rb), iT = Math.sqrt(Ri * Ri - rb * rb), iB = Math.sqrt(Ri * Ri - yCut * yCut);
      const pts = K.arcPts(0, 0, Rb, aB, aT, 30).concat([[rp, L], [rb, L], [rb, iT]], K.arcPts(0, 0, Ri, Math.atan2(iT, rb), Math.atan2(yCut, iB), 30));
      return pts.map(([x, y]) => [s * x, y]); };
    // the socket halves with their lugs; the lower half runs into the lower pipe
    const upper = s => { const a0 = PI / 2 - beta; return K.arcPts(0, 0, Ro, 0, a0, 20).concat(K.arcPts(0, 0, Rb, a0, 0, 20), [[lugX, 0], [lugX, lugH], [Ro - 0.5, lugH]]).map(([x, y]) => [s * x, y]); };
    const lower = s => { const aO = -Math.acos(rp / Ro), aI = -Math.acos(rb / Rb);
      return [[Ro - 0.5, -lugH], [lugX, -lugH], [lugX, 0], [Rb, 0]].concat(K.arcPts(0, 0, Rb, 0, aI, 24), [[rb, -L], [rp, -L]], K.arcPts(0, 0, Ro, aO, 0, 24)).map(([x, y]) => [s * x, y]); };
    m.baseSpeed = 1;
    const ball = m.kin(0, 0, 0, 1); ball.label = 'ball and upper pipe';
    m.draw(ball, R => { for (const s of [-1, 1]) { const h = ballHalf(s); R.poly(h, 'brass', 1.1); R.hatchPoly(h, 1.2); R.poly(h, null, 1.1); }
      R.line(-Math.sqrt(Ri * Ri - yCut * yCut), yCut, Math.sqrt(Ri * Ri - yCut * yCut), yCut, 0.6); });
    m.script(ball, t => ({ x: 0, y: 0, a: ang(t) }));
    m.drawOver(R => { const g = R.g;
      for (const s of [-1, 1]) for (const h of [upper(s), lower(s)]) { R.poly(h, 'iron', 1.1); R.hatchPoly(h, 1.5); R.poly(h, null, 1.1); }
      for (const s of [-1, 1]) { const x = s * (lugX - 2.6); R.rect(x - 0.8, -lugH - 1.6, 1.6, 2 * lugH + 3.2, 'steel', 0.9); R.rect(x - 1.9, lugH, 3.8, 1.6, 'steel', 1); R.rect(x - 1.9, -lugH - 1.6, 3.8, 1.6, 'steel', 1); }
    });
    // checks
    m.touch('the ball lies in the socket, about its centre', mm => Math.hypot(ball.body.getPosition().x, ball.body.getPosition().y), 1e-9);
    m.touch('the upper pipe clears the edge of the hole in the socket', mm => Math.max(0, Math.abs(ball.body.getAngle()) + Math.asin(rp / Rb) - beta), 1e-9);
    const passage = a => { const c = -yCut * Math.sin(a), hw = Math.sqrt(Ri * Ri - yCut * yCut) * Math.cos(a); return Math.max(0, Math.min(rb, c + hw) - Math.max(-rb, c - hw)) / (2 * rb); };
    m.touch('the way through stays open (at least 70% of the bore)', mm => Math.max(0, 0.7 - passage(ball.body.getAngle())), 1e-9);
    m.measure('Upper pipe', () => (ball.body.getAngle() * 180 / PI).toFixed(1) + '° from the line of the lower');
    m.analysis = { cycle: TAU / w, input: { label: 'Time', unit: 's', fn: mm => mod(mm.phase(), TAU / w) }, outputs: [{ label: 'Upper pipe', unit: '°', fn: () => ball.body.getAngle() * 180 / PI }],
      keys: ['travel'], extra: [{ label: 'Way through, least', unit: '%', reduce: 'min', fn: () => 100 * passage(ball.body.getAngle()) }, { label: 'Hole in the socket’s top, half-angle', unit: '°', reduce: 'value', fn: () => beta * 180 / PI }] };
    m.setView(...(o.view || [-lugX - 4, -2 * Rb, lugX + 4, 2 * Rb]));
  };
  S[249] = fn();
  S[249].note = "Brown draws the socket closed round the upper pipe; here the hole is widened enough for the pipe to swing.";
  S[249].params = [
    { key: 'Rb', label: 'Ball radius', min: 10, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'rp', label: 'Pipe radius (outside)', min: 3, max: 8, step: 0.1, value: 5.7, unit: 'mm' },
    { key: 'swing', label: 'Swing each way', min: 4, max: 26, step: 1, value: 15, unit: '°' }
  ];
  S[249].feasible = p => p.rp > 0.62 * p.Rb ? 'The pipes are too large for the ball: it would hardly be a ball.' : Math.asin(p.rp / p.Rb) + (p.swing + 3) * Math.PI / 180 > 1.2 ? 'The hole in the socket’s top would be so wide that the ball would come out.' : null;
})();
