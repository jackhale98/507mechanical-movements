/* No. 455: old rotary pump: a drum carrying hinged flaps turns in a round casing; an abutment between outlet and inlet folds the flaps down as they pass. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  const rh = 16, D2 = PI / 180, inl = [-122 * D2, -98 * D2], out = [20 * D2, 46 * D2], Tr = 50 * D2, Rest = 14 * D2;
  // each flap's opening is a smooth function of where its hinge is: open against the casing, folded smoothly as it passes the
  // abutment and opened again; the abutment is then everything the flaps never sweep, so its ramps press on the flaps' backs
  const geom = (Rc, Lf) => { const rA = rh + 0.5, cb = r => (r * r - rh * rh - Lf * Lf) / (2 * rh * Lf);
    if (Math.abs(cb(Rc)) > 1 || Math.abs(cb(rA)) > 1) return null;
    const aO = 2 * PI / 3 - Math.acos(cb(Rc)), aC = 2 * PI / 3 - Math.acos(cb(rA));
    const tipAt = (v, al) => { const d = v - 2 * PI / 3 + al; return [rh * Math.cos(v) + Lf * Math.cos(d), rh * Math.sin(v) + Lf * Math.sin(d)]; };
    const dO = -Math.atan2(tipAt(0, aO)[1], tipAt(0, aO)[0]);       // how far the open tip leads its hinge
    const e0 = out[0] + dO - 1 * D2, e1 = e0 - Tr, x0 = e1 - Rest, x1 = x0 - Tr;
    const al = v => { const h = K.wrap(v); if (h <= e0 && h >= e1) return aO + (aC - aO) * K.smooth((e0 - h) / Tr); if (h < e1 && h >= x0) return aC; if (h < x0 && h >= x1) return aC + (aO - aC) * K.smooth((x0 - h) / Tr); return aO; };
    // (only the flaps near the abutment need sweeping: elsewhere every flap stands open with its tip on the casing)
    const NB = 1800, env = new Float64Array(NB), bw = TAU / NB, cs = [], sn = [], vA = e0 + 40 * D2, vB = x1 - 40 * D2, NP = 3000;
    for (let k = 0; k < NB; k++) { const a = -PI + (k + 0.5) * bw; cs.push(Math.cos(a)); sn.push(Math.sin(a)); }
    for (let i = 0; i <= NP; i++) { const v = vB + (vA - vB) * i / NP, h = [rh * Math.cos(v) * 0.999, rh * Math.sin(v) * 0.999], p = tipAt(v, al(v)), dx = p[0] - h[0], dy = p[1] - h[1];
      let k0 = Math.floor(K.mod(Math.atan2(p[1], p[0]) + PI, TAU) / bw), k1 = Math.floor(K.mod(v + PI, TAU) / bw); if (k1 < k0) k1 += NB;
      for (let kk = k0; kk <= k1; kk++) { const k = kk % NB, c = cs[k], s2 = sn[k], den = c * dy - s2 * dx; if (Math.abs(den) < 1e-12) continue;
        const u = -(c * h[1] - s2 * h[0]) / den; if (u < 0 || u > 1) continue; const r = c * (h[0] + u * dx) + s2 * (h[1] + u * dy); if (r > env[k]) env[k] = r; } }
    const th0 = K.wrap(e0 - dO + 1 * D2), th1 = K.wrap(x1 - dO - 1 * D2);
    const Bb = Array.from(env, (r, k) => { const a = -PI + (k + 0.5) * bw; return a > th0 || a < th1 ? Rc : Math.max(rA, Math.min(Rc, r)); });
    const B = th => { const x = K.mod(th + PI, TAU) / bw - 0.5, i0 = Math.floor(x), u = x - i0; return Bb[K.mod(i0, NB)] * (1 - u) + Bb[K.mod(i0 + 1, NB)] * u; };
    const proud = (v, a) => { const h = [rh * Math.cos(v), rh * Math.sin(v)], p = tipAt(v, a); let e = -1e9;
      for (let i = 2; i <= 20; i++) { const q = [h[0] + (p[0] - h[0]) * i / 20, h[1] + (p[1] - h[1]) * i / 20]; e = Math.max(e, Math.hypot(q[0], q[1]) - B(Math.atan2(q[1], q[0]))); } return e; };
    // the water presses each flap open; it opens until it first bears on the casing or the abutment (from the smooth schedule up)
    const act = v => { const a0 = al(v); if (a0 >= aO - 1e-12) return aO; let lo = a0, hi = aO, n = 16; for (let i = 1; i <= n; i++) { const a = a0 + (aO - a0) * i / n; if (proud(v, a) > 0) { hi = a; lo = a0 + (aO - a0) * (i - 1) / n; break; } if (i === n) return aO; }
      for (let i = 0; i < 18; i++) { const md = (lo + hi) / 2; if (proud(v, md) > 0) hi = md; else lo = md; } return lo; };
    return { rA, aO, aC, al: act, tipAt, B, proud, endTip: x1 - dO }; };
  /* Brown's figure: the round casing with the inlet below and the outlet at the upper right; inside it the central drum (of flat faces)
     turning clockwise, carrying two flaps hinged at opposite corners, which lie against the casing and drive the water round from
     the inlet, up the left side and over to the outlet; between the outlet and the inlet a projection (the abutment) fills the space
     down to the drum and folds each flap down onto the drum's flat face as it passes. Each flap leans forward from its hinge, as in
     Brown's figure, so the water ahead of it presses it outward against the casing. The abutment's ramps are cut to the space the
     flaps sweep as they fold and open again: each flap bears on the casing or on a ramp all the way round. */
  S[455] = m => {
    const { Rc, Lf } = m.params, wc = 3, G = geom(Rc, Lf), { rA, B, tipAt } = G;
    const phi = t => -t;                                         // the drum turns clockwise
    const cache = { t: NaN, v: null }, flaps = t => { if (cache.t !== t) { cache.t = t; cache.v = [0, 1].map(k => G.al(phi(t) + k * PI)); } return cache.v; };
    m.baseSpeed = 0.7;
    const hexPts = []; for (let k = 0; k < 6; k++) hexPts.push([rh * Math.cos(k * PI / 3), rh * Math.sin(k * PI / 3)]);
    const drum = m.kin(0, 0, 0, 2); drum.label = 'drum';
    m.draw(drum, R => { R.poly(hexPts, 'brass', 1.2); R.circle(0, 0, rh * 0.62, 'paper', 1); for (let k = 0; k < 6; k++) R.line(rh * 0.62 * Math.cos(k * PI / 3), rh * 0.62 * Math.sin(k * PI / 3), rh * 0.86 * Math.cos(k * PI / 3), rh * 0.86 * Math.sin(k * PI / 3), 0.8); });
    m.script(drum, t => ({ x: 0, y: 0, a: phi(t) }));
    for (const k of [0, 1]) { const f = m.kin(0, 0, 0, 3); f.label = 'flap';
      m.draw(f, R => { R.poly([[0, -0.7], [Lf, -0.3], [Lf, 0.3], [0, 0.7]], 'steel', 1); R.circle(0, 0, 1.2, 'steel', 1); R.circle(0, 0, 0.45, 'paper', 0.6); });
      m.script(f, t => { const v = phi(t) + k * PI, al = flaps(t)[k]; return { x: rh * Math.cos(v), y: rh * Math.sin(v), a: v - 2 * PI / 3 + al }; }); }
    // the casing outline, with its ports and the abutment
    const ring = []; for (let i = 0; i <= 720; i++) { const a = -PI + TAU * i / 720; ring.push([B(a) * Math.cos(a), B(a) * Math.sin(a)]); }
    const sect = (r0, r1, a0, a1) => K.arcPts(0, 0, r1, a0, a1, 24).concat(K.arcPts(0, 0, r0, a1, a0, 24));
    m.drawUnder(R => { const g = R.g;
      // water fills the space between drum and casing, and the pipes
      g.fillStyle = R.colors.water; R.path(ring); g.fill();
      const pipe = (a0, a1, L) => { const c = (a0 + a1) / 2, hw = Rc * Math.sin((a1 - a0) / 2) - 0.6, u = [Math.cos(c), Math.sin(c)], n = [-u[1], u[0]], r0 = Rc * Math.cos((a1 - a0) / 2);
        return [[r0 * u[0] + hw * n[0], r0 * u[1] + hw * n[1]], [(Rc + L) * u[0] + hw * n[0], (Rc + L) * u[1] + hw * n[1]], [(Rc + L) * u[0] - hw * n[0], (Rc + L) * u[1] - hw * n[1]], [r0 * u[0] - hw * n[0], r0 * u[1] - hw * n[1]]]; };
      const pIn = pipe(inl[0], inl[1], 16), pOut = pipe(out[0], out[1], 14);
      for (const p of [pIn, pOut]) { R.path(p); g.fillStyle = R.colors.water; g.fill(); R.line(p[0][0], p[0][1], p[1][0], p[1][1], 1.2); R.line(p[2][0], p[2][1], p[3][0], p[3][1], 1.2); }
      // casing wall: everything between radius Rc + wc and the inner outline, but the ports
      const segs = [[out[1], inl[0] + TAU], [inl[1], out[0]]];
      for (const [a0, a1] of segs) { const n = Math.max(8, Math.round((a1 - a0) / TAU * 180)), pts = [];
        for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([(Rc + wc) * Math.cos(a), (Rc + wc) * Math.sin(a)]); }
        for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([B(a) * Math.cos(a), B(a) * Math.sin(a)]); }
        R.poly(pts, 'iron', 1.1); R.hatchPoly(pts, 1.4); }
      R.text('in', 0, -Rc - 20, { size: 9 }); R.text('out', (Rc + 16) * Math.cos(out[1]) + 3, (Rc + 16) * Math.sin(out[1]) + 2, { size: 9 }); });
    m.drawOver(R => { R.circle(0, 0, 2.6, 'steel', 1); R.centre(0, 0, 4);
      const c = (inl[0] + inl[1]) / 2; arrow(R, (Rc + 12) * Math.cos(c), (Rc + 12) * Math.sin(c), (Rc - 1) * Math.cos(c), (Rc - 1) * Math.sin(c));
      const o = (out[0] + out[1]) / 2; arrow(R, (Rc - 1) * Math.cos(o), (Rc - 1) * Math.sin(o), (Rc + 12) * Math.cos(o), (Rc + 12) * Math.sin(o));
      for (const a of [PI * 0.95, PI * 0.6]) { const r = (rh + Rc) / 2 + 2; arrow(R, r * Math.cos(a + 0.12), r * Math.sin(a + 0.12), r * Math.cos(a - 0.12), r * Math.sin(a - 0.12)); }
      R.arrowArc(0, 0, rh * 0.45, PI * 0.9, PI * 0.35); });
    // ---- what must hold
    m.touch('each flap bears on the casing or on the abutment, and no part of it goes into them', mm => { const t = mm.phase(), al = flaps(t); return Math.max(Math.abs(G.proud(phi(t), al[0])), Math.abs(G.proud(phi(t) + PI, al[1]))); }, 0.12);
    m.touch('a flap is never pressed into the drum (it lies at most flat on its face)', mm => Math.max(0, -Math.min(...flaps(mm.phase()))), 1e-9);
    m.touch('always a flap standing against the casing between the inlet and the outlet (the long way round)', mm => { const t = mm.phase(), al = flaps(t); let n = 0;
      for (const k of [0, 1]) { const p = tipAt(phi(t) + k * PI, al[k]), a = Math.atan2(p[1], p[0]), u = K.mod(a - out[1], TAU); if (u > 0 && u < K.mod(inl[1] - out[1], TAU) - (inl[1] - inl[0]) && Math.hypot(p[0], p[1]) > Rc - 0.01) n++; } return n ? 0 : 1; }, 1e-9);
    m.rel('the drum turns clockwise, steadily', mm => mm.phase(), drum, -1, 1e-6);
    m.setView(-Rc - 12, -Rc - 24, Rc + 24, Rc + 18);
    m.analysis = {
      input: { label: 'Drum angle (clockwise)', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Flap opening from the drum face', unit: '°', force: false /* the flaps are worked by the casing's projection; the pumping load is on the drum */, fn: mm => flaps(mm.phase())[0] * 180 / PI }, { label: 'Flap tip', kind: 'path', unit: 'mm', x: mm => tipAt(phi(mm.phase()), flaps(mm.phase())[0])[0], y: mm => tipAt(phi(mm.phase()), flaps(mm.phase())[0])[1], origin: [0, 0], originLabel: 'x, y in mm from the drum’s axis' }],
      keys: ['travel', 'dwell'],
      notes: ['Each flap sweeps the water round from the inlet to the outlet; the abutment shuts the short way back. There is always one flap standing against the casing between inlet and outlet the long way round.']
    };
  };
  S[455].params = [
    { key: 'Rc', label: 'Casing, inside radius', min: 22, max: 29, step: 0.5, value: 28, unit: 'mm' },
    { key: 'Lf', label: 'Flap length', min: 14, max: 16, step: 0.5, value: 15, unit: 'mm' }
  ];
  S[455].feasible = p => { if (p.Lf > rh) return 'A flap longer than the drum’s face cannot fold flat on it.'; const G = geom(p.Rc, p.Lf); if (!G || rh + p.Lf < p.Rc + 2) return 'The flaps are too short to stand out to the casing.'; return G.endTip < inl[1] ? 'The abutment would reach over the inlet.' : null; };
  S[455].note = 'The abutment’s two ramps are shaped here to the path the flaps sweep, so each flap is folded and let out again smoothly. As in any such pump, the water caught ahead of a flap as it folds under the abutment can escape only by the clearance.';
})();
