/* No. 420: bell hammer: a spring under the hammer's arm holds the head just clear of the bell, so after the blow it is lifted off and the bell rings freely. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
  const polyD = (p, pts) => { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, segD(p, pts[j], pts[i])); return K.pointIn(pts, p[0], p[1]) ? -d : d; };
  /* Brown's figure: the hammer on an arm turning in a stand, a tail level to the left with the pull-wire hanging from it, the bell up to
     the right, and a flat spring rising from the stand under the arm. Pulling the wire down raises the hammer; let go, it falls
     by its weight, carries on past where the spring holds it, strikes the bell's sound-bow and is thrown back; the spring then
     holds it up, clear of the bell (a hammer left lying on the bell would damp it). Worked here as: pull, hold, let go (falling
     with constant angular acceleration), the blow, and a dying rebound about the rest position on the spring. */
  S[420] = m => {
    const { Lh, gap0, lift } = m.params, Lt = 18, hr = 3.2, a0 = 36 * PI / 180, ds = 9;
    const H = a => [Lh * Math.cos(a), Lh * Math.sin(a)], aTop = a0 + lift * PI / 180, yB = -Math.max(12, Lt * Math.sin(lift * PI / 180) + 2.6);
    // the head as drawn, in the arm's frame: a block across the arm's end, its corners taken off
    const hw = hr, hh = hr * 1.2, ch = 1.1, headL = [[Lh - hw + ch, -hh], [Lh + hw - ch, -hh], [Lh + hw, -hh + ch], [Lh + hw, hh - ch], [Lh + hw - ch, hh], [Lh - hw + ch, hh], [Lh - hw, hh - ch], [Lh - hw, -hh + ch]];
    const headAt = a => { const c = Math.cos(a), s = Math.sin(a); return headL.map(p => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]); };
    // the gap between two outlines: the least distance of a corner of either from the other (below nought when one is inside)
    const gapPP = (A, B) => { let d = 1e9; for (const p of A) d = Math.min(d, polyD(p, B)); for (const p of B) d = Math.min(d, polyD(p, A)); return d; };
    // the bell: outline in its own frame (mouth at y = 0), then placed so the head, at rest on the spring, stands gap0 clear of its sound-bow
    const bellL = []; { const W = 15; for (let i = 0; i <= 20; i++) { const u = i / 20, y = u * 30, x = W * (0.62 + 0.38 * Math.pow(1 - u, 2.2)) - (u > 0.85 ? (u - 0.85) * 12 : 0); bellL.push([x, y]); }
      const half = bellL.slice(); for (let i = half.length - 1; i >= 0; i--) bellL.push([-half[i][0], half[i][1]]); bellL.unshift([W + 1.2, -1.2]); bellL.push([-W - 1.2, -1.2]); }
    const c0 = H(a0), dirIn = [Math.sin(a0), -Math.cos(a0)];       // the head's motion as it falls past its rest (clockwise)
    const place = off => bellL.map(q => [q[0] + off[0], q[1] + off[1]]);
    const base0 = [c0[0] + 17, c0[1] - 10], h0 = headAt(a0);
    let lo = -20, hi = 30; const at = s => place([base0[0] + dirIn[0] * s, base0[1] + dirIn[1] * s]);
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (gapPP(h0, at(mid)) < gap0) lo = mid; else hi = mid; }
    const bell = at(hi), gapOf = a => gapPP(headAt(a), bell);
    // the blow: the head must go past its rest, to aS, to close the gap: the over-travel the spring gives
    let aS = a0, aIn = a0 - 0.6; for (let i = 0; i < 40; i++) { const mid = (aS + aIn) / 2; if (gapOf(mid) > 0) aS = mid; else aIn = mid; }
    let cS = headAt(aS)[0]; for (const p of headAt(aS)) if (Math.abs(polyD(p, bell)) < Math.abs(polyD(cS, bell))) cS = p;   // where it strikes
    // the motion over one cycle (f in [0,1)): pull, hold, fall, blow and rebound
    const fall = 0.12, acc = 2 * (aTop - aS) / (fall * fall);
    const ang = t => { const f = K.mod(t / TAU, 1);
      if (f < 0.3) return a0 + (aTop - a0) * K.smooth(f / 0.3);
      if (f < 0.4) return aTop;
      if (f < 0.4 + fall) { const u = f - 0.4; return aTop - acc * u * u / 2; }
      const u = f - 0.4 - fall; return a0 + (aS - a0) * Math.exp(-14 * u) * Math.cos(55 * u) * (1 - K.smooth((f - 0.8) / 0.2)); };
    const struck = t => { const f = K.mod(t / TAU, 1); return f > 0.4 + fall - 1e-9 && f < 0.4 + fall + 0.03; };
    m.baseSpeed = 1.1;
    const arm = m.kin(0, 0, 0, 2); arm.label = 'hammer';
    m.draw(arm, R => { R.poly([[0, -1.6], [Lh, -1], [Lh, 1], [0, 1.6]], 'iron', 1.1); R.poly(headL, 'wood', 1.1);
      const g = R.g; g.save(); g.rotate(-a0); R.poly([[-Lt, -1], [0, -1.6], [0, 1.6], [-Lt, 1]], 'iron', 1.1); R.circle(-Lt, 0, 0.7, 'paper', 0.6); g.restore();   // the tail, level when the hammer rests
      R.circle(0, 0, 2.6, 'iron', 1.1); R.circle(0, 0, 0.9, 'paper', 0.8); });
    m.script(arm, t => ({ x: 0, y: 0, a: ang(t) }));
    m.addPin(arm, m.ground, 0, 0);
    // the spring: from the stand, its free end under the arm at ds; it follows the arm when the arm is at or below its rest
    const B = [5, yB + 3], tipAt = a => [ds * Math.cos(a) + 1.6 * Math.sin(a), ds * Math.sin(a) - 1.6 * Math.cos(a)];
    const springTip = a => tipAt(Math.min(a, a0 + 0.02));
    m.drawUnder(R => { R.rect(-4, yB, 11, -2 - yB, 'iron', 1.1); R.rect(-2.5, -4, 5, 4, 'iron', 1); R.rect(-Lt + 5, yB - 4, 80, 4, 'wood', 1);
      R.poly(bell, 'brass', 1.2); const top = bell[21], xm = (bell[21][0] + bell[22][0]) / 2; R.poly([[xm - 3, top[1]], [xm - 3, top[1] + 4], [xm + 3, top[1] + 4], [xm + 3, top[1]]], 'brass', 1.1); R.rect(xm - 1.5, top[1] + 1, 3, 2, 'paper', 0.8); });
    m.drawOver(R => { const t = m.phase(), a = ang(t), tp = springTip(a), mid = [(B[0] + tp[0]) / 2 + 2.6, (B[1] + tp[1]) / 2 - 0.5];
      const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push([(1 - u) * (1 - u) * B[0] + 2 * u * (1 - u) * mid[0] + u * u * tp[0], (1 - u) * (1 - u) * B[1] + 2 * u * (1 - u) * mid[1] + u * u * tp[1]]); }
      R.polyline(pts, 'ink', 2.6); R.polyline(pts, 'steel', 1.2);
      const wE = [-Lt * Math.cos(a - a0), -Lt * Math.sin(a - a0)]; R.line(wE[0], wE[1], wE[0], yB - 6, 0.9);
      const f = K.mod(t / TAU, 1); R.text(f < 0.3 ? 'wire pulled: hammer raised' : f < 0.4 ? 'held' : f < 0.4 + fall ? 'let go: it falls' : f < 0.4 + fall + 0.05 ? 'the blow' : 'the spring holds it clear', -Lt - 4, 26, { size: 9.5, align: 'left' });
      if (struck(t)) for (const r of [3, 5]) R.polyline(K.arcPts(cS[0], cS[1], r, -0.6, 0.9, 8), 'accent', 0.9); });
    // ---- what must hold
    m.touch('the head as drawn never enters the bell', mm => Math.max(0, -gapOf(ang(mm.phase()))), 1e-3);
    let minG = 1e9; for (let i = 380; i < 1000; i++) minG = Math.min(minG, gapOf(ang(i / 1000 * TAU)));
    m.touch('at the blow the head just meets the bell (least gap over a cycle)', () => Math.abs(Math.min(minG, gapOf(aS))), 2e-3);
    m.touch('at rest on the spring the head stands clear of the bell', () => gapOf(a0) - gap0, 1e-3);
    m.touch('the tail stays above the base', mm => Math.max(0, yB + 1 + Lt * Math.sin(ang(mm.phase()) - a0)), 1e-9);
    m.touch('the spring’s end stays on the arm’s underside while the arm bears on it', mm => { const a = ang(mm.phase()); if (a > a0 + 0.02) return 0; const tp = springTip(a); return Math.abs(tp[0] * Math.sin(a) - tp[1] * Math.cos(a) - 1.6); }, 1e-9);
    m.measure('Clear of the bell at rest', () => gapOf(a0).toFixed(1) + ' mm');
    m.setView(-Lt - 8, yB - 6, Math.max(...bell.map(q => q[0])) + 6, Math.max(...bell.map(q => q[1])) + 8);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => K.mod(mm.phase() / TAU, 1) }, cycle: TAU,
      outputs: [{ label: 'Head’s gap to the bell', unit: 'mm', fn: mm => gapOf(ang(mm.phase())) }, { label: 'Hammer', unit: '°', fn: mm => ang(mm.phase()) * 180 / PI }],
      keys: ['travel'],
      notes: ['The spring must be stiff enough to hold the hammer’s weight clear of the bell but weak enough that the falling hammer’s momentum carries it the last ' + gap0.toFixed(1) + ' mm to the bell.']
    };
  };
  S[420].params = [
    { key: 'Lh', label: 'Hammer arm, pivot to head', min: 18, max: 34, step: 1, value: 26, unit: 'mm' },
    { key: 'gap0', label: 'Head clear of the bell at rest', min: 0.6, max: 3, step: 0.1, value: 1.4, unit: 'mm' },
    { key: 'lift', label: 'Lift given by the wire', min: 10, max: 40, step: 1, value: 25, unit: '°' }
  ];
})();
