/* No. 160: a treadle pulls a band that passes once round a pulley and up to a spring pole; the spring lifts the treadle again, so the pulley turns to and fro. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, tangentLine, arcPts } = K;

  /* Brown's view: the treadle pivoted at the left near the floor, the pulley above its middle, the spring (a springy pole, fast at its far
     left end) arching over the top. The band is tied to the treadle, goes up past the pulley's right side, takes one whole turn round it, and
     goes on up to the end of the spring. Trodden down, the treadle draws the band down, bending the spring and turning the pulley clockwise;
     let go, the spring draws the band back up, lifting the treadle and turning the pulley back. The band does not slip on the pulley.
     The treadle's angle is the input (a smooth tread and return). The band's length is constant: the spring's end goes down as far as the band
     is drawn (found on true tangents), and the pole bends as a cantilever loaded there. Parameters: pulley radius rq, treadle pivot T,
     band eye at Lt along it, treadle length Le, treadle swing. */
  const treadleSpring = (o = {}) => m => {
    const rq = o.rq ?? 11, T = o.T ?? [-41, -42], Lt = o.Lt ?? 53, Le = o.Le ?? 76, up = o.up ?? 7 * PI / 180, sw = o.sw ?? 14 * PI / 180;
    const xS = o.xS ?? 11.5, yS0 = o.yS0 ?? 38, clampX = o.clampX ?? -86, clampY = o.clampY ?? 4, tipX = o.tipX ?? 27;
    const yG = Math.min(-54, T[1] + Le * Math.sin(up - sw) - 3.5); // the floor lies below the treadle's end at its lowest
    m.baseSpeed = o.speed ?? 1.1;
    const lam = t => up - sw * (1 - Math.cos(t)) / 2;
    const E = t => { const a = lam(t); return [T[0] + Lt * Math.cos(a), T[1] + Lt * Math.sin(a) + 1.8]; };
    const O = [0, 0];
    // the band: from the eye up to the pulley's right side, one turn and a bit round it (anticlockwise seen going up), up to the spring's end
    const band = (e, s) => { const [, Qb] = tangentLine(e, 0, O, rq), [Qt] = tangentLine(O, rq, s, 0);
      const ab = Math.atan2(Qb[1], Qb[0]), at = Math.atan2(Qt[1], Qt[0]); const wrap = Math.atan2(Math.sin(at - ab), Math.cos(at - ab));
      return { Qb, Qt, ab, at: ab + wrap, len: Math.hypot(Qb[0] - e[0], Qb[1] - e[1]) + rq * (wrap + TAU) + Math.hypot(s[0] - Qt[0], s[1] - Qt[1]), sE: Math.hypot(Qb[0] - e[0], Qb[1] - e[1]) - rq * ab }; };
    const L0 = band(E(0), [xS, yS0]).len;
    const dS = t => { const e = E(t); let lo = -2, hi = 40; for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (band(e, [xS, yS0 - mid]).len > L0) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const geo = t => { const e = E(t), d = dS(t), s = [xS, yS0 - d]; return { e, d, s, b: band(e, s) }; };
    const sE0 = geo(0).b.sE;
    // the spring pole: its unloaded centre line, an arch from the clamp to its tip; loaded at xS it bends as a cantilever
    const arch = x => { const u = (x - clampX) / (tipX - clampX); return clampY + (yS0 + 3 - clampY) * Math.sin(PI * 0.62 * u) / Math.sin(PI * 0.62 * (xS - clampX) / (tipX - clampX)) - 3; };
    const bend = (x, d) => { const a = xS - clampX, u = x - clampX; return u <= a ? d * u * u * (3 * a - u) / (2 * a ** 3) : d * (1 + 1.5 * (u - a) / a); };

    m.drawUnder(R => { R.ground(T[0] - 12, yG, T[0] + Le + 8, yG); const g = R.g;
      g.beginPath(); g.moveTo(T[0] - 7, yG + 2.5); g.bezierCurveTo(T[0] - 4, yG + 4, T[0] - 4.5, T[1] - 2, T[0] - 4.5, T[1]); g.arc(T[0], T[1], 4.5, PI, 0, true); g.bezierCurveTo(T[0] + 4.5, T[1] - 2, T[0] + 4, yG + 4, T[0] + 7, yG + 2.5); g.closePath(); R.fillStroke('paper', 1.2); R.rect(T[0] - 10, yG, 20, 2.5, 'paper', 1.1); });
    const pul = m.kin(0, 0, 0, 1); pul.label = 'pulley';
    m.draw(pul, R => { R.pulley(rq, 'iron', 5); });
    m.script(pul, t => ({ x: 0, y: 0, a: -(geo(t).b.sE - sE0) / rq }));
    m.addPin(pul, m.ground, 0, 0);
    const treadle = m.kin(T[0], T[1], 0, 2); treadle.label = 'treadle';
    m.draw(treadle, R => { R.rect(0, -1.8, Le, 3.6, 'wood', 1.1); R.circle(Lt, 3.2, 1.6, null, 1.1); R.circle(0, 0, 2.6, 'wood', 1); });
    m.script(treadle, t => ({ x: T[0], y: T[1], a: lam(t) }));
    m.addPin(treadle, m.ground, T[0], T[1]);
    m.drawOver(R => { const t = m.phase(), q = geo(t), g = R.g;
      // the pole, drawn as a band 3.6 deep about its bent centre line
      const top = [], bot = []; for (let i = 0; i <= 60; i++) { const x = clampX + (tipX - clampX) * i / 60, y = arch(x) - bend(x, q.d); top.push([x, y + 1.8]); bot.push([x, y - 1.8]); }
      R.poly(top.concat(bot.reverse()), 'wood', 1.1);
      // the band: eye to pulley, a whole turn round the rim, pulley to the pole's end (tied round it)
      R.rope([q.e, q.b.Qb], 1.2); R.rope(arcPts(0, 0, rq + 0.7, q.b.ab, q.b.at + TAU, 60), 1.2); R.rope([q.b.Qt, q.s], 1.2);
      R.circle(q.s[0], q.s[1] + 0.6, 1.4, 'band', 1);
      const d = lam(t + 0.01) - lam(t); R.text(Math.abs(d) < 1e-4 ? '' : d < 0 ? 'trodden down: the pulley turns clockwise, the spring bends' : 'the spring lifts the treadle: the pulley turns back', 0, yG - 7, { size: 10.5 }); });

    // checks
    m.touch('the band keeps its length', mm => { const t = mm.phase(), q = geo(t), a = treadle.body.getAngle(), e = [T[0] + Lt * Math.cos(a), T[1] + Lt * Math.sin(a) + 1.8]; return band(e, q.s).len - L0; }, 1e-3);
    m.touch('the band is tied to the spring’s end', mm => { const q = geo(mm.phase()); return Math.abs(arch(xS) - bend(xS, q.d) - q.s[1]) - 0; }, 0.01);
    m.touch('the pulley turns with the band (no slip)', mm => { const d = pul.body.getAngle() + (geo(mm.phase()).b.sE - sE0) / rq; return Math.atan2(Math.sin(d), Math.cos(d)); }, 1e-6);
    m.touch('the treadle stays clear of the floor', () => { const a = treadle.body.getAngle(); return Math.max(0, yG + 1.8 - (T[1] + Le * Math.sin(a))); }, 1e-6);
    m.measure('Pulley swing', () => (Math.abs(geo(PI).b.sE - sE0) / rq * 180 / PI).toFixed(0) + '° each way per tread');
    m.analysis = {
      force: false, // no force block: the input is the cycle (down and up), and on the way up the spring, not the foot, drives
 input: { label: 'Tread (one turn = down and up)', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Pulley', unit: '°', fn: mm => -(geo(mm.phase()).b.sE - sE0) / rq * 180 / PI }, { label: 'Spring’s end, drawn down', unit: 'mm', fn: mm => geo(mm.phase()).d }], keys: ['travel', 'accel'] };
    m.setView(T[0] - 14, yG - 12, T[0] + Le + 8, yS0 + 12);
  };
  S[160] = m => treadleSpring(Object.assign({}, m.params, { sw: m.params.sw * Math.PI / 180 }))(m);
  S[160].params = [
    { key: 'rq', label: 'Pulley radius', min: 7, max: 15, step: 0.5, value: 11, unit: 'mm' },
    { key: 'Lt', label: 'Treadle pivot to the band', min: 36, max: 66, step: 1, value: 53, unit: 'mm' },
    { key: 'sw', label: 'Treadle swing', min: 6, max: 22, step: 1, value: 14, unit: '°' }
  ];
})();
