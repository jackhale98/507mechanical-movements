/* No. 289. Merged from scenes-escapements.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, TAU = Math.PI * 2, PI = Math.PI, deg = d => d * PI / 180;
  const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const hyp = (x, y) => Math.sqrt(x * x + y * y);
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function edgeDist(pts, x, y) { let d = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const ax = pts[j][0], ay = pts[j][1], bx = pts[i][0] - ax, by = pts[i][1] - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, hyp(x - ax - t * bx, y - ay - t * by)); } return d; }
  // cut the loops out of a polyline (an offset curve folds over itself at a sharp inside corner)
  function unloop(pts) {
    const X = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-12) return null;
      const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t > 0 && t < 1 && u > 0 && u < 1 ? [a[0] + t * r[0], a[1] + t * r[1]] : null; };
    const out = pts.slice();
    for (let i = 0; i + 1 < out.length; i++) for (let j = out.length - 2; j > i + 1; j--) { const q = X(out[i], out[i + 1], out[j], out[j + 1]); if (q) { out.splice(i + 1, j - i, q); break; } }
    return out;
  }
  /* ---- the escapement, built in a canonical frame: wheel centre at the origin turning ANTICLOCKWISE (forward = +angle),
     anchor axis P = (0, d) above it, anchor angle th anticlockwise. The right pallet is the entry pallet (the tooth bears on its
     outer face), the left one the exit pallet (the tooth bears on its inner face). th > 0 draws the entry pallet out of the teeth. */
  function buildEscapement(cfg) {
    const t0 = now();
    const z = cfg.z, R = cfg.R, rr = R - cfg.depth, p = TAU / z, P = [0, cfg.d];
    const A = deg(cfg.amp), drop = cfg.drop * p, dl = p / 2 - drop;               // dl: wheel turn while a tooth crosses a pallet
    const span = cfg.n * p, phE = PI / 2 - span / 2, phX = PI / 2 + span / 2;      // where the tips rest on the entry / exit pallet
    // ---- the wheel: pointed teeth, the front face leaning forward by cfg.lean (so only the tip touches a pallet), the back
    //      leaning cfg.tipAngle further (a slender tooth; or cfg.back = width of a tooth at its root, in pitches)
    const onRoot = ang => { const s = R * Math.cos(ang) - Math.sqrt(R * R * Math.cos(ang) ** 2 - (R * R - rr * rr)); return [R - s * Math.cos(ang), -s * Math.sin(ang)]; };
    const T0 = [R, 0], F0 = onRoot(deg(cfg.lean)), aF = Math.atan2(F0[1], F0[0]);
    const B0 = cfg.tipAngle ? onRoot(deg(cfg.lean + cfg.tipAngle)) : [rr * Math.cos(aF - cfg.back * p), rr * Math.sin(aF - cfg.back * p)], bA = -Math.atan2(B0[1], B0[0]);
    const outline = [];
    for (let k = 0; k < z; k++) {
      const a = k * p; outline.push(rot(B0[0], B0[1], a), rot(T0[0], T0[1], a), rot(F0[0], F0[1], a));
      const a0 = a + aF, a1 = a + p - bA, n = Math.max(1, Math.ceil((a1 - a0) / 0.05));
      for (let i = 1; i < n; i++) { const t = a0 + (a1 - a0) * i / n; outline.push([rr * Math.cos(t), rr * Math.sin(t)]); }
    }
    const crs = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const fx = F0[0] - R, fy = F0[1], bx = B0[0] - R, by = B0[1];   // tooth flanks from the tip
    const sgn = Math.sign(crs(T0, F0, B0)), lF = hyp(F0[0] - T0[0], F0[1] - T0[1]), lB = hyp(B0[0] - T0[0], B0[1] - T0[1]);
    const TX = [], TY = [], KC = [], KS = []; for (let k = 0; k <= z + 1; k++) { TX.push(R * Math.cos(k * p)); TY.push(R * Math.sin(k * p)); KC.push(Math.cos(k * p)); KS.push(Math.sin(k * p)); }
    function inWheel(x, y) { // depth of a wheel-frame point inside the wheel (0 outside)
      const r = hyp(x, y); if (r >= R) return 0; if (r <= rr) return rr - r + 1e-3;
      const f = Math.atan2(y, x) / p;
      const k0 = Math.floor(f);
      for (let k = k0; k <= k0 + 1; k++) { const j = ((k % z) + z) % z, c = KC[j], s = KS[j], qx = x * c + y * s - R, qy = y * c - x * s;
        const c1 = (fx * qy - fy * qx) * sgn, c2 = (qx * by - qy * bx) * sgn; if (c1 > 0 && c2 > 0) return Math.min(c1 / lF, c2 / lB); }
      return 0;
    }
    // ---- the pallets. Each working face is GENERATED from the motion it is to give: a law phi(th) saying where a tooth tip
    //      stands while it bears on the face at anchor angle th; the face is the path of that tip as seen from the anchor.
    //      Dead-beat: phi constant while locked (the face is then an arc about P), then rising by dl over the impulse angle.
    //      Recoil: phi rising steadily with th over the whole face (going deeper drives the wheel back).
    const tip = ph => [R * Math.cos(ph), R * Math.sin(ph)];
    const loc = (q, th) => rot(q[0] - P[0], q[1] - P[1], -th);                       // world point -> anchor frame (about P)
    const pol = q => [hyp(q[0], q[1]), Math.atan2(q[1], q[0])];
    const lam = deg(cfg.lock || 0), iota = deg(cfg.impulse || 0), thc = cfg.recoil ? deg(cfg.release) : lam + iota, ext = deg(cfg.ext ?? 1.5);
    const kRec = dl / (2 * thc) * (cfg.recoilSlope ?? 1), thick = cfg.thick ?? 1;
    const pallets = [];
    for (const side of [0, 1]) {               // 0: entry (right), worked by th rising; 1: exit (left), worked by th falling
      const g = side ? -1 : 1, ph0 = side ? phX : phE;
      const knots = cfg.recoil ? [[-g * (A + ext), ph0 - (A + ext - thc) * kRec], [-g * thc, ph0], [g * thc, ph0 + dl]]
        : [[-g * (A + ext), ph0], [g * lam, ph0], [g * (lam + iota), ph0 + dl]];
      const face = [], nrm = [];
      for (let j = 0; j + 1 < knots.length; j++) {
        const [ta, fa] = knots[j], [tb, fb] = knots[j + 1], n = Math.max(2, Math.ceil(Math.abs(tb - ta) / deg(fa === fb ? 0.1 : cfg.recoil ? 0.1 : 0.04)));
        for (let i = j ? 1 : 0; i <= n; i++) { const t = ta + (tb - ta) * i / n, f = fa + (fb - fa) * i / n; face.push(loc(tip(f), t)); nrm.push(rot(-Math.sin(f), Math.cos(f), -t)); }
      }
      // normals into the body: the side a tip would enter if the wheel went on (the tip's forward direction)
      for (let i = 0; i < face.length; i++) { const a = face[Math.max(0, i - 1)], b = face[Math.min(face.length - 1, i + 1)]; let nx = a[1] - b[1], ny = b[0] - a[0]; const l = hyp(nx, ny) || 1;
        nx /= l; ny /= l; if (nx * nrm[i][0] + ny * nrm[i][1] < 0) { nx = -nx; ny = -ny; } nrm[i] = [nx, ny]; }
      let sector = null;   // dead-beat: the locking arc, tested exactly (so the wheel stands perfectly still while locked)
      if (!cfg.recoil) { const [r0, a0] = pol(loc(tip(ph0), 0)), aa = a0 + g * (A + ext), ab = a0 - g * lam;
        sector = { a0: Math.min(aa, ab), a1: Math.max(aa, ab), r: r0, w: 0.25, side };
        if (side) for (const q of face) { const [r] = pol(q); if (Math.abs(r - r0) < 1e-9) { const k = 1 / Math.cos(deg(0.05)); q[0] *= k; q[1] *= k; } } } // chords outside the arc
      pallets.push({ name: side ? 'exit' : 'entry', side, face, nrm, tau: face.map(() => thick), sector, knots });
    }
    function shape(pl) { // the pallet's outline from its face and the thickness behind each face point
      if (pl.face) { const back = [], F = pl.face, n = F.length, sm = Math.max(1, Math.round(n / 8));   // offset along normals smoothed over a stretch of the face
        for (let i = n - 1; i >= 0; i--) { let nx = 0, ny = 0; for (let j = Math.max(0, i - sm); j <= Math.min(n - 1, i + sm); j++) { nx += pl.nrm[j][0]; ny += pl.nrm[j][1]; } const l = hyp(nx, ny) || 1;
          back.push([F[i][0] + nx / l * pl.tau[i], F[i][1] + ny / l * pl.tau[i]]); }
        pl.back = unloop(back); pl.pts = pl.face.concat(pl.back); }
      const samp = [];
      for (let i = 0; i < pl.pts.length; i++) { const q0 = pl.pts[i], q1 = pl.pts[(i + 1) % pl.pts.length], L = hyp(q1[0] - q0[0], q1[1] - q0[1]), n = Math.max(1, Math.ceil(L / 0.08));
        for (let k = 0; k < n; k++) samp.push([q0[0] + (q1[0] - q0[0]) * k / n, q0[1] + (q1[1] - q0[1]) * k / n]); }
      // keep only the samples that ever come inside the tip circle
      const near = q => { for (let k = -8; k <= 8; k++) { const t = (A + ext) * k / 8, w = rot(q[0], q[1], t); if (hyp(P[0] + w[0], P[1] + w[1]) < R + 0.2) return true; } return false; };
      pl.samp = samp.filter(near);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of pl.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      pl.box = [x0, x1, y0, y1]; pl.cen = [(x0 + x1) / 2, (y0 + y1) / 2]; pl.rad = Math.max(...pl.pts.map(q => hyp(q[0] - pl.cen[0], q[1] - pl.cen[1])));
      if (pl.sector) pl.sector.w = Math.min(0.25, ...pl.tau.slice(0, Math.ceil(pl.tau.length / 3)));
    }
    pallets.forEach(shape);
    // the rest of the anchor (arms, frame), given in world coordinates at th = 0: it takes part in every contact test
    const solids = pallets.slice();
    for (const pts of cfg.body ? cfg.body({ R, P, A, p, pallets: pallets.map(pl => pl.pts.map(q => [q[0] + P[0], q[1] + P[1]])), backs: pallets.map(pl => pl.back.map(q => [q[0] + P[0], q[1] + P[1]])) }) : []) { const b = { name: 'body', pts: pts.map(q => [q[0] - P[0], q[1] - P[1]]) }; shape(b); solids.push(b); }
    // ---- contact at wheel angle W and anchor angle th
    function tipDepth(pl, qx, qy, deep) { // anchor-frame point against pallet pl: 0 outside, else (deep) how far inside
      const sc = pl.sector;
      if (sc) { const r = hyp(qx, qy), a = Math.atan2(qy, qx), r0 = sc.side ? sc.r : sc.r - sc.w, r1 = sc.side ? sc.r + sc.w : sc.r;
        if (a > sc.a0 && a < sc.a1 && r > r0 && r < r1) return deep ? Math.min(r - r0, r1 - r) : 1; }
      if (qx < pl.box[0] || qx > pl.box[1] || qy < pl.box[2] || qy > pl.box[3] || !inPoly(pl.pts, qx, qy)) return 0;
      return deep ? edgeDist(pl.pts, qx, qy) : 1;
    }
    function contact(W, th, deep, tipsOnly) { // deep: the worst overlap {depth, who}; else the first contact found (or null)
      let worst = 0, who = null;
      const c = Math.cos(th), s = Math.sin(th), cw = Math.cos(-W), sw = Math.sin(-W);
      for (let i = 0, ns = tipsOnly ? pallets.length : solids.length; i < ns; i++) {
        const pl = solids[i], pcx = P[0] + pl.cen[0] * c - pl.cen[1] * s, pcy = P[1] + pl.cen[0] * s + pl.cen[1] * c, r2 = (pl.rad + 0.5) ** 2;
        for (let k = 0; k < z; k++) { const x = TX[k] * cw + TY[k] * sw, y = TY[k] * cw - TX[k] * sw; if ((x - pcx) * (x - pcx) + (y - pcy) * (y - pcy) > r2) continue;
          const dx = x - P[0], dy = y - P[1], d = tipDepth(pl, dx * c + dy * s, -dx * s + dy * c, deep);
          if (d > 0) { if (!deep) return { pallet: i, tooth: k, tip: true }; if (d > worst) { worst = d; who = { pallet: i, tooth: k, tip: true }; } } }
        if (tipsOnly) continue;
        for (let j = 0, sm = pl.samp; j < sm.length; j++) { const q = sm[j], wx = P[0] + q[0] * c - q[1] * s, wy = P[1] + q[0] * s + q[1] * c; if (wx * wx + wy * wy >= R * R) continue;
          const d = inWheel(wx * cw - wy * sw, wx * sw + wy * cw); if (d > 0) { if (!deep) return { pallet: i, tip: false }; if (d > worst) { worst = d; who = { pallet: i, tip: false }; } } }
      }
      return deep ? { depth: worst, who } : null;
    }
    // ---- the run: one full swing of the pendulum per unit of phase
    const N = cfg.N || 720, th = t => A * Math.sin(TAU * t), eps = p / 120, tiny = 1e-9;
    let trouble = 0;   // times the wheel had to be pushed forward out of a pallet, or ran free (should never happen)
    function simulate(tipsOnly) {
      const hit = (W, thv) => contact(W, thv, false, tipsOnly) !== null;
      const bis = (lo, hi, thv) => { for (let i = 0; i < 20; i++) { const mid = (lo + hi) / 2; if (hit(mid, thv)) hi = mid; else lo = mid; } return lo - tiny; };
      function settle(W, thv) {
        if (hit(W, thv)) {                     // a pallet moved into a tooth: the wheel is driven back (recoil)
          let n = 1; while (n < 240 && hit(W - n * eps, thv) && hit(W + n * eps, thv)) n++;
          if (!hit(W - n * eps, thv)) W = bis(W - n * eps, W - (n - 1) * eps, thv); else { W += n * eps; trouble++; }
        }
        if (!hit(W + 1e-7, thv)) {             // free to go forward: as far as the pallets allow
          let lo = W, n = 0; while (!hit(lo + eps, thv) && n++ < 600) lo += eps;
          if (n > 600) trouble++;
          W = bis(lo, lo + eps, thv);
        }
        return W;
      }
      let W = phE - p * Math.round(phE / p) - 0.3 * p;                               // start a little short of locking on the entry pallet
      // a first swing at a quarter of the resolution brings the wheel into its cycle; then full swings until one repeats the one before
      const M = N / 4, periods = [], run = n => { const tab = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { if (trouble < 9) W = settle(W, th(i / n)); tab[i] = W; }   // (a jam is soon plain: no need to search on)
        periods.push(tab); return tab; };
      run(M);
      for (let rep = 0; rep < 3; rep++) { const tab = run(N), pr = periods[periods.length - 2], q = (pr.length - 1) / M, a = tab[N] - tab[0]; let e = 0;
        for (let j = 0; j <= M; j++) e = Math.max(e, Math.abs(tab[j * 4] - pr[j * q] - a)); if (e < 1e-7) break; }
      return periods.slice(-2);
    }
    // first with the working faces alone; then the pallets are cut back wherever a tooth would pass through them
    const tm = [now()]; let periods = simulate(true); tm.push(now());
    const tipTab = periods[1];
    // the whole pallets (not only their faces) must leave the wheel where the faces put it: if they do not, they are cut back
    // wherever a tooth flank would pass through them, and if that is not enough the run is made again with the whole pallets
    const clashBy = {}, clashes = () => { let n = 0; for (let i = 0; i <= N; i++) { const c = contact(tipTab[i], th(i / N), false); if (c) { n++; const k = c.pallet + (c.tip ? 't' : 'f'); clashBy[k] = (clashBy[k] || 0) + 1; } } return n; };
    let clash = clashes(), carved = false;
    if (clash && cfg.carve !== false) {
      carved = true;
      const ts = []; for (let i = 0; i < N; i += 4) { const thv = th(i / N), W = tipTab[i]; ts.push([Math.cos(thv), Math.sin(thv), Math.cos(-W), Math.sin(-W)]); }
      const steps = 14, margin = cfg.margin ?? 0.06;
      for (const pl of pallets) for (let i = 0; i < pl.face.length; i++) {
        const f = pl.face[i], n = pl.nrm[i]; let lim = thick;
        for (const [c, s, cw, sw] of ts) {
          for (let j = 1; j <= steps; j++) { const u = thick * j / steps; if (u >= lim) break;
            const qx = f[0] + n[0] * u, qy = f[1] + n[1] * u, wx = P[0] + qx * c - qy * s, wy = P[1] + qx * s + qy * c; if (wx * wx + wy * wy >= R * R) continue;
            if (inWheel(wx * cw - wy * sw, wx * sw + wy * cw) > 0) { lim = u; break; } }
        }
        pl.tau[i] = lim >= thick ? thick : Math.max(0.02, lim - thick / steps - margin);
      }
      pallets.forEach(shape);
      clash = clashes();
    }
    tm.push(now());
    if (clash) periods = simulate(false);
    const tab = periods[1], prev = periods[0]; tm.push(now());
    const adv = tab[N] - tab[0];                                                    // advance in the last simulated swing
    let repErr = 0, faceErr = 0; const q = (prev.length - 1) / (N / 4); for (let j = 0; j <= N / 4; j++) repErr = Math.max(repErr, Math.abs(tab[j * 4] - prev[j * q] - adv));
    for (let i = 0; i <= N; i++) faceErr = Math.max(faceErr, Math.abs(tab[i] - tab[0] - tipTab[i] + tipTab[0]));
    // what holds the wheel at each sample: 1 = a tip on a locking arc (dead-beat), 2 = a tip on a face, 3 = a flank, 0 = free
    const state = new Uint8Array(N + 1);
    if (!cfg.recoil) for (let i = 0; i <= N; i++) { const thv = th(i / N), c = contact(tab[i] + 1e-7, thv, false); if (!c) continue; if (!c.tip) { state[i] = 3; continue; } const sc = solids[c.pallet].sector;
      const q = loc(tip(tab[i] + c.tooth * p), thv), r = hyp(q[0], q[1]), a = Math.atan2(q[1], q[0]);
      state[i] = sc && a > sc.a0 && a < sc.a1 && Math.abs(r - sc.r) < 1e-6 ? 1 : 2; }
    // the table made exactly periodic: the swing's numerical excess over one tooth (~1e-9) is taken out where the wheel is moving anyway
    const tabP = Float64Array.from(tab); { let i0 = 1; while (i0 < N && Math.abs(tab[i0] - tab[i0 - 1]) < 1e-6) i0++; for (let i = i0; i <= N; i++) tabP[i] -= adv - p; }
    const wheelAt = t => { const k = Math.floor(t), f = (t - k) * N, i = Math.min(N - 1, Math.floor(f)), v = f - i;
      return k * p + tabP[i] * (1 - v) + tabP[i + 1] * v - tabP[0]; };
    // worst overlap over the swing half-way between the table samples (at the samples themselves there is none: clash = 0)
    let worst = 0; for (let i = 0; i < N; i += 2) { const u = (i + 0.5) / N; worst = Math.max(worst, contact(wheelAt(u) + tab[0], th(u), true).depth); }
    tm.push(now());
    const lockedAt = t => { const f = (((t % 1) + 1) % 1) * N, i = Math.min(N - 1, Math.floor(f)); return state[i] === 1 && state[i + 1] === 1; };
    const minTau = Math.min(...pallets.map(pl => Math.min(...pl.tau)));
    return { clashBy, solids, carved, tm: tm.map((x, i) => i ? x - tm[i - 1] : x - t0), clash, cfg, z, R, rr, p, P, A, outline, pallets, th, wheelAt, lockedAt, tab, tipTab, state, adv, repErr, faceErr, worst, trouble, minTau, ms: now() - t0,
      contact, phE, phX, dl, inWheel, tip, loc };
  }
  // the escapement for a set of dimensions, kept so that the check of the dimensions and the scene do not both work it out
  let last = null;
  const built = (p, cfg) => { const key = JSON.stringify(p); if (!last || last.key !== key) last = { key, E: buildEscapement(cfg(p)) }; return last.E; };
  // a plain reason when the wheel and pallets cannot work together
  const refuse = E => Math.abs(E.adv / E.p - 1) + E.repErr / E.p + E.trouble > 1e-6 ? 'The teeth jam or run past the pallets at these settings: go back towards the first ones.' :
    E.worst > 0.03 ? 'A tooth would cut into the back of a pallet at these settings: go back towards the first ones.' : null;
  const recoilOf = E => { let rec = 0, hi = -1e9; for (const w of E.tab) { hi = Math.max(hi, w); rec = Math.max(rec, hi - w); } return rec; };
  /* ---- a scene from an escapement: wheel and anchor as scripted bodies driven by the table; the pendulum swings the anchor.
     o.mirror: draw the mirror image (the wheel then turns clockwise). o.wheel(R, E, X), o.anchor(R, E, X) draw the parts in
     their own frames (X maps canonical points to the drawing: mirror), o.over(R, E, X, t) draws labels and the like. ---- */
  function escScene(m, cfg, o) {
    const E = built(m.params, () => cfg), s = o.mirror ? -1 : 1, X = q => [s * q[0], q[1]], XP = pts => pts.map(X), p = E.p;
    const per = o.period || 2.4; m.baseSpeed = 1 / per;                        // phase = number of full swings
    const W0 = E.tab[0], Wat = t => W0 + E.wheelAt(t);
    const wheel = m.kin(0, 0, 0, 1); wheel.label = 'escape wheel';
    const wOut = XP(E.outline);
    m.draw(wheel, R => { o.wheel(R, E, X, wOut); });
    m.script(wheel, t => ({ x: 0, y: 0, a: s * Wat(t) }));
    const P = X(E.P), anc = m.kin(P[0], P[1], 0, 3); anc.label = 'anchor';
    const pal = E.pallets.map(pl => XP(pl.pts)), bodies = E.solids.slice(2).map(b => XP(b.pts));
    m.draw(anc, R => { o.anchor(R, E, X, pal, bodies); });
    m.script(anc, t => ({ x: P[0], y: P[1], a: s * E.th(t) }));
    m.addPin(wheel, m.ground, 0, 0); m.addPin(anc, m.ground, P[0], P[1]);
    if (o.over) m.drawOver(R => o.over(R, E, X, m.phase()));
    // ---- what must hold
    // (1) the contact run itself: in the last simulated swing the wheel went on exactly one tooth, the same as the swing before
    //     (the table is periodic), and forward = anticlockwise (288, 289) or clockwise (303, the mirror image)
    m.touch('contact run: the wheel goes on exactly one tooth per full swing of the pendulum (' + (s > 0 ? 'anticlockwise' : 'clockwise') + ')',
      () => Math.abs(E.adv / p - 1) + E.repErr / p + E.trouble, 1e-6);
    // (2) over a whole swing (table samples and half-way between): no tooth and no part of the anchor ever inside the other
    m.touch('no tooth ever inside a pallet over a full swing (worst overlap, drawing units)', () => E.worst, 0.03);
    // (3) the same, frame by frame, from the angles the parts are actually drawn at
    m.touch('no tooth inside a pallet in this frame', mm => E.contact(s * wheel.body.getAngle(), s * anc.body.getAngle(), true).depth, 0.03);
    // (4) wheel and pendulum keep step: the wheel angle is the contact table at the pendulum's phase, one tooth per swing
    m.touch('wheel angle = one tooth per swing plus the escapement table', mm => { const t = mm.phase(), k = Math.floor(t);
      return Math.abs(s * wheel.body.getAngle() - (W0 + k * p + (E.wheelAt(t - k)))) / p; }, 1e-6);
    if (!cfg.recoil) { // (5) dead-beat: perfectly still while a tooth lies on a locking arc
      let last = null;
      m.touch('dead-beat: the wheel stands perfectly still while locked', mm => { const t = mm.phase(), a = wheel.body.getAngle(); let d = 0;
        if (last && t > last.t && t - last.t < 0.05) { let all = true; for (let u = last.t; u <= t; u += 0.25 / E.tab.length) if (!E.lockedAt(u)) { all = false; break; } if (all && E.lockedAt(t)) d = Math.abs(a - last.a); }
        last = { t, a }; return d; }, 1e-12);
      m.measure('Locked (wheel at rest)', mm => E.lockedAt(mm.phase()) ? 'yes' : 'no');
    } else { // recoil: the wheel is driven back while the pallet goes deeper
      const rec = recoilOf(E);
      m.touch('recoil: the wheel is driven back in each swing (by at least 1/20 tooth)', () => rec > 0.05 * p ? 0 : 1, 0.5);
      E.rec = rec;
      m.measure('Recoil of the wheel', () => (rec / p).toFixed(2) + ' tooth');
    }
    m.measure('Wheel turns per swing', () => (E.adv / p).toFixed(3) + ' tooth (' + (E.adv / p / 2).toFixed(2) + ' per beat)');

    // ---- the analysis: the anchor's real angle against the wheel's. Lock, impulse and drop are read off the run itself
    { const D = 180 / PI, tab = E.tab, N = tab.length - 1; let lk = 0, im = 0;
      if (!cfg.recoil) { // on the swing one way: the wheel lands on one pallet (0 -> locked), then that pallet lets it down its slope
        const on = i => E.state[(i % N + N) % N] === 1, th = i => E.th((i % N + N) % N / N) * D; let a = 0; while (on(a) || !on(a + 1)) a++; let b = a + 1; while (on(b)) b++; let c = b; while (E.state[(c % N + N) % N] === 2) c++;
        lk = Math.abs(th(a + 1) - th(b)); im = Math.abs(th(c) - th(b));
        m.touch('lock and impulse, measured on the run, are what the pallets were cut for (degrees of the anchor)', () => Math.max(Math.abs(lk - 2 * cfg.lock - cfg.impulse), Math.abs(im - cfg.impulse)), 0.03 * cfg.amp);
      }
      m.analysis = { force: false /* an escapement: the wheel is driven by the weight, the pendulum only lets it go */, cycle: 1,
        input: { label: 'Pendulum angle', unit: '°', fn: mm => s * E.th(mm.phase()) * D },
        outputs: [{ label: 'Escape wheel', unit: '°', fn: mm => s * E.wheelAt(mm.phase()) * D }],
        keys: cfg.recoil ? ['travel'] : ['travel', 'dwell'],
        extra: (cfg.recoil ? [{ label: 'Recoil', unit: '° of the wheel', reduce: 'value', fn: () => E.rec * D }] :
          [{ label: 'Lock (anchor’s turn from the tooth’s landing to its release)', unit: '°', reduce: 'value', fn: () => lk }, { label: 'Impulse at each beat', unit: '° of the pendulum', reduce: 'value', fn: () => im }])
          .concat([{ label: 'Drop at each beat', unit: '° of the wheel', reduce: 'value', fn: () => cfg.drop * p * D }]),
        notes: [cfg.recoil ? 'As a pallet goes deeper it drives the wheel back; as it comes out the tooth slides along it and pushes the pendulum on.'
          : 'While a tooth lies on a locking face the wheel stands still, however far the pendulum swings; the impulse is given on the short slopes at the pallets’ ends.'] }; }
    m.setView(...o.view);
    return E;
  }
  // ---- drawing helpers
  const arc = (cx, cy, r, a0, a1, n = 24) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  function wheelBody(R, E, wOut, rim, spokes, sw, hub) {
    R.poly(wOut, 'brass', 1.05);
    R.circle(0, 0, rim, 'paper', 0.9);
    for (let i = 0; i < spokes; i++) { R.g.save(); R.g.rotate(i * TAU / spokes + 0.3); R.rect(0, -sw / 2, rim + 0.3, sw, 'brass', 0.9); R.g.restore(); }
    R.circle(0, 0, hub, 'brass', 1); R.circle(0, 0, hub * 0.4, 'paper', 0.9);
  }
  function pendulum(m, P, E, s, L, bob, label) { // rod and bob hung from the anchor's axis, swinging with it (drawn behind the wheel)
    const pen = m.kin(P[0], P[1], 0, 0); pen.label = 'pendulum';
    m.draw(pen, R => { R.rect(-0.55, -L, 1.1, L, 'steel', 0.9); R.circle(0, -L, bob, 'brass', 1.1); if (label) R.text(label, bob + 2.2, -L, { size: 12 }); });
    m.script(pen, t => ({ x: P[0], y: P[1], a: s * E.th(t) }));
    return pen;
  }
  function lockArcs(R, E, X) { // dead-beat: the locking faces' arcs about the anchor's axis, dashed (as in Brown's No. 303)
    R.g.save(); R.g.setLineDash([R.lw(3), R.lw(3)]);
    for (const pl of E.pallets) { const sc = pl.sector; if (sc) R.polyline(arc(0, 0, sc.r, sc.a0 - deg(5), sc.a1 + deg(5), 16).map(X), 'faint', 0.9); }
    R.g.restore();
  }
  /* No. 289: dead-beat (Graham) escapement. The anchor hangs from its axis a on the long stem L and reaches round the wheel A in
     a band; its pallets H (the tooth presses on its inner face) and K (outer face) have locking faces that are arcs about a, so
     while a tooth lies on one the wheel stands still however far the pendulum swings; the slopes c e and d b give the impulse.
     The pallets work where the lines from a touch the wheel (about 61 degrees either side of the top): Brown draws them lower,
     at the level of the centre, but there a locking arc about a would cut across the teeth instead of meeting them square on. */
  function band289(R, P, A, a0) { // inner edge of the band: as close to the teeth as the swing allows (clear of the tip circle by 0.5)
    const clear = (x, y) => { for (let k = -6; k <= 6; k++) { const w = rot(x - P[0], y - P[1], (A + deg(0.4)) * k / 6); if (hyp(P[0] + w[0], P[1] + w[1]) < R + 0.5) return false; } return true; };
    const inner = [], outer = [];
    for (let i = 0; i <= 60; i++) { const a = a0 + (PI - 2 * a0) * i / 60; let lo = R, hi = R + 6; for (let j = 0; j < 30; j++) { const mid = (lo + hi) / 2; if (clear(mid * Math.cos(a), mid * Math.sin(a))) hi = mid; else lo = mid; }
      inner.push([hi * Math.cos(a), hi * Math.sin(a)]); outer.push([(hi + 3.2) * Math.cos(a), (hi + 3.2) * Math.sin(a)]); }
    return { inner, outer };
  }
  const config = prm => ({ z: 34, R: 18, depth: 2.8, lean: 12, tipAngle: 10, d: 38, n: 11.5, amp: prm.amp, lock: prm.lock, impulse: prm.impulse, drop: 0.12, thick: 1,
      body: ({ R, P, A, pallets, backs }) => {
        const b = band289(R, P, A, Math.atan2(pallets[0][0][1], pallets[0][0][0]) - deg(3));   // the band ends just past the pallets' roots
        const band = b.outer.concat(b.inner.slice().reverse());
        const stem = [[-1.7, 20.5], [1.7, 20.5], [1.7, 38], [-1.7, 38]];
        // each pallet is carried out to the band by a web behind it
        const webs = [0, 1].map(k => { const bk = backs[k], root = pallets[k][0], an = q => Math.atan2(q[1], q[0]), a0 = an(root), a1 = an(bk[0]);
          const lo = Math.min(a0, a1) - deg(0.5), hi = Math.max(a0, a1) + deg(0.5), inn = b.inner.filter(q => an(q) >= lo && an(q) <= hi);
          if (k === 1) inn.reverse(); return bk.concat([root]).concat(inn); });
        return [band, stem, ...webs];
      } });
  S[289] = m => {
    const E = escScene(m, config(m.params), {
      wheel: (R, E, X, wOut) => wheelBody(R, E, wOut, E.rr - 1.8, 4, 3.4, 3.0),
      anchor: (R, E, X, pal, bodies) => { K.onePiece(R, bodies.concat(pal)); lockArcs(R, E, X); R.circle(0, 0, 2.6, 'steel', 1.05); R.circle(0, 0, 1.0, 'paper', 1); },
      over: (R) => { R.text('a', 4.4, 38.6, { size: 12 }); R.text('L', 3.6, 30, { size: 12 }); R.text('H', -21.5, 7.5, { size: 12 }); R.text('K', 21.5, 7.5, { size: 12 });
        R.text('A', 16, -15, { size: 12 }); R.arrowArc(0, 0, 21, deg(205), deg(245)); },
      view: [-27, -31, 27, 42] });
    pendulum(m, [0, 38], E, 1, 64, 4);
  };
  S[289].feasible = p => refuse(built(p, config));
  S[289].params = [
    { key: 'amp', label: 'Swing of the pendulum (each way)', min: 1.5, max: 3.5, step: 0.1, value: 2.5, unit: '°' },
    { key: 'lock', label: 'Slope begins past mid-swing', min: 0.05, max: 0.3, step: 0.05, value: 0.3, unit: '°' },
    { key: 'impulse', label: 'Impulse (swing on the slope)', min: 0.3, max: 0.7, step: 0.05, value: 0.7, unit: '°' }
  ];
})();
