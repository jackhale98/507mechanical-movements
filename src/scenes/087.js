/* No. 87: a self-reversing motion: a stud on the wheel E, driven from the shaft, throws a weighted lever over, which shifts the clutch D from one loose bevel to the other. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp } = K;
  /* Brown's figure: on a horizontal shaft, the bevel-gears B and C run loose, both driven (opposite ways) by the bevel between them; the
     clutch-box D slides on a feather between them and is in gear with C. At the right the shaft drives the wheel E by a bevel pair;
     a stud on E strikes the bell-crank G, which by the connecting-rod draws the weighted lever F over its upright position; F falls
     over and carries D into gear with B, reversing the shaft and E; the stud then goes nearly all the way round the other way, strikes
     G from the other side and brings F back over, and so on.
     The motion is worked out by stepping it through time once, at build time, and played back from the table, so every pose is a
     function of the phase: E turns at the shaft's speed times its bevel ratio, in the direction set by the clutch; the stud pushes G's
     arm (contact found exactly) until F passes upright; F then falls under its weight to its stop; D follows F; while D is between the
     gears the shaft coasts and slows; when its jaws meet the other gear the shaft is taken the other way. F's fork has play either
     side of D's collar, so D stays in gear until F has passed upright and is carried across only as F falls (without it, D would
     leave its gear, and the shaft stop, before the stud had brought F to the turning point). The cycle is found from the
     run (it repeats exactly: every reversal starts from the same pose). Geometry is laid out as Brown draws it; F's swing is 12 deg
     either side of upright. */
  const G = { Oe: [56, 0], rStud: 1.15, Re: 11, Pg: [41, -15], L1: 17.2, w1: 1.5, L2: 7, off2: 80 * PI / 180, Pf: [0, -27], Lf: 27, Lb: 34, Lr2: 7, dr: -135 * PI / 180, swing: 12 * PI / 180, kE: 4 / 11, wD: 3, jaw: 1.2, w0: 1.6 };
  let memo = null;
  function design(p) {
    const key = p.swing + ',' + p.rS; if (memo && memo.key === key) return memo;
    const { Oe, rStud, Pg, L1, w1, L2, off2, Pf, Lf, Lr2, dr, kE, wD, jaw, w0 } = G, swing = p.swing * PI / 180, rS = p.rS;
    const lamR = PI / 2 - swing, lamL = PI / 2 + swing, gD = Lf * Math.sin(swing) / 2, Ls = gD;   // F's two stops; D's place in gear either side (+gD: C); the fork's free play either side of the collar
    // the four-bar from F's rod arm to G's second arm: lever angle lam -> G's arm-1 angle
    const Q = lam => [Pf[0] + Lr2 * Math.cos(lam + dr), Pf[1] + Lr2 * Math.sin(lam + dr)];
    const a1mid = Math.atan2(Oe[1] - Pg[1], Oe[0] - Pg[0]), A2mid = [Pg[0] + L2 * Math.cos(a1mid + off2), Pg[1] + L2 * Math.sin(a1mid + off2)], q0 = Q(PI / 2), Lrod = Math.hypot(A2mid[0] - q0[0], A2mid[1] - q0[1]);
    const a1 = lam => { const q = Q(lam), cc = K.cc(Pg, L2, q, Lrod, 1), cc2 = K.cc(Pg, L2, q, Lrod, -1); const pick = Math.hypot(cc[0] - A2mid[0], cc[1] - A2mid[1]) < Math.hypot(cc2[0] - A2mid[0], cc2[1] - A2mid[1]) ? cc : cc2;
      return Math.atan2(pick[1] - Pg[1], pick[0] - Pg[0]) - off2; };
    const studAt = e => [Oe[0] + rS * Math.cos(e), Oe[1] + rS * Math.sin(e)];
    // signed clearance between the stud and G's arm 1 (positive: on the arm's left), and whether the stud is alongside the arm
    const side = (lam, e) => { const a = a1(lam), s = studAt(e), dx = s[0] - Pg[0], dy = s[1] - Pg[1], al = dx * Math.cos(a) + dy * Math.sin(a), d = -dx * Math.sin(a) + dy * Math.cos(a); return { d, al }; };
    const need = rStud + w1 / 2;
    // run it: state lam (F), lamV, e (E's angle), eV; clutch from lam
    const dt = 1 / 240, kap = 9, tauC = 0.3, tauE = 0.05;
    let lam = lamR, lamV = 0, e = PI * 0.15, eV = kE * w0, lastCross = [], tab = [], t = 0, contact = 0, xd = gD;
    const fork = l => Lf * Math.cos(l);
    const target = x => { return x > gD - jaw ? kE * w0 : x < -(gD - jaw) ? -kE * w0 : null; };   // E's speed when D is in gear with C (anticlockwise) or B
    for (let i = 0; i < 240 * 90 && lastCross.length < 4; i++) {
      // E: driven by the shaft when D is in gear, else coasting
      const tg = target(xd); eV = tg === null ? eV * Math.exp(-dt / tauC) : tg + (eV - tg) * Math.exp(-dt / tauE);
      e += eV * dt;
      // F: falls under its weight away from upright, rests on its stops
      lamV += -kap * Math.cos(lam) * dt; let ln = lam + lamV * dt;
      if (ln < lamR) { ln = lamR; lamV = 0; } if (ln > lamL) { ln = lamL; lamV = 0; }
      // the stud must not cut G's arm: if it would, F is where the stud puts it (pushed)
      const sd = side(ln, e); contact = 0;
      if (sd.al > 0 && sd.al < L1 + 0.5 && Math.abs(sd.d) < need) {
        const sg = Math.sign(side(lam, e - eV * dt).d) || 1, f = l => side(l, e).d * sg - need;
        let lo = ln, hi = sg * (side(lamL, e).d - side(lamR, e).d) > 0 ? lamL : lamR;
        if (f(hi) < 0) hi = lo; for (let k = 0; k < 50; k++) { const mid = (lo + hi) / 2; if (f(mid) < 0) lo = mid; else hi = mid; }
        const lp = hi; lamV = (lp - lam) / dt; ln = lp; contact = sg; }
      if ((lam - PI / 2) * (ln - PI / 2) <= 0 && lam !== ln) lastCross.push(i + 1);
      lam = ln; xd = clamp(xd, fork(lam) - Ls, fork(lam) + Ls); t += dt; tab.push([lam, e, eV, contact, xd]);
    }
    // one period: from the first upright crossing to the third
    const i0 = lastCross[1], i1 = lastCross[3], P = tab.slice(i0, i1 + 1), Tp = (i1 - i0) * dt;
    const at = ph => { const f = mod(ph, Tp) / dt, i = Math.min(P.length - 2, Math.floor(f)), u = f - i, A = P[i], B = P[i + 1]; return { lam: A[0] + (B[0] - A[0]) * u, e: A[1] + (B[1] - A[1]) * u, eV: A[2] + (B[2] - A[2]) * u, c: A[3], xD: A[4] + (B[4] - A[4]) * u }; };
    // the shaft's angle: E's turned back through the bevel ratio (E anticlockwise when the shaft's near side moves up)
    memo = { key, ok: lastCross.length >= 4, lamR, lamL, gD, Ls, Q, a1, studAt, side, need, at, Tp, fork, Lrod, e0: P[0][1], eSpan: Math.max(...P.map(q => q[1])) - Math.min(...P.map(q => q[1])) }; return memo;
  }
  S[87] = m => {
    const D = design(m.params), { Oe, rStud, Re, Pg, L1, w1, L2, off2, Pf, Lf, Lb, Lr2, dr, kE, wD, jaw, w0 } = G;
    m.baseSpeed = 1;
    const RD = 16, rb = 6, half = Math.atan(rb / RD), rpE = kE * Re, halfE = Math.atan(rpE / Re);
    m.drawOver(R => {
      const t = m.phase(), s = D.at(t), g = R.g, eAng = s.e - D.e0, sh = -eAng / kE, phi = G.w0 * t, x = s.xD, fk = D.fork(s.lam);
      // the driving bevel, face on, behind; the shaft and its bearings
      R.circle(0, 0, RD + 1.6, 'iron', 1.2); R.circle(0, 0, RD - 3.6, 'paper', 1);
      for (let i = 0; i < 40; i++) { const a = phi + i / 40 * TAU; R.line((RD - 3.6) * Math.cos(a), (RD - 3.6) * Math.sin(a), (RD + 1.6) * Math.cos(a), (RD + 1.6) * Math.sin(a), 0.6); }
      for (const bx of [-30, 32]) { R.rect(bx - 2, -10, 4, 8.6, 'iron', 1); R.hatchRect(bx - 4, -12, 8, 2, 1.3); }
      K.drumSide(R, 1, 0, 70, 2.6, -sh, { r: 1.3, fill: 'steel', shaft: false });
      // B and C, loose on the shaft, meshing with the driver's face (B turns with it one way, C the other), their hubs with jaws
      g.save(); K.bevelElev(R, [-1, 0], half, RD * 0.82 / Math.cos(half), RD * 1.12 / Math.cos(half), 18, phi, 'brass'); K.bevelElev(R, [1, 0], half, RD * 0.82 / Math.cos(half), RD * 1.12 / Math.cos(half), 18, -phi, 'brass'); g.restore();
      const hb = -(D.gD + wD + jaw), hc = D.gD + wD + jaw;
      R.rect(-RD * 0.82, -4, RD * 0.82 + hb, 8, 'brass', 1); K.jawFace(R, hb, 1, jaw, 4, phi, 4, false, 'brass');
      R.rect(hc, -4, RD * 0.82 - hc, 8, 'brass', 1); K.jawFace(R, hc, -1, jaw, 4, -phi, 4, false, 'brass');
      // D, on its feather, jaws both sides; its collar and F's fork
      R.rect(x - wD, -4.4, 2 * wD, 8.8, 'iron', 1); K.jawFace(R, x - wD, -1, jaw, 4.4, sh, 4, true, 'iron'); K.jawFace(R, x + wD, 1, jaw, 4.4, sh, 4, true, 'iron');
      R.rect(x - 1, -5.4, 2, 10.8, 'steel', 0.9); for (const sg of [-1, 1]) R.rect(fk + sg * (D.Ls + 1) - (sg > 0 ? 0 : 0.9), -6.4, 0.9, 3.2, 'iron', 0.9);   // the fork's two prongs, with play either side of the collar
      // E with its stud, the bevel pinion on the shaft's end
      g.save(); g.translate(Oe[0], Oe[1]); g.rotate(eAng); R.circle(0, 0, Re + 1.2, 'brass', 1.1); R.circle(0, 0, Re - 2.4, 'paper', 1); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2); R.rect(0, -0.8, Re - 2.4, 1.6, 'brass', 0.9); g.restore(); }
      for (let i = 0; i < 32; i++) { const a = i / 32 * TAU; R.line((Re - 2.4) * Math.cos(a), (Re - 2.4) * Math.sin(a), (Re + 1.2) * Math.cos(a), (Re + 1.2) * Math.sin(a), 0.5); }
      R.circle(0, 0, 3, 'brass', 1); R.circle(0, 0, 1.4, 'paper', 1); g.restore();
      const st = D.studAt(s.e); R.circle(st[0], st[1], rStud, 'steel', 1.1); R.circle(st[0], st[1], 0.45, 'paper', 0.8);
      g.save(); g.translate(Oe[0], 0); K.bevelElev(R, [-1, 0], halfE, Re * 0.78 / Math.cos(halfE), Re * 1.08 / Math.cos(halfE), 10, sh, 'steel'); g.restore();
      // G: pivot, arm 1 (struck by the stud), arm 2 to the rod
      const a1 = D.a1(s.lam), A1 = [Pg[0] + L1 * Math.cos(a1), Pg[1] + L1 * Math.sin(a1)], A2 = [Pg[0] + L2 * Math.cos(a1 + off2), Pg[1] + L2 * Math.sin(a1 + off2)];
      g.save(); g.translate(Pg[0], Pg[1]); g.rotate(a1); R.link(L1, w1, 'steel', [0], null, []); g.rotate(off2); R.link(L2, 2, 'steel', [0, L2], null, []); g.restore(); R.pinAt(Pg[0], Pg[1]);
      // the connecting-rod, and F: lever through D's collar to the ball, with the arm the rod works
      const q = D.Q(s.lam); g.save(); g.translate(q[0], q[1]); g.rotate(Math.atan2(A2[1] - q[1], A2[0] - q[0])); R.link(D.Lrod, 1.4, 'steel', [0, D.Lrod], null, []); g.restore();
      g.save(); g.translate(Pf[0], Pf[1]); g.rotate(s.lam); R.link(Lb, 2, 'iron', [0], null, []); R.circle(Lb, 0, 3.6, 'iron', 1.2); g.rotate(G.dr); R.link(Lr2, 2, 'iron', [0, Lr2], null, []); g.restore();
      R.pinAt(Pf[0], Pf[1]);
      R.text('B', -RD - 5, 8, { size: 12 }); R.text('C', RD + 4, 8, { size: 12 }); R.text('D', x, 7.2, { size: 11 }); R.text('E', Oe[0] + Re + 3, Re, { size: 12 }); R.text('G', Pg[0] - 4, Pg[1] - 2, { size: 12 });
      const fb = [Pf[0] + Lb * Math.cos(s.lam), Pf[1] + Lb * Math.sin(s.lam)]; R.text('F', fb[0] + 6, fb[1] + 3, { size: 12 });
      R.arrowArc(Oe[0], Oe[1], Re + 3, s.eV > 0 ? PI * 0.2 : PI * 0.8, s.eV > 0 ? PI * 0.8 : PI * 0.2);
      R.text(x > D.gD - jaw ? 'D in gear with C' : x < -(D.gD - jaw) ? 'D in gear with B: reversed' : 'D crossing over: the shaft coasts', 14, 21, { size: 10 });
    });
    // ---- what must hold
    const st = () => D.at(m.phase());
    m.touch('the stud never cuts into G’s arm', () => { const s = st(), sd = D.side(s.lam, s.e); return sd.al > 0 && sd.al < L1 ? Math.max(0, D.need - Math.abs(sd.d)) : 0; }, 0.02);
    m.touch('while the stud pushes, it bears on the arm', () => { const s = st(); if (!s.c) return 0; return Math.abs(Math.abs(D.side(s.lam, s.e).d) - D.need); }, 0.02);
    m.touch('F stays within its stops, 12° either side of upright', () => Math.max(0, D.lamR - st().lam - 1e-9, st().lam - D.lamL - 1e-9), 1e-9);
    m.rel('D in gear with C: E turns anticlockwise at the bevel ratio', () => G.w0 * m.phase(), () => st().e, kE, 0.01, () => st().xD > D.gD - jaw && Math.abs(st().eV - kE * w0) < 1e-3);
    m.rel('D in gear with B: E turns clockwise at the same rate', () => G.w0 * m.phase(), () => st().e, -kE, 0.01, () => st().xD < -(D.gD - jaw) && Math.abs(st().eV + kE * w0) < 1e-3);
    m.measure('E swings', () => (D.eSpan * 180 / PI).toFixed(0) + '° each way');
    m.setView(-34, -38, 72, 24);
    m.analysis = {
      force: false, // no force block: E only trips the bell crank, and the weighted lever F falls over by its own weight; neither carries the shaft’s load

      input: { label: 'Driving bevel', unit: '°', fn: mm => G.w0 * mm.phase() * 180 / PI }, cycle: D.Tp,
      outputs: [{ label: 'E', unit: '°', fn: mm => (D.at(mm.phase()).e - D.e0) * 180 / PI }, { label: 'Weighted lever F (from upright)', unit: '°', fn: mm => (D.at(mm.phase()).lam - PI / 2) * 180 / PI }],
      keys: ['travel', 'dwell'],
      notes: ['E (and the shaft) swing ' + (D.eSpan * 180 / PI).toFixed(0) + '° one way and back again; each reversal takes the time F needs to fall and D to cross from one gear to the other, the shaft coasting meanwhile.']
    };
  };
  S[87].params = [
    { key: 'swing', label: 'Swing of F either side of upright', min: 8, max: 16, step: 0.5, value: 12, unit: '°' },
    { key: 'rS', label: 'Radius of the stud on E', min: 6.5, max: 8.8, step: 0.1, value: 7.6, unit: 'mm' }
  ];
  S[87].feasible = p => { const D = design(p); return D.ok ? null : 'With these settings the stud cannot throw F over: it would jam against G.'; };
  S[87].note = 'Brown gives no dimensions; the lever F swings 12° either side of upright between stops, and the bevel ratio to E is 4 : 11. F’s fork is given play either side of the clutch’s collar, so D stays in gear until F passes upright and is thrown across as F falls; while D crosses between B and C the shaft runs free and slows.';
})();
