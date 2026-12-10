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
    const z = 14, mm = 2, r = mm * z / 2, pitch = PI * mm, C0 = [-51, -4], rc = 10, Lr = 50;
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
    m.draw(crank, R => { R.circle(0, 0, 13, 'iron', 1.1); R.circle(0, 0, 3, 'steel', 1); R.line(3, 0, rc, 0, 2.2); });
    m.script(crank, ph => ({ x: C0[0], y: C0[1], a: ph }));
    m.addPin(crank, m.ground, C0[0], C0[1]); m.mount(C0[0], C0[1]);
    const pin = m.gear({ x: X0, y: 0, z, m: mm, fill: 'brass', kin: true }); pin.label = 'pinion';
    m.script(pin, ph => ({ x: Xof(ph), y: 0, a: -PI / 2 - (Xof(ph) - X0) / r }));
    const top = m.kin(0, r, 0, 2); top.label = 'upper rack';
    const tp = rackPts(-32, 32, X0 + pitch / 2, false).concat([[32, 7], [-32, 7]]);
    m.draw(top, R => { R.poly(tp, 'steel', 1.1); R.rect(-44, 7, 88, 2.4, 'steel', 1); });
    m.script(top, ph => ({ x: 2 * (Xof(ph) - X0), y: r, a: 0 }));
    const rod = m.kin(0, 0, 0, 4); rod.label = 'pitman';
    m.draw(rod, R => R.link(Lr, 3, 'iron', [0, Lr], null, []));
    m.script(rod, ph => { const k = Kp(ph); return { x: k[0], y: k[1], a: Math.atan2(-k[1], Xof(ph) - k[0]) }; });
    m.drawUnder(R => {
      const bp = rackPts(-34, 34, X0 + pitch / 2, true).map(q => [q[0], q[1] - r]); R.poly(bp.concat([[34, -r - 5.5], [-34, -r - 5.5]]), 'iron', 1.1);
      R.rect(-36, -r - 12, 72, 6.5, 'iron', 1.1); for (const x of [-22, 0, 22]) R.rect(x - 6, -r - 10.5, 12, 3.5, 'paper', 0.9); R.ground(-40, -r - 12, 40, -r - 12);
      for (const x of [-18, 18]) { R.rect(x - 3, r + 6.2, 6, 4, 'iron', 1); R.line(x, r + 10.2, x, 30, 1.6); } R.ground(-26, 30, 26, 30);
    });
    m.drawOver(R => { const ph = m.phase(), k = Kp(ph), g = R.g; g.save(); g.translate(k[0], k[1]); R.pinDot(0); g.restore();
      R.text('rack fixed', 22, -r - 17, { size: 10 }); });
    m.rel('upper rack travels twice as far as the pinion centre', mm2 => Xof(mm2.phase()), mm2 => top.body.getPosition().x, 2, 0.01);
    m.rel('pinion rolls on the fixed rack (turns back 1/r per unit of travel)', mm2 => Xof(mm2.phase()), pin, -1 / r, 0.01);
    m.touch('pitman keeps its length (crank pin to pinion spindle)', mm2 => { const ph = mm2.phase(), k = Kp(ph), q = pin.body.getPosition(); return Math.hypot(q.x - k[0], q.y - k[1]) - Lr; }, 1e-6);
    m.setView(-66, -34, 60, 32);
    m.measure('Stroke', () => 'pinion centre ' + (2 * rc).toFixed(0) + ', upper rack ' + (4 * rc).toFixed(0) + ' (about; the pitman is not infinitely long)');
  };
})();
