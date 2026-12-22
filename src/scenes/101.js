/* No. 101. Merged from scenes-091.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): drop to the bar, swing, lever length. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, deg } = K;
  /* ================= 101: hanging slotted lever ================= */
  // The lever hangs from a fixed pivot and is swung to and fro; its slot works on a pin in the horizontal bar, which slides in two
  // fixed guides. Bar travel = h tan(angle), h the drop from the pivot to the bar.
  const hangingLever = (o = {}) => m => {
    const P = m.params, h = P.h ?? o.h ?? 26, Ll = P.L ?? o.L ?? 56, A = P.amp != null ? deg(P.amp) : o.amp ?? deg(30), Q = [0, h];
    const trv = h * Math.tan(A), hb = Math.max(40, trv + 31.5); // the bar's half length: 40 at Brown's, longer if it would leave a guide
    m.baseSpeed = 1.1;
    const ang = t => A * Math.sin(t); // from the downward vertical, positive to the right
    const lever = m.kin(Q[0], Q[1], -PI / 2, 3); lever.label = 'lever';
    const s0 = h - 6, s1 = h / Math.cos(A) + 6;
    m.draw(lever, R => { R.link(Ll, 5, 'steel', [0], [s0, s1], []); R.circle(Ll, 0, 3, 'steel', 1.1); });
    m.script(lever, t => ({ x: Q[0], y: Q[1], a: -PI / 2 + ang(t) }));
    const bar = m.kin(0, 0, 0, 2); bar.label = 'bar';
    m.draw(bar, R => { R.rect(-hb, -2.2, 2 * hb, 4.4, 'steel', 1.1); });
    m.script(bar, t => ({ x: h * Math.tan(ang(t)), y: 0, a: 0 }));
    const blk = m.kin(0, 0, 0, 5); m.draw(blk, R => R.block(5, 3)); blk.mini = true;
    m.script(blk, t => ({ x: h * Math.tan(ang(t)), y: 0, a: -PI / 2 + ang(t) }));
    m.drawUnder(R => { R.ground(-34, h + 2.2, 34, h + 2.2); R.rect(-2.5, h, 5, 2.2, 'iron', 1); });
    m.drawOver(R => { for (const x of [-28, 28]) { R.rect(x - 3.5, -7, 7, 14, 'iron', 1.1); R.rect(x - 3.5, -2.4, 7, 4.8, 'paper', 0.8); R.circle(x, 5, 0.9, 'paper', 0.8); R.circle(x, -5, 0.9, 'paper', 0.8); } R.pinAt(Q[0], Q[1]); });
    const bx = mm => bar.body.getPosition().x, la = mm => lever.body.getAngle() + PI / 2;
    m.touch('pin stays on the centre line of the slot', mm => { const a = lever.body.getAngle(), dx = bx(mm) - Q[0], dy = 0 - Q[1]; return -dx * Math.sin(a) + dy * Math.cos(a); }, 0.01);
    m.touch('pin stays within the slot', mm => { const d = Math.hypot(bx(mm) - Q[0], Q[1]); return Math.max(0, s0 - d, d - s1); }, 0.01);
    m.rel('bar travel = drop × tan(lever angle), the way the lower end swings', mm => Math.tan(la(mm)), bx, h, 0.01, mm => Math.cos(mm.phase()) > 0.05); // over the swing one way: over a whole swing both sum to nothing
    m.measure('Bar travel', () => 'drop × tan(swing)');
    const xm = Math.max(44, trv + hb - 11, Ll * Math.sin(A) + 5); // Brown's view lets the bar's end run off at full stroke; grow it only past that
    m.setView(-xm, Math.min(-36, h - Ll - 6), xm, h + 6);
    m.analysis = {
      input: { label: 'Lever angle', unit: '°', fn: mm => la(mm) * 180 / PI },
      outputs: [{ label: 'Bar', unit: 'mm', fn: bx }, { label: 'Pin along the slot', unit: 'mm', fn: mm => Math.hypot(bx(mm) - Q[0], Q[1]), force: false /* no force block: the pin slides along the slot as the lever swings; it carries no load */ }],
      keys: ['travel', 'ratio', 'accel'],
      extra: [{ label: 'Bar travel ÷ lever’s angle of swing at mid-stroke', unit: 'mm/rad', reduce: 'value', fn: () => h }]
    };
  };
  // the rack tooth form as a function of the distance d (along the pitch line) from a tooth centre: height above the pitch line
  const toothH = (d, mm) => { const p = PI * mm, hw = p * 0.25, tw = hw * 0.62, rw = hw * 1.22, a = Math.abs(mod(d + p / 2, p) - p / 2);
    return a < tw ? mm : a < hw ? mm * (hw - a) / (hw - tw) : a < rw ? -1.25 * mm * (a - hw) / (rw - hw) : -1.25 * mm; };
  S[101] = hangingLever();
  S[101].params = [
    { key: 'h', label: 'Drop from the pivot to the bar', min: 10, max: 44, step: 0.5, value: 26, unit: 'mm' },
    { key: 'amp', label: 'Swing each way', min: 5, max: 55, step: 1, value: 30, unit: '°' },
    { key: 'L', label: 'Lever length', min: 38, max: 90, step: 1, value: 56, unit: 'mm' }
  ];
  S[101].feasible = p => p.L < p.h / Math.cos(p.amp * PI / 180) + 9 ? 'The lever is too short: at the end of its swing the pin would run out of the bottom of the slot. It must reach 9 mm past the bar at the widest swing.' : null;
})();
