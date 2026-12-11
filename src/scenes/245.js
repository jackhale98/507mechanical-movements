/* No. 245: bayonet joint. The pin on A enters the L-shaped slot in the socket B; a turn locks it, a turn back and a pull release it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, clamp } = K;
  /* Brown's front view: the tube A in the socket B, the L-shaped slot cut in B's near side, A's pin in the slot. Everything is
     worked out on the developed surface (angle round the axis, height): the pin's path must stay inside the slot, and the slot is
     drawn and the pin placed by projecting that surface (x = radius × sin angle). The cycle: A is pushed in, the pin running down
     the slot's entry; A is turned (seen from the front, the pin moves to the right) so the pin runs along the foot of the L under
     the lip; it rests there, locked; then it is turned back and withdrawn. A's turning shows in the lines ruled along it. */
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), rA = P.r, Rs = rA + 1.6, rp = 0.17 * rA, dep = P.depth, turn = P.turn * PI / 180, T = o.period ?? 9;
    const th0 = o.entry ?? -0.41, th1 = th0 + turn, c = 0.15, hw = (rp + c) / rA;   // entry leg's centre and the locked position (angles round A)
    const yTop = 0, Hs = 2.6 * rA, yIn = -1.9 * rA, Ha = 3.2 * rA;                     // socket top, socket height, A's end when home, A's length shown
    const vPin = -dep, yPin = vPin - yIn;                                                // pin height on A above its end
    const lift = 1.5 * rA;                                                               // how far A is drawn back out of the socket
    // the cycle: in (0.6-2.4 s), turn (2.8-4.2), rest, turn back (5.6-7.0), out (7.2-8.8)
    const z = t => { const u = mod(t, T); return lift * (1 - smooth((u - 0.6) / 1.8)) + lift * smooth((u - 7.2) / 1.6); };
    const th = t => { const u = mod(t, T); return th0 + turn * (smooth((u - 2.8) / 1.4) - smooth((u - 5.6) / 1.4)); };
    // the slot on the developed surface (angle, height), and how far the pin's centre is from lying inside it with clearance
    const outside = (a, v) => { const inLeg = Math.max(Math.abs(a - th0) * rA - c, v - yTop - 50, vPin - v) , inFoot = Math.max(Math.max(th0 - a, a - th1) * rA - c, Math.abs(v - vPin) - c);
      return Math.max(0, Math.min(inLeg, inFoot)); };
    const slot = [[th0 - hw, yTop + 0.01], [th0 - hw, vPin - rp - c], [th1 + hw, vPin - rp - c], [th1 + hw, vPin + rp + c], [th0 + hw, vPin + rp + c], [th0 + hw, yTop + 0.01]];
    const prj = ([a, v]) => [Rs * Math.sin(a), v];
    m.baseSpeed = 1;
    const A = m.kin(0, 0, 0, 1); A.label = 'A';
    m.draw(A, R => { const g = R.g, y0 = yIn, y1 = yIn + Ha; // A in its own frame: its end at yIn
      K.drumSide(R, 0, (y0 + y1) / 2, Ha, 2 * rA, th(m.phase()), { vertical: true, r: rA, shaft: false, fill: 'steel', pitch: rA * 0.5 });
      g.save(); g.beginPath(); for (let i = 0; i <= 20; i++) { const x = -rA + 2 * rA * i / 20; g.lineTo(x, y1 + 0.6 * Math.sin(i * 1.3)); } g.lineTo(rA, y1 + 3); g.lineTo(-rA, y1 + 3); g.closePath(); g.fillStyle = R.colors.paper; g.fill(); g.restore();
      const wv = []; for (let i = 0; i <= 20; i++) wv.push([-rA + 2 * rA * i / 20, y1 + 0.6 * Math.sin(i * 1.3)]); R.polyline(wv, 'ink', 1.1); });
    m.script(A, t => ({ x: 0, y: z(t), a: 0 }));
    m.drawOver(R => { const t = m.phase(), a = th(t), y = z(t), g = R.g;
      // the socket, with A's end shown dashed inside it, and the slot cut through its near side
      R.rect(-Rs, yTop - Hs, 2 * Rs, Hs, 'iron', 1.2);
      g.save(); g.setLineDash([R.lw(4), R.lw(3)]); const ye = Math.max(yIn + y, yTop - Hs + 0.5); if (ye < yTop) { R.line(-rA, ye, rA, ye, 0.9); R.line(-rA, ye, -rA, yTop, 0.9); R.line(rA, ye, rA, yTop, 0.9); } g.restore();
      const sp = slot.map(prj); g.save(); R.path(sp); g.clip(); K.drumSide(R, 0, yIn + y + Ha / 2, Ha, 2 * rA, a, { vertical: true, r: rA, shaft: false, fill: 'steel', pitch: rA * 0.5 }); g.restore(); R.poly(sp, null, 1.1);
      // the pin, on A's near side at height yPin above its end
      const px = Rs * Math.sin(a), py = yIn + y + yPin; g.save(); g.translate(px, py); g.scale(Math.max(0.35, Math.cos(a)), 1); R.circle(0, 0, rp, 'brass', 1.1); g.restore();
      R.text('A', 0, yIn + y + Ha * 0.7, { size: 12 }); R.text('B', Rs * 0.55, yTop - Hs * 0.45, { size: 12 });
      const u = mod(t, T); R.text(u > 4.25 && u < 5.55 ? 'turned: the pin is held under the lip (locked)' : u > 2.8 && u < 7 ? (u < 5 ? 'turning A' : 'turning back') : y > lift - 0.01 ? 'A withdrawn' : u < 5 ? 'pushing A in' : 'withdrawing A', 0, yTop - Hs - 4, { size: 10 });
    });
    m.touch('the pin stays in the slot (or above the socket)', mm => { const t = mm.phase(), v = yIn + z(t) + yPin; return v > yTop + rp ? 0 : outside(th(t), v); }, 1e-6);
    m.rel('A does not turn while it slides', mm => mm.phase(), mm => th(mm.phase()), 0, 0.01, mm => { const u = mod(mm.phase(), T); return u < 2.6 || u > 7.1; });
    m.rel('A does not slide while it turns', mm => mm.phase(), mm => z(mm.phase()), 0, 0.01, mm => { const u = mod(mm.phase(), T); return u > 2.7 && u < 7.1; });
    m.touch('turned, the pin lies under the lip (cannot be drawn out)', mm => { const u = mod(mm.phase(), T), a = th(mm.phase()); return u > 4.25 && u < 5.55 ? Math.max(0, (th0 + hw) * rA + rp - a * rA) : 0; }, 1e-6);
    m.measure('A', () => { const u = mod(m.phase(), T); return u > 4.25 && u < 5.55 ? 'locked' : 'free to slide when the pin is in the entry'; });
    m.analysis = { cycle: T, input: { label: 'Time in the cycle', unit: 's', fn: mm => mod(mm.phase(), T) },
      outputs: [{ label: 'A, height', unit: 'mm', fn: mm => z(mm.phase()) }, { label: 'A, turned', unit: '°', fn: mm => (th(mm.phase()) - th0) * 180 / PI }], keys: ['travel', 'dwell'] };
    m.setView(...(o.view || [-2.6 * rA, yTop - Hs - 7, 2.6 * rA, yIn + lift + Ha + 3]));
  };
  S[245] = fn();
  S[245].note = "Brown's slot leaves hardly any lip over the pin; here the lip is made deep enough to hold it, and the joint is shown being pushed in, turned, locked and released.";
  S[245].params = [
    { key: 'r', label: 'Radius of A', min: 5, max: 10, step: 0.1, value: 7.75, unit: 'mm' },
    { key: 'depth', label: 'Depth of the slot (to the pin)', min: 2.5, max: 8, step: 0.1, value: 4.4, unit: 'mm' },
    { key: 'turn', label: 'Turn to lock', min: 25, max: 60, step: 1, value: 40, unit: '°' }
  ];
  S[245].feasible = p => p.depth < 0.17 * p.r * 2 + 1 ? 'The slot is too shallow: there would be no lip over the pin.' : null;
})();
