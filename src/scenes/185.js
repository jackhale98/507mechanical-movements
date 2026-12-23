/* No. 185: Stephenson's link motion: two eccentrics work a curved slotted link that the hand lever raises or lowers; the die in its slot works the valve through a rocker. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;

  /* Brown's arrangement, seen from the side: the crank shaft with its two eccentrics at the right, the two eccentric rods running left to
     the ends of the link (forward eccentric to the upper end, backward to the lower). The link is hung by a hanger from the short arm of the
     reversing lever, whose long handle at the left is held in the notches of a quadrant. The die (slide) in the slot is pinned to the lower
     arm of a rocker on a fixed bracket; the rocker's upper arm works the valve rod, whose stem enters the steam chest through a gland.
     The link's slot is an arc of radius equal to the eccentric rods, concave toward the shaft, as in practice.
     Every pose is solved exactly from the crank angle and the lever setting: the link from the two rod lengths and the hanger (Newton on
     three equations), the die from the rocker circle and the slot arc. The eccentrics are set at right angles to the crank without angular
     advance (o.adv), so that with the die at mid-link the valve is (almost) at rest, as Brown says (what little it moves comes from the angularity of
     the open rods, as in a real engine); the lever steps through five notches,
     a turn and a half on each. */
  const CACHE = new Map();
  const linkMotion = (o = {}) => m => {
    const e = o.e ?? 3.5, adv = (o.advDeg ?? 0) * PI / 180, L = o.L ?? 42, O = o.O ?? [4 + L, -16], c = o.c ?? 7.8, Rl = o.Rl ?? L, dS = o.dS ?? 0;
    const H = o.H ?? [-24, 17], Ls = o.Ls ?? 28, Lh = o.Lh ?? 33.5, Lhd = o.Lhandle ?? 38;
    const Rp = o.Rp ?? [-4, 0.5], Ld = o.Ld ?? 18.8, Lu = o.Lu ?? 9, yV = o.yV ?? 8.5, Lv = o.Lv ?? 6, rs = o.rs ?? 6;
    const uMax = c - 1.6, uFull = uMax - 0.15 /* full gear leaves the die this clear of the slot's end */, hold = 1.5 * TAU, move = 0.5 * TAU, seq = [2, 1, 0, -1, -2, -1, 0, 1];
    m.baseSpeed = o.speed ?? 2.6;
    const arc = u => [Rl - Rl * Math.cos(u / Rl), Rl * Math.sin(u / Rl)]; // slot centre line in the link's frame, u = arc length from the middle
    const TL = arc(c), BL = arc(-c), SL = [-dS, 0];
    const W = (st, p) => [st[0] + Math.cos(st[2]) * p[0] - Math.sin(st[2]) * p[1], st[1] + Math.sin(st[2]) * p[0] + Math.cos(st[2]) * p[1]];
    const ecc = th => [[O[0] + e * Math.cos(th + PI / 2 + adv), O[1] + e * Math.sin(th + PI / 2 + adv)], [O[0] + e * Math.cos(th - PI / 2 - adv), O[1] + e * Math.sin(th - PI / 2 - adv)]];
    const hanger = h => [H[0] + Ls * Math.cos(h), H[1] + Ls * Math.sin(h)];
    const res = (st, Ef, Eb, Hp) => { const T = W(st, TL), B = W(st, BL), Sd = W(st, SL);
      return [Math.hypot(T[0] - Ef[0], T[1] - Ef[1]) - L, Math.hypot(B[0] - Eb[0], B[1] - Eb[1]) - L, Math.hypot(Sd[0] - Hp[0], Sd[1] - Hp[1]) - Lh]; };
    const solve3 = (A, b) => { // Cramer's rule
      const det = M => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
      const D = det(A), out = []; for (let j = 0; j < 3; j++) { const Mj = A.map((r, i) => r.map((v, k) => k === j ? b[i] : v)); out.push(det(Mj) / D); } return out; };
    // the whole mechanism at crank angle th and lever angle h
    const pose = (th, h) => {
      const [Ef, Eb] = ecc(th), Hp = hanger(h);
      let st = [(Ef[0] + Eb[0]) / 2 - L, Hp[1] - Lh, 0];
      for (let it = 0; it < 30; it++) { const F = res(st, Ef, Eb, Hp); if (Math.abs(F[0]) + Math.abs(F[1]) + Math.abs(F[2]) < 1e-11) break;
        const J = [[], [], []]; for (let k = 0; k < 3; k++) { const s2 = st.slice(); s2[k] += 1e-6; const F2 = res(s2, Ef, Eb, Hp); for (let i = 0; i < 3; i++) J[i][k] = (F2[i] - F[i]) / 1e-6; }
        const d = solve3(J, F); st = [st[0] - d[0], st[1] - d[1], st[2] - d[2]]; }
      const Cw = W(st, [Rl, 0]);
      const D = K.cc(Rp, Ld, Cw, Rl, 1), D2 = K.cc(Rp, Ld, Cw, Rl, -1), Dd = D[1] < D2[1] ? D : D2; // the die below the rocker fulcrum
      const rho = Math.atan2(Dd[1] - Rp[1], Dd[0] - Rp[0]), U = [Rp[0] - Lu * Math.cos(rho), Rp[1] - Lu * Math.sin(rho)];
      const V = [U[0] - Math.sqrt(Lv * Lv - (U[1] - yV) ** 2), yV];
      const lx = Dd[0] - st[0], ly = Dd[1] - st[1], cl = Math.cos(-st[2]), sl = Math.sin(-st[2]), dl = [lx * cl - ly * sl, lx * sl + ly * cl];
      const u = Rl * Math.atan2(dl[1], Rl - dl[0]);
      return { th, h, Ef, Eb, Hp, st, T: W(st, TL), B: W(st, BL), Sd: W(st, SL), Cw, D: Dd, u, rho, U, V };
    };
    // lever setting for each notch: mid gear puts the die at the middle of the link; full gear brings it to uFull at the worst crank angle
    const key = JSON.stringify([e, adv, L, c, Rl, dS]); let ca = CACHE.get(key);
    const uRange = h => { let lo = 1e9, hi = -1e9; for (let i = 0; i < 24; i++) { const p = pose(i / 24 * TAU, h); lo = Math.min(lo, p.u); hi = Math.max(hi, p.u); } return [lo, hi]; };
    // lever settings (memoised on the dimensions: the bisections cost a few thousand poses)
    if (!ca) { let a = -1.2, b = 0.8; for (let i = 0; i < 22; i++) { const mid = (a + b) / 2, r = uRange(mid); if ((r[0] + r[1]) / 2 > 0) a = mid; else b = mid; }
      const h0 = (a + b) / 2; let lo = 0, hi = 0.8; for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2, r1 = uRange(h0 - mid), r2 = uRange(h0 + mid); if (Math.max(Math.abs(r1[0]), Math.abs(r1[1]), Math.abs(r2[0]), Math.abs(r2[1])) < uFull) lo = mid; else hi = mid; }
      ca = { h0, dh: lo / 2 }; CACHE.set(key, ca); }
    const h0 = ca.h0, dh = ca.dh, hk = k => h0 - k * dh; // lowering the link (lever's short arm down) is forward gear: the die nearer the forward rod's end
    const sched = ph => { const per = hold + move, j = Math.floor(ph / per), f = ph - j * per, k0 = seq[mod(j, seq.length)], k1 = seq[mod(j + 1, seq.length)];
      return f < hold ? { h: hk(k0), k: k0, held: true } : { h: hk(k0) + (hk(k1) - hk(k0)) * smooth((f - hold) / move), k: k0, held: false }; };
    let memo = null; const P = ph => { if (!memo || memo.ph !== ph) memo = { ph, p: pose(ph, sched(ph).h) }; return memo.p; };
    if (!ca.travel) { ca.travel = {}; for (const k of [-2, -1, 0, 1, 2]) { let mn = 1e9, mx = -1e9; for (let i = 0; i < 72; i++) { const v = pose(i / 72 * TAU, hk(k)).V[0]; mn = Math.min(mn, v); mx = Math.max(mx, v); } ca.travel[k] = [mn, mx]; } }
    const travel = ca.travel;

    // ---- fixed work: steam chest and cylinder casing, gland, footplate, the quadrant, brackets
    const q0 = PI + hk(2) - 0.12, q1 = PI + hk(-2) + 0.12, Rq = Lhd - 3;
    m.drawUnder(R => {
      const blk = [[-51, -21], [-21, -21], [-21, 11], [-51, 11]]; R.poly(blk, 'paper', 1.2); R.hatchRect(-51, -21, 30, 32, 1.7); R.poly(blk, null, 1.3);
      R.rect(-31, 5, 10, 6, 'paper', 0); R.line(-31, 5, -21, 5, 0.6); // chest
      R.rect(-21, yV - 3.2, 2.4, 6.4, 'iron', 1.1); R.rect(-18.6, yV - 2.2, 2.8, 4.4, 'steel', 1.1); R.rect(-15.8, yV - 3, 1.4, 6, 'iron', 1); // gland
      R.line(-21, -3.5, 36, -3.5, 1.1); R.line(-21, -4.6, 36, -4.6, 0.6);
      // rocker bracket standing on the footplate
      R.poly([[Rp[0] - 5, -3.5], [Rp[0] + 5, -3.5], [Rp[0] + 2.6, Rp[1] + 0.2], [Rp[0] - 2.6, Rp[1] + 0.2]], 'iron', 1.1);
      // lever bracket on the casing, and the notched quadrant
      R.poly([[H[0] - 5, 11], [H[0] + 5, 11], [H[0] + 2.5, H[1]], [H[0] - 2.5, H[1]]], 'iron', 1.1);
      const g = R.g; g.beginPath(); g.arc(H[0], H[1], Rq + 2.2, q0, q1); g.arc(H[0], H[1], Rq - 1.2, q1, q0, true); g.closePath(); R.fillStroke('iron', 1.1);
      for (const k of [-2, -1, 0, 1, 2]) { const t = PI + hk(k), cx = Math.cos(t), sy = Math.sin(t); R.line(H[0] + (Rq - 1.2) * cx, H[1] + (Rq - 1.2) * sy, H[0] + (Rq + 0.6) * cx, H[1] + (Rq + 0.6) * sy, 2.2); }
    });
    // ---- eccentrics on the shaft: two sheaves keyed at right angles to the (unseen) crank, the backward one behind
    const shaft = m.kin(O[0], O[1], 0, 1); shaft.label = 'crank shaft';
    m.draw(shaft, R => { for (const s of [-1, 1]) { const g = R.g; g.save(); g.rotate(s * (PI / 2 + adv)); R.circle(e, 0, rs, s > 0 ? 'steel' : 'iron', 1.1); R.circle(e, 0, rs - 1.4, null, 0.5); g.restore(); }
      R.circle(0, 0, 2.6, 'iron', 1.1); R.hatchPoly(K.arcPts(0, 0, 2.6, 0, TAU, 20), 0.9); });
    m.script(shaft, ph => ({ x: O[0], y: O[1], a: ph }));
    m.addPin(shaft, m.ground, O[0], O[1]);
    // ---- eccentric rods: strap round the sheave, rod to the link end
    const rod = (which, z) => { const p = m.kin(O[0], O[1], 0, z); p.label = which ? 'backward eccentric rod' : 'forward eccentric rod';
      m.draw(p, R => { const g = R.g, x0 = -(rs + 1.2); g.beginPath(); g.moveTo(x0, -1.6); g.lineTo(-L + 1.2, -0.9); g.arc(-L, 0, 1.6, -0.6, 0.6, true); g.lineTo(-L + 1.2, 0.9); g.lineTo(x0, 1.6); g.closePath();
        R.fillStroke(which ? 'iron' : 'steel', 1.1); R.rect(-L - 1.6, -1.6, 3.2, 3.2, which ? 'iron' : 'steel', 1);
        g.beginPath(); g.arc(0, 0, rs + 1.8, 0, TAU); g.arc(0, 0, rs + 0.2, 0, TAU, true); R.fillStroke(which ? 'iron' : 'steel', 1.1);
        R.rect(rs + 1.2, -1.2, 2, 2.4, which ? 'iron' : 'steel', 0.9); R.circle(-L, 0, 0.9, 'paper', 0.8); });
      m.script(p, ph => { const q = P(ph), E = which ? q.Eb : q.Ef, Tt = which ? q.B : q.T; return { x: E[0], y: E[1], a: Math.atan2(E[1] - Tt[1], E[0] - Tt[0]) }; });
      return p; };
    const rb = rod(1, 2), rf = rod(0, 3);
    // the sheaves show through the straps: redraw them above the rods
    m.drawOver(R => { const th = m.phase(); for (const s of [-1, 1]) { const E = [O[0] + e * Math.cos(th + s * (PI / 2 + adv)), O[1] + e * Math.sin(th + s * (PI / 2 + adv))]; if (s < 0) continue; R.circle(E[0], E[1], rs, 'steel', 1.1); R.circle(E[0], E[1], rs - 1.4, null, 0.5); }
      R.circle(O[0], O[1], 2.6, 'iron', 1.1); R.hatchPoly(K.arcPts(O[0], O[1], 2.6, 0, TAU, 20), 0.9); });
    // ---- the link: a curved bar with its slot, rod pins at the ends and the saddle pin on a lug behind the middle
    const link = m.kin(0, 0, 0, 4); link.label = 'link';
    const outer = [], inner = [], slotA = [], slotB = [], wl = 2.3, ws = 0.95;
    const nrm = u => { const t = u / Rl; return [-Math.cos(t), -Math.sin(t)]; }; // unit normal pointing away from the arc centre (local)
    for (let i = 0; i <= 40; i++) { const u = -c - 1.4 + (2 * c + 2.8) * i / 40, p = arc(u), n = nrm(u); outer.push([p[0] + wl * n[0], p[1] + wl * n[1]]); inner.push([p[0] - wl * n[0], p[1] - wl * n[1]]); }
    for (let i = 0; i <= 30; i++) { const u = -uMax - 0.9 + (2 * uMax + 1.8) * i / 30, p = arc(u), n = nrm(u); slotA.push([p[0] + ws * n[0], p[1] + ws * n[1]]); slotB.push([p[0] - ws * n[0], p[1] - ws * n[1]]); }
    m.draw(link, R => { R.poly([[-dS - 1.6, -2.2], [0, -2.2], [0, 2.2], [-dS - 1.6, 2.2]], 'iron', 1); R.circle(-dS, 0, 1.6, 'iron', 1);
      R.poly(outer.concat(inner.slice().reverse()), 'iron', 1.2); R.poly(slotA.concat(slotB.slice().reverse()), 'paper', 1);
      for (const p of [TL, BL]) R.circle(p[0], p[1], 1.9, 'iron', 1.1); });
    m.script(link, ph => { const q = P(ph); return { x: q.st[0], y: q.st[1], a: q.st[2] }; });
    link.pinsLocal = [TL, BL, SL];
    // ---- the die in the slot, and the rocker
    const die = m.kin(0, 0, 0, 6); die.label = 'die';
    m.draw(die, R => { R.rect(-1.3, -1.1, 2.6, 2.2, 'brass', 1); });
    m.script(die, ph => { const q = P(ph), t = q.st[2] + q.u / Rl; return { x: q.D[0], y: q.D[1], a: t }; });
    const rocker = m.kin(Rp[0], Rp[1], 0, 7); rocker.label = 'rocker';
    m.draw(rocker, R => { R.link(Ld, 2.4, 'steel', [], null, []); const g = R.g; g.save(); g.rotate(PI); R.link(Lu, 2.4, 'steel', [], null, []); g.restore(); R.circle(0, 0, 2, 'steel', 1.1); });
    m.script(rocker, ph => ({ x: Rp[0], y: Rp[1], a: P(ph).rho }));
    m.addPin(rocker, m.ground, Rp[0], Rp[1]); rocker.pinsLocal = [[Ld, 0], [-Lu, 0]];
    // ---- valve rod and stem
    const vrod = m.kin(0, 0, 0, 8); vrod.label = 'valve rod';
    m.draw(vrod, R => R.link(Lv, 1.8, 'steel', [0, Lv], null, []));
    m.script(vrod, ph => { const q = P(ph); return { x: q.V[0], y: q.V[1], a: Math.atan2(q.U[1] - q.V[1], q.U[0] - q.V[0]) }; });
    const stem = m.kin(0, yV, 0, 2); stem.label = 'valve stem';
    m.draw(stem, R => { R.rect(-22, -0.6, 22, 1.2, 'steel', 1); R.rect(-1.6, -1.4, 2.4, 2.8, 'steel', 1); R.rect(-31, -2.2, 7, 4.4, 'brass', 1.1); });
    m.script(stem, ph => ({ x: P(ph).V[0], y: yV, a: 0 }));
    // ---- the reversing lever and hanger
    const lever = m.kin(H[0], H[1], 0, 9); lever.label = 'reversing lever';
    m.draw(lever, R => { const g = R.g; g.beginPath(); g.moveTo(0, -1.2); g.lineTo(Ls, -0.9); g.arc(Ls, 0, 0.9, -PI / 2, PI / 2); g.lineTo(0, 1.2); g.lineTo(-Lhd, 0.6); g.lineTo(-Lhd, -0.6); g.closePath(); R.fillStroke('steel', 1.1);
      R.circle(-Lhd - 1.2, 0, 1.3, 'steel', 1); R.circle(0, 0, 2.6, 'iron', 1.1); R.rect(-Rq - 0.5, -1.6, 2.2, 3.2, 'iron', 0.9); });
    m.script(lever, ph => ({ x: H[0], y: H[1], a: sched(ph).h }));
    m.addPin(lever, m.ground, H[0], H[1]); lever.pinsLocal = [[Ls, 0]];
    const hang = m.kin(0, 0, 0, 5); hang.label = 'hanger';
    m.draw(hang, R => R.link(Lh, 1.8, 'steel', [0, Lh], null, []));
    m.script(hang, ph => { const q = P(ph); return { x: q.Hp[0], y: q.Hp[1], a: Math.atan2(q.Sd[1] - q.Hp[1], q.Sd[0] - q.Hp[0]) }; });

    const names = { 2: 'full forward gear', 1: 'forward, cutting off early', 0: adv > 0.03 ? 'mid gear: the valve moves only by the advance' : 'mid gear: the valve all but stands', '-1': 'backward, cutting off early', '-2': 'full backward gear' };
    /* For legibility the link and die, which are small at the scale of the whole gear, are repeated enlarged in a circle below, with the
       shaft's direction of turning and the names of the parts. */
    const F0 = pose(0, h0).st.slice(0, 2), Mi = 2, Ri = 25, Ci = [F0[0] + 22, -57];
    const redraw = R => { const g = R.g; for (const fn of m.under) { g.save(); fn(R, m); g.restore(); }
      for (const part of m.parts.slice().sort((a, b) => a.z - b.z)) { const bd = part.body, p = bd.getPosition(); g.save(); g.translate(p.x, p.y); g.rotate(bd.getAngle()); R.cur = part;
        const faint = part === rocker || part === hang; if (faint) g.globalAlpha = 0.35; for (const d of part.draws) { g.save(); d(R, m, part); g.restore(); } g.globalAlpha = 1;
        if (part.pinsLocal) for (const [x, y] of part.pinsLocal) { g.save(); g.translate(x, y); R.pinDot(0); g.restore(); } g.restore(); } };
    m.drawOver(R => { const ph = m.phase(), s = sched(ph), g = R.g, F = P(ph).st.slice(0, 2); // the enlarged view follows the link
      R.arrowArc(O[0], O[1], rs + e + 3, -0.6, 0.6, 'accent');
      { const r = 9.5, q = Math.atan2(Ci[1] - F[1], Ci[0] - F[0]), dd = Math.hypot(Ci[0] - F[0], Ci[1] - F[1]), b = Math.asin((Ri - r) / dd);
        g.save(); g.setLineDash([R.lw(4), R.lw(3)]); g.beginPath(); g.arc(F[0], F[1], r, 0, TAU); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(1); g.stroke();
        for (const sg of [1, -1]) { const n = q + sg * (PI / 2 + b); R.line(F[0] + r * Math.cos(n), F[1] + r * Math.sin(n), Ci[0] + Ri * Math.cos(n), Ci[1] + Ri * Math.sin(n), 0.8, 'faint'); } g.restore(); }
      g.save(); g.beginPath(); g.arc(Ci[0], Ci[1], Ri, 0, TAU); g.fillStyle = R.col('paper'); g.fill(); g.clip();
      const px = R.px; R.px = px / Mi; g.translate(Ci[0], Ci[1]); g.scale(Mi, Mi); g.translate(-F[0], -F[1]); redraw(R); R.px = px; g.restore();
      R.circle(Ci[0], Ci[1], Ri, null, 1.6); R.text('link and die, enlarged', Ci[0] - Ri - 3, Ci[1] - 12, { size: 9.5, align: 'right' }); R.text('(rocker and hanger light)', Ci[0] - Ri - 3, Ci[1] - 17.5, { size: 9, align: 'right' });
      R.text('reversing lever', -42, 28, { size: 9.5 }); R.text('hanger', 5.6, 5, { size: 9.5, align: 'left' });
      R.text('eccentric rods', 24, -9.5, { size: 9.5 }); R.text('rocker', Rp[0] - 5.5, -9, { size: 9.5, align: 'right' });
      R.text(s.held ? names[s.k] : 'lever moved to the next notch', -64, -38, { size: 11, align: 'left' }); });
    m.measure('Valve travel', () => { const s = sched(m.phase()); if (!s.held) return '—'; const t = travel[s.k]; return (t[1] - t[0]).toFixed(2) + ' (full gear ' + (travel[2][1] - travel[2][0]).toFixed(2) + ')'; });

    // ---- checks
    m.touch('the eccentric rods and the hanger keep their lengths', mm => { const q = P(mm.phase());
      return Math.max(Math.abs(Math.hypot(q.T[0] - q.Ef[0], q.T[1] - q.Ef[1]) - L), Math.abs(Math.hypot(q.B[0] - q.Eb[0], q.B[1] - q.Eb[1]) - L), Math.abs(Math.hypot(q.Sd[0] - q.Hp[0], q.Sd[1] - q.Hp[1]) - Lh)); }, 1e-4);
    m.touch('the die stays on the centre line of the slot, within its ends', mm => { const q = P(mm.phase()); return Math.abs(Math.hypot(q.D[0] - q.Cw[0], q.D[1] - q.Cw[1]) - Rl) + Math.max(0, Math.abs(q.u) - uMax); }, 1e-3).why = 'The eccentrics throw too far for so short a link: the block would run off the end of its slot.';
    // valve against the forward eccentric's centre: by the rocker it moves the opposite way, scaled by Lu/Ld and by the die's place on the link
    const xE = (mm, k) => ecc(mm.phase())[k][0] - O[0], vx = mm => P(mm.phase()).V[0];
    // compared over the two windows of each turn with the sign of the eccentric's stroke folded out, so the sums do not cancel
    const sg = mm => Math.sign(Math.cos(mm.phase())), vxs = mm => sg(mm) * vx(mm);
    // first-order link theory: the die takes the share (c + u)/2c of the forward rod's motion and (c - u)/2c of the backward one's; with the
    // eccentrics opposite (no advance) that is (u/c) times the forward eccentric's, reversed by the rocker in the ratio Lu/Ld. Compared where
    // the rods' angularity term (in quadrature) has no slope: within 15 degrees of the crank's dead points.
    const steep = mm => Math.abs(Math.cos(mm.phase())) > 0.966;
    for (const k of [2, 1, -1, -2]) { const u = (pose(0, hk(k)).u + pose(PI, hk(k)).u) / 2, kr = -(Lu / Ld) * (u / c);
      const xs = mm => sg(mm) * ((c + u) * xE(mm, 0) + (c - u) * xE(mm, 1)) / (2 * u); // the share of both eccentrics, in terms of the forward one's
      m.rel(names[k].split(',')[0] + ': the valve moves ' + (kr < 0 ? 'against' : 'with') + ' the forward eccentric, ' + Math.abs(kr).toFixed(2) + ' times (link theory, within 15%)', xs, vxs, kr, 0.15, mm => { const s = sched(mm.phase()); return s.held && s.k === k && steep(mm); }); }
    const vmid = (travel[0][0] + travel[0][1]) / 2, full = travel[2][1] - travel[2][0];
    m.touch('mid gear: the valve barely moves (only by the rods\' angularity, under a third of the full-gear travel, and the angular advance)', mm => { const s = sched(mm.phase()); return s.held && s.k === 0 ? Math.max(0, Math.abs(vx(mm) - vmid) - full / 3 / 2 - 1.1 * e * Math.sin(adv) * Lu / Ld) : 0; }, 1e-6);
    m.setView(-66, -83, Math.max(64, O[0] + rs + e + 8), 31);
    const deg = 180 / PI;
    m.analysis = {
      input: { label: 'Crank angle (full forward gear)', unit: '°', fn: mm => mm.phase() * deg },
      outputs: [{ label: 'Valve', unit: 'mm', fn: mm => P(mm.phase()).V[0] - (travel[2][0] + travel[2][1]) / 2 }, { force: false /* no force block: the die's slip in the link: not a load */, label: 'Die in the slot (from the middle)', unit: 'mm', fn: mm => P(mm.phase()).u }],
      keys: ['travel', 'ratio'],
      extra: [{ label: 'Valve travel, half gear', unit: 'mm', reduce: 'value', fn: () => travel[1][1] - travel[1][0] },
        { label: 'Valve travel, mid gear', unit: 'mm', reduce: 'value', fn: () => travel[0][1] - travel[0][0] },
        { label: 'Die slip in the slot, full gear', unit: 'mm', reduce: 'range', fn: mm => P(mm.phase()).u }],
      notes: ['One turn of the crank with the lever in its full-forward notch; the scene then steps the lever through the other notches.']
    };
  };
  S[185] = m => linkMotion(m.params)(m);
  S[185].params = [
    { key: 'e', label: 'Throw of each eccentric', min: 1.5, max: 6, step: 0.1, value: 3.5, unit: 'mm' },
    { key: 'L', label: 'Eccentric rods (and link radius)', min: 30, max: 60, step: 0.5, value: 42, unit: 'mm' },
    { key: 'c', label: 'Half-length of the link', min: 5, max: 11, step: 0.1, value: 7.8, unit: 'mm' },
    { key: 'advDeg', label: 'Angular advance of the eccentrics', min: 0, max: 30, step: 1, value: 0, unit: '°' }
  ];
  S[185].feasible = p => p.e >= p.c - 2.4 ? 'The eccentrics throw too far for so short a link: the block would run off the end of its slot.' : null;
})();
