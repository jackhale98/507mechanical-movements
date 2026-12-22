/* No. 155: a rod rocks an elbow lever on the axis of a toothed wheel; a pawl on the lever's upper arm feeds the wheel a tooth a stroke, either way according to the side the pawl is thrown to. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth, pointIn } = K;
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* Brown's view: the toothed wheel face on, the elbow lever turning loose on its axis, one arm out to the right where the up-and-down rod
     is pinned, the other arm up above the teeth carrying the pawl; the pawl's nose drops into the teeth at the upper right.
     Rod down: the lever turns clockwise, the pawl's square front bears on a tooth and carries the wheel round; rod up: the pawl's bevelled
     back rides over the next tooth and drops into the following space; the wheel stands (held by the work it feeds). Swing 1.25 teeth, so the
     feed is one tooth a stroke. After a few strokes the pawl is thrown over its pin to the left of the arm (as the planer's feed is reversed):
     the mirror image works, and the wheel is fed the other way, on the rod's up stroke.
     Everything is found from contact: the pawl, held down by its own weight, falls until its outline touches the teeth; on its working stroke,
     seated at the bottom of a space, it pushes the wheel just far enough that the outlines do not overlap. One whole cycle (both sides) is
     swept once at build time and then looked up from the phase. Parameters: z teeth, swing in teeth, strokes per side. */
  const MEMO = new Map();
  const pawlLever = (o = {}) => m => {
    const z = o.z ?? 24, Rt = o.Rt ?? 26.5, Rr = o.Rr ?? 23.8, p = TAU / z, swing = o.swing ?? 1.25, A = swing * p / 2;
    const Rp = o.Rp ?? 35, Lp = o.Lp ?? 19, La = o.La ?? 33, Lr = o.Lr ?? 30, strokes = o.strokes ?? 3;
    // the tooth outline (wheel frame): a tooth centred on every multiple of p, top 0.36 p wide, nearly radial flanks
    const rW = psi => { const f = Math.abs(mod(psi + p / 2, p) / p - 0.5); return f < 0.18 ? Rt : f < 0.24 ? Rt - (Rt - Rr) * (f - 0.18) / 0.06 : Rr; };
    const corners = []; for (let k = 0; k < z; k++) for (const [f, r] of [[-0.18, Rt], [0.18, Rt], [-0.24, Rr], [0.24, Rr]]) corners.push([(k + f) * p, r]);
    const outline = []; for (let i = 0; i < z * 48; i++) { const t = i / (z * 48) * TAU; outline.push([rW(t) * Math.cos(t), rW(t) * Math.sin(t)]); }
    // the pawl (pawl frame: pin at the origin, nose tip on +x). Its front (+y side) is square to the tooth faces; its back is bevelled.
    // seated, the nose touches the root circle: that fixes the pawl's line (pin to nose) and its length
    const noseW = K.cc([0, Rp], o.Lp ?? 19, [0, 0], Rr, 1), th0 = Math.atan2(noseW[1] - Rp, noseW[0]);
    // Brown's hooked pawl, drawn in its seated pose relative to its pin (x right, y up), then carried into the pawl frame (nose on +x):
    // a curved back running out to the right, a square front coming down radially to the nose, a bevel behind the nose
    const hook = [[-2.5, 2.4], [5, 4.4], [11, 4.6], [15.6, 3], [15.4, -2], [14.0, -11.6], [noseW[0], noseW[1] - Rp], [11.0, -10.3], [9.2, -4], [6.2, -1.6], [2.5, -2.5], [-2.5, -2.4]];
    const pawl = hook.map(q => rot(q, -th0));
    const dens = []; for (let i = 0; i < pawl.length; i++) { const a = pawl[i], b = pawl[(i + 1) % pawl.length], nn = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.35)); for (let j = 0; j < nn; j++) dens.push([a[0] + (b[0] - a[0]) * j / nn, a[1] + (b[1] - a[1]) * j / nn]); }
    const nose0 = [Lp, 0], near = dens.filter(q => Math.hypot(q[0] - nose0[0], q[1] - nose0[1]) < 14); // only the hook's lower part can reach the teeth
    const edgeDist = (x, y) => { let d = Infinity; for (let i = 0; i < pawl.length; i++) { const a = pawl[i], b = pawl[(i + 1) % pawl.length], ex = b[0] - a[0], ey = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey))); d = Math.min(d, Math.hypot(x - a[0] - u * ex, y - a[1] - u * ey)); } return d; };
    // the right-hand pawl's contact test (canonical frame); the left-hand pawl is its mirror image
    const hits = (lam, W, th, shrink = 0) => { const P = rot([0, Rp], lam), c = Math.cos(th), s = Math.sin(th); if (Math.hypot(P[0] + Lp * c, P[1] + Lp * s) > Rt + 15) return false;
      const Rt2 = (Rt - shrink) ** 2; for (const q of near) { const x = P[0] + q[0] * c - q[1] * s, y = P[1] + q[0] * s + q[1] * c, r2 = x * x + y * y; if (r2 < Rt2 && Math.sqrt(r2) < rW(Math.atan2(y, x) - W) - shrink) return true; }
      const nose = [P[0] + Lp * c, P[1] + Lp * s], an = Math.atan2(nose[1], nose[0]);
      for (const [a, r] of corners) { const aw = a + W; if (Math.abs(mod(aw - an + PI, TAU) - PI) > 0.4) continue; const x = r * Math.cos(aw) - P[0], y = r * Math.sin(aw) - P[1], lx = x * c + y * s, ly = -x * s + y * c;
        if (pointIn(pawl, lx, ly) && (shrink === 0 || edgeDist(lx, ly) > shrink)) return true; }
      return false; };
    const hitsRoot = (lam, th) => { const P = rot([0, Rp], lam), c = Math.cos(th), s = Math.sin(th); for (const q of near) { const x = P[0] + q[0] * c - q[1] * s, y = P[1] + q[0] * s + q[1] * c; if (Math.hypot(x, y) < Rr) return true; } return false; };
    const lowest = (test, hi, lo) => { if (test(hi)) return hi; for (let i = 0; i < 22; i++) { const mid = (hi + lo) / 2; if (test(mid)) lo = mid; else hi = mid; } return hi; };
    const thHi = th0 + 1.2, thLo = th0 - 0.6;
    const lamAt = t => A * Math.cos(t);
    // where the pawl sits on the root circle, for each lever angle (a table: it depends on the lever's angle only)
    const NS = 160, seatTab = new Float64Array(NS + 1); for (let i = 0; i <= NS; i++) { const L = -1.02 * A + 2.04 * A * i / NS; seatTab[i] = lowest(x => hitsRoot(L, x), thHi, thLo); }
    const seatOf = L => { const f = Math.max(0, Math.min(NS, (L + 1.02 * A) / (2.04 * A) * NS)), i = Math.min(NS - 1, Math.floor(f)), u = f - i; return seatTab[i] * (1 - u) + seatTab[i + 1] * u; };
    // one full cycle: so many feeds on the right, the pawl thrown over, as many feeds on the left (the first in the same turn as the throw), and thrown back
    const C = 2 * strokes + 1, Tper = C * TAU, N = 180 * C;
    // which side the pawl works on; the throws are timed so that it comes down on the teeth while the lever moves back for that side
    const mode = t => { const tt = mod(t, Tper), c = Math.min(C - 1, Math.floor(tt / TAU)), u = tt / TAU - c;
      const thr = (src, dst, v) => ({ throwing: true, src, dst, v, to: v < 0.47 ? src : dst, flip: src * (1 - 2 * smooth((v - 0.35) / 0.25)) });
      if (c < strokes) return { to: 1, flip: 1 };
      if (c === strokes) return u < 0.45 ? thr(1, -1, u / 0.45) : { to: -1, flip: -1 };
      if (c < 2 * strokes) return { to: -1, flip: -1 };
      return u < 0.5 ? { to: -1, flip: -1 } : u < 0.95 ? thr(-1, 1, (u - 0.5) / 0.45) : { to: 1, flip: 1 }; };
    const sweep = () => { let throwFrom = th0;
    const tW = new Float64Array(N + 1), tTh = new Float64Array(N + 1), tPush = new Uint8Array(N + 1);
    let W = 0.5 * p + 0.3, om = 0, net = 0, seatPrev = -Infinity; const acc = o.fall ?? 40;
    let th = PI - th0; // (the first pass only settles the state: it starts a turn and a half before the end, with the pawl on the left)
    for (let rep = 0; rep < 2; rep++) {
      const Wstart = W;
      for (let i = rep ? 0 : N - 270; i <= N; i++) {
        const t = i / N * Tper, dt = Tper / N, lam = lamAt(t), lamPrev = lamAt(t - dt), md = mode(t), to = md.to;
        // canonical quantities: the left-hand pawl is worked out as the mirror image of a right-hand one
        const L = to * lam, dL = to * (lam - lamPrev), Wc = to * W; let thc = to > 0 ? th : PI - th, pushed = false;
        const hit = x => hits(L, Wc, x);
        // local contact moves: rise out of an overlap in small steps; or go down to `target`, stopping where the outlines first touch
        const rise = x => { let h = x; while (hit(h) && h < thHi + 1) h += 0.002; let lo = h - 0.002; for (let k = 0; k < 10; k++) { const mid = (lo + h) / 2; if (hit(mid)) lo = mid; else h = mid; } return h; };
        const down = (from, target) => { if (!hit(target)) return [target, false]; let hi = from, lo = target; for (let k = 0; k < 14; k++) { const mid = (hi + lo) / 2; if (hit(mid)) lo = mid; else hi = mid; } return [hi, true]; };
        if (md.throwing) { // the pawl is lifted over the top of its pin, turned over, and lowered on the other side until it touches
          if (hit(thc)) thc = rise(thc);
          // swung over to just past upright on the other side, then let fall onto the teeth
          const a1 = md.dst > 0 ? PI / 2 - 0.35 : PI / 2 + 0.35;
          if (md.v < 0.6) { const want = throwFrom + (a1 - throwFrom) * smooth(md.v / 0.6); thc = to > 0 ? want : PI - want; om = 0; }
          else { om += acc * 0.25 * dt; const [x, stop] = down(thc, thc - om * dt); thc = x; if (stop) om = 0; }
          seatPrev = -Infinity;
        } else {
          const seat = seatOf(L), wasSeated = thc <= seatPrev + 1e-4;
          seatPrev = seat;
          if (dL < 0 && wasSeated) { thc = seat; if (hit(thc)) { let hi = 0; while (hits(L, Wc - hi, thc) && hi < 0.1) hi += 5e-4; let lo = Math.max(0, hi - 5e-4); for (let k = 0; k < 10; k++) { const mid = (lo + hi) / 2; if (hits(L, Wc - mid, thc)) lo = mid; else hi = mid; } W = to * (Wc - hi); pushed = true; } om = 0; }
          else if (thc < seat || hit(thc)) { thc = Math.max(thc, seat); if (hit(thc)) thc = rise(thc); om = 0; }
          else { om += acc * dt; const [x, stop] = down(thc, Math.max(seat, thc - om * dt)); thc = x; if (stop || x === seat) om = 0; }
        }
        th = to > 0 ? thc : PI - thc;
        if (!md.throwing) throwFrom = th;
        if (rep === 1) { tW[i] = W; tTh[i] = th; tPush[i] = pushed ? 1 : 0; }
      }
      net = W - Wstart;
    }
    return { tW, tTh, tPush, net }; };
    // the sweep is the slow part: keep it for each set of dimensions
    const key = [z, Rt, Rr, swing, Rp, Lp, strokes, o.fall ?? 40].join(','), sw = MEMO.get(key) || sweep(); MEMO.set(key, sw);
    const { tW, tTh, tPush, net } = sw;
    const look = (tab, t) => { const f = mod(t, Tper) / Tper * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tab[i] * (1 - u) + tab[i + 1] * u; };
    const Wt = t => look(tW, t) + net * Math.floor(t / Tper), Th = t => look(tTh, t), pushing = t => tPush[Math.round(mod(t, Tper) / Tper * N)] === 1;
    m.baseSpeed = o.speed ?? 1.1;

    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'toothed wheel';
    m.draw(wheel, R => { R.poly(outline, 'brass', 1.1); R.circle(0, 0, Rr - 4.5, null, 0.8); R.line(4.5, 0, Rr - 4.5, 0, 1.4); });
    m.script(wheel, t => ({ x: 0, y: 0, a: Wt(t) }));
    const pw = m.kin(0, Rp, 0, 2); pw.label = 'pawl';
    // seen turned over (mirrored across its own length) when it works on the left; while being thrown over it turns about its length
    const flipY = t => mode(t).flip;
    m.draw(pw, R => { const g = R.g; g.save(); g.scale(1, flipY(m.phase())); R.poly(pawl, 'steel', 1.1); g.restore(); R.circle(0, 0, 2.6, 'steel', 1); });
    m.script(pw, t => { const P = rot([0, Rp], lamAt(t)); return { x: P[0], y: P[1], a: Th(t) }; });
    const lever = m.kin(0, 0, 0, 3); lever.label = 'elbow lever';
    m.draw(lever, R => { const g = R.g; g.beginPath(); g.moveTo(-6.5, 0); g.lineTo(-3.4, Rp); g.arc(0, Rp, 3.4, PI, 0, true); g.lineTo(6.5, 3); g.lineTo(La, 2.6); g.arc(La, 0, 2.6, PI / 2, -PI / 2, true); g.lineTo(5, -6.6); g.arc(0, 0, 6.7, -0.9, PI, true); g.closePath(); R.fillStroke('iron', 1.2);
      R.circle(0, 0, 4.2, 'iron', 1); R.circle(0, 0, 2.2, 'paper', 1); R.circle(La, 0, 1.2, 'paper', 1); R.circle(0, Rp, R.lw(3.2), 'paper', 1); R.circle(0, Rp, R.lw(1.2), 'ink', 0.5); });
    m.script(lever, t => ({ x: 0, y: 0, a: lamAt(t) }));
    m.drawOver(R => { const t = m.phase(), pin = rot([La, 0], lamAt(t)), top = [La, pin[1] + Math.sqrt(Lr * Lr - (La - pin[0]) ** 2)], g = R.g;
      g.save(); g.translate(pin[0], pin[1]); g.rotate(Math.atan2(top[1] - pin[1], top[0] - pin[0])); R.link(Lr + 8, 3.4, 'steel', [0], null, []); g.restore(); R.circle(pin[0], pin[1], R.lw(3.2), 'paper', 1);
      for (const s of [-1, 1]) { R.rect(La + s * 2.6 - (s < 0 ? 1.4 : 0), 26, 1.4, 10, 'paper', 1); R.hatchRect(La + s * 2.6 - (s < 0 ? 1.4 : 0), 26, 1.4, 10, 1); }
      const md = mode(t), up = Math.sin(t) < 0;
      R.text(md.throwing ? 'the pawl is thrown over to its other side' : md.to > 0 ? (up ? 'rod up: the pawl rides back over a tooth' : 'rod down: the pawl feeds the wheel clockwise') : (up ? 'rod up: the pawl feeds the wheel anticlockwise' : 'rod down: the pawl rides back over a tooth'), 0, -Rt - 6, { size: 10.5 }); });

    // checks
    const state = t => { const to = mode(t).to, th = Th(t); return { L: to * lamAt(t), Wc: to * Wt(t), thc: to > 0 ? th : PI - th }; };
    m.touch('the pawl never cuts into the teeth', mm => { const t = mm.phase(); if (Math.abs(flipY(t)) < 1) return 0; const q = state(t); return hits(q.L, q.Wc, q.thc, 0.08) ? 1 : 0; }, 0.5);
    m.touch('while feeding, the pawl bears on a tooth', mm => { const t = mm.phase(); if (!pushing(t) || !pushing(t - 0.02)) return 0; const q = state(t); return hits(q.L, q.Wc + 0.004, q.thc) ? 0 : 1; }, 0.5);
    for (const s of [1, -1]) m.rel('while feeding ' + (s > 0 ? 'clockwise' : 'anticlockwise') + ', the wheel turns with the lever', mm => lamAt(mm.phase()), wheel, 1, 0.02, mm => mode(mm.phase()).to === s && pushing(mm.phase()) && pushing(mm.phase() - 0.03));
    for (const s of [1, -1]) m.rel('the wheel stands while the pawl rides back', mm => lamAt(mm.phase()), wheel, 0, 0.02, mm => { const t = mm.phase(); return Math.sin(t) * s < 0 && !pushing(t) && !pushing(t - 0.05) && !pushing(t + 0.05); });
    const per = n => (Wt(n * TAU) - Wt((n - 1) * TAU)) / p;
    m.measure('Feed per stroke', () => { const c = Math.floor(m.phase() / TAU), v = Math.abs(per(c)) > 0.01 ? per(c) : per(c - 1); return Math.abs(v).toFixed(2) + ' tooth, ' + (v < 0 ? 'clockwise' : 'anticlockwise'); }); // the last feed made
    m.touch('as many teeth are fed one way as the other: the wheel comes back to where it began', () => net / p, 0.02);
    m.analysis = {
      force: false, // no force block: the input is the cycle (one turn of it is a stroke down and up of the rod, with the pawl thrown over between), not the rod’s own travel
 input: { label: 'Rod (one turn = one stroke down and up)', unit: '°', fn: mm => mm.phase() * 180 / PI }, outputs: [{ label: 'Toothed wheel', unit: '°', fn: mm => Wt(mm.phase()) * 180 / PI }], keys: ['dwell', 'travel'], cycle: Tper,
      notes: ['The whole cycle: ' + strokes + (strokes > 1 ? ' feeds' : ' feed') + ' with the pawl on the right, the pawl thrown over, as many on the left, thrown back. On a planing machine the pawl is left on one side for the whole of a cut.'] };
    m.setView(-Rt - 4, -Rt - 10, La + 8, Rp + 10);
  };
  S[155] = m => pawlLever(m.params)(m);
  S[155].params = [
    { key: 'z', label: 'Teeth on the wheel', min: 20, max: 28, step: 1, value: 24, unit: '' },
    { key: 'swing', label: 'Lever swing, in teeth', min: 1.15, max: 1.45, step: 0.05, value: 1.25, unit: '' },
    { key: 'strokes', label: 'Feeds each way before the pawl is thrown over', min: 1, max: 4, step: 1, value: 3, unit: '' }
  ];
})();
