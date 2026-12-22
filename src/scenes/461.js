/* No. 461: swinging gutters: a zigzag of pipes and boxes hung as a pendulum; each swing tips the water up one stage, the flap valves stopping it running back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure shows a tall frame of pipes: a scoop at the bottom, an open pipe at the top, and between them pipes joined at the
     angles by boxes with flap valves, each box joined to two branches. It is read here as a zigzag: each pipe rises gently from a box on
     one side to a box on the other side one stage higher, the slopes alternating, and the whole frame is hung from a pivot above and
     swung. Swung one way past the pipes' slope, every pipe of one set slopes downhill towards its upper end, and the water in the boxes
     at their lower ends runs up one stage; swung back, the other set does the same. The flap valve at each box's inlet stops the water
     running back. The scoop at the bottom dips and fills at one end of the swing; the top pipe pours into a trough. */
  S[461] = m => {
    const { slope, over } = m.params, n = m.params.n - 1, amp = slope + over, W = 16,   // n pipes from box to box, and the last one on to the spout
      Th = amp * PI / 180, sg = slope * PI / 180, h = 2 * W * Math.tan(sg), P = [0, 34], y0 = -20 - n * h, ext = 26, up = (2 * W + ext) * Math.tan(sg);   // the last pipe goes on by ext past the frame, to reach the trough
    const side = k => (k % 2 === 0 ? -1 : 1);                         // box 0 (the scoop) on the left
    const box = k => [side(k) * W, y0 + k * h];                          // in the frame, from the pivot
    const th = t => Th * Math.sin(t);
    const rot = (p, a) => [P[0] + p[0] * Math.cos(a) - p[1] * Math.sin(a), P[1] + p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    // flow windows: while th > slope the pipes from right-hand boxes run up (to the left); while th < -slope, from the left
    const tA0 = Math.asin(Math.min(1, sg / Th)), win = t => { const u = K.mod(t, TAU); if (u > tA0 && u < PI - tA0) return { w: 'A', f: (u - tA0) / (PI - 2 * tA0) }; if (u > PI + tA0 && u < TAU - tA0) return { w: 'B', f: (u - PI - tA0) / (PI - 2 * tA0) }; return { w: null }; };
    // packets of water: one in every other box; p(t) is how far they have gone (0..2 per swing)
    const p = t => { const u = K.mod(t, TAU), q = win(t), F = x => K.smooth(x);
      if (q.w === 'A') return F(q.f); if (q.w === 'B') return 1 + F(q.f); return u <= tA0 || u >= TAU - tA0 ? (u >= TAU - tA0 ? 2 : 0) : 1; };
    const prog = t => 2 * Math.floor(t / TAU) + p(t);
    m.baseSpeed = 0.9;
    const frame = m.kin(P[0], P[1], 0, 2); frame.label = 'swinging frame';
    m.draw(frame, R => { const top = box(n), pts = [];
      R.line(0, 0, -W - 3, y0 + n * h + 4, 1.6); R.line(0, 0, W + 3, y0 + n * h + 4, 1.6);
      for (const s of [-1, 1]) R.rect(s * (W + 3) - 0.8, y0 - 2, 1.6, n * h + 6, 'wood', 0.9);
      for (let k = 0; k < n; k++) { const a = box(k), b = box(k + 1); R.line(a[0], a[1] + 1.2, b[0], b[1] + 1.2, 3.4); R.line(a[0], a[1] + 1.2, b[0], b[1] + 1.2, 2, 'paper'); }
      // the top pipe on to the spout, the scoop at the bottom
      const sp = [-side(n) * (W + ext), box(n)[1] + up]; R.line(top[0], top[1] + 1.2, sp[0], sp[1] + 1.2, 3.4); R.line(top[0], top[1] + 1.2, sp[0], sp[1] + 1.2, 2, 'paper');
      for (let k = 0; k <= n; k++) { const b = box(k); R.rect(b[0] - 3, b[1] - 1.5, 6, 5, 'wood', 1); }
      const s0 = box(0); R.poly([[s0[0] - 3, s0[1] - 1.5], [s0[0] - 7, s0[1] - 5], [s0[0] + 1, s0[1] - 5], [s0[0] + 3, s0[1] - 1.5]], 'wood', 1); });
    m.script(frame, t => ({ x: P[0], y: P[1], a: th(t) }));
    // the low water: the scoop is under it at the end of swing A
    const sc = (a) => rot([box(0)[0] - 3, box(0)[1] - 5], a);
    const wl = sc(Th)[1] + 3.5, spout = a => rot([-side(n) * (W + ext), box(n)[1] + up + 1.2], a), so = -side(n), yT = Math.min(spout(-so * Th)[1], spout(-so * sg)[1]) - 9;   // so: the side the spout is on; yT: the trough's top
    // the trough stands clear of the swinging frame, and takes the jet wherever it falls
    const xT0 = (W + 3.8) * Math.cos(Th) + (P[1] - yT + 7) * Math.sin(Th) + 1.2, xT1 = Math.max(so * spout(-so * Th)[0], so * spout(-so * sg)[0]) + 7;
    m.drawUnder(R => { const g = R.g; g.fillStyle = R.colors.water; g.fillRect(-60, wl - 12, 120, 12); R.line(-60, wl, 60, wl, 0.7); R.ground(-60, wl - 12, 60, wl - 12);
      R.poly([[so * xT0, yT], [so * (xT0 + 0.8), yT - 6], [so * (xT1 - 0.8), yT - 6], [so * xT1, yT]], 'wood', 1); R.poly([[so * (xT0 + 1), yT - 2], [so * (xT0 + 1.5), yT - 5.2], [so * (xT1 - 1.5), yT - 5.2], [so * (xT1 - 1), yT - 2]], 'water', 0.1); R.line(so * (xT1 - 2), yT - 6, so * (xT1 - 2), wl - 12, 1.6);
      R.rect(-4, P[1], 8, 3, 'iron', 1); R.hatchRect(-6, P[1] + 3, 12, 2, 1.2); });
    m.drawOver(R => { const t = m.phase(), a = th(t), q = win(t), pp = p(t), g = R.g;
      // each packet: in a box, or running along a pipe
      const packetAt = x => { const k = Math.floor(x), f = x - k; if (k >= n) { const a0 = box(n), b0 = [-side(n) * (W + ext), box(n)[1] + up]; return [a0[0] + (b0[0] - a0[0]) * f, a0[1] + (b0[1] - a0[1]) * f + 1.2]; }
        const A = box(k), B = box(k + 1); return f < 1e-9 ? [A[0], A[1] + 1] : [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f + 1.2]; };
      for (let j = 0; 2 * j <= n + 1; j++) { const x = 2 * j - 1 + pp; if (x < 0 || x > n + 1) continue; const c = rot(packetAt(Math.min(x, n + 0.999)), a); g.fillStyle = R.colors.water; g.beginPath(); g.arc(c[0], c[1], 1.7, 0, TAU); g.fill(); }
      // flap valves at each box's inlet: open while water runs in
      for (let k = 1; k <= n; k++) { const b = box(k), from = box(k - 1), d = Math.sign(from[0] - b[0]), flowing = q.w && ((q.w === 'A' && side(k - 1) > 0) || (q.w === 'B' && side(k - 1) < 0)) && q.f > 0.05 && q.f < 0.95;
        const hp = rot([b[0] + d * 3, b[1] + 3], a); g.save(); g.translate(hp[0], hp[1]); g.rotate(a - PI / 2 + (flowing ? -d * 0.9 : 0)); R.rect(0, -0.35, 3.6, 0.7, 'iron', 0.7); g.restore(); }
      if (q.w && ((q.w === 'A' && side(n) > 0) || (q.w === 'B' && side(n) < 0)) && q.f > 0.4) { const sp = spout(a); g.save(); g.strokeStyle = R.colors.water; g.lineWidth = R.lw(2.2); g.beginPath(); g.moveTo(sp[0], sp[1]); g.quadraticCurveTo(sp[0] - side(n) * 2.6, sp[1] - 1, sp[0] - side(n) * 3, yT - 2); g.stroke(); g.restore(); }
      R.pinAt(P[0], P[1]);
      R.text(q.w === 'A' ? 'swung one way: water runs up the pipes from the right-hand boxes' : q.w === 'B' ? 'swung back: water runs up the pipes from the left-hand boxes' : 'pipes level or sloping back: valves shut', 0, wl - 18, { size: 9 }); });
    // ---- what must hold
    const pipeSlope = (k, a) => { const A = rot(box(k), a), B = rot(box(k + 1), a); return B[1] - A[1]; };       // > 0: rises from box k to box k+1
    m.touch('water runs along a pipe only while that pipe slopes down towards its upper box', mm => { const t = mm.phase(), q = win(t), a = th(t); if (!q.w) return 0; let e = 0;
      for (let k = 0; k < n; k++) if ((q.w === 'A' && side(k) > 0) || (q.w === 'B' && side(k) < 0)) e = Math.max(e, pipeSlope(k, a)); return e; }, 1e-9);
    m.touch('no water moves while the pipes are level or slope back (the valves hold it)', mm => { const t = mm.phase(), q = win(t); if (q.w) return 0; return Math.abs(prog(t + 1e-4) - prog(t - 1e-4)); }, 1e-3);
    m.touch('the scoop is under water when it fills (end of swing A)', mm => { const t = mm.phase(), q = win(t); if (q.w !== 'A' || q.f < 0.45 || q.f > 0.55) return 0; return Math.max(0, sc(th(t))[1] + 1 - wl); }, 1e-9);
    m.touch('the jet from the spout falls into the trough', mm => { const t = mm.phase(), q = win(t); if (!q.w || (q.w === 'A') !== (side(n) > 0)) return 0; const s = spout(th(t)); const x = so * s[0] + 3; return Math.max(0, xT0 + 1 - x, x - xT1 + 1, yT - s[1]); }, 1e-9).why = 'Swung so far, the frame takes the room the trough needs under the spout.';
    m.measure('Swing each way', () => amp + '°');
    m.touch('each full swing lifts the water two stages', () => prog(TAU + 0.3) - prog(0.3) - 2, 1e-9);
    m.touch('the frame swings clear of the trough', mm => { const a = th(mm.phase()), x = d => so * rot([so * (W + 3.8), -d], a)[0]; return Math.max(0, x(P[1] - yT) - xT0, x(P[1] - yT + 6) - xT0 - 0.8); }, 1e-9);
    m.setView(-62, wl - 24, 62, P[1] + 8);
    m.analysis = {
      force: false, // no force block: the frame's swing is the input itself; the load, the water lifted stage by stage, is not a motion of a part
      input: { label: 'Swing', unit: '°', fn: mm => th(mm.phase()) * 180 / PI }, cycle: TAU,
      outputs: [{ label: 'Frame angle', unit: '°', fn: mm => th(mm.phase()) * 180 / PI }, { label: 'Water raised so far', unit: 'mm', fn: mm => prog(mm.phase()) * h }],
      keys: ['travel'],
      extra: [{ label: 'Lift per stage', unit: 'mm', reduce: 'value', fn: () => h }, { label: 'Total lift (scoop to spout)', unit: 'mm', reduce: 'value', fn: () => n * h + up }],
      notes: ['The swing must exceed the pipes’ slope, or no pipe ever slopes the right way; the gentler the pipes, the smaller the swing needed but the less each stage lifts.']
    };
  };
  S[461].params = [
    { key: 'n', label: 'Stages (pipes)', min: 4, max: 9, step: 1, value: 7, unit: '' },
    { key: 'slope', label: 'Pipes’ slope', min: 3, max: 12, step: 0.5, value: 7, unit: '°' },
    { key: 'over', label: 'Swing each way, beyond the pipes’ slope', min: 2, max: 10, step: 1, value: 6, unit: '°' }
  ];
  S[461].note = 'Brown’s figure is hard to read; it is taken here as a zigzag of gently sloping pipes, alternately rising to left and right, hung as one frame from a pivot above and swung. Each swing past the pipes’ slope runs the water up one stage.';
})();
