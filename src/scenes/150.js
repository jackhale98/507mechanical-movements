/* No. 150: expansion valve gear: a set of cams of different throw slides along its shaft so that any one of them works the valve lever. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, mod, smooth } = K;
  const segD = (Q, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], w = Math.max(0, Math.min(1, ((Q[0] - A[0]) * dx + (Q[1] - A[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(Q[0] - A[0] - w * dx, Q[1] - A[1] - w * dy); };
  const pointIn = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

  /* Brown's figure looks along the shaft: the cams one behind another on it, and the lever with its roller over them, the valve-rod
     hanging from the lever. The cams share one base circle and differ in the height and length of their lobes; the shaft is slid
     endwise (here every two turns, while the roller is on the base circle, where all the cams are alike) to put another cam under the
     roller, so the valve opens wider and longer or less. The small side view below shows which cam is under the roller.
     The lever's angle is found from contact with the cam in use. Parameters: base radius Rb, lifts and lobe widths of the cams. */
  const expansionCams = (o = {}) => m => {
    const Rb = o.Rb ?? 10, lifts = o.lifts ?? [2, 4, 6, 8], widths = (o.widths ?? [70, 100, 130, 160]).map(d => d * PI / 180), n = lifts.length;
    const P = o.P ?? [-17, 15], Lr = o.Lr ?? 22, Le = o.Le ?? 40, rr = 2.5, lobeAt = 0; // lobes centred at angle 0 of each cam (wheel frame)
    const cams = lifts.map((h, k) => { const pts = []; for (let i = 0; i < 360; i++) { const f = i / 360 * TAU, d = Math.abs(Math.atan2(Math.sin(f - lobeAt), Math.cos(f - lobeAt))), r = Rb + (d < widths[k] / 2 ? h * Math.cos(PI * d / widths[k]) ** 2 : 0); pts.push([r * Math.cos(f), r * Math.sin(f)]); } return pts; });
    // the roller sits at about 70 degrees: at the start of each two-turn block the lobes point the other way
    const th = t => -t + 70 * PI / 180; // cam shaft angle (clockwise); at t = -PI + 4PI k the lobes point away from the roller
    const blk = t => Math.floor((t + PI) / (2 * TAU)); // the block (two turns) in use; blocks change half a turn after a whole number of double turns
    const idx = k => { const c = mod(k, 2 * n - 2); return c < n ? c : 2 * n - 2 - c; }; // 0,1,2,3,2,1,0,...
    const slide = t => { const k = blk(t), u = t + PI - k * 2 * TAU; // 0..4PI within the block; the slide takes the first 0.8 rad
      const a = idx(k - 1), b = idx(k); return u < 0.8 ? a + (b - a) * smooth(u / 0.8) : b; };
    const world = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
    const gap = (b, W) => { const q = [P[0] + Lr * Math.cos(b), P[1] + Lr * Math.sin(b)]; let d = 1e9; for (let i = 0; i < W.length; i++) d = Math.min(d, segD(q, W[i], W[(i + 1) % W.length])); return pointIn(W, q[0], q[1]) ? -d - rr : d - rr; };
    const settle = W => { let lo = 0.7; while (lo > -1.4 && gap(lo - 0.01, W) > 0) lo -= 0.01; let hi = lo; lo -= 0.01; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (gap(mid, W) > 0) hi = mid; else lo = mid; } return hi; };
    const active = t => Math.round(slide(t));
    const cache = { t: null };
    const pose = t => { if (cache.t === t) return cache; const W = world(cams[active(t)], th(t)); Object.assign(cache, { t, W, b: settle(W) }); return cache; };
    const G = [P[0] + Le, -32];
    m.baseSpeed = 1.2;
    const shaft = m.kin(0, 0, 0, 1); shaft.label = 'cam shaft';
    m.draw(shaft, R => { const g = R.g; g.save(); g.setLineDash([R.lw(2), R.lw(2)]); for (const c of cams) R.poly(c, null, 0.6); g.restore(); });
    m.script(shaft, t => ({ x: 0, y: 0, a: th(t) }));
    m.addPin(shaft, m.ground, 0, 0);
    const lever = m.kin(P[0], P[1], 0, 3); lever.label = 'lever';
    m.draw(lever, R => { R.link(Le, 3.4, 'iron', [0, Le], null, []); R.circle(0, 0, 3.4, 'iron', 1.1); R.circle(0, 0, 1.3, 'paper', 1); R.circle(Lr, 0, rr, 'steel', 1.1); R.circle(Lr, 0, 0.8, 'paper', 0.8); });
    m.script(lever, t => ({ x: P[0], y: P[1], a: pose(t).b }));
    m.addPin(lever, m.ground, P[0], P[1]);
    const rod = m.kin(0, 0, 0, 4); rod.label = 'valve-rod';
    m.draw(rod, R => { R.rect(0, -1.1, 50, 2.2, 'steel', 1); });
    m.script(rod, t => { const b = pose(t).b, q = [P[0] + Le * Math.cos(b), P[1] + Le * Math.sin(b)]; return { x: q[0], y: q[1], a: Math.atan2(G[1] - q[1], G[0] - q[0]) }; });
    m.drawUnder(R => { R.rect(G[0] - 3.4, G[1] - 1.5, 6.8, 3, 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), a = th(t), k = active(t), s = slide(t), g = R.g;
      g.save(); g.rotate(a); R.poly(cams[k], 'brass', 1.2); R.circle(0, 0, 4.5, 'paper', 1); R.hatchPoly(window.MechKit.circlePts(4.5, 24), 0.9); R.circle(0, 0, 4.5, null, 1.1); g.restore();
      // side view of the shaft below: the cams edge-on, sliding along; the dashed line is the roller's plane
      const y0 = -34, w = 6, gp = 2;
      R.rect(-46, y0 - 0.9, 30, 1.8, 'steel', 0.9);
      for (let j = 0; j < n; j++) { const x = -40 + (j - s) * (w + gp) + 12, hh = Rb + lifts[j]; R.rect(x - w / 2, y0 - hh * 0.35, w, 2 * hh * 0.35, j === k ? 'brass' : 'iron', 1); }
      g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.line(-28, y0 - 7, -28, y0 + 7, 0.9); g.restore();
      R.text('cam ' + (k + 1) + ' of ' + n + (Math.abs(s - Math.round(s)) > 0.01 || mod(t + PI, 2 * TAU) < 0.8 ? ' (shaft sliding)' : ''), -28, y0 - 11, { size: 10 });
    });
    m.touch('the roller rests on the cam in use', mm => gap(lever.body.getAngle(), world(cams[active(mm.phase())], shaft.body.getAngle())), 0.02);
    m.touch('the shaft slides only while the roller is on the common base circle', mm => { const t = mm.phase(), s = slide(t); if (Math.abs(s - Math.round(s)) < 1e-6 && mod(t + PI, 2 * TAU) >= 0.8) return 0; const b = lever.body.getAngle(), q = [P[0] + Lr * Math.cos(b), P[1] + Lr * Math.sin(b)]; return Math.hypot(q[0], q[1]) - Rb - rr > 0.05 ? 1 : 0; }, 0.01);
    m.rel('the cams turn with the shaft', mm => mm.phase(), shaft, -1, 0.001);
    m.measure('Valve-rod travel per cam', () => { const out = []; for (let k = 0; k < n; k++) { let lo = 1e9, hi = -1e9; for (let i = 0; i < 90; i++) { const W = world(cams[k], i / 90 * TAU), b = settle(W), y = Le * Math.sin(b); lo = Math.min(lo, y); hi = Math.max(hi, y); } out.push((hi - lo).toFixed(1)); } cache.t = null; return out.join(', '); });
    m.setView(-48, -50, 30, 26);
  };
  S[150] = expansionCams();
})();
