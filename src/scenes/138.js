/* No. 138: a cam of three unequal lobes under an upright rod: each turn gives the rod three strokes of different lengths. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, wrap } = K;
  /* Brown's figure: a rod in two guides, resting by its weight on a cam with three curved lobes drawn inside a circle; the lobes' points
     reach the circle. He gives no profile. Read from the figure: three lobes of different widths at unequal spacing, so the hollows
     between them are of different depths. Turning the cam, the rod is lifted by each lobe in turn and falls into each hollow, so
     each of its three strokes in a turn has its own length and timing. The rod ends in a point (knife edge) on the line through
     the cam's centre, so its height is the cam's radius straight above the centre: y = r(90° − cam angle). */
  const LOBES = [{ a: 172, w: 30 }, { a: 8, w: 25 }, { a: 292, w: 34 }];   // angle and half-width (degrees) in the cam's own frame
  let memo = null;
  function cam(p) {
    const key = p.rb + ',' + p.R; if (memo && memo.key === key) return memo.c;
    const N = 1440, q = 6;
    // a smooth maximum of the lobes (p-norm), scaled so the highest point reaches R and the lowest sits on the base radius rb
    const vals = new Float64Array(N); let lo = 1e9, hi = -1e9;
    for (let i = 0; i < N; i++) { const v = Math.pow(LOBES.reduce((s, L) => { const d = wrap(i / N * TAU - L.a * PI / 180) / (L.w * PI / 180); return s + Math.pow(Math.exp(-d * d / 2), q); }, 0), 1 / q); vals[i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const rr = new Float64Array(N); for (let i = 0; i < N; i++) rr[i] = p.rb + (p.R - p.rb) * (vals[i] - lo) / (hi - lo);
    const r = g => { const f = mod(g, TAU) / TAU * N, i = Math.floor(f) % N, u = f - Math.floor(f); return rr[i] * (1 - u) + rr[(i + 1) % N] * u; };
    const pts = []; for (let i = 0; i < N; i += 2) { const g = i / N * TAU; pts.push([rr[i] * Math.cos(g), rr[i] * Math.sin(g)]); }
    // pressure angle at the knife edge: atan(r'/r)
    let pa = 0; for (let i = 0; i < N; i++) { const d = (rr[(i + 1) % N] - rr[(i + N - 1) % N]) / (2 * TAU / N); pa = Math.max(pa, Math.atan(Math.abs(d) / rr[i])); }
    // the strokes: from each hollow to the next lobe's point, in the order the rod meets them
    const ext = []; for (let i = 0; i < N; i++) { const a = rr[(i + N - 1) % N], b = rr[i], c = rr[(i + 1) % N]; if ((b > a && b >= c) || (b < a && b <= c)) ext.push({ i, v: b, top: b > a }); }
    memo = { key, c: { r, pts, pa, ext } }; return memo.c;
  }
  S[138] = m => {
    const p = m.params, C = cam(p), R = p.R, rb = p.rb;
    m.baseSpeed = 0.7;
    const y = t => C.r(PI / 2 - t);
    const disc = m.kin(0, 0, 0, 1); disc.label = 'cam';
    m.draw(disc, R2 => { R2.circle(0, 0, R + 0.6, null, 0.8); R2.poly(C.pts, 'iron', 1.2); R2.circle(0, 0, 0.3 * rb, 'steel', 1.1); R2.circle(0, 0, 0.18 * rb, 'paper', 1); R2.rect(-0.4, 0.18 * rb, 0.8, 0.12 * rb, 'ink', 0.3); });
    m.script(disc, t => ({ x: 0, y: 0, a: t }));
    const L = 2.6 * R, w = 1.6;
    const rod = m.kin(0, 0, 0, 3); rod.label = 'rod';
    m.draw(rod, R2 => R2.poly([[0, 0], [w / 2, 1.6], [w / 2, L], [-w / 2, L], [-w / 2, 1.6]], 'steel', 1.1));
    m.script(rod, t => ({ x: 0, y: y(t), a: 0 }));
    m.drawUnder(R2 => { for (const gy of [R + 0.9 * R, R + 1.7 * R]) { R2.rect(-0.55 * R, gy, 1.1 * R, 0.22 * R, 'iron', 1.1); for (const s of [-1, 1]) R2.circle(s * 0.38 * R, gy + 0.11 * R, 0.06 * R, 'paper', 0.9); R2.rect(-w / 2 - 0.15, gy - 0.2, w + 0.3, 0.22 * R + 0.4, 'paper', 0.6); } });
    m.drawOver(R2 => R2.arrowArc(0, 0, R + 2.5, -PI * 0.15, PI * 0.15));
    // ---- what must hold
    m.touch('the rod’s point rests on the cam', mm => { const t = mm.phase(), a = disc.body.getAngle(), py = rod.body.getPosition().y; return py - C.r(PI / 2 - a); }, 1e-6);
    m.touch('the rod keeps to its line through the cam’s centre', () => rod.body.getPosition().x, 1e-9);
    m.touch('the rod never comes down on the hub', () => Math.max(0, 0.3 * rb + 0.5 - rod.body.getPosition().y), 1e-9);
    const strokes = []; for (let k = 0; k < C.ext.length; k++) { const a = C.ext[k], b = C.ext[(k + 1) % C.ext.length]; strokes.push(Math.abs(b.v - a.v)); }
    m.measure('Rise', () => (y(m.phase()) - rb).toFixed(1) + ' mm above the lowest hollow');
    m.setView(-R - 6, -R - 4, R + 6, R + 2.6 * R + 2);
    m.analysis = {
      input: { label: 'Cam angle', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Rod', unit: 'mm', fn: mm => y(mm.phase()) }],
      keys: ['travel', 'accel'],
      extra: [{ label: 'Steepest pressure angle', unit: '°', reduce: 'value', fn: () => C.pa * 180 / PI, digits: 0, warn: v => v > 40 ? 'Above about 40° the cam pushes the rod sideways hard into its guides as it lifts.' : null }],
      notes: ['Three strokes a turn, of ' + strokes.filter((s, i) => !C.ext[i].top).map(s => s.toFixed(1)).join(', ') + ' mm rising, one per lobe.']
    };
  };
  S[138].note = 'Brown gives no profile for the cam. It is read from his figure as three unequal lobes at unequal spacing, so the hollows between them differ in depth and the rod makes three strokes of different lengths in each turn.';
  S[138].params = [
    { key: 'R', label: 'Radius to the lobes’ points', min: 14, max: 30, step: 0.5, value: 20, unit: 'mm' },
    { key: 'rb', label: 'Radius of the lowest hollow', min: 6, max: 16, step: 0.5, value: 9, unit: 'mm' }
  ];
  S[138].feasible = p => p.rb > p.R - 3 ? 'The lobes must stand at least 3 mm above the lowest hollow.' : p.rb < 5.5 ? 'The lowest hollow would cut into the hub.' : null;
})();
