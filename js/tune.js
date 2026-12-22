/* Tune and analyse: change a parametric movement's dimensions, check that they work, and plot its motion over one cycle.
   A scene opts in with S[n].params = [{ key, label, min, max, step, value, unit }] (read back as m.params), optionally
   S[n].feasible = p => null | 'why it can't work', and m.analysis = { input, outputs, keys, extra, ma, notes (information), warns (cautions), cycle, force, eff }
  //   force analysis (virtual work): A.input.effort = { value, label } sets the default effort in (N·m for a turning input, N for a sliding one),
  //   or { force, radius, label } for a hand on a handle: a force in N at a radius in drawing mm (the result is then scale-free, so the
  //   drawing-scale note is left out; effort.scaleFree = true says the same for a value that already has a drawn arm in it);
  //   output.reverse (or A.reverse) = true where the output drives the input (a piston turning a crank): the effort is typed at the output, and
  //   output.effort = { value | force, radius, label } its default; output.driven = m => bool marks the stretches the input drives;
  //   A.eff or output.eff = efficiency 0..1 (default 1, ideal); A.force = false or output.force = false where force isn't transmitted to it set in its build
   (see the guide at the end of this file). Everything here runs on a fresh offscreen Mech; the visible player is only rebuilt
   with dimensions that passed. Plots are plain inline SVG in the drafting style of the drawing. */
(function () {
  'use strict';
  const MK = window.MechKit, TAU = Math.PI * 2, R2D = 180 / Math.PI, N0 = 360;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mod = (a, n) => ((a % n) + n) % n;
  const isAng = u => u === '°';
  const isPath = o => o.kind === 'path';
  const minus = s => s.replace(/^-/, '−');

  /* ---------- numbers ---------- */
  function num(v, digits) {
    if (!isFinite(v)) return '∞';
    const a = Math.abs(v), d = digits ?? (a >= 100 ? 0 : a >= 10 ? 1 : a >= 1 ? 2 : 3);
    let s = (v + Math.sign(v) * a * 1e-12).toFixed(d); if (/^-0\.?0*$/.test(s)) s = s.slice(1);
    return minus(s);
  }
  const withUnit = (s, u) => u ? (u === '°' ? s + '°' : s + ' ' + u) : s;
  // the unit rates are given in, from the input's own: per radian for an angle, otherwise per second, per mm, per cycle…
  const perUnit = ui => isAng(ui) ? 'rad' : !ui ? 'cycle' : ui === 'lengths' ? 'length' : ui;
  function rateUnit(u, ui, k = 1) { // u ÷ (input unit)^k; two like units cancel ('×', or per unit of input)
    const iu = perUnit(ui), d = /\//.test(iu) ? `(${iu})` : iu, sup = n => n === 1 ? '' : n === 2 ? '²' : '³';
    if ((isAng(u) && isAng(ui)) || (u && u === ui)) return k === 1 ? '×' : `/${d}${sup(k - 1)}`;
    const m = /^(.*)\/([^/]+)$/.exec(u || ''); if (m && m[2] === iu) return `${m[1]}/${d}${sup(k + 1)}`; // mm/s against seconds: mm/s²
    return `${u || ''}/${d}${sup(k)}`;
  }
  const plainUnit = u => u === '×' ? '' : u;
  // a place in the cycle, as the axis shows it: whole degrees, or as many decimals as the span needs
  const posDigits = (ui, span) => isAng(ui) || span >= 100 ? 0 : span >= 10 ? 1 : 2;
  const posAt = (x, t) => { const k = 10 ** posDigits(t.ui, t.span), r = Math.round(mod(x, t.span) * k) / k; return r >= Math.round(t.span * k) / k ? 0 : r; };
  const posTxt = (x, t) => withUnit(num(x, posDigits(t.ui, t.span)), t.ui);
  // names in running text: lower-case the first word only ('Slide A' → 'slide A'), without a '(…)' or what follows a comma; Brown's letters keep their case
  const nm = s => s.replace(/\s*\([^)]*\)/g, '').replace(/,.*$/, '').trim().replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
  const stepDigits = st => { const s = String(st); return s.includes('.') ? s.split('.')[1].length : 0; };

  /* ---------- parameters and the address ---------- */
  const defaults = build => MK.paramsOf(build, null);
  function snap(d, v) { v = Math.min(d.max, Math.max(d.min, v)); const k = Math.round((v - d.min) / d.step); return +(d.min + k * d.step).toFixed(stepDigits(d.step)); }
  // read "r=10&l=40": unknown keys are ignored, values outside a parameter's range are brought inside it (and said so)
  function parse(build, q) {
    const p = defaults(build), notes = [];
    if (!q) return { params: p, notes };
    const dec = s => { try { return decodeURIComponent(s || ''); } catch (e) { return s || ''; } }; // a damaged link is no reason to stop
    for (const kv of q.split('&')) {
      const [k, raw] = kv.split('='), key = dec(k), d = (build.params || []).find(x => x.key === key);
      if (!d) continue; const v = parseFloat(dec(raw));
      if (!isFinite(v)) { notes.push(`${d.label}: “${raw || ''}” isn’t a number, so Brown’s ${withUnit(num(d.value, stepDigits(d.step)), d.unit)} is used.`); continue; }
      const s = snap(d, v);
      if (v < d.min || v > d.max) notes.push(`${d.label} ${withUnit(num(v), d.unit)} is outside ${num(d.min)} to ${withUnit(num(d.max), d.unit)}; set to ${withUnit(num(s, stepDigits(d.step)), d.unit)}.`);
      p[d.key] = s;
    }
    return { params: p, notes };
  }
  // the non-default values as an address query, '' for Brown's own
  function query(build, p) {
    return (build.params || []).filter(d => Math.abs(p[d.key] - d.value) > 1e-9).map(d => `${encodeURIComponent(d.key)}=${p[d.key]}`).join('&');
  }

  /* ---------- one cycle, offscreen ---------- */
  const val = (m, x) => typeof x === 'function' ? x(m) : x.body.getAngle();
  // build a fresh mechanism with these dimensions, run it through one cycle, evaluate the scene's declared checks (as test/check.html
  // does) and sample the analysis. Returns { ok, error } or { ok, an, x, ys, ex, ... } with everything the panel shows.
  // a setting that breaks one of the scene's own checks: its plain reason (check.why) where it gives one
  const refuse = e => ({ ok: false, failed: e.label, error: e.why || `With these dimensions it doesn’t work as it should. This has to hold, and doesn’t: ${e.label}.` });
  function trial(build, params) {
    if (build.feasible) { let f; try { f = build.feasible(params); } catch (e) { f = 'These dimensions don’t make a mechanism.'; } if (f) return { ok: false, error: f }; }
    let m;
    try { m = new MK.Mech(params); build(m, MK); if (!m.exact()) m.settle(90); }
    catch (e) { console.warn(e); return { ok: false, error: 'These dimensions don’t make a mechanism: the parts can’t be put together.' }; }
    // samples through the cycle: 360, or more where the scene asks for them (A.samples: many turns of the input in one cycle)
    const A = m.analysis || null, N = Math.max(N0, Math.min(14400, Math.round((A && A.samples) || 0))), cyc = (A && A.cycle) || TAU, ph0 = m.phase(), ex = m.expects || [];
    const acc = ex.map(() => ({ worst: 0, n: 0, bad: 0, da: 0, db: 0 })), prev = new Map();
    const unwrap = (k, v, ang) => { if (!prev.has(k)) { prev.set(k, v); return 0; } let d = v - prev.get(k); if (ang) d = Math.atan2(Math.sin(d), Math.cos(d)); prev.set(k, v); return d; };
    const nOut = A ? A.outputs.length : 0, drv = [], xs = [], ys = Array.from({ length: nOut }, () => []), exv = ((A && A.extra) || []).map(() => []);
    let broken = false;
    try {
      if (!m.exact()) for (let i = -6; i < -1; i++) m.seek(ph0 + i * cyc / N); // a physics-linked scene needs a run-up, or the first sample shows it settling
      for (let i = -1; i <= N + 1; i++) {
        if (!m.seek(ph0 + i * cyc / N)) { broken = true; break; }
        if (A) {
          const x = A.input.fn(m); xs.push(x); if (!isFinite(x)) broken = true;
          A.outputs.forEach((o, k) => {
            if (isPath(o)) { const px = o.x(m), py = o.y(m); ys[k].push([px, py, !(o.line && o.line.when) || !!o.line.when(m)]); if (!isFinite(px) || !isFinite(py)) broken = true; return; }
            const y = o.fn(m); ys[k].push(y); if (!isFinite(y)) broken = true; if (o.driven) (drv[k] = drv[k] || []).push(!!o.driven(m)); });
          (A.extra || []).forEach((e, k) => exv[k].push(e.fn(m)));
        }
        if (i < 0 || i > N) continue;
        ex.forEach((e, k) => { const S = acc[k];
          if (e.kind === 'rel' && e.when && !e.when(m)) { prev.delete(k + 'a'); prev.delete(k + 'b'); return; }
          if (e.kind === 'rel') { const da = unwrap(k + 'a', val(m, e.a), typeof e.a !== 'function'), db = unwrap(k + 'b', val(m, e.b), typeof e.b !== 'function');
            S.da += da; S.db += db; if (Math.abs(da) > 1e-4) { const err = Math.abs(db - e.k * da) / Math.max(1e-3, Math.abs(e.k * da)); S.n++; if (err > e.tol * 4) S.bad++; } }
          else if (e.kind === 'touch') { const g = Math.abs(e.fn(m)); S.worst = Math.max(S.worst, isFinite(g) ? g : 1e9); }
          else if (e.kind === 'still') { const b = e.part.body, q = b.getPosition(); if (!S.p) S.p = [q.x, q.y, b.getAngle()]; S.worst = Math.max(S.worst, Math.hypot(q.x - S.p[0], q.y - S.p[1]) + Math.abs(b.getAngle() - S.p[2]) * 5); }
        });
      }
    } catch (e) { console.warn(e); broken = true; }
    if (broken) return { ok: false, error: 'With these dimensions the parts can’t stay together through a whole turn.' };
    for (let k = 0; k < ex.length; k++) { const e = ex[k], S = acc[k];
      if (e.kind === 'rel') { if (!S.n) continue; const r = S.da ? S.db / S.da : NaN; if (!(Math.abs(r - e.k) <= Math.abs(e.k) * e.tol + 1e-3) || S.bad > S.n * 0.05) return refuse(e); }
      else if (S.worst > (e.tol ?? 0.15)) return refuse(e);
    }
    if (!A) return { ok: true, m, ph0 };
    const R = analyse(A, xs, ys, exv, N, !!m.swing); R.outs.forEach((O, k) => { if (drv[k]) O.drv = drv[k].slice(1, N + 2); });
    return Object.assign({ ok: true, m, an: A, ph0 }, R);
  }

  // positions, velocity ratios and accelerations from the samples (index 0 and N + 2 are the extra points either side of the cycle)
  function analyse(A, xs, ys, exv, N, swing) {
    let ui = A.input.unit, xr = unwrapSeq(xs, isAng(ui)), byCycle = false;
    if (ui === 's' || ui === '' || ui === '%') xr = unwrapSaw(xr);
    // an input that swings to and fro (a balance, a pendulum) or stands still for a while can't be the axis: then the curves are drawn
    // against the cycle itself
    { const d0 = xr[N + 1] - xr[1], tiny = 1e-9 * Math.max(1, Math.abs(d0)); let mono = Math.abs(d0) > tiny;
      for (let i = 1; mono && i < xr.length; i++) if ((xr[i] - xr[i - 1]) * Math.sign(d0) <= tiny) mono = false;
      if (!mono) { byCycle = true; ui = '°'; xr = xr.map((_, i) => (i - 1) * 360 / N); } }
    // the input's own rate against the cycle (for the force analysis when the input goes to and fro)
    let Vin = null;
    if (byCycle) { const xi = unwrapSeq(xs, isAng(A.input.unit)), fi = isAng(A.input.unit) ? 1 / R2D : 1, h = TAU / N; Vin = [];
      for (let i = 1; i <= N + 1; i++) Vin.push((xi[i + 1] - xi[i - 1]) * fi / (2 * h)); }
    const span = xr[N + 1] - xr[1], ratio0 = isAng(ui), toR = isAng(ui) ? 1 / R2D : 1;
    const X = xr.slice(1, N + 2).map(x => x - xr[1]);
    const outs = A.outputs.map((o, k) => {
      if (isPath(o)) return pathOut(o, ys[k], xr, toR, ui, N);
      const ang = isAng(o.unit), yr = unwrapSeq(ys[k], ang), f = ang && ratio0 ? 1 / R2D : 1; // an angle against time or a length: degrees per second, per mm
      // an output that ends the cycle further on (turning, or stepped round a tooth at a time) is plotted from where it starts
      const net = yr[N + 1] - yr[1], rng = Math.max(...yr.slice(1, N + 2)) - Math.min(...yr.slice(1, N + 2));
      const rot = (ang && Math.abs(net) > 179) || (!swing && rng > 1e-9 && Math.abs(net) > 0.6 * rng);
      const Y = yr.slice(1, N + 2).map(y => rot ? y - yr[1] : y), V = [], Ac = [];
      for (let i = 1; i <= N + 1; i++) {
        const h1 = (xr[i] - xr[i - 1]) * toR, h2 = (xr[i + 1] - xr[i]) * toR, d1 = (yr[i] - yr[i - 1]) * f / h1, d2 = (yr[i + 1] - yr[i]) * f / h2;
        V.push((yr[i + 1] - yr[i - 1]) * f / (h1 + h2)); Ac.push(2 * (d2 - d1) / (h1 + h2));
      }
      return { o, Y, V, A: Ac, rot: rot ? net : 0, degV: ang && !ratio0, vu: rateUnit(o.unit, ui), au: rateUnit(o.unit, ui, 2) };
    });
    return { X, x0: xr[1], span, ui, N, outs, byCycle, Vin, exv: exv.map(a => a.slice(1, N + 2)) };
  }
  // a traced point: its path (samples 0..N, the last the same point as the first), its speed along the path per radian of input, and for
  // a straight-line motion the best straight line over the useful stroke (least squares, then turned and moved to make the greatest
  // deviation least) and each sample's deviation from it
  function pathOut(o, s, xr, toR, ui, N) {
    const P = s.slice(1, N + 2).map(p => [p[0], p[1]]), on = s.slice(1, N + 2).map(p => p[2]), V = [];
    for (let i = 1; i <= N + 1; i++) { const h = (xr[i + 1] - xr[i - 1]) * toR; V.push(Math.hypot(s[i + 1][0] - s[i - 1][0], s[i + 1][1] - s[i - 1][1]) / Math.abs(h || 1)); }
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    let fit = null;
    if (o.line) {
      const Q = P.slice(0, N).filter((p, i) => on[i]);
      if (Q.length >= 3) {
        const cx = Q.reduce((a, p) => a + p[0], 0) / Q.length, cy = Q.reduce((a, p) => a + p[1], 0) / Q.length;
        let sxx = 0, syy = 0, sxy = 0; for (const p of Q) { const dx = p[0] - cx, dy = p[1] - cy; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
        const band = th => { const sn = Math.sin(th), cs = Math.cos(th); let lo = Infinity, hi = -Infinity; for (const p of Q) { const d = -(p[0] - cx) * sn + (p[1] - cy) * cs; if (d < lo) lo = d; if (d > hi) hi = d; } return [hi - lo, (hi + lo) / 2]; };
        let th = 0.5 * Math.atan2(2 * sxy, sxx - syy), best = band(th)[0];
        for (let w = 0.04; w > 1e-7; w /= 4) for (let j = -8; j <= 8; j++) { const t2 = th + j * w / 8, b = band(t2)[0]; if (b < best - 1e-15) { best = b; th = t2; } }
        const [bw, off] = band(th), sn = Math.sin(th), cs = Math.cos(th);
        const along = Q.map(p => (p[0] - cx) * cs + (p[1] - cy) * sn), t0 = Math.min(...along), t1 = Math.max(...along);
        const D = P.map(p => -(p[0] - cx) * sn + (p[1] - cy) * cs - off);
        fit = { dev: bw / 2, len: t1 - t0, D, c: [cx - off * sn, cy + off * cs], dir: [cs, sn], t0, t1 };
      }
    }
    return { o, path: true, P, on, V, Y: V, box, fit, vu: rateUnit(o.unit, ui) };
  }
  function unwrapSeq(a, ang) { if (!ang) return a.slice(); const o = [a[0]]; for (let i = 1; i < a.length; i++) { let d = a[i] - a[i - 1]; d -= 360 * Math.round(d / 360); o.push(o[i - 1] + d); } return o; }

  // a clock that starts again from nought each cycle: carry it on past the reset, so it runs steadily
  function unwrapSaw(a) {
    const lo = Math.min(...a), hi = Math.max(...a), o = [a[0]]; let last = 0;
    for (let i = 1; i < a.length; i++) { const d = a[i] - a[i - 1]; if (Math.abs(d) < (hi - lo) / 2) last = d; else if (!last) last = a[2] - a[1]; o.push(o[i - 1] + last); }
    return o;
  }

  // key numbers for output k
  function keyNumbers(t, k) {
    const A = t.an, O = t.outs[k], V = O.V, n = V.length - 1, out = [], warns = [];
    const vmax = Math.max(...V), vmin = Math.min(...V), vabs = Math.max(Math.abs(vmax), Math.abs(vmin)), eps = 1e-9 + vabs * 2e-3;
    const still = restsOf(V, eps), nz = v => Math.abs(v) <= 1e-6 * Math.max(1, vabs) ? '0' : num(v);
    const shocks = shockAt(V);
    const unit = O.o.unit;
    if (O.path) {
      const [x0, y0, x1, y1] = O.box;
      out.push(['Path, width × height', withUnit(`${num(x1 - x0)} × ${num(y1 - y0)}`, unit)]);
      if (O.fit) out.push([O.o.line.label || 'Straight-line error', withUnit('±' + num(O.fit.dev), unit) + ` over ${withUnit(num(O.fit.len), unit)}` +
        (O.fit.len > 0 ? ` (${num(100 * O.fit.dev / O.fit.len, O.fit.dev / O.fit.len < 0.001 ? 3 : 2)}%)` : '')]);
      out.push(['Speed along path', vmax - vmin <= 1e-6 * Math.max(1, vabs) || nz(vmin) === nz(vmax) ? withUnit(num(vmax, 3), plainUnit(O.vu)) + ', constant' : withUnit(`${nz(vmin)} to ${nz(vmax)}`, plainUnit(O.vu))]);
      if ((A.keys || []).includes('dwell')) { let s = 0; for (let i = 0; i < n; i++) s += (t.X[i + 1] - t.X[i]) * (still[i] + still[i + 1]) / 2; out.push(['At rest', s ? `${num(100 * s / t.span, 0)}% of the cycle${t.ui ? ', ' + posTxt(s, t) : ''}` : 'never']); }
    }
    for (const key of O.path ? [] : A.keys || []) {
      if (key === 'travel') { if (O.rot) { out.push([isAng(unit) ? 'Turned per cycle' : LIN[unit] ? 'Advance per cycle' : 'Gained per cycle', withUnit(num(Math.abs(O.rot)), unit)]); continue; } // a turning output: its net turn, not a swing
        const r = Math.max(...O.Y) - Math.min(...O.Y); out.push([isAng(unit) ? 'Swing' : 'Stroke', withUnit(num(r), unit)]); }
      else if (key === 'ratio') { const rng = vmax - vmin, u = plainUnit(O.vu); out.push([t.byCycle ? (isAng(unit) ? 'Velocity, ° per ° of the cycle' : 'Velocity per radian of the cycle') : O.vu === '×' ? 'Velocity ratio' : isAng(t.ui) ? 'Velocity per radian of input' : 'Velocity', rng <= 1e-6 * Math.max(1, vabs) ? withUnit(num(vmax, 3), u) + ', constant' : withUnit(`${nz(vmin)} to ${nz(vmax)}`, u)]); }
      else if (key === 'quickReturn') {
        // input travelled while the output goes each way, with the zero crossings found between samples
        let up = 0, dn = 0; for (let i = 0; i < n; i++) { if (still[i] && still[i + 1]) continue; const a = V[i], b = V[i + 1], w = t.X[i + 1] - t.X[i];
          if (a >= 0 && b >= 0) up += w; else if (a <= 0 && b <= 0) dn += w; else { const f = a / (a - b); if (a > 0) { up += f * w; dn += (1 - f) * w; } else { dn += f * w; up += (1 - f) * w; } } }
        if (up > 1e-6 && dn > 1e-6) { const r = Math.max(up, dn) / Math.min(up, dn); out.push(['Quick return, time slow ÷ fast', r < 1.005 ? 'none, 1 : 1' : `${num(r, 2)} : 1`]); }
      }
      else if (key === 'dwell') { let s = 0; for (let i = 0; i < n; i++) s += (t.X[i + 1] - t.X[i]) * (still[i] + still[i + 1]) / 2; out.push(['At rest', s ? `${num(100 * s / t.span, 0)}% of the cycle${t.ui ? ', ' + posTxt(s, t) : ''}` : 'never']); }
      else if (key === 'accel') {
        // the corner is the sample whose (central) velocity sits halfway between its neighbours'; the cycle wraps, so 360° is 0°
        const Vp = j => V[mod(j, n)], off = j => Math.abs(Vp(j) - (Vp(j - 1) + Vp(j + 1)) / 2);
        if (shocks.length) { const at = [...new Set(shocks.map(i => { const j = off(i) <= off(i + 1) ? i : i + 1; return posAt(t.X[mod(j, n)], t); }))].sort((a, b) => a - b);
          out.push(['Acceleration, peak', `unbounded: the speed jumps ${at.length > 6 ? `${at.length} times in the cycle` : `at ${at.map(x => posTxt(x, t)).join(at.length > 2 ? ', ' : ' and ')}`}`]); }
        else out.push(['Acceleration, peak', withUnit(num(Math.max(...O.A.map(Math.abs))), O.au)]);
      }
      else if (key === 'ma' && !t.byCycle) { const sc = (A.ma && A.ma.scale) || 1; out.push([(A.ma && A.ma.label) || 'Mechanical advantage, least', num(sc / vabs, 2) + (vmin * vmax <= 0 ? ', ∞ at dead centres' : '')]); }
    }
    (A.extra || []).forEach((e, j) => {
      const a = t.exv[j], v = e.reduce === 'min' ? Math.min(...a) : e.reduce === 'max' ? Math.max(...a) : e.reduce === 'range' ? Math.max(...a) - Math.min(...a) : a[0];
      out.push([e.label, withUnit(num(v, e.digits), e.unit)]);
      const w = e.warn && e.warn(v); if (w) warns.push(w);
    });
    return { rows: out, warns, still, shocks };
  }
  // force and torque from virtual work: with no friction, input power = output power, so the output's effort is the input's divided by the
  // velocity ratio (times an efficiency where the scene gives one). Lengths are drawing units read as millimetres.
  const LIN = { mm: 1e-3, in: 0.0254 };
  const effortKind = u => isAng(u) ? 'ang' : LIN[u] ? 'lin' : null;
  // Ein is the effort typed in: at the input, or for a reversed output (o.reverse: the output drives, as a piston drives a crank) at the output
  function forceOf(t, k, Ein) {
    const A = t.an, O = t.outs[k]; if (!A || O.path || A.force === false || O.o.force === false) return null;
    const ki = effortKind(A.input.unit), ko = effortKind(O.o.unit); if (!ki || !ko) return null;
    const rev = !!(O.o.reverse ?? A.reverse), eff = O.o.eff ?? A.eff ?? 1, uin = ki === 'ang' ? 'N·m' : 'N', uout = ko === 'ang' ? 'N·m' : 'N';
    // velocity ratio in SI (metres or radians of output per metre or radian of input); against the cycle, the ratio of the two rates
    const conv = (ko === 'lin' ? LIN[O.o.unit] : 1) / (ki === 'lin' ? LIN[A.input.unit] : 1);
    let Vs = O.V.map(v => v * conv / (O.degV ? R2D : 1)), driven = Vs.map(() => true);
    if (t.byCycle) { const vi = t.Vin, m = Math.max(...vi.map(Math.abs)); if (!(m > 0)) return null;
      driven = vi.map(v => Math.abs(v) > m * 0.02); Vs = Vs.map((v, i) => driven[i] ? v / vi[i] : 0); }
    if (O.drv) driven = driven.map((d, i) => d && O.drv[i]); // stretches the scene says the input doesn't drive (a fall, a spring's return)
    const V = Vs.map(Math.abs), vmax = Math.max(...V.filter((v, i) => driven[i])); if (!(vmax > 0)) return null;
    const K = keyNumbers(t, k), still = K.still, moving = V.map((v, i) => driven[i] && !still[i]), n = V.length - 1;
    // the figures quoted are for steady running: a few samples either side of a rest, or of a stretch not driven, are the engagement and
    // release (the curve still shows them). The cycle wraps: sample n is sample 0.
    const edge = moving.map((mv, i) => { for (let d = -3; d <= 3; d++) if (!moving[mod(i + d, n)]) return true; return false; });
    const dead = V.map((v, i) => moving[i] && !edge[i] && v < vmax * 2e-3);
    // dead points: where the output stops (or reverses) for an instant while the input goes on
    const apart = Math.max(isAng(t.ui) ? 6 : t.span / 60, 1.5 * t.span / n), near = x => deadAt.some(d => Math.abs(d - x) < apart || Math.abs(Math.abs(d - x) - t.span) < apart);
    const deadAt = []; for (let i = 0; i < n; i++) { if (!moving[i] || edge[i]) continue;
      const crosses = Vs[i] * Vs[i + 1] < 0 && moving[i + 1];
      if (dead[i] && dead[i + 1] && !crosses) { let j = i; while (j + 1 < n && dead[j + 1]) j++; const x = posAt((t.X[i] + t.X[j]) / 2, t); if (!near(x)) deadAt.push(x); i = j; continue; } // a slow one: its middle
      if (dead[i] || crosses) { const x = posAt(t.X[i] + (crosses ? (t.X[i + 1] - t.X[i]) * V[i] / (V[i] + V[i + 1]) : 0), t);
        if (!near(x)) deadAt.push(x); } }
    // a driven stretch (output.driven) that ends where the output stops and turns back (a single-acting piston at the end of its working
    // stroke, a lift that ends at the top of an eccentric's throw): that end is a dead point too, though it lies at the edge of the stretch
    if (O.drv) for (let i = 0; i < n; i++) { if (!moving[i]) continue;
      const j = !moving[mod(i - 1, n)] ? mod(i - 1, n) : !moving[mod(i + 1, n)] ? mod(i + 1, n) : -1; if (j < 0 || O.drv[j]) continue;
      const j2 = mod(j + (j === mod(i + 1, n) ? 1 : -1), n);   // the output turns back at the end, or just past it
      if (V[i] < vmax * 0.03 || (V[i] < vmax * 0.15 && (Vs[i] * Vs[j] < 0 || Vs[i] * Vs[j2] < 0))) {   // (not a release at speed: a stamp let fall)
        const h = j === mod(i + 1, n) ? t.X[i + 1] - t.X[i] : -(i ? t.X[i] - t.X[i - 1] : t.X[1] - t.X[0]);   // towards the stretch's end
        const x = posAt(t.X[i] + h * V[i] / ((V[i] + V[j]) || 1), t); if (!near(x)) deadAt.push(x); } }
    deadAt.sort((a, b) => a - b);
    // a driven output that eases into a rest (a Geneva wheel's radial entry and exit): its velocity falls to nothing at the rest's edge,
    // so the force there is unbounded, though the instant lies at the edge and isn't a dead point of the running motion
    let restEnds = false;
    const vinMax = t.byCycle ? Math.max(...t.Vin.map(Math.abs)) : 0;   // against the cycle: only where the input moves briskly (a ratio near its turn is noise)
    if (!rev) for (let i = 0; i < n && !restEnds; i++) { if (!moving[i] || (t.byCycle && Math.abs(t.Vin[i]) < 0.1 * vinMax)) continue;
      // a ramp, not a step: the speed builds over the next few samples (an engagement at full speed is not one)
      for (const s of [-1, 1]) { const j = mod(i + s, n), k1 = mod(i - s, n), k2 = mod(i - 2 * s, n), k3 = mod(i - 3 * s, n); if (moving[j] || !still[j] || !moving[k3]) continue;
        if (V[i] < vmax * 0.1 && V[i] < V[k1] && V[k1] < V[k2] && V[k2] < V[k3] && V[k3] > V[i] * 1.5 && V[k3] < vmax * 0.6) restEnds = true; } }
    const steady = (i) => moving[i] && !edge[i] && !dead[i];
    const E = V.map(v => rev ? eff * Ein * v : eff * Ein / v), live = E.filter((e, i) => steady(i) && isFinite(e)).sort((a, b) => a - b);
    if (!live.length) return null;
    const lo = live[0], med = live[live.length >> 1], hi = live[live.length - 1];
    const cap = rev ? hi : Math.min(hi, med * 12), over = E.map((e, i) => moving[i] && e > cap * 1.001);
    // the weakest point (for a reversed output, the strongest: its weakest are the dead points)
    let iw = -1; for (let i = 0; i < E.length; i++) if (steady(i) && (iw < 0 || (rev ? E[i] > E[iw] : E[i] < E[iw]))) iw = i;
    if (iw < 0) return null;
    const Vm = V.filter((v, i) => steady(i)), mlo = 1 / Math.max(...Vm), mhi = deadAt.length || restEnds ? Infinity : 1 / Math.min(...Vm);
    let sm = 0, sw = 0; for (let i = 0; i < n; i++) if (moving[i]) { const w = t.X[i + 1] - t.X[i]; sm += E[i] * w; sw += w; }
    // at a strike or a release the ratio can shoot up for an instant: the figures leave that out, and the panel says so
    let snap = Infinity; if (!rev) for (let i = 0; i < n; i++) if (moving[i] && edge[i] && E[i] < snap) snap = E[i]; if (!(snap < lo * 0.8)) snap = 0;
    let hs = 0; for (let i = 0; i < n; i++) hs += (t.X[i + 1] - t.X[i]) * (still[i] + still[i + 1]) / 2; // as the ‘At rest’ row counts it
    const held = 100 * hs / t.span, idle = 100 * driven.filter((d, i) => !d && !still[i]).length / driven.length; // (a stretch where both stand is counted once, as held)
    return { E, mask: moving, over, deadAt, lo: rev && deadAt.length ? 0 : lo, hi: !rev && (deadAt.length || restEnds) ? Infinity : hi, restEnds, cap, eff, uin, uout, ki, ko, same: ki === ko, mlo, mhi, rev,
      mean: rev && sw ? sm / sw : null, weakAt: posAt(t.X[iw], t), ui: t.ui, snap, held, idle, Ein, byCycle: t.byCycle, span: t.span };
  }
  // three significant figures, the way an engineer would quote a load
  const sig = v => { if (!isFinite(v)) return '∞'; const a = Math.abs(v); if (a === 0) return '0'; const d = Math.max(0, 2 - Math.floor(Math.log10(a))); return (+v.toFixed(Math.min(d, 6))).toLocaleString('en', { maximumFractionDigits: Math.min(d, 6) }); };
  const fmtE = (v, u) => !isFinite(v) ? 'unbounded' : v >= 1e4 ? sig(v / 1000) + ' k' + u : sig(v) + ' ' + u;
  const the = x => /^(both|the|a|an|one|each|all|its)\b/i.test(x) ? x : 'the ' + x;
  const plural = x => /^both\b/i.test(x) || /[^sui]s$/i.test(x);          // ‘wedges’, not ‘cross’, ‘axis’
  const vb = (x, v) => plural(x) ? v : v + 's';
  function forceRows(F, O, A) {
    const rows = [], notes = [], o = nm(O.o.label), ip = nm(A.input.label).replace(/ angle$/, ''), at = x => `${posTxt(x, F)} ${F.byCycle ? 'of the cycle' : F.ui === 's' ? 'into the cycle' : 'of the input'}`;
    const wo = F.ko === 'ang' ? 'torque' : 'force', wi = F.ki === 'ang' ? 'torque' : 'force', ideal = F.eff < 1 ? ', ideal' : '';
    // the effort typed as a force at a drawn arm (or a scene's own scale-free value): the result doesn't depend on the drawing's scale
    const ed = F.rev ? O.o.effort : A.input.effort, scaleFree = !!ed && (!!ed.scaleFree || ((F.rev ? F.ko : F.ki) === 'ang' && ed.radius > 0));
    const rng = (a, b, f, deadWord) => !isFinite(b) ? `${f(a)} at least; ${deadWord} ${F.deadAt.length ? 'at the dead points' : `as ${the(o)} ${vb(o, 'come')} to rest`}` : Math.abs(b - a) <= 1e-3 * Math.abs(a) ? `${f(a)}, constant` : `${f(a)} to ${f(b)}`;
    // over several turns of the input: given once, for each turn, only when they do come round at the same places every turn
    let dl = F.deadAt, each = false; const turns = Math.round(F.span / 360);
    if (!F.byCycle && isAng(F.ui) && turns > 1 && Math.abs(F.span - 360 * turns) < 1) { const g = [], tol = Math.max(6, F.span / 180);
      for (const x of dl) { const a = mod(x, 360), h = g.find(q => Math.min(Math.abs(q.a - a), 360 - Math.abs(q.a - a)) < tol); if (h) h.k++; else g.push({ a, k: 1 }); }
      if (g.length && g.every(q => q.k === turns)) { each = true; dl = g.map(q => Math.round(q.a)).sort((p, q) => p - q); } }
    const deadTxt = dl.length > 6 ? `${F.deadAt.length} dead points over the cycle` : `Dead point${dl.length > 1 ? 's' : ''} at ${dl.map(x => posTxt(x, F)).join(', ')}${each ? ' of each turn' : ''}`;
    if (F.rev) {
      // the output drives: what it gives at the input
      const maR = e => F.deadAt.length ? `${sig(e / F.mlo)} × at most; 0 at the dead points` : rng(e / F.mhi, e / F.mlo, v => `${sig(v)} ×`);
      if (F.same) { rows.push([`Mechanical advantage${ideal} (${wi} on ${the(ip)} ÷ ${wo} on ${the(o)})`, maR(1)]); if (F.eff < 1) rows.push(['Mechanical advantage, with friction', maR(F.eff)]); }
      else if (F.ki === 'ang') rows.push([`Equivalent arm${ideal} (torque = force × arm)`, F.deadAt.length ? `${sig(1e3 / F.mlo)} mm at most; 0 at the dead points` : rng(1e3 / F.mhi, 1e3 / F.mlo, v => sig(v) + ' mm')]);
      else rows.push([`Equivalent radius${ideal} (force = torque ÷ radius)`, rng(1e3 * F.mlo, 1e3 * F.mhi, v => sig(v) + ' mm', 'unbounded')]);
      rows.push([`${wi[0].toUpperCase() + wi.slice(1)} on ${the(ip)}`, F.deadAt.length ? `${fmtE(F.hi, F.uin)} at most; 0 at the dead points` : rng(F.lo, F.hi, v => fmtE(v, F.uin))]);
      if (F.mean != null) rows.push([`Mean ${wi}, while driven`, fmtE(F.mean, F.uin)]);
      if (F.eff < 1) rows.push(['Efficiency allowed for', `${sig(100 * F.eff)}%`]);
      if (F.hi / Math.max(F.lo, 1e-12) > 1.01) rows.push(['Greatest at', at(F.weakAt)]);
      if (F.deadAt.length) notes.push(`${deadTxt}: there ${the(o)} ${vb(o, 'stop')} for an instant while ${the(ip)} ${vb(ip, 'move')} on, so the ${wo} on it gives ${the(ip)} no ${wi}; a flywheel, a second cylinder or crank, or the momentum of the parts must carry it past.`);
    } else {
      if (F.same) { rows.push([`Mechanical advantage${ideal} (${wo} out ÷ in)`, rng(F.mlo, F.mhi, v => `${sig(v)} ×`, 'unbounded')]);
        if (F.eff < 1) rows.push(['Mechanical advantage, with friction', rng(F.eff * F.mlo, F.eff * F.mhi, v => `${sig(v)} ×`, 'unbounded')]); }
      else if (F.ki === 'ang') rows.push([`Equivalent arm${ideal} (force = torque ÷ arm)`, !isFinite(F.mhi) ? `${sig(1e3 / F.mlo)} mm at most; 0 ${F.deadAt.length ? 'at the dead points' : `as ${the(o)} ${vb(o, 'come')} to rest`}` : rng(1e3 / F.mhi, 1e3 / F.mlo, v => sig(v) + ' mm')]);
      else rows.push([`Equivalent radius${ideal} (torque = force × radius)`, rng(1e3 * F.mlo, 1e3 * F.mhi, v => sig(v) + ' mm', 'unbounded')]);
      rows.push([`Output ${wo}, ${o}`, rng(F.lo, F.hi, v => fmtE(v, F.uout), 'unbounded')]);
      if (F.eff < 1) rows.push(['Efficiency allowed for', `${sig(100 * F.eff)}%`]);
      if (F.hi / F.lo > 1.01) rows.push(['Weakest at', at(F.weakAt)]);
      if (F.deadAt.length) notes.push(`${deadTxt}: ${the(o)} ${vb(o, 'stop')} for an instant while the input moves on, so the ideal ${wo} there is unbounded. A load or an obstruction met there is carried by the frame and the joints, not passed back to the input; and if ${the(o)} were the driver, it could not start the input from there.`);
      if (isFinite(F.hi) && F.hi / F.lo > 4) notes.push(`The ${wo} available varies ${sig(F.hi / F.lo)}-fold over the cycle; a steady load is most likely to stall the drive near ${at(F.weakAt)}.`);
    }
    if (F.snap) notes.push(`For an instant, as the parts strike or let go, ${the(o)} ${vb(o, 'move')} much faster and the ${wo} on it drops to about ${fmtE(F.snap, F.uout)}; the figures above are for the steady driving between.`);
    if (F.held >= 1) notes.push(`Held still for ${num(F.held, 0)}% of the cycle: then no work passes between ${the(ip)} and ${the(o)}, and a load on it is carried by whatever holds it (a stop, a lock or a dwell).`);
    if (F.idle >= 5) notes.push(`For ${num(F.idle, 0)}% of the cycle ${the(o)} ${plural(o) ? 'aren’t' : 'isn’t'} driven through this connection (the input stands or turns back, or the part falls or springs back by itself); those stretches are left out.`);
    if (!F.same && !scaleFree) notes.push(`Lengths are drawing units read as millimetres, so this ${F.rev ? wi : wo} depends on the drawing’s scale: at twice the size every arm doubles, and the ${F.rev ? wi : wo} ${(F.ki === 'ang') === !F.rev ? 'halves' : 'doubles'}.`);
    return { rows, notes };
  }

  // samples where the velocity jumps (a corner in the motion: infinite acceleration for an instant)
  function shockAt(V) {
    const rng = Math.max(...V) - Math.min(...V), o = [], n = V.length - 1; if (rng < 1e-9) return o;
    const wraps = Math.abs(V[n] - V[0]) < 0.02 * rng, at = i => wraps ? V[mod(i, n)] : V[i];
    for (let i = 0; i < n; i++) {
      if (o.includes(i - 1)) continue;
      const one = Math.abs(V[i + 1] - V[i]) > 0.25 * rng;
      // central differences spread a jump over two steps: a big change over two samples between steady stretches is a jump as well
      const two = at(i + 2) - at(i), q = Math.abs(two) * 0.2;
      if (one || (Math.abs(two) > 0.25 * rng && Math.abs(at(i) - at(i - 1)) < q && Math.abs(at(i + 3) - at(i + 2)) < q)) o.push(i);
    }
    return o;
  }
  // samples where the output stands still, counting only rests of three samples or more (not the instant of a reversal)
  function restsOf(V, eps) {
    const s = V.map(v => Math.abs(v) <= eps);
    for (let i = 0; i < s.length;) { if (!s[i]) { i++; continue; } let j = i; while (j < s.length && s[j]) j++; // a slow reversal runs straight through nought: it is never quite still, and turns back at the end of it
      const a = V[i - 1], b = V[j], turns = i > 0 && j < V.length && j - i <= V.length / 45 && a * b < 0 && V.slice(i, j).every((v, k) => Math.abs(v - (a + (b - a) * (k + 1) / (j - i + 1))) < eps * 0.3);
      if (j - i < 3 || turns) for (let k = i; k < j; k++) s[k] = false; i = j; }
    return s;
  }

  /* ---------- plots ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  let uid = 0;
  function niceStep(r, n) { const s = r / n, p = 10 ** Math.floor(Math.log10(s)), q = s / p; return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p; }
  // draw one curve over the cycle into svg; returns a function that places the cursor at sample position u (0..N)
  function plot(svg, X, Y, o) {
    const W = Math.max(200, Math.round(svg.parentNode.clientWidth || 320)), H = o.h || 118, L = 46, Rm = 10, T = 10, B = 22;
    const pw = W - L - Rm, ph = H - T - B, span = X[X.length - 1] || 1;
    const skip = new Set(); if (o.markShock) for (const i of o.shocks || []) { skip.add(i - 1); skip.add(i); skip.add(i + 1); skip.add(i + 2); }
    let yr = Y.filter((y, i) => !skip.has(i) && (!o.mask || o.mask[i]) && isFinite(y) && !(y > o.ymax)); if (!yr.length) yr = Y.filter(y => isFinite(y)); if (!yr.length) yr = [0];
    let y0 = Math.min(...yr), y1 = Math.max(...yr);
    if (y1 - y0 < (o.flatTol || 1e-6) * Math.max(1, Math.abs(y1))) { const c = (y0 + y1) / 2, w = Math.max(Math.abs(c) * 0.25, 1); y0 = c - w; y1 = c + w; }
    else { const pad = (y1 - y0) * 0.08; y0 -= pad; y1 += pad; }
    const sx = x => L + x / span * pw, sy = y => T + (y1 - Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), y))) / (y1 - y0) * ph;
    const id = 'tp' + (++uid);
    let s = `<defs><clipPath id="${id}c"><rect x="${L}" y="${T}" width="${pw}" height="${ph}"/></clipPath>
      <pattern id="${id}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line class="hatch" x1="0" y1="0" x2="0" y2="5"/></pattern></defs>`;
    // rests, hatched like a section
    if (o.still) { let a = -1; for (let i = 0; i <= o.still.length; i++) { const on = i < o.still.length && o.still[i]; if (on && a < 0) a = i; if (!on && a >= 0) { s += `<rect class="rest" x="${sx(X[a])}" y="${T}" width="${Math.max(1, sx(X[i - 1]) - sx(X[a]))}" height="${ph}" fill="url(#${id}h)"/>`; a = -1; } } }
    // grid: quarter turns across, and a centre line at zero
    const xt = Math.abs(span - 360) < 1 ? 90 : niceStep(span, 4);
    const xd = Math.max(0, -Math.floor(Math.log10(xt) + 1e-9)), nx = Math.floor(span / xt + 1e-6);
    for (let k = 0; k <= nx; k++) { const x = k * xt; s += `<line class="grid" x1="${sx(x)}" x2="${sx(x)}" y1="${T}" y2="${T + ph}"/><text class="xt" x="${sx(x)}" y="${H - 6}" text-anchor="${x === 0 ? 'start' : sx(x) > L + pw - 12 ? 'end' : 'middle'}">${num(x, xd)}${o.xu === '°' ? '°' : ''}</text>`; }
    if (y0 < 0 && y1 > 0) s += `<line class="zero" x1="${L}" x2="${L + pw}" y1="${sy(0)}" y2="${sy(0)}"/>`;
    s += `<rect class="frame" x="${L}" y="${T}" width="${pw}" height="${ph}"/>`;
    const top = Math.max(...yr), bot = Math.min(...yr), M = Math.max(Math.abs(top), Math.abs(bot)), dig = M >= 100 ? 0 : M >= 10 ? 1 : M >= 1 ? 2 : 3;
    const yl = (y, cls = '') => `<text class="yt ${cls}" x="${L - 5}" y="${sy(y) + 4}" text-anchor="end">${Math.abs(y) <= (y1 - y0) * 1e-4 ? '0' : num(y, dig)}</text>`;
    s += yl(top) + (Math.abs(top - bot) > 1e-9 * Math.max(1, Math.abs(top)) ? yl(bot) : '');
    if (y0 < 0 && y1 > 0 && Math.abs(sy(0) - sy(top)) > 14 && Math.abs(sy(0) - sy(bot)) > 14) s += yl(0, 'z');
    // the curve, broken where the motion has a corner
    let d = ''; for (let i = 0; i < X.length; i++) { if (o.mask && !o.mask[i]) continue; const brk = (o.shocks && o.shocks.includes(i - 1) && o.breakAt) || (o.mask && !o.mask[i - 1]); d += (i && !brk ? 'L' : 'M') + sx(X[i]).toFixed(1) + ' ' + sy(Y[i]).toFixed(1); }
    s += `<path class="curve" clip-path="url(#${id}c)" d="${d}"/>`;
    // a mark beside its sample, turned to the left of it near the right-hand edge
    const mark = (px, y, t) => { const left = px > L + pw - 16; return `<text class="inf" x="${px + (left ? -3 : 3)}" y="${y}"${left ? ' text-anchor="end"' : ''}>${t}</text>`; };
    if (o.over) { let prev = false; for (let i = 0; i < X.length; i++) { if (o.over[i] && !prev) s += mark(sx(X[i]), T + 11, o.deadSet && o.deadSet[i] ? '∞' : '↑'); prev = o.over[i]; } }
    for (const i of o.shocks || []) if (o.markShock) { const up = Y[i] + (Y[i + 1] ?? Y[1]) >= 0; s += mark(sx((X[i] + X[Math.min(i + 1, X.length - 1)]) / 2), up ? T + 11 : T + ph - 4, '∞'); }
    s += `<g class="cur"><line x1="0" x2="0" y1="${T}" y2="${T + ph}"/><circle r="3.6" cx="0" cy="0"/></g>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = s;
    const cur = svg.querySelector('.cur'), ln = cur.querySelector('line'), dot = cur.querySelector('circle');
    return { L, pw, tiny: (y1 - y0) * 1e-4, at(u) { const i = Math.max(0, Math.min(X.length - 2, Math.floor(u))), f = u - i, x = X[i] + (X[i + 1] - X[i]) * f;
      const y = Y[i] + (Y[i + 1] - Y[i]) * f, px = sx(x); ln.setAttribute('x1', px); ln.setAttribute('x2', px);
      const off = !isFinite(y) || (o.mask && !o.mask[Math.round(u)]); if (!off) { dot.setAttribute('cx', px); dot.setAttribute('cy', sy(y)); } // no dot at a dead point
      dot.style.visibility = off ? 'hidden' : ''; return off ? NaN : y; } };
  }

  // draw a traced point's path to equal scales, with a square grid measured from its middle (or from o.origin), the best straight line
  // over the useful stroke for a straight-line motion, and an arrow for the way round; returns the cursor (a dot on the path) and a picker
  function pathPlot(svg, O, mh) {
    const N = O.P.length - 1;
    const W = Math.max(200, Math.round(svg.parentNode.clientWidth || 320)), L = 46, Rm = 10, T = 10, B = 22, pad = 12, pw = W - L - Rm;
    const P = O.P, [x0, y0, x1, y1] = O.box, w = x1 - x0, h = y1 - y0, big = Math.max(w, h, 1e-9);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, org = O.o.origin || [cx, cy];
    const maxH = mh || Math.max(150, Math.min(300, W * 0.7)), minH = Math.min(64, maxH);
    let s = (pw - 2 * pad) / Math.max(w, big * 1e-3); if (h * s > maxH - 2 * pad) s = (maxH - 2 * pad) / Math.max(h, 1e-9);
    const ph = Math.max(minH, h * s + 2 * pad), H = T + ph + B;
    const sx = x => L + pw / 2 + (x - cx) * s, sy = y => T + ph / 2 - (y - cy) * s;
    const id = 'tp' + (++uid);
    let g = `<defs><clipPath id="${id}c"><rect x="${L}" y="${T}" width="${pw}" height="${ph}"/></clipPath></defs>`;
    // a square grid from the origin, as coarse as the labels need
    let st = niceStep(Math.max(pw, ph) / s, 4); while (st * s < 38) st = niceStep(st * 2.2, 1);
    const xa = Math.ceil((cx - pw / 2 / s - org[0]) / st), xb = Math.floor((cx + pw / 2 / s - org[0]) / st), ya = Math.ceil((cy - ph / 2 / s - org[1]) / st), yb = Math.floor((cy + ph / 2 / s - org[1]) / st);
    const dig = st >= 1 ? 0 : st >= 0.1 ? 1 : 2, lab = v => Math.abs(v) < st * 1e-6 ? '0' : num(v, dig);
    for (let k = xa; k <= xb; k++) { const X = sx(org[0] + k * st); g += `<line class="${k ? 'grid' : 'zero'}" x1="${X}" x2="${X}" y1="${T}" y2="${T + ph}"/>`;
      if (X > L + 8 && X < L + pw - 8) g += `<text class="xt" x="${X}" y="${H - 6}" text-anchor="middle">${lab(k * st)}</text>`; }
    for (let k = ya; k <= yb; k++) { const Y = sy(org[1] + k * st); g += `<line class="${k ? 'grid' : 'zero'}" x1="${L}" x2="${L + pw}" y1="${Y}" y2="${Y}"/>`;
      if (Y > T + 6 && Y < T + ph - 4) g += `<text class="yt" x="${L - 5}" y="${Y + 4}" text-anchor="end">${lab(k * st)}</text>`; }
    g += `<rect class="frame" x="${L}" y="${T}" width="${pw}" height="${ph}"/>`;
    // the best straight line, a little longer than the stroke
    const F = O.fit;
    if (F) { const e = (F.t1 - F.t0) * 0.06, a = F.t0 - e, b = F.t1 + e, cxl = F.c[0] + F.dir[0] * (F.t0 + F.t1) / 2, cyl = F.c[1] + F.dir[1] * (F.t0 + F.t1) / 2;
      const p0 = [cxl + F.dir[0] * (a - (F.t0 + F.t1) / 2), cyl + F.dir[1] * (a - (F.t0 + F.t1) / 2)], p1 = [cxl + F.dir[0] * (b - (F.t0 + F.t1) / 2), cyl + F.dir[1] * (b - (F.t0 + F.t1) / 2)];
      g += `<line class="best" clip-path="url(#${id}c)" x1="${sx(p0[0])}" y1="${sy(p0[1])}" x2="${sx(p1[0])}" y2="${sy(p1[1])}"/>`; }
    // the path: the useful stroke heavy, the rest light (all heavy when there is no stroke to pick out)
    const seg = want => { let d = ''; for (let i = 0; i < P.length; i++) { const on = !F || O.on[i]; if (on !== want) continue; const prevOn = i && (!F || O.on[i - 1]) === want; d += (prevOn ? 'L' : 'M') + sx(P[i][0]).toFixed(1) + ' ' + sy(P[i][1]).toFixed(1); } return d; };
    if (F) g += `<path class="curve off" clip-path="url(#${id}c)" d="${seg(false)}"/>`;
    g += `<path class="curve" clip-path="url(#${id}c)" d="${seg(true)}"/>`;
    // which way round: an arrowhead an eighth of the way through the cycle, if the point is moving there
    const ia = Math.round(N / 8), q0 = P[ia - 2], q1 = P[ia + 2], tx = sx(q1[0]) - sx(q0[0]), ty = sy(q1[1]) - sy(q0[1]), tl = Math.hypot(tx, ty);
    if (tl > 1) { const ux = tx / tl, uy = ty / tl, X = sx(P[ia][0]), Y = sy(P[ia][1]);
      g += `<path class="arr" d="M${(X + ux * 5).toFixed(1)} ${(Y + uy * 5).toFixed(1)}L${(X - ux * 4 - uy * 4).toFixed(1)} ${(Y - uy * 4 + ux * 4).toFixed(1)}L${(X - ux * 4 + uy * 4).toFixed(1)} ${(Y - uy * 4 - ux * 4).toFixed(1)}Z"/>`; }
    g += `<g class="cur"><circle r="4.2" cx="0" cy="0"/></g>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = g;
    const dot = svg.querySelector('.cur circle');
    return {
      at(u) { const i = Math.max(0, Math.min(P.length - 2, Math.floor(u))), f = u - i, x = P[i][0] + (P[i + 1][0] - P[i][0]) * f, y = P[i][1] + (P[i + 1][1] - P[i][1]) * f;
        dot.setAttribute('cx', sx(x)); dot.setAttribute('cy', sy(y)); return [x - org[0], y - org[1]]; },
      pick(px, py) { let best = 0, bd = Infinity; for (let i = 0; i < N; i++) { const d = (sx(P[i][0]) - px) ** 2 + (sy(P[i][1]) - py) ** 2; if (d < bd) { bd = d; best = i; } } return best; },
      fmt: ([x, y]) => `${num(x)}, ${num(y)}${O.o.unit ? ' ' + O.o.unit : ''}`
    };
  }

  /* ---------- the panel ---------- */
  const footText = t => 'Curves over one cycle of the input; the red line follows the drawing, and you can drag along a curve to move it. ' +
    (isAng(t.ui) ? `Velocity ratio is output movement per radian of ${t.byCycle ? 'the cycle' : 'input'}; acceleration is per radian² of ${t.byCycle ? 'the cycle' : 'input'}: multiply by ω² for ${t.byCycle ? 'a cycle' : 'an input'} turning at ω rad/s.`
      : t.ui === 's' ? 'Velocity and acceleration are per second.' : `Velocity is output movement per ${perUnit(t.ui)} of input, and acceleration the change of that per ${perUnit(t.ui)}.`) + ' Hatching marks where the output stands still.';
  // opts: { host, n, build, player: () => Player, params, notes (from the address), onParams(params, query), onPause(), share() }
  // o.apply3d(params) -> error | null: a view with dimensions but no 2D player (a parametric 3D view): sliders only, no curves.
  // o.extra(params) -> error | null: a further test (and update) once the 2D trial passes, e.g. the 3D view when it is showing.
  function mount(o) {
    const build = o.build, P = build.params || [], only3 = !o.player, first = only3 ? null : o.player();
    let who3 = false; // the 3D model, not the 2D trial, refused the setting
    let effIn = null, effFor = null; // the effort put in at the input, for the force analysis
    if (!P.length && (only3 || !first.m.analysis)) return null;
    let params = Object.assign({}, o.params), last = null, outIx = 0, plots = [], pending = 0, opened = false;
    const D = (k) => P.find(d => d.key === k);
    const el = document.createElement('details'); el.className = 'tune'; el.id = 'tune';
    el.innerHTML = `<summary><span class="tune-t">Tune and analyse</span><span class="tune-s">${only3 ? 'Change the dimensions of the 3D model' : P.length ? 'Change the dimensions; see the motion' : 'The motion over one cycle'}</span><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
      <div class="tune-body">
        ${P.length ? `<p class="tune-intro">Starts at Brown’s proportions.${P.some(q => q.unit === 'mm') ? ' Lengths are drawing units: read them as millimetres at any scale.' : ''}</p>
        <div class="tune-params">${P.map(d => `<div class="tp" data-k="${esc(d.key)}">
          <label for="tp-${esc(d.key)}">${esc(d.label)}</label><output id="to-${esc(d.key)}" for="tp-${esc(d.key)}"></output>
          <div class="tp-row"><button type="button" class="tp-step" data-d="-1" aria-label="${esc(d.label)}: less">−</button>
          <input type="range" id="tp-${esc(d.key)}" min="${d.min}" max="${d.max}" step="${d.step}" value="${params[d.key]}">
          <button type="button" class="tp-step" data-d="1" aria-label="${esc(d.label)}: more">+</button></div></div>`).join('')}</div>` : ''}
        <div class="tune-msg" id="tuneMsg" role="status" aria-live="polite"></div>
        ${P.length ? `<div class="tune-acts"><button type="button" class="textbtn strong" id="tuneReset">Back to Brown’s</button><button type="button" class="textbtn" id="tuneLink">Copy link</button></div>` : ''}
        <div class="tune-out" id="tuneOut"></div>
        <dl class="tune-keys" id="tuneKeys"></dl>
        <div class="tune-force" id="tuneForce" hidden></div>
        <div class="tune-plots" id="tunePlots"></div>
        <p class="tune-foot"${only3 ? ' hidden' : ''}></p>
      </div>`;
    o.host.after(el);
    const $ = s => el.querySelector(s), msg = $('#tuneMsg');
    const showVal = k => { const d = D(k), out = $('#to-' + CSS.escape(k)), inp = $('#tp-' + CSS.escape(k)), s = d.names ? d.names[params[k]] : num(params[k], stepDigits(d.step)); // a choice shows its name
      out.innerHTML = `${s}${d.unit ? `<small>${esc(d.unit)}</small>` : ''}${Math.abs(params[k] - d.value) < 1e-9 ? '<i>Brown</i>' : ''}`; inp.value = params[k]; inp.setAttribute('aria-valuetext', withUnit(s, d.unit)); };
    P.forEach(d => showVal(d.key));
    const say = (error, warns = [], notes = [], keeps) => {
      msg.innerHTML = (error ? `<p class="err"><b>Can’t work.</b> ${esc(error)}${keeps ? ` <span>${only3 ? 'The model keeps' : who3 ? 'The drawing and the 3D model keep' : 'The drawing keeps'} the last setting that works.</span>` : ''}</p>` : '') +
        warns.map(w => `<p class="warn"><b>Caution.</b> ${esc(w)}</p>`).join('') + notes.map(w => `<p class="note">${esc(w)}</p>`).join('');
      el.classList.toggle('bad', !!error);
    };
    // the panel's analysis: from a trial of the current (valid) dimensions
    // the figures for output k: [title, subtitle, unit of its readout, aria label, kind ('path' or a curve's samples), plot options, axis label]
    const effMap = new Map(); // the effort typed in, per output
    function buildFigs(t, k) {
      const A = t.an, O = t.outs[k], K = keyNumbers(t, k);
      const xu = t.byCycle ? '°' : A.input.unit, il = t.byCycle ? 'the cycle' : nm(A.input.label),
        xl = t.byCycle ? 'Through the cycle, degrees' : `${esc(A.input.label)}${xu ? `, ${xu === '°' ? 'degrees' : esc(xu)}` : ''}`;
      const ang = isAng(O.o.unit), lo = esc(nm(O.o.label)), per = t.byCycle ? 'per radian of the cycle' : `per ${isAng(xu) ? 'radian' : xu === 's' ? 'second' : perUnit(xu)} of input`;
      const figs = O.path ? [['Path', `${O.o.label}, equal scales${O.o.unit ? ', ' + O.o.unit : ''}`, O.o.unit, `The path of the ${lo}, drawn to equal scales`, 'path', {}, esc(O.o.originLabel || `x, y${O.o.unit ? ' in ' + O.o.unit : ''} from the middle of the path`)],
          ['Speed along the path', O.vu, O.vu, `Speed of the ${lo} along its path against ${esc(il)} over one cycle`, O.V, { flatTol: 2e-3 }, xl]].concat(O.fit ? [
          ['Off the line', `${O.o.unit ? O.o.unit + ', ' : ''}over the stroke`, O.o.unit, `Deviation of the ${lo} from the best straight line against ${esc(il)}`, O.fit.D, { mask: O.on }, xl]] : [])
        : [['Position', `${O.o.label}${O.o.unit ? ', ' + (ang ? 'degrees' : O.o.unit) : ''}`, O.o.unit, `Position of the ${lo} against ${esc(il)} over one cycle`, O.Y, {}, xl],
          [O.vu === '×' && !t.byCycle ? 'Velocity ratio' : 'Velocity', O.vu === '×' ? (t.byCycle ? '° per ° of the cycle' : 'output ÷ input') : O.vu, O.vu, `${O.vu === '×' ? 'Velocity ratio' : 'Velocity'} of the ${lo} against ${esc(il)} over one cycle`, O.V, { breakAt: true }, xl],
          ['Acceleration', O.vu === '×' ? per : O.au, O.au, `Acceleration of the ${lo} against ${esc(il)} over one cycle`, O.A, { markShock: true }, xl]];
      // force and torque: the effort at the input (typed in, or the scene's own), and what it gives at the output
      const Oo = O.o, revO = !!(Oo.reverse ?? A.reverse), kIn = effortKind(revO ? Oo.unit : A.input.unit);
      const eDef = (revO ? Oo.effort : A.input.effort) || (kIn === 'ang' ? { value: 10 } : { value: 100 });
      const atR = kIn === 'ang' && eDef.radius > 0; // typed as a force at a radius (drawing mm)
      if (!effMap.has(Oo)) effMap.set(Oo, atR ? eDef.force : eDef.value);
      const eIn = effMap.get(Oo), F = forceOf(t, k, atR ? eIn * eDef.radius / 1000 : eIn);
      if (F) {
        const deadSet = F.E.map((e, i) => F.mask[i] && F.over[i] && !isFinite(F.hi));
        if (revO) figs.push([F.ki === 'ang' ? 'Torque on the input' : 'Force on the input', `${A.input.label}, ${F.uin}, for ${fmtE(F.Ein, F.uout)} on the ${nm(O.o.label)}`, F.uin, `${F.ki === 'ang' ? 'Torque' : 'Force'} on the ${esc(nm(A.input.label))} against ${esc(il)} over one cycle, for a steady effort on the ${lo}`, F.E, { mask: F.mask }, xl]);
        else figs.push([F.ko === 'ang' ? 'Output torque' : 'Output force', `${O.o.label}, ${F.uout}, for ${fmtE(F.Ein, F.uin)} in`, F.uout, `${F.ko === 'ang' ? 'Torque' : 'Force'} on the ${lo} against ${esc(il)} over one cycle, for a steady effort at the input`, F.E, { mask: F.mask, over: F.over, deadSet, ymax: F.cap }, xl]);
      }
      return { A, O, K, xu, il, xl, figs, F, eDef, atR, revO, eIn };
    }
    // figures go into the page first and are drawn after, when the grid has settled and each knows its width; a drawn figure is a plot
    // with a cursor and a scrub
    function addFig(host, f, k, cls) {
      const [t1, t2, , aria, Y, , x] = f;
      host.insertAdjacentHTML('beforeend', `<figure class="tplot${Y === 'path' ? ' tpath' : ''}${cls ? ' ' + cls : ''}"><figcaption><b>${t1}</b> <span title="${esc(t2)}">${esc(t2)}</span><output data-v="${k}"></output></figcaption><svg role="img" aria-label="${aria}"></svg><span class="xl">${x}</span></figure>`);
      return host.lastElementChild;
    }
    function drawFig(fig, B, f) {
      const [, , u, , Y, opt] = f, svg = fig.querySelector('svg');
      const p = Y === 'path' ? pathPlot(svg, B.O, opt.h) : plot(svg, last.X, Y, Object.assign({ xu: B.xu, still: B.K.still, shocks: opt.mask ? [] : B.K.shocks }, opt));
      p.out = fig.querySelector('output'); p.u = u; p.svg = svg; return p;
    }
    // a figure pinned above the page (with the drawing), chosen by output and title
    let pinHost = null, pinSel = null, pinPlot = null;
    function drawPin() {
      if (pinPlot) { plots = plots.filter(p => p !== pinPlot); pinPlot = null; }
      if (!pinHost) return; pinHost.innerHTML = '';
      if (!pinSel || !last || !last.an || !last.outs[pinSel.k]) return;
      const B = pinSel.k === outIx && last._b ? last._b : buildFigs(last, pinSel.k), f = B.figs.find(x => x[0] === pinSel.title);
      if (!f) { pinHost.innerHTML = '<p class="pin-none">Not available for this output.</p>'; return; }
      const f2 = f.slice(); f2[5] = Object.assign({}, f[5], { h: pinHost.clientWidth > 600 ? 130 : 96 }); if (last.outs.length > 1 && !f[1].startsWith(B.O.o.label)) f2[1] = `${B.O.o.label}: ${f[1]}`;
      pinPlot = drawFig(addFig(pinHost, f2, 'pin'), B, f2); bindScrub(pinPlot); plots.push(pinPlot);
    }
    function render(t) {
      last = t; const A = t.an; if (!A) { $('#tuneKeys').innerHTML = ''; $('#tunePlots').innerHTML = '<p class="tune-none">This movement has no analysis yet.</p>'; drawPin(); return; }
      if (outIx >= t.outs.length) outIx = 0;
      $('#tuneOut').innerHTML = t.outs.length > 1 ? `<div class="tune-seg" role="group" aria-label="Output to analyse">${t.outs.map((x, k) => `<button type="button" data-o="${k}" aria-pressed="${k === outIx}">${esc(x.o.label)}</button>`).join('')}</div>` : '';
      const B = buildFigs(t, outIx), { O, K, xu, figs, F, eDef, atR, revO } = B; t._b = B;
      $('#tuneKeys').innerHTML = K.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
      const box = $('#tunePlots'), FB = $('#tuneForce'), Oo = O.o;
      if (F) {
        const R = forceRows(F, O, A), lab = eDef.label || (revO ? `${F.ko === 'ang' ? 'Torque' : 'Force'} on the ${nm(Oo.label)}` : `Input ${F.ki === 'ang' ? 'torque' : 'force'}, ${nm(A.input.label)}`);
        FB.hidden = false;
        FB.innerHTML = `<h3>Force and torque <span>ideal: no friction${F.eff < 1 ? ` beyond the ${num(100 * F.eff, 0)}% efficiency allowed for` : ''}</span></h3>
          <label class="tf-in">${esc(lab)} <input type="number" id="tfIn" inputmode="decimal" min="0" step="any" value="${B.eIn}"> <span class="tf-u">${atR ? `N at ${sig(eDef.radius)} mm <small>(${fmtE(F.Ein, 'N·m')})</small>` : revO ? F.uout : F.uin}</span></label>
          <dl class="tune-keys">${R.rows.map(([k2, v]) => `<dt>${esc(k2)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${R.notes.map(w => `<p class="note">${esc(w)}</p>`).join('')}`;
        const inp = $('#tfIn'); inp.addEventListener('change', () => { const v = +inp.value; if (v > 0 && isFinite(v)) { effMap.set(Oo, v); render(last); } else inp.value = B.eIn; });
      } else { FB.hidden = true; FB.innerHTML = ''; }
      box.innerHTML = '';
      { const els = figs.map((f, k) => addFig(box, f, k)); plots = els.map((e, k) => drawFig(e, B, figs[k])); }
      $('.tune-foot').textContent = O.path ? 'The path is drawn to equal scales; the red dot follows the drawing, and you can drag along a figure to move it. ' + (isAng(xu) ? 'Speed along the path is distance moved per radian of input: multiply by ω for an input turning at ω rad/s.' : `Speed along the path is distance moved per ${perUnit(xu)}.`) +
        (O.fit ? ' For a straight-line motion the dash-dot line is the best straight line over the useful stroke (drawn heavy), placed to make the greatest deviation least.' : '') + ' Hatching marks where the point stands still.' : footText(t);
      plots.forEach(p => bindScrub(p));
      const byc = t.byCycle ? [`The input (${nm(A.input.label)}) doesn’t move steadily one way, so the curves are drawn against the cycle (one whole cycle = 360°), and rates are per radian of the cycle.`] : [];
      say(sticky.error, (A.warns || []).concat(K.warns), sticky.notes.concat(A.notes || [], byc));
      drawPin();
      if (o.player) frame(o.player().m, true);
    }
    let sticky = { error: o.error || null, notes: (o.notes || []).slice() }; // about the address: shown until the next change
    // the cursor: where the drawing is in the cycle
    let lastU = -1;
    function frame(m, force) {
      if (!last || !last.an || !plots.length || (!el.open && !pinPlot)) return;
      const A = m.analysis; if (!A) return;
      const x = last.byCycle ? mod(m.phase() - last.ph0, A.cycle || TAU) / (A.cycle || TAU) * 360 : mod(A.input.fn(m) - last.x0, last.span);
      const X = last.X; let N = last.N, i = Math.min(N - 1, Math.floor(x / last.span * N)); while (i > 0 && X[i] > x) i--; while (i < N - 1 && X[i + 1] < x) i++;
      const u = i + Math.max(0, Math.min(1, (x - X[i]) / ((X[i + 1] - X[i]) || 1)));
      if (!force && Math.abs(u - lastU) < 0.02) return; lastU = u;
      plots.forEach(p => { const y = p.at(u); p.out.textContent = p.fmt ? p.fmt(y) : !isFinite(y) ? '—' : (Math.abs(y) <= p.tiny ? '0' : num(y)) + (p.u && p.u !== '×' ? (p.u === '°' ? '°' : '\u202f' + p.u) : ''); });
    }
    // drag along a plot to put the drawing at that point of the cycle
    function bindScrub(p) {
      const go = e => { const r = p.svg.getBoundingClientRect(), vbW = p.svg.viewBox.baseVal.width || r.width, px = (e.clientX - r.left) * vbW / r.width, py = (e.clientY - r.top) * vbW / r.width;
        const m = o.player().m, A = m.analysis, cyc = A.cycle || TAU, ph = m.phase(), N = last.N;
        // the input value we want (or on a path, the nearest point of it), then the sample whose input is nearest, then that phase in the current cycle
        let best = 0;
        if (p.pick) best = p.pick(px, py);
        else { const want = Math.max(0, Math.min(1, (px - p.L) / p.pw)) * last.span; for (let i = 0; i <= N; i++) if (Math.abs(last.X[i] - want) < Math.abs(last.X[best] - want)) best = i; }
        const base = ph - mod(ph - last.ph0, cyc); let t = base + best / N * cyc; if (m.swing) t = Math.max(m.swing[0], Math.min(m.swing[1], t));
        if (m.playing) { o.onPause && o.onPause(); m.playing = false; }
        m.seek(t); o.player().renderOnce(); frame(m, true); o.onSeek && o.onSeek(m); };
      p.svg.addEventListener('pointerdown', e => { p.svg.setPointerCapture(e.pointerId); go(e); p.svg.onpointermove = go; });
      const end = () => { p.svg.onpointermove = null; }; p.svg.addEventListener('pointerup', end); p.svg.addEventListener('pointercancel', end);
    }
    function analyseNow() { if (only3) return; const t = trial(build, params); if (t.ok) render(t); else say(t.error); }
    // a slider moved: try the new dimensions offscreen; only if they work does the drawing change
    function apply() {
      pending = 0; sticky = { error: null, notes: [] }; who3 = false;
      const done = () => o.onParams && o.onParams(Object.assign({}, params), query(build, params));
      if (only3) { const e = (build.feasible && build.feasible(params)) || o.apply3d(params); say(e, [], [], !!e); if (!e) done(); return; }
      const t = trial(build, params);
      if (!t.ok) { say(t.error, [], [], true); return; }
      const e = o.extra && o.extra(params); if (e) { who3 = true; say(e, [], [], true); return; }
      o.player().rebuild(params); done();
      render(t);
    }
    const schedule = () => { if (!pending) pending = requestAnimationFrame(apply); };
    el.querySelectorAll('.tp').forEach(row => {
      const k = row.dataset.k, d = D(k), inp = row.querySelector('input');
      inp.addEventListener('input', () => { params[k] = snap(d, +inp.value); showVal(k); schedule(); });
      row.querySelectorAll('.tp-step').forEach(b => b.addEventListener('click', () => { params[k] = snap(d, params[k] + (+b.dataset.d) * d.step); showVal(k); schedule(); }));
    });
    if (P.length) {
      $('#tuneReset').onclick = () => { params = defaults(build); P.forEach(d => showVal(d.key)); schedule(); };
      $('#tuneLink').onclick = () => o.share && o.share();
    }
    el.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b || !last) return; outIx = +b.dataset.o; render(last); });
    el.addEventListener('toggle', () => { if (el.open && !opened) { opened = true; analyseNow(); } else if (el.open && last) render(last); });
    let rw = 0; const ro = new ResizeObserver(() => { const w = el.clientWidth; if (w && Math.abs(w - rw) > 2) { rw = w; if (el.open && last) render(last); } }); ro.observe(el);
    if (o.open) el.open = true;
    if (sticky.notes.length || sticky.error) say(sticky.error, [], sticky.notes);
    // the figures that can be pinned: [{ k, out, title }] for every output; runs the analysis if it hasn't run
    function figList() {
      if (only3) return [];
      if (!last) { const t = trial(build, params); if (!t.ok) return []; last = t; if (el.open || pinSel) render(t); }
      if (!last.an) return [];
      return last.outs.flatMap((O, k) => buildFigs(last, k).figs.map(f => ({ k, out: O.o.label, title: f[0] })));
    }
    let pw = 0; const pro = new ResizeObserver(() => { const w = pinHost ? pinHost.clientWidth : 0; if (w && Math.abs(w - pw) > 2) { pw = w; if (pinSel && last) drawPin(); } });
    function pin(host, sel) { if (host !== pinHost) { pro.disconnect(); if (host) pro.observe(host); } pinHost = host; pinSel = sel; if (sel && !last) figList(); if (last) render(last); else drawPin(); }
    return { frame, el, figList, pin, params: () => Object.assign({}, params), destroy() { el.remove(); ro.disconnect(); pro.disconnect(); if (pinHost) pinHost.innerHTML = ''; if (pending) cancelAnimationFrame(pending); } };
  }

  // the dimensions to start a movement with, from its address: { params, notes, error } (an unworkable linked setting falls back to Brown's)
  function initial(build, q) {
    const r = parse(build, q);
    if (!q || !build.params) return r;
    const t = trial(build, r.params);
    if (!t.ok) return { params: defaults(build), notes: r.notes, error: 'The linked setting can’t work, so this shows Brown’s proportions. ' + t.error };
    return r;
  }

  window.Tune = { mount, initial, parse, query, trial, defaults, forceOf, forceRows, keyNumbers };
})();

/* Opting a scene in (guide for scene authors)
   1. Declare the dimensions after the build function, Brown's proportions as the defaults:
        S[92].params = [{ key: 'r', label: 'Crank radius', min: 4, max: 30, step: 0.5, value: 12, unit: 'mm' }, ...];
      A choice between a few things is a slider of whole numbers with names: { 1: 'A', 2: 'C' }, shown in their place.
      and read them in the build: const { r, l } = m.params;  (the Player fills in defaults, so m.params is always complete).
      Everything that depends on them must follow: positions, outlines, slot lengths, guides, the view (grow Brown's view, don't shrink it),
      the declared checks (their formulas and tolerances) and the measure() texts.
   2. Optionally say when dimensions can't work, in plain words, before anything is built:
        S[92].feasible = p => p.r >= p.l ? 'The crank is longer than the rod: it can’t go round.' : null;
      Beyond that, every m.rel / m.touch / m.still is evaluated over one cycle; a failure blocks the setting, with the check's own plain
      reason if it has one: m.touch('rod on its pin', fn, tol).why = 'The rod is too short to reach the crank.'
   3. Declare the analysis in the build (fns read the current state; angles in degrees, unit '°'):
        m.analysis = {
          input:   { label: 'Crank angle', unit: '°', fn: m => crank.body.getAngle() * 180 / Math.PI },
          outputs: [{ label: 'Crosshead', unit: 'mm', fn: m => slider.body.getPosition().x }],   // first is shown; more get a toggle
             // a traced point: drawn as its path to equal scales, with its speed along the path; put the movement's real output first
             //   { label: 'Pin', kind: 'path', unit: 'mm', x: m => .., y: m => .., origin: [x, y] (grid from here; default the path's middle),
             //     originLabel: 'x, y in mm from the main shaft',
             //     line: true | { when: m => on the useful stroke?, label } }  (a straight-line motion: shows its greatest deviation
             //     from the best straight line over the stroke, and a plot of the deviation)
          keys:    ['travel', 'quickReturn', 'ratio', 'dwell', 'accel', 'ma'],                     // generic numbers to show, any order
          ma:      { label: 'Thrust ÷ crank-pin force, least', scale: r },                         // optional, for 'ma' (scale / |velocity ratio|)
          extra:   [{ label: 'Transmission angle, least', unit: '°', reduce: 'min'|'max'|'range'|'value', fn: m => ..., warn: v => v < 30 ? '…' : null }],
          notes:   ['plain notes shown under the sliders'],
          cycle:   2 * Math.PI                                                                     // phase per cycle, default one turn
          // samples: 7200                                                                         // samples per cycle, default 360: raise it when one cycle is many turns of the input
        };
   4. Make it exact: drive one part (m.drive) and script every other moving part from the phase (m.kin + m.script). Then sampling a cycle
      is exact and costs microseconds (m.exact() is true). Physics-linked scenes still work: the driver is run round in small steps.
   5. Rebuilds must stay fast (< 50 ms): memoise heavy outlines on the parameters (see 096.js). Run check.py with the defaults.
   6. A 3D view (js/view3d.js) gets the same values: S3[n] = (k, scene, params) => update. It is rebuilt when they change (camera kept),
      after its declared geometric checks pass offscreen (see quickCheck there; the mesh checks are for test/s3check.py, and
      test/s3tune.py runs them with given dimensions). A movement whose 2D drawing has no dimensions can still give its 3D view
      its own: S3[n].params / S3[n].feasible, as No. 26 does; its panel shows while the 3D view does. */
