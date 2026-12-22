/* No. 164: a knee-lever: a lever pivoted to a fixed beam carries the upper end of a long strut; raising its handle straightens the knee and presses the strut down hard on the work. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, clamp } = K;

  /* Brown's view: the head of the lever is pinned to the beam overhead; a second pin in the head, a little to the left of and below the first,
     carries the top of the long strut, whose foot stands on the work on the floor. The handle runs out to the right. Turning the head
     anticlockwise (handle up) swings the knee pin towards the line from the top pin to the foot, so the strut is pushed down; the nearer the
     knee comes to that line, the smaller the foot's travel for a given swing of the handle, and so the greater the force (the leverage is shown).
     Here the work is something soft (a bale) that the foot squeezes; the foot is taken to move straight down. Brown's knee is drawn nearly
     straight; it is shown here working from further bent so the stroke can be seen. Parameters: head radius r, strut L, handle H, swing. */
  const kneeLever = (o = {}) => m => {
    const yF = o.yF ?? -6, T = o.T ?? [0, 107], r = o.r ?? 19, L = o.L ?? 83.3, H = o.H ?? 72, hOff = o.hOff ?? 85 * PI / 180, b0 = o.b0 ?? -132 * PI / 180, b1 = o.b1 ?? -92.5 * PI / 180, xf = o.xf ?? 1;
    m.baseSpeed = o.speed ?? 0.8;
    const beta = t => b0 + (b1 - b0) * (1 - Math.cos(t)) / 2;
    const knee = t => { const b = beta(t); return [T[0] + r * Math.cos(b), T[1] + r * Math.sin(b)]; };
    const foot = t => { const k = knee(t); return [xf, k[1] - Math.sqrt(L * L - (xf - k[0]) ** 2)]; };
    const yTopWork = t => foot(t)[1] - 2.5;
    const head = m.kin(T[0], T[1], 0, 3); head.label = 'lever';
    m.draw(head, R => { const g = R.g; // the head: a plate round both pins, and the handle out to the right
      g.save(); g.rotate(-hOff); g.beginPath(); g.arc(0, 0, 5.2, PI * 0.5, PI * 1.5); g.lineTo(r * 0.5, -5); g.arc(r, 0, 5.4, -PI / 2, PI / 2); g.lineTo(0, 5.2); g.closePath(); R.fillStroke('iron', 1.2); g.restore();
      g.beginPath(); g.moveTo(0, 4); g.lineTo(H, 1.8); g.arc(H, 0, 1.8, PI / 2, -PI / 2, true); g.lineTo(5, -5); g.closePath(); R.fillStroke('iron', 1.2);
      R.circle(0, 0, 2.4, 'paper', 1); const kp = [r * Math.cos(-hOff), r * Math.sin(-hOff)]; R.circle(kp[0], kp[1], 2.4, 'paper', 1); });
    m.script(head, t => ({ x: T[0], y: T[1], a: beta(t) + hOff }));
    const strut = m.kin(0, 0, 0, 2); strut.label = 'strut';
    m.draw(strut, R => { const g = R.g; g.beginPath(); g.moveTo(0, 2.6); g.bezierCurveTo(L * 0.3, 7, L * 0.75, 6, L, 3); g.lineTo(L, -3); g.bezierCurveTo(L * 0.75, -6, L * 0.3, -7, 0, -2.6); g.closePath(); R.fillStroke('paper', 1.2); R.rect(L - 0.5, -3.6, 1.4, 7.2, 'iron', 1); });
    m.script(strut, t => { const k = knee(t), f = foot(t); return { x: k[0], y: k[1], a: Math.atan2(f[1] - k[1], f[0] - k[0]) }; });
    m.drawUnder(R => { R.ground(18, T[1] + 4, -18, T[1] + 4); R.line(-18, T[1] + 4, 18, T[1] + 4, 1.4); R.ground(-24, yF, 40, yF); });
    m.drawOver(R => { const t = m.phase(), y = yTopWork(t);
      // the work, squeezed between the floor and the foot
      R.rect(xf - 9, yF, 18, y - yF, 'wood', 1.1); for (let i = 1; i < 4; i++) R.line(xf - 9, yF + (y - yF) * i / 4, xf + 9, yF + (y - yF) * i / 4, 0.6);
      R.rect(xf - 6, y, 12, 2.5, 'iron', 1.1);
      R.pinAt(T[0], T[1]); });
    // checks
    const at = (part, l, a = 0) => { const q = part.body.getPosition(), b = part.body.getAngle() + a; return [q.x + l * Math.cos(b), q.y + l * Math.sin(b)]; };
    m.touch('the strut hangs from the knee pin and keeps its length', () => { const k = at(head, r, -hOff), s0 = at(strut, 0), s1 = at(strut, L); return Math.max(Math.hypot(k[0] - s0[0], k[1] - s0[1]), Math.abs(s1[0] - xf)); }, 1e-3);
    m.touch('the foot bears on the work', mm => { const s1 = at(strut, L); return s1[1] - 2.5 - yTopWork(mm.phase()); }, 1e-3);
    m.touch('raising the handle presses the foot down', mm => { const t = mm.phase(), d = beta(t + 0.01) - beta(t); return Math.max(0, d * (foot(t + 0.01)[1] - foot(t)[1])); }, 1e-9);
    const lev = t => { const dt = 1e-4, dh = H * Math.abs(beta(t + dt) - beta(t - dt)), df = Math.abs(foot(t + dt)[1] - foot(t - dt)[1]); return df > 1e-12 ? dh / df : Infinity; };
    m.measure('Leverage (handle end travel / foot travel)', () => { const v = lev(m.phase()); return isFinite(v) && v < 1e4 ? v.toFixed(0) + ' : 1' : '—'; });
    m.analysis = { input: { label: 'Handle', unit: '°', fn: mm => (beta(mm.phase()) + hOff) * 180 / PI, effort: { force: 200, radius: H, label: 'Hand on the handle' } }, outputs: [{ label: 'Foot', unit: 'mm', fn: mm => foot(mm.phase())[1] }], keys: ['travel'], cycle: PI, // (force on the work ÷ force on the handle is in the force block)
      notes: ['From the most bent to nearly straight: the leverage grows without limit as the knee straightens.'] };
    m.setView(-24, yF - 6, T[0] + H + 4, T[1] + 10);
  };
  S[164] = m => kneeLever(Object.assign({}, m.params, { b0: m.params.b0 * Math.PI / 180 }))(m);
  S[164].params = [
    { key: 'r', label: 'Pin to pin in the head', min: 12, max: 26, step: 0.5, value: 19, unit: 'mm' },
    { key: 'L', label: 'Strut', min: 60, max: 100, step: 0.5, value: 83.5, unit: 'mm' },
    { key: 'b0', label: 'Knee at the start (from the beam, measured round)', min: -150, max: -110, step: 1, value: -132, unit: '°' },
    { key: 'H', label: 'Handle, pivot to hand', min: 45, max: 100, step: 1, value: 72, unit: 'mm' }
  ];
  S[164].feasible = p => p.b0 > -100 ? 'The knee would start too nearly straight.' : null;
})();
