/* No. 349: parallel ruler with arms jointed in the middle to an intermediate bar, so the rulers' ends as well as their edges keep in line. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  // a curved (S-bent) link from a to b, as Brown draws the arms
  const arm = (R, a, b, w, bow) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), up = [], dn = [];
    for (let i = 0; i <= 20; i++) { const u = i / 20, y = bow * Math.sin(2 * PI * u) * 0.5, x = L * u; up.push([x, y + w / 2]); dn.push([x, y - w / 2]); }
    R.g.save(); R.g.translate(a[0], a[1]); R.g.rotate(ang); R.poly(K.arcPts(0, 0, w / 2 + 0.6, PI / 2, 1.5 * PI, 8).concat(dn, K.arcPts(L, 0, w / 2 + 0.6, -PI / 2, PI / 2, 8), up.reverse()), 'steel', 1.1);
    R.circle(0, 0, 1.1, 'paper', 0.9); R.circle(L, 0, 1.1, 'paper', 0.9); R.g.restore(); };
  /* Brown's figure: two rulers, and between them an intermediate bar (pointed at one end); each of the two arms is in two
     pieces jointed at the intermediate bar. The two upper pieces are equal and parallel, so with the top ruler and the bar they
     make a parallelogram; likewise the lower pieces with the bar and the bottom ruler: so the edges stay parallel. Opened, as
     here, with the two halves of each arm at equal angles (one leaning each way), the bottom ruler stays square under the top
     one, its ends in line with the top ruler's, the bar going out to the side and back. */
  S[349] = m => {
    const { l, s, lo, hi } = m.params, e = 3, hR = 14, hM = 11, Lr = s + 58, x0 = -s / 2, xs = [x0, x0 + s];
    m.baseSpeed = 0.9;
    const al = t => (lo + (hi - lo) * (0.5 - 0.5 * Math.cos(t))) * PI / 180;
    const geo = t => { const a = al(t); return { a, M: l * Math.sin(a), yM: -l * Math.cos(a), yB: -2 * l * Math.cos(a) }; };
    const top = m.kin(0, 0, 0, 1); top.label = 'top ruler';
    const rulerPts = (flip) => { const y0 = flip ? -e : -hR + e, y1 = flip ? hR - e : e; return flip ? [[-Lr / 2, y0], [Lr / 2, y0], [Lr / 2, y1 - 3], [Lr / 2 - 3, y1], [-Lr / 2 + 3, y1], [-Lr / 2, y1 - 3]] : [[-Lr / 2, y0 + 3], [-Lr / 2 + 3, y0], [Lr / 2 - 3, y0], [Lr / 2, y0 + 3], [Lr / 2, y1], [-Lr / 2, y1]]; };
    m.draw(top, R => { R.poly(rulerPts(true), 'wood', 1.2); });
    const mid = m.kin(0, 0, 0, 1); mid.label = 'intermediate bar';
    const Lm = s + 40, midPts = [[-Lm / 2 - 8, 0], [-Lm / 2, hM / 2], [Lm / 2, hM / 2], [Lm / 2, -hM / 2], [-Lm / 2, -hM / 2]];
    m.draw(mid, R => R.poly(midPts, 'wood', 1.1));
    m.script(mid, t => { const g = geo(t); return { x: g.M, y: g.yM, a: 0 }; });
    const bot = m.kin(0, 0, 0, 1); bot.label = 'bottom ruler';
    m.draw(bot, R => { R.poly(rulerPts(false), 'wood', 1.2); });
    m.script(bot, t => ({ x: 0, y: geo(t).yB, a: 0 }));
    m.drawOver(R => { const g = geo(m.phase()); for (const x of xs) { arm(R, [x, 0], [x + g.M, g.yM], 3, 2.2); arm(R, [x + g.M, g.yM], [x, g.yB], 3, -2.2); } });
    // ---- what must hold
    const P = () => { const g = geo(m.phase()), M = mid.body.getPosition(), B = bot.body.getPosition(); return { g, M, B }; };
    m.touch('each piece of each arm keeps its length (pivots on the rulers and the bar)', () => { const { M, B } = P(); return Math.abs(Math.hypot(M.x, M.y) - l) + Math.abs(Math.hypot(M.x, M.y - B.y) - l); }, 1e-9);
    m.touch('the bar and the bottom ruler stay parallel to the top ruler', () => Math.abs(mid.body.getAngle()) + Math.abs(bot.body.getAngle()), 1e-12);
    m.touch('the bottom ruler’s ends stay in line with the top ruler’s', () => bot.body.getPosition().x, 1e-12);
    m.touch('the rulers and the bar never overlap', () => Math.max(0, hM / 2 + e - (-P().M.y)), 1e-9);
    m.rel('the rulers open 2 l × d(cos) of the arms’ angle', () => Math.cos(P().g.a), () => -bot.body.getPosition().y, 2 * l, 1e-6, () => Math.sin(m.phase()) > 0.1);
    m.setView(-Lr / 2 - 4, -2 * l * Math.cos(lo * PI / 180) - hR, Math.max(Lr / 2, l * Math.sin(hi * PI / 180) + Lm / 2) + 4, hR + 2);
    m.analysis = {
      force: false, // no force block: a drawing instrument: the rulers are set by hand and carry no load
      input: { label: 'Arms (from upright)', unit: '°', fn: () => P().g.a * 180 / PI },
      outputs: [{ label: 'Opening between the rulers’ edges', unit: 'mm', fn: () => -bot.body.getPosition().y - 2 * e }, { label: 'Intermediate bar, sideways', unit: 'mm', fn: () => mid.body.getPosition().x }],
      keys: ['travel'], cycle: 2 * PI
    };
  };
  S[349].params = [
    { key: 'l', label: 'Each half of an arm', min: 15, max: 40, step: 0.5, value: 28.6, unit: 'mm' },
    { key: 's', label: 'Arms apart', min: 25, max: 60, step: 1, value: 39, unit: 'mm' },
    { key: 'lo', label: 'Arms most upright (from upright)', min: 5, max: 40, step: 1, value: 20, unit: '°' },
    { key: 'hi', label: 'Arms most open (from upright)', min: 30, max: 70, step: 1, value: 52, unit: '°' }
  ];
  S[349].feasible = p => p.hi <= p.lo + 4 ? 'The most-open angle must be more than the most-upright one.' : p.l * Math.cos(p.hi * Math.PI / 180) < 8.5 ? 'Opened that far the bar would run into the rulers.' : null;
  S[349].note = 'The figure shows nothing that makes the two halves of each arm open alike; the parallelograms keep the edges parallel whatever they do, but the ends stay in line only when they do, as moved here.';
})();
