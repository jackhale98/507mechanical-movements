/* No. 447: the flying ferry (Rhine): a boat anchored by a long rope upstream is carried across by the stream acting on its sheered hull and rudder, swinging in an arc about the anchor. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  /* Brown's figure, a plan: the river running to the right (his arrow), the anchor in mid-stream on the left, the long rope (held up
     by small floats) to the bow of the ferry-boat downstream, its rudder at the stern. With the rudder put over, the boat lies at an
     angle to the stream, its bow turned towards the bank it is to go to; the stream pressing on its side drives it that way, and the
     rope, pulling towards the anchor, makes it go round in an arc about the anchor. At the bank the rudder is put over the other way
     and it crosses back. Here the boat swings from bank to bank, waits at each, and its rope is always taut and straight-ish. */
  S[447] = m => {
    const { L, W, sh } = m.params, A = [-L * 0.55, 0], half = W / 2, del = sh * PI / 180, Lb = 14, Bb = 4.4, Lrud = 6,
      room = (Lb + 0.6) * Math.sin(del) + Lrud * Math.sin(del + 0.5) + Bb / 2 * Math.cos(del) + 1.2, thM = Math.asin(Math.min(0.97, (half - room) / L));   // room: how near the bank the bow can come before the stern, turned out by the sheer, would touch it
    // the time across, from the stream: a boat lying at the angle sh to it slides along its own keel line, so (with no drag) it can cross at V sin(sh) ÷ cos(rope + sh)
    const V = 26, X = 3 * thM * L / (0.9 * V * Math.sin(del)), Tw = 2, T = 2 * (X + Tw), quick = (th, s) => V * Math.sin(del) / Math.cos(th * s + del);
    // the swing: across in X s, a wait of 2 s at the bank, back in X s, a wait of 2 s
    const ang = t => { const f = K.mod(t, T); if (f < X) return -thM + 2 * thM * K.smooth(f / X); if (f < X + Tw) return thM; if (f < T - Tw) return thM - 2 * thM * K.smooth((f - X - Tw) / X); return -thM; };
    const dir = t => { const f = K.mod(t, T); return f < X + Tw ? 1 : -1; };    // the bank it is making for (+1: the far bank, up the drawing)
    const moving = t => { const f = K.mod(t, T); return f < X || (f >= X + Tw && f < T - Tw); };
    const bowAt = t => { const a = ang(t); return [A[0] + L * Math.cos(a), A[1] + L * Math.sin(a)]; };
    const sig = t => { const f = K.mod(t, T); return f < X ? 1 : f < X + Tw ? 1 - 2 * K.smooth((f - X - 0.3) / 1.4) : f < T - Tw ? -1 : -1 + 2 * K.smooth((f - T + Tw - 0.3) / 1.4); };   // the rudder put over, and back at each bank
    const heading = t => PI - sig(t) * del;                                                                  // bow upstream, turned towards the bank it makes for
    m.baseSpeed = 1;
    const hull = [[0, 0], [2.6, -Bb / 2], [Lb, -Bb / 2], [Lb + 0.6, -Bb / 2 + 0.6], [Lb + 0.6, Bb / 2 - 0.6], [Lb, Bb / 2], [2.6, Bb / 2]];   // bow at the origin, stern along +x
    const boat = m.kin(0, 0, 0, 3); boat.label = 'ferry-boat';
    m.draw(boat, R => { R.poly(hull, 'wood', 1.2); R.poly([[3.4, -1.3], [6.4, -1.3], [6.4, 1.3], [3.4, 1.3]], 'paper', 0.9); R.poly([[7.4, -1.3], [10.6, -1.3], [10.6, 1.3], [7.4, 1.3]], 'paper', 0.9); R.circle(0.4, 0, 0.5, 'iron', 0.6); });
    m.script(boat, t => { const b = bowAt(t), h = heading(t) + PI; return { x: b[0], y: b[1], a: h }; });     // the drawing's +x runs bow to stern
    const rudder = m.kin(0, 0, 0, 4); rudder.label = 'rudder';
    m.draw(rudder, R => { R.rect(0, -0.45, 6, 0.9, 'wood', 1); });
    m.script(rudder, t => { const b = bowAt(t), h = heading(t) + PI, st = [b[0] + (Lb + 0.6) * Math.cos(h), b[1] + (Lb + 0.6) * Math.sin(h)], s = dir(t), r = moving(t) ? 0.5 : 0; return { x: st[0], y: st[1], a: h + s * r }; });
    m.drawUnder(R => { const t = m.phase(), g = R.g;
      const bank = s => { const p = []; for (let i = 0; i <= 40; i++) { const x = -L - 12 + (2 * L + 30) * i / 40; p.push([x, s * (half + 0.7 * Math.sin(x * 0.21) + 0.4 * Math.sin(x * 0.53))]); } return p; };
      const top = bank(1), bot = bank(-1); fillA(R, top.concat(bot.slice().reverse()), 'water', 0.35);
      for (const s of [1, -1]) { const b = bank(s); R.polyline(b, 'ink', 1.3); g.save(); g.strokeStyle = R.col('hatch'); g.lineWidth = R.lw(0.7); for (let i = 0; i < b.length; i++) { const p = b[i]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 1.2, p[1] + s * 2.4); g.stroke(); } g.restore(); }
      g.save(); g.strokeStyle = R.col('paper'); g.lineWidth = R.lw(0.9); for (let i = 0; i < 16; i++) { const y = -half + 3 + (W - 6) * K.mod(i * 0.618, 1), x = -L - 12 + K.mod(i * 13.7 + t * V, 2 * L + 30); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y); g.stroke(); } g.restore();
      R.line(-L - 6, half - 4, -L + 6, half - 4, 1.3, 'accent'); R.poly([[-L + 7.6, half - 4], [-L + 5.4, half - 3], [-L + 5.4, half - 5]], 'accent', 0.1); R.text('stream', -L, half - 6.4, { size: 8 });
      // the landing-stages
      for (const s of [1, -1]) { const b = bowAt(s > 0 ? X + 1 : T - 1), y0 = Math.abs(b[1]) + Bb / 2 + 1; R.rect(b[0] - 1, s > 0 ? y0 : -half - 1.4, 5, half + 1.4 - y0, 'wood', 0.9); } });
    m.drawOver(R => { const t = m.phase(), b = bowAt(t), g = R.g;
      // the anchor, and the rope (taut) on its floats
      g.save(); g.translate(A[0], A[1]); R.line(-2.4, 0, 2.4, 0, 1.4); R.line(-2.4, 0, -3.4, 1.6, 1.4); R.line(-2.4, 0, -3.4, -1.6, 1.4); R.line(-1.2, 1.6, -1.2, -1.6, 1.2); R.circle(2.8, 0, 0.6, 'paper', 1); g.restore();
      const rope = []; for (let i = 0; i <= 30; i++) { const u = i / 30, p = [A[0] + 3.4 + (b[0] - A[0] - 3.4) * u, A[1] + (b[1] - A[1]) * u], n = [-(b[1] - A[1]) / L, (b[0] - A[0]) / L], w = 0.5 * Math.sin(u * PI * 7); rope.push([p[0] + n[0] * w, p[1] + n[1] * w]); }
      R.rope(rope, 0.4); for (let i = 1; i < 4; i++) { const p = rope[i * 7]; R.circle(p[0], p[1], 0.9, 'wood', 0.8); }
      R.text(moving(t) ? 'rudder over: the stream carries it across' : 'at the bank', 0, -half - 6, { size: 9 }); });
    // ---- what must hold
    m.touch('the rope stays taut: the bow keeps its distance from the anchor', mm => { const p = boat.body.getPosition(); return Math.hypot(p.x - A[0], p.y - A[1]) - L; }, 1e-9);
    m.touch('the boat stays downstream of its anchor (the stream keeps the rope taut)', mm => Math.max(0, Math.abs(ang(mm.phase())) - PI / 2 + 0.2), 1e-9);
    m.touch('while crossing, its bow is turned towards the bank it is going to', mm => { const t = mm.phase(); if (!moving(t)) return 0; const h = heading(t), s = dir(t), v = ang(t + 0.01) - ang(t - 0.01); return Math.sin(PI - h) * s > 0 && v * s >= 0 ? 0 : 1; }, 0.5);
    m.touch('no part of the boat runs on to the bank', mm => { const t = mm.phase(), b = bowAt(t), h = heading(t) + PI, r = moving(t) ? 0.5 * dir(t) : 0, st = b[1] + (Lb + 0.6) * Math.sin(h); let y = Math.abs(st + Lrud * Math.sin(h + r)); for (const p of hull) y = Math.max(y, Math.abs(b[1] + p[0] * Math.sin(h) + p[1] * Math.cos(h))); return Math.max(0, y + 0.8 - half); }, 1e-9);
    m.touch('it never crosses faster than the stream can drive it at this sheer', mm => { const t = mm.phase(), a = ang(t), u = Math.abs(ang(t + 1e-3) - ang(t - 1e-3)) / 2e-3 * L; return Math.max(0, u - quick(a, dir(t))); }, 1e-6);
    m.measure('Swing each way', () => (thM * 180 / PI).toFixed(0) + '° from the line of the stream');
    m.measure('Time to cross', () => X.toFixed(1) + ' s');
    m.setView(-L - 12, -half - 9, L * 0.55 + 16, half + 3);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => K.mod(mm.phase(), T) }, cycle: T,
      outputs: [{ label: 'Bow', kind: 'path', unit: 'mm', x: mm => bowAt(mm.phase())[0], y: mm => bowAt(mm.phase())[1], origin: A, originLabel: 'x, y in mm from the anchor' }],
      keys: [],
      extra: [{ label: 'Greatest speed across in mid-stream (no drag) ÷ the stream’s', unit: '×', reduce: 'value', fn: () => Math.tan(del) }, { label: 'Time to cross (drawn)', unit: 's', reduce: 'value', fn: () => X }],
      notes: ['The stream is the only power: the boat lies across it at a small angle like a kite in the wind; the side-thrust carries it over while the rope holds it from drifting away. The more it is sheered the faster it can cross: at most the stream’s speed × the tangent of the sheer in mid-stream, less what the water’s drag takes; but the farther its stern swings out, and the more room it needs at the bank.']
    };
  };
  S[447].params = [
    { key: 'L', label: 'Rope length', min: 40, max: 80, step: 1, value: 60, unit: 'mm' },
    { key: 'W', label: 'River width', min: 46, max: 76, step: 1, value: 62, unit: 'mm' },
    { key: 'sh', label: 'Sheer of the boat to the stream', min: 10, max: 40, step: 1, value: 25, unit: '°' }
  ];
  S[447].feasible = p => p.W / 2 - 16 > p.L * 0.97 ? 'The rope is too short to reach the banks.' : null;
})();
