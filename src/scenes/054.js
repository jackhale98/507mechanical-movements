/* No. 54: mangle or star-wheel: a pinion on a radial shaft works on the rungs of an open toothed ring, first on its front face and then, passing through the gap, on its back, so the wheel turns to and fro. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's figure: a wheel whose rim is an open ring of radial bars (rungs) between an inner and an outer hoop; at B, below, a pinion on a
     shaft that points out along a radius, lying across the ring; at A the ring, hoop and all, is shown cut through. Brown says only "for producing
     an alternating rotary motion". Read here as a mangle in which the ring of rungs plays the part of the mangle's rack: the ring is
     broken at one place (A); the pinion, turning steadily, works on the rungs from the front of the wheel and turns it one way; when the
     end of the ring comes to it, it rolls round the last rung and through the gap to the back of the wheel, and works on the same rungs
     from behind, turning the wheel back nearly a whole turn, until the other end of the ring brings it round to the front again. Its
     shaft is free to swing a little (on a universal joint below, as in No. 194) for that.
     The face view (Brown's) cannot show front and back: the pinion is drawn solid in front, in dotted outline behind. Below it, a section through
     the ring at the pinion, opened out flat and seen from below, shows the rungs (cut) and the pinion's teeth working on them. */
  let memo = null;
  function design(p) {
    const key = [p.N, p.z, p.gap].join(','); if (memo && memo.key === key) return memo.D;
    const N = Math.round(p.N), z = Math.round(p.z), g = Math.round(p.gap), Rm = 26, Ri = 22, Ro = 30, dl = TAU / N, s = Rm * dl, rp = z * s / TAU, add = 0.42 * s, rr = 0.17 * s, cl = 0.06 * s;
    const M = N - g, E1 = 0, E2 = (M - 1) * s, Ls = E2 - E1;
    // the pinion's outline (polar, 720 rays), cut by the rungs as it rolls along them: every place a rung takes relative to it, with play
    const NA = 720, r = new Float64Array(NA).fill(rp + add), rc = rr + cl;
    const half = Math.max(3, z / 2); // half a turn of the pinion each way, so that every tooth is cut
    for (let i = -400; i <= 400; i++) { const u = i / 400 * half * s, ps = -u / rp; for (let kk = -Math.ceil(half) - 1; kk <= half + 1; kk++) { const x0 = kk * s - u, y0 = -rp, c = Math.cos(-ps), sn = Math.sin(-ps), x = x0 * c - y0 * sn, y = x0 * sn + y0 * c;
      const d = Math.hypot(x, y), a0 = Math.atan2(y, x), half = Math.asin(Math.min(1, rc / d)), j0 = Math.floor((a0 - half) / TAU * NA), j1 = Math.ceil((a0 + half) / TAU * NA);
      for (let j = j0; j <= j1; j++) { const a = j / NA * TAU, al = x * Math.cos(a) + y * Math.sin(a), pe = -x * Math.sin(a) + y * Math.cos(a); if (Math.abs(pe) >= rc || al <= 0) continue; const e = al - Math.sqrt(rc * rc - pe * pe), k2 = mod(j, NA); if (e < r[k2]) r[k2] = e; } } }
    const out = []; for (let j = 0; j < NA; j++) out.push([r[j] * Math.cos(j / NA * TAU), r[j] * Math.sin(j / NA * TAU)]);
    const inside = (x, y) => { const d = Math.hypot(x, y), a = mod(Math.atan2(y, x), TAU) / TAU * NA, j = Math.floor(a) % NA, u = a - Math.floor(a), ro = r[j] * (1 - u) + r[(j + 1) % NA] * u; return Math.max(0, ro - d); };
    // the cycle, in turns of the pinion (psi, steady): front run, round the far end, back run, round the near end
    const Tf = Ls / rp, T = 2 * Tf + TAU;
    const state = ps => { const q = mod(ps, T); let u, zz, W, seg;
      if (q < Tf) { u = E1 + rp * q; zz = rp; W = -u; seg = 0; }
      else if (q < Tf + PI) { const b = q - Tf; u = E2 + rp * Math.sin(b); zz = rp * Math.cos(b); W = -E2; seg = 1; }
      else if (q < 2 * Tf + PI) { u = E2 - rp * (q - Tf - PI); zz = -rp; W = -u; seg = 2; }
      else { const b = q - 2 * Tf - PI; u = E1 - rp * Math.sin(b); zz = -rp * Math.cos(b); W = -E1; seg = 3; }
      return { u, z: zz, W, seg, U: u + W }; };
    memo = { key, D: { N, z, g, Rm, Ri, Ro, dl, s, rp, add, rr, M, E1, E2, out, inside, state, T, Tf } }; return memo.D;
  }
  S[54] = m => {
    const D = design(m.params), { N, Rm, Ri, Ro, dl, s, rp, add, rr, M, state, T, Tf } = D;
    m.baseSpeed = 3.6;
    const th = ps => state(ps).W / Rm;                       // the wheel's angle (anticlockwise +)
    const yP = -62, scl = Math.min(1, 5.9 / (rp + add));                                  // the opened-out section, below
    // ---- face view: the wheel (hub, four arms, inner hoop, rungs, outer hoop), the gap at A
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'star-wheel';
    m.draw(wheel, R => { const g = R.g;
      // the outer hoop runs only as far as the ring: it is open at A, where the pinion's shaft passes through
      const a0 = -PI / 2 - 0.5 * dl, a1 = -PI / 2 + (M - 0.5) * dl, hoop = K.arcPts(0, 0, Ro + 2, a0, a1, 120).concat(K.arcPts(0, 0, Ro, a1, a0, 120));
      R.poly(hoop, 'iron', 1.2); R.circle(0, 0, Ri, 'iron', 1.1); R.circle(0, 0, Ri - 2, 'paper', 1);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * PI / 2 + PI / 4); R.rect(4.5, -1.1, Ri - 6, 2.2, 'iron', 1); g.restore(); }
      R.circle(0, 0, 6, 'iron', 1.1); R.circle(0, 0, 3.4, 'steel', 1); R.hatchPoly(K.arcPts(0, 0, 3.4, 0, TAU, 20), 1);
      for (let k = 0; k < M; k++) { const a = -PI / 2 + k * dl; g.save(); g.rotate(a); R.rect(Ri, -rr, Ro - Ri, 2 * rr, 'ink', 0.4); g.restore(); }
      // the ends of the ring at the gap, cut through (Brown's A)
      for (const a of [-PI / 2 - dl * 0.5, -PI / 2 + (M - 0.5) * dl]) { g.save(); g.rotate(a); R.rect(Ri, -0.35, Ro - Ri, 0.7, 'iron', 0.8); g.restore(); }
    });
    m.script(wheel, ps => ({ x: 0, y: 0, a: th(ps) }));
    const pin = { len: Ro - Ri + 3, w: 2 * (rp + add) };
    const drawPinion = (R, ps, behind) => { const st = state(ps), a = -PI / 2 + st.U / Rm, g = R.g, c = [(Ri - 1.5 + pin.len / 2) * Math.cos(a), (Ri - 1.5 + pin.len / 2) * Math.sin(a)];
      g.save(); g.translate(c[0], c[1]); g.rotate(a + PI / 2); if (behind) { g.globalAlpha = 0.55; g.setLineDash([R.lw(4), R.lw(3)]); }
      if (behind) { g.beginPath(); g.rect(-pin.w / 2, -pin.len / 2, pin.w, pin.len); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(1.2); g.stroke(); }
      else K.drumSide(R, 0, 0, pin.len, pin.w, -ps, { vertical: true, r: rp, teeth: true, pitch: s, shaft: false, fill: 'steel' });
      g.restore();
      // the shaft, out to its universal joint below
      const J = [0, -Ro - 13], e = [(Ri - 1.5 + pin.len) * Math.cos(a), (Ri - 1.5 + pin.len) * Math.sin(a)];
      if (behind) { g.save(); g.globalAlpha = 0.55; g.setLineDash([R.lw(4), R.lw(3)]); } R.line(e[0], e[1], J[0], J[1], 2.2); R.line(e[0], e[1], J[0], J[1], 1.2, 'steel'); if (behind) g.restore(); };
    m.drawUnder(R => { R.circle(0, -Ro - 13, 1.6, 'iron', 1); R.text('B', 4, -Ro - 13, { size: 12 }); });
    m.drawOver(R => { const ps = m.phase(), st = state(ps), W = st.W, g = R.g;
      drawPinion(R, ps, st.z < 0);
      const aA = th(ps) - PI / 2 - dl * 0.5 - (D.g - 1) * dl * 0.5; R.text('A', (Ro + 6) * Math.cos(aA), (Ro + 6) * Math.sin(aA), { size: 12 });
      R.arrowArc(0, 0, Ro + 4, st.seg === 0 ? PI * 0.62 : PI * 0.38, st.seg === 0 ? PI * 0.38 : PI * 0.62, (st.seg === 0 || st.seg === 2) ? 'accent' : 'faint');
      // ---- the section through the ring at the pinion, opened out (u along, front up)
      const half = 24; g.save(); g.beginPath(); g.rect(-half, yP - 12, 2 * half, 24); g.clip();
      R.line(-half, yP, half, yP, 0.6, 'faint');
      for (let kk = -Math.ceil(D.N / 2); kk <= D.N; kk++) { const k = mod(kk, D.N); if (k >= M) continue; const x = (kk * s + W) * scl; if (Math.abs(x) > half + 2) continue; R.circle(x, yP, rr * scl, 'ink', 0.6); }
      g.save(); g.translate(st.U * scl, yP + st.z * scl); g.rotate(-ps); g.scale(scl, scl); R.poly(D.out, 'steel', 1.1); R.circle(0, 0, 0.9, 'paper', 0.9); R.line(0, 0, 0, 0.6 * rp, 1.2); g.restore();
      g.restore(); R.rect(-half, yP - 12, 2 * half, 24, null, 0.8);
      R.text('front', -half + 4.5, yP + 9, { size: 8.5 }); R.text('back', -half + 4.5, yP - 9.5, { size: 8.5 });
      R.text('section at B, opened out', 0, yP + 14.5, { size: 9 });
    });
    // ---- what must hold
    m.rel('working on the front, the wheel turns clockwise, rp/Rm of the pinion', () => m.phase(), () => th(m.phase()), -rp / Rm, 1e-6, mm => state(mm.phase()).seg === 0);
    m.rel('working on the back, it turns anticlockwise at the same rate', () => m.phase(), () => th(m.phase()), rp / Rm, 1e-6, mm => state(mm.phase()).seg === 2);
    m.rel('rounding an end of the ring, the wheel stands', () => m.phase(), () => th(m.phase()), 0, 1e-6, mm => state(mm.phase()).seg % 2 === 1);
    m.touch('no rung is ever inside the pinion', mm => { const ps = mm.phase(), st = state(ps); let d = 0; const c = Math.cos(ps), sn = Math.sin(ps);   // pinion frame: rotate by +ps
      for (let k = 0; k < 2 * M; k++) { const x = (k % M) * s - (k >= M ? N * s : 0) + st.W - st.U, y = -st.z; if (Math.abs(x) > rp + D.add + rr + 1) continue;
        for (let i = 0; i < 12; i++) { const px = x + rr * Math.cos(i / 12 * TAU), py = y + rr * Math.sin(i / 12 * TAU); d = Math.max(d, D.inside(px * c - py * sn, px * sn + py * c)); } } return d; }, 0.02);
    m.touch('the pinion’s pitch circle runs on the rungs’ centre line (front or back) or round an end rung', mm => { const st = state(mm.phase()); const E = st.seg === 1 ? D.E2 : D.E1;
      return st.seg % 2 === 0 ? Math.abs(Math.abs(st.z) - rp) : Math.abs(Math.hypot(st.u - E, st.z) - rp); }, 1e-9);
    m.touch('the wheel goes back to where it began each cycle', mm => Math.abs(th(mm.phase() + T) - th(mm.phase())), 1e-9);
    m.measure('Wheel', mm => ['clockwise (pinion in front)', 'standing: pinion passing to the back', 'anticlockwise (pinion behind)', 'standing: pinion passing to the front'][state(mm.phase()).seg]);
    m.setView(-Ro - 9, yP - 17, Ro + 9, Ro + 8);
    const swing = (D.E2 - D.E1) / Rm * 180 / PI;
    m.analysis = {
      input: { label: 'Pinion', unit: '°', fn: mm => mm.phase() * 180 / PI }, cycle: T,
      outputs: [{ label: 'Star-wheel', unit: '°', fn: mm => th(mm.phase()) * 180 / PI }],
      keys: ['travel', 'ratio', 'dwell'],
      extra: [{ label: 'Swing of the wheel each way', unit: '°', reduce: 'value', fn: () => swing, digits: 0 }],
      notes: ['The wheel turns ' + swing.toFixed(0) + '° one way and back, at the same speed both ways (the pinion works at the same radius on each face), standing while the pinion rounds each end of the ring.']
    };
  };
  S[54].note = 'Brown says only that it gives an alternating motion. It is read as a mangle: the ring of rungs and its outer hoop are broken at A, and the pinion, whose shaft can swing, works on the rungs from the front, rounds the last rung through the gap and works on them from behind, so the wheel turns nearly a full turn each way. The section below the wheel, opened out flat, shows what the face view cannot.';
  S[54].params = [
    { key: 'N', label: 'Rung spaces round the ring', min: 24, max: 48, step: 1, value: 40, unit: '' },
    { key: 'z', label: 'Teeth on the pinion', min: 5, max: 10, step: 1, value: 6, unit: '' },
    { key: 'gap', label: 'Rungs left out at the gap', min: 2, max: 6, step: 1, value: 3, unit: '' }
  ];
  S[54].feasible = p => { const s = 26 * TAU / p.N, rp = p.z * s / TAU; return (p.gap + 1) * s < 2 * rp + 0.42 * s + 0.17 * s + 0.4 ? 'The gap is too narrow for the pinion to pass round the end of the ring.' : rp + 0.42 * s > 9.4 ? 'The pinion is too large for the ring.' : null; };
})();
