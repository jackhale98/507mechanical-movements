/* No. 412: wheel-work in the base of a capstan: spindle wheel, three pinions on a spider, and the barrel's internal wheel. The spider can go round
   one way only, so the drumhead drives the barrel at a third of its speed, or, locked to it, turn for turn; the pawls keep the barrel from going back. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI, GO = window.MechKit.gearOutline;
  /* Brown's figure (a plan of the base): the barrel's internal wheel round the outside, with six notches in its rim; the spindle's wheel in the
     middle; three equal pinions between, carried by a three-armed spider; two pawls pivoted on the right, the upper one pushing against a notch's
     face, the lower one, with a hooked thumb-piece, pulling on the opposite notch. Both stop the barrel turning clockwise.
     Unlocked, the drumhead turns the spindle's wheel clockwise. The pinions push the spider clockwise too, which it cannot do, so they turn on
     their studs and drive the barrel anticlockwise at zs / zr = a third of the speed. Locked, drumhead and barrel go anticlockwise as one and the
     spider, free that way, goes with them. Turned back, the barrel gives way only till a notch meets the pawls; then, unlocked, the pinions roll
     round inside it and carry the spider round, zs / (zs + zr) = a quarter as fast; locked, nothing moves. */
  const memo = new Map(), NOTCH = TAU / 6, WIDE = 0.28;                                       // six notches, each running out to the rim over 16 degrees
  // the rim of radius 1, u past a notch's face (clockwise): the floor runs straight from the face, 0.07 deep, out to the rim
  const DEEP = 0.07, rim1 = u0 => { const u = K.mod(u0 + 1e-6, NOTCH), a = 1 - DEEP; return u < WIDE ? a * Math.sin(WIDE) / (a * Math.sin(u) + Math.sin(WIDE - u)) : 1; };
  /* the pawls, from Brown's figure (parts of the rim's radius, from the centre): pivot, and the outline from the corner that meets the notch's face.
     lift: how far each stands out, for the barrel turned W past a notch: the least at which no part of it enters the rim (a table, over one notch) */
  const PAWLS = [
    { P: [0.873, 1.096], sg: -1, out: [[0, 0.93], [0.08, 1.115], [0.82, 1.135], [0.86, 1.03]] },
    { P: [0.85, -1.067], sg: 1, out: [[0, -0.93], [-0.1, -1.0], [-0.2, -1.09], [-0.27, -1.2], [-0.22, -1.27], [-0.16, -1.22], [-0.13, -1.14], [-0.06, -1.13], [-0.04, -1.2], [0.8, -1.125], [0.8, -1.015], [0, -1.07]] }];
  const gap = (w, f, W) => { const c = Math.cos(f * w.sg), s = Math.sin(f * w.sg); let g = 9; for (const v of w.pts) { const x = w.P[0] + v[0] * c - v[1] * s, y = w.P[1] + v[0] * s + v[1] * c; g = Math.min(g, Math.hypot(x, y) - rim1(PI / 2 - Math.atan2(y, x) + W)); } return g; };
  let ready = false; const NT = 210, TW = Array.from({ length: NT + 1 }, (_, i) => NOTCH * (i <= 150 ? 0.975 * i / 150 : 0.975 + 0.025 * (i - 150) / 60)); // closely over the end, where the pawl drops
  function tables() { if (ready) return; ready = true;
    for (const w of PAWLS) { w.pts = w.out.flatMap((q, i) => { const n = w.out[(i + 1) % w.out.length], k = Math.ceil(Math.hypot(n[0] - q[0], n[1] - q[1]) / 0.03); return Array.from({ length: k }, (_, j) => [q[0] + (n[0] - q[0]) * j / k - w.P[0], q[1] + (n[1] - q[1]) * j / k - w.P[1]]); });
      w.tab = Array.from({ length: NT + 1 }, (_, i) => { const W = Math.min(TW[i], NOTCH - 1e-5); let lo = -0.02, hi = 0.3; for (let k = 0; k < 18; k++) { const f = (lo + hi) / 2; if (gap(w, f, W) < 0) lo = f; else hi = f; } return hi; }); } }
  const cell = W => { const a = K.mod(W + 1e-7, NOTCH), f = a / NOTCH; return [a, Math.min(NT - 1, Math.floor(f < 0.975 ? f / 0.975 * 150 : 150 + (f - 0.975) / 0.025 * 60))]; };
  const drops = (w, W) => { const i = cell(W)[1]; return w.tab[i] - w.tab[i + 1] > 0.004; }; // in the act of dropping: still up
  const lift = (w, W) => { const [a, i] = cell(W); return w.sg * (drops(w, W) ? w.tab[i] : w.tab[i] + (w.tab[i + 1] - w.tab[i]) * (a - TW[i]) / (TW[i + 1] - TW[i])); };
  const mphase = (thA, zA, zB, ang) => ang + PI - (PI - zA * (ang - thA)) / zB;              // external: B's angle for teeth to interleave (mech.js mesh())
  S[412] = m => {
    const { zs, mod, lock } = m.params, one = lock === 2, zp = zs, zr = zs + 2 * zp, rs = mod * zs / 2, rp = mod * zp / 2, rr = mod * zr / 2, d = rs + rp;
    const Rt = (rr + 1.25 * mod + 1.6) / 0.93, ht = DEEP * Rt;                                // the rim, and the depth of a notch
    const key = [zs, mod].join(); if (!memo.has(key)) { memo.set(key, { s: GO(zs, rs, mod), p: GO(zp, rp, mod), r: GO(zr, rr, mod, true) }); if (memo.size > 12) memo.delete(memo.keys().next().value); }
    const O = memo.get(key), angs = [PI * 5 / 6, PI / 6, -PI / 2], p0 = angs.map(a => mphase(0, zs, zp, a));
    const r0 = angs[0] - ((angs[0] - p0[0]) * zp - PI) / zr;                                  // the internal wheel's phase from the first pinion (mech.js, internal case, inverted)
    /* ---- how it stands, and how it moves on when the drumhead is turned by dt (forward: heaving). It depends on which way it was turned before,
       so it is carried along: s spindle's wheel, r barrel, c spider (anticlockwise, from the start), how: what is happening */
    const start = t => one ? { t, s: t, r: t, c: t, how: 'heave' } : { t, s: -t, r: t * zs / zr, c: 0, how: 'heave' };
    const move = (q, dt) => {
      if (Math.abs(dt) < 1e-12) return q; const o = { ...q, t: q.t + dt };
      if (dt > 0) { if (one) { o.s += dt; o.r += dt; o.c += dt; } else { o.s -= dt; o.r += dt * zs / zr; } o.how = 'heave'; return o; }
      const slack = Math.max(0, q.r - Math.floor((q.r + 1e-9) / NOTCH) * NOTCH), k = one ? 1 : zs / zr, back = Math.min(slack, -dt * k), rest = -dt - back / k; // first the barrel, till a notch meets the pawls
      o.r -= back; o.how = rest > 1e-12 ? 'held' : 'back';
      if (one) { o.s -= back; o.c -= back; } else { o.s += -dt; o.c += rest * zs / (zs + zr); }
      return o; };
    tables(); let st = start(0); const at = t => { if (t !== st.t) st = move(st, t - st.t); return st; };
    const seek = m.seek; m.seek = function (t) { st = start(t); return seek.call(this, t); };   // put at a place on the curves (not turned there): as if heaved to it
    m.baseSpeed = 0.9;
    const pin = (q, k) => p0[k] + q.c - (q.s - q.c) * zs / zp, cen = (q, k) => [d * Math.cos(angs[k] + q.c), d * Math.sin(angs[k] + q.c)];
    // the barrel: its internal wheel, and the notched rim
    const edge = []; for (let i = 0; i < 6; i++) { const f = PI / 2 - i * NOTCH; for (const [u, r] of [[0, Rt], [0, Rt - ht]]) edge.push([r * Math.cos(f - u), r * Math.sin(f - u)]);
      edge.push([Rt * Math.cos(f - WIDE), Rt * Math.sin(f - WIDE)]);
      for (let j = 1; j < 20; j++) { const a = f - WIDE - (NOTCH - WIDE) * j / 20; edge.push([Rt * Math.cos(a), Rt * Math.sin(a)]); } }
    const teeth = O.r.map(q => [q[0] * Math.cos(r0) - q[1] * Math.sin(r0), q[0] * Math.sin(r0) + q[1] * Math.cos(r0)]);
    const ring = m.kin(0, 0, 0, 1); ring.label = 'barrel (its internal wheel)';
    m.draw(ring, R => { const g = R.g; R.path(edge); g.moveTo(teeth[0][0], teeth[0][1]); for (const q of teeth) g.lineTo(q[0], q[1]); g.closePath(); R.fillStroke('iron', 1.1); });
    m.script(ring, t => ({ x: 0, y: 0, a: at(t).r }));
    // the spider under the pinions: hollowed between its arms, as Brown draws it
    const star = []; angs.slice().sort((a, b) => a - b).forEach((a, k, A) => { const b = k < 2 ? A[k + 1] : A[0] + TAU, e = 0.72 * rp, C = [d * Math.cos(a), d * Math.sin(a)], D = [d * Math.cos(b), d * Math.sin(b)];
      for (let j = 0; j <= 10; j++) { const f = a - PI / 2 + PI * j / 10; star.push([C[0] + e * Math.cos(f), C[1] + e * Math.sin(f)]); }
      const p = [C[0] + e * Math.cos(a + PI / 2), C[1] + e * Math.sin(a + PI / 2)], q = [D[0] + e * Math.cos(b - PI / 2), D[1] + e * Math.sin(b - PI / 2)], h = (a + b) / 2, M = 0.68 * d;
      const c = [2 * M * Math.cos(h) - (p[0] + q[0]) / 2, 2 * M * Math.sin(h) - (p[1] + q[1]) / 2];
      for (let j = 1; j < 14; j++) { const f = j / 14; star.push([0, 1].map(i => (1 - f) * (1 - f) * p[i] + 2 * f * (1 - f) * c[i] + f * f * q[i])); } });
    const spider = m.kin(0, 0, 0, 1.5); spider.label = 'spider carrying the pinions';
    m.draw(spider, R => R.poly(star, 'wood', 1.1)); m.script(spider, t => ({ x: 0, y: 0, a: at(t).c }));
    const sun = m.kin(0, 0, 0, 2); sun.label = 'spindle wheel (with the drumhead)';
    m.draw(sun, R => { R.gearBody(O.s, rs, mod, 'steel', 'solid', 1.6); R.rect(-1.6, -1.6, 3.2, 3.2, 'iron', 0.9); });
    m.script(sun, t => ({ x: 0, y: 0, a: at(t).s }));
    const pins = angs.map((a, k) => { const c0 = cen(st, k), p = m.kin(c0[0], c0[1], 0, 2); p.label = 'pinion on the spider';
      m.draw(p, R => R.gearBody(O.p, rp, mod, 'brass', 'solid', 1.2)); m.script(p, t => { const q = at(t), c = cen(q, k); return { x: c[0], y: c[1], a: pin(q, k) }; }); m.addPin(p, spider, c0[0], c0[1]); return p; });
    m.addPin(sun, m.ground, 0, 0);
    const u = Rt; PAWLS.forEach((w, k) => { const P = w.P.map(v => v * u), out = w.out.map(q => [q[0] * u - P[0], q[1] * u - P[1]]), p = m.kin(P[0], P[1], 0, 3); p.label = k ? 'pawl (pulls on its notch)' : 'pawl (pushes on its notch)';
      m.draw(p, R => { R.poly(out, 'steel', 1.1); R.circle(0, 0, 0.1 * u, 'steel', 1.1); R.circle(0, 0, 0.05 * u, 'paper', 0.8); });
      m.script(p, t => ({ x: P[0], y: P[1], a: lift(w, at(t).r) })); m.addPin(p, m.ground, P[0], P[1]); });
    const say = { heave: one ? 'locked: drumhead, barrel and spider go round together' : 'unlocked: three turns of the drumhead, one of the barrel, the other way',
      back: 'turned back: the barrel gives till a notch meets the pawls', held: one ? 'the pawls hold the barrel: locked to it, the drumhead can’t turn back' : 'turned back: the pawls hold the barrel, and the spider goes round' };
    m.drawOver(R => { const q = at(m.phase()), back = q.how !== 'heave', arc = (r, a, w) => R.arrowArc(0, 0, r, a - w, a + w);
      if (!(one && q.how === 'held')) arc(rs * 0.55, 0, (one !== back) ? 0.6 : -0.6);          // the spindle
      if (q.how !== 'held') arc(Rt + 3, PI * 0.95, back ? -0.4 : 0.4);                          // the barrel
      else if (!one) arc(d * 0.78, PI / 2 + q.c, 0.3);                                          // the spider
      R.text(say[q.how], 0, -1.27 * u - 5, { size: 10 }); });
    // ---- what must hold
    const kr = one ? 1 : -zs / zr;
    m.rel(one ? 'locked, the barrel goes with the drumhead' : 'the barrel turns the other way at a third of the drumhead’s speed', sun, ring, kr, 1e-6);
    m.rel(one ? 'the spider goes round with them' : 'the spider stands', sun, spider, one ? 1 : 0, 1e-6);
    // turned forward by f, then back by b: where it ends
    const run = (f, b) => { let q = start(0); for (let i = 0; i < 50; i++) q = move(q, f / 50); for (let i = 0; i < 400; i++) q = move(q, -b / 400); return q; }, F = 1.7 * zr / zs, back = run(F, 12);
    m.touch('turned back, the barrel stops with a notch against the pawls and never passes them', () => { const r = run(F, 12).r; return Math.abs(K.mod(r + NOTCH / 2, NOTCH) - NOTCH / 2) + (r < 0 ? 1 : 0) + Math.abs(run(F, 30).r - r); }, 1e-6);
    if (one) m.touch('locked and turned back, all three stop together', () => { const q = run(F, 30); return Math.abs(q.s - q.r) + Math.abs(q.c - q.r); }, 1e-9);
    else m.touch('turned back against the pawls, the spider goes round zs / (zs + zr) as fast as the drumhead', () => { const a = run(F, 12), b = run(F, 12.4); return (b.c - a.c) / (b.s - a.s) - zs / (zs + zr); }, 1e-6);
    m.touch('pitch circles touch: spindle wheel to pinions (rs + rp), pinions to the internal wheel (rr - rp)', () => Math.abs(rs + rp - d) + Math.abs(rr - rp - d), 1e-9);
    const tooth = (thA, zA, thB, zB, ang, internal) => { const f = internal ? zA * (ang - thA) / TAU - 0.5 - (zB * (ang - thB) / TAU) : zA * (ang - thA) / TAU + zB * (ang + PI - thB) / TAU - 0.5; return Math.abs(K.mod(f + 0.5, 1) - 0.5); };
    const meshes = q => { let e = 0; for (let k = 0; k < 3; k++) e = Math.max(e, tooth(q.s, zs, pin(q, k), zp, angs[k] + q.c, false), tooth(q.r + r0, zr, pin(q, k), zp, angs[k] + q.c, true)); return e; };
    m.touch('teeth interleave at all six meshes, heaving and turned back (tooth of one against a space of the other)', mm => Math.max(meshes(at(mm.phase())), meshes(back)), 1e-6);
    m.touch('each pawl rests on the rim, and no part of it enters', mm => { const W = at(mm.phase()).r; return Rt * Math.max(...PAWLS.map(w => { const g = gap(w, w.sg * lift(w, W), W); return drops(w, W) ? Math.max(0, -g) : Math.abs(g); })); }, 0.05);
    m.measure('Barrel', () => ({ heave: one ? 'turns with the drumhead' : 'turns a third as fast as the drumhead, the other way', back: 'backs till a notch meets the pawls', held: 'held by the pawls' })[at(m.phase()).how]);
    m.measure('Spider', () => { const h = at(m.phase()).how; return one ? (h === 'held' ? 'stands' : 'goes round with the barrel') : h === 'held' ? 'goes round a quarter as fast as the drumhead' : 'stands'; });
    m.setView(-Rt - 6, -1.27 * u - 9, Rt + 6, 1.2 * u + 3);
    m.analysis = {
      input: { label: 'Drumhead (spindle)', unit: '°', fn: mm => mm.phase() * 180 / PI, effort: { value: 1200, label: 'Four men on the bars, 200 N each at 1.5 m' } },
      outputs: [{ label: 'Barrel', unit: '°', fn: mm => at(mm.phase()).r * (one ? 1 : -1) * 180 / PI }],
      keys: ['ratio', 'ma'], ma: { label: 'Purchase (barrel torque ÷ drumhead torque, no friction)', scale: 1 },
      extra: one ? [] : [{ label: 'Turned back, turns of the drumhead to one of the spider', unit: '', reduce: 'value', fn: () => 1 + zr / zs }],
      notes: ['The curves are for heaving. Run backwards, the drawing shows what the pawls allow: the barrel is held, and ' + (one ? 'the drumhead, locked to it, is held too.' : 'the pinions roll round inside it, carrying the spider with them.'),
        'The internal wheel has as many teeth as the spindle’s wheel and two pinions together, so with equal wheels and pinions it has three times as many, and unlocked the bars give three times the purchase.']
    };
  };
  S[412].params = [
    { key: 'lock', label: 'Drumhead', min: 1, max: 2, step: 1, value: 1, unit: '', names: { 1: 'unlocked', 2: 'locked' } },
    { key: 'zs', label: 'Teeth on the spindle wheel and each pinion', min: 9, max: 18, step: 3, value: 12, unit: '' },
    { key: 'mod', label: 'Module', min: 1, max: 1.8, step: 0.1, value: 1.4, unit: 'mm' }
  ];
  S[412].note = 'Brown draws the pinions on a spider but does not say what holds it. Here it can turn one way only, as in Edson’s capstan of 1869 (US patent 96,568), so that it stands for the triple purchase and goes round freely for the single. The notches and pawls are as he draws them; they stop the barrel turning clockwise, so everything goes round the opposite way to his arrows. Press the reverse button to turn the drumhead back.';
})();
