/* No. 118. Merged from scenes-fixes-a.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth, cc } = K;
  // a strap (pawl, lever) along a polyline, its width tapering from w0 to w1
  function strap(R, pts, w0, w1, fill) {
    const n = pts.length, L = [], Rt = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (n - 1)) / 2;
      L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]); Rt.push([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
    }
    R.poly(L.concat(Rt.reverse()), fill, 1.1);
  }
  const xf = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a); return [P[0] + p[0] * c - p[1] * s, P[1] + p[0] * s + p[1] * c]; };
  const toLocal = (p, P, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - P[0], dy = p[1] - P[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  function drawPawl(R, pw, P, beta, fill = 'iron', w = 2.2) { strap(R, pw.line.map(p => xf(p, P, beta)), w, 0.7, fill); }
  /* ================= 118: doubling the stroke with a pinion between two racks =================
     Brown: the pinion turns on a spindle carried by the connecting rod (pitman); below, it gears with a fixed rack (on a slotted bed);
     above, with a rack on a guide rod, free to slide. The pinion centre travels the crank's stroke, the upper rack twice as far.
     A crank at the left works the pitman, so the source of the motion is shown. */
  S[118] = m => {
    const { z, mm, rc, Lr } = m.params, r = mm * z / 2, pitch = PI * mm;
    const C0 = [-51 + 10 + Math.sqrt(50 * 50 - 16) - rc - Math.sqrt(Lr * Lr - 16), -4]; // Brown's crank at (-51, -4), radius 10, pitman 50: the pinion's mid-stroke stays put
    const rd = Math.max(13, rc + 3);
    const Kp = ph => [C0[0] + rc * Math.cos(ph), C0[1] + rc * Math.sin(ph)];
    const Xof = ph => { const k = Kp(ph); return k[0] + Math.sqrt(Lr * Lr - k[1] * k[1]); };
    const X0 = Xof(0);
    const rackPts = (x0, x1, c0, up) => { // teeth centred at c0 + j*pitch; up: teeth point up from pitch line y = 0
      const s = up ? 1 : -1, ad = mm, de = 1.25 * mm, hw = pitch * 0.25, tw = hw * 0.62, rw2 = hw * 1.22, pts = [];
      for (let j = Math.ceil((x0 - c0) / pitch); c0 + j * pitch <= x1; j++) { const c = c0 + j * pitch; if (c - rw2 < x0 || c + rw2 > x1) continue; pts.push([c - rw2, -s * de], [c - hw, 0], [c - tw, s * ad], [c + tw, s * ad], [c + hw, 0], [c + rw2, -s * de]); }
      return [[x0, -s * de]].concat(pts, [[x1, -s * de]]);
    };
    m.baseSpeed = 1;
    const crank = m.kin(C0[0], C0[1], 0, 1); crank.label = 'crank';
    m.draw(crank, R => { R.circle(0, 0, rd, 'iron', 1.1); R.circle(0, 0, 3, 'steel', 1); R.line(3, 0, rc, 0, 2.2); });
    m.script(crank, ph => ({ x: C0[0], y: C0[1], a: ph }));
    m.addPin(crank, m.ground, C0[0], C0[1]); m.mount(C0[0], C0[1]);
    const pin = m.gear({ x: X0, y: 0, z, m: mm, fill: 'brass', kin: true }); pin.label = 'pinion';
    m.script(pin, ph => ({ x: Xof(ph), y: 0, a: -PI / 2 - (Xof(ph) - X0) / r }));
    const top = m.kin(0, r, 0, 2); top.label = 'upper rack';
    const Lt = Math.max(32, Math.abs(X0) + rc + r - 1), Lb = Math.max(34, Math.abs(X0) + rc + r); // rack half-lengths (32 and 34 at Brown's)
    const tp = rackPts(-Lt, Lt, X0 + pitch / 2, false).concat([[Lt, 7], [-Lt, 7]]);
    const Lg = Math.max(Lt + 12, 2 * rc + 24); // half the guide rod: it stays in both hangers all through the stroke
    m.draw(top, R => { R.poly(tp, 'steel', 1.1); R.rect(-Lg, 7, 2 * Lg, 2.4, 'steel', 1); });
    m.script(top, ph => ({ x: 2 * (Xof(ph) - X0), y: r, a: 0 }));
    const rod = m.kin(0, 0, 0, 4); rod.label = 'pitman';
    m.draw(rod, R => R.link(Lr, 3, 'iron', [0, Lr], null, []));
    m.script(rod, ph => { const k = Kp(ph); return { x: k[0], y: k[1], a: Math.atan2(-k[1], Xof(ph) - k[0]) }; });
    const xh = -2 * rc, yc = Math.max(30, r + 16); // the hangers stand either side of the middle of the rack's travel (0 to -4 rc)
    m.touch('the guide rod stays in both hangers', () => { const x = top.body.getPosition().x; return Math.max(0, x - Lg - (xh - 21), xh + 21 - (x + Lg)); }, 0.001);
    m.drawUnder(R => {
      const bp = rackPts(-Lb, Lb, X0 + pitch / 2, true).map(q => [q[0], q[1] - r]); R.poly(bp.concat([[Lb, -r - 5.5], [-Lb, -r - 5.5]]), 'iron', 1.1);
      R.rect(-Lb - 2, -r - 12, 2 * Lb + 4, 6.5, 'iron', 1.1); for (const x of [-22, 0, 22]) R.rect(x - 6, -r - 10.5, 12, 3.5, 'paper', 0.9); R.ground(-Lb - 6, -r - 12, Lb + 6, -r - 12);
      for (const x of [xh - 18, xh + 18]) { R.rect(x - 3, r + 6.2, 6, 4, 'iron', 1); R.line(x, r + 10.2, x, yc, 1.6); } R.ground(xh + 26, yc, xh - 26, yc);
    });
    m.drawOver(R => { const ph = m.phase(), k = Kp(ph), g = R.g; g.save(); g.translate(k[0], k[1]); R.pinDot(0); g.restore();
      R.text('rack fixed', 22, -r - 17, { size: 10 }); });
    const fwd = mm2 => Math.sin(mm2.phase()) > 0.05; // one stroke: to and fro sum to nothing
    m.rel('upper rack travels twice as far as the pinion centre', mm2 => Xof(mm2.phase()), mm2 => top.body.getPosition().x, 2, 0.01, fwd);
    m.rel('pinion rolls on the fixed rack (turns back 1/r per unit of travel)', mm2 => Xof(mm2.phase()), pin, -1 / r, 0.01, fwd);
    m.touch('pitman keeps its length (crank pin to pinion spindle)', mm2 => { const ph = mm2.phase(), k = Kp(ph), q = pin.body.getPosition(); return Math.hypot(q.x - k[0], q.y - k[1]) - Lr; }, 1e-6);
    m.setView(Math.min(-66, C0[0] - rd - 2, -4 * rc - Lg - 3), Math.min(-34, -r - 20), Math.max(60, Lb + 8), yc + 4);
    m.analysis = {
      input: { label: 'Crank', unit: '°', fn: mm2 => mm2.phase() * 180 / PI },
      outputs: [{ label: 'Upper rack', unit: 'mm', fn: () => top.body.getPosition().x }, { label: 'Pinion centre (pitman end)', unit: 'mm', fn: mm2 => Xof(mm2.phase()) - X0, force: false /* no force block: the pinion’s centre is where the pitman drives; the load is on the upper rack */ }],
      keys: ['travel', 'quickReturn', 'ratio', 'accel']
    };
    m.measure('Stroke', () => 'pinion centre ' + (2 * rc).toFixed(0) + ', upper rack ' + (4 * rc).toFixed(0) + ' mm (the pitman makes it a trifle more)');
  };
  S[118].params = [
    { key: 'z', label: 'Teeth on the pinion', min: 8, max: 24, step: 1, value: 14, unit: '' },
    { key: 'mm', label: 'Module (pitch diameter ÷ teeth)', min: 1, max: 3, step: 0.1, value: 2, unit: 'mm' },
    { key: 'rc', label: 'Crank radius', min: 4, max: 18, step: 0.5, value: 10, unit: 'mm' },
    { key: 'Lr', label: 'Pitman length', min: 25, max: 80, step: 0.5, value: 50, unit: 'mm' }
  ];
  S[118].feasible = p => p.Lr - p.rc < Math.max(13, p.rc + 3) + p.mm * p.z / 2 + p.mm + 1 ? 'The pitman is too short: at the near end of the stroke the pinion would run into the crank.' : null;
})();
