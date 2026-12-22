/* No. 151: a worm on the upper shaft turns a worm-wheel on a screw cut right-handed on one side and left-handed on the other, so the two nuts close or open. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI } = K;
  // a to-and-fro position in [0, 1] with period T: constant speed, with cosine ramps of length r at each reversal (closed form)
  const swingPos = (t, T, r) => { const H = T / 2, D = H - r, u = ((t % T) + T) % T, half = u < H, v = half ? u : u - H;
    const ramp = w => w / 2 - r / (2 * PI) * Math.sin(PI * w / r); // distance covered while speeding up from 0 to 1 over w in [0, r]
    let s; if (v < r) s = ramp(v); else if (v < H - r) s = r / 2 + (v - r); else s = D - ramp(H - v);
    return half ? s / D : 1 - s / D; };
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };

  /* Brown's view: the screw-shaft lies across the figure, the worm-wheel on its middle seen edge-on, the worm on the upper shaft seen
     end-on above it (its shaft cut through), a nut on each threaded half. The worm is taken right-handed and single-threaded: turning it
     anticlockwise (as seen) carries the wheel's top away from us, so the wheel turns -1/z of the worm about the screw's axis (+x).
     The right half is cut right-handed, the left half left-handed: as the screw turns, both nuts move the same distance in opposite ways,
     p per turn. The worm runs one way then the other, so the nuts close and open. Parameters: z wheel teeth, p thread pitch, Rw wheel pitch radius. */
  const rlScrew = (o = {}) => m => {
    const z = o.z ?? 14, p = o.p ?? 3, Rw = o.Rw ?? 12, turns = o.turns ?? 1.5, T = o.T ?? 16, L = o.L ?? 34, rs = o.rs ?? 3.4, x0 = o.x0 ?? 22;
    const mo = TAU * Rw / z / PI; // module: the worm's axial pitch equals the wheel's circular pitch
    const rw = Math.max(4, 1.25 * mo + 1.8), ws = Math.min(2.2, rw - 1.25 * mo - 0.3); // the worm's pitch radius: enough to leave its shaft whole under a coarse thread
    const yW = Rw + rw; // worm centre above the screw axis: pitch circles touch
    m.baseSpeed = 1;
    const psi = t => -turns * TAU * swingPos(t, T, 1.6); // the screw (and wheel) angle about +x
    const phi = t => -z * psi(t);                       // the worm angle about +z (towards us)
    const xR = t => x0 - p * psi(t) / TAU, xL = t => -x0 + p * psi(t) / TAU; // right-hand nut, left-hand nut
    const nutW = 7, nutH = 2 * rs + 5;
    const nR = m.kin(x0, 0, 0, 3), nL = m.kin(-x0, 0, 0, 3); nR.label = 'right-hand nut'; nL.label = 'left-hand nut';
    for (const n of [nR, nL]) m.draw(n, R => { R.rect(-nutW / 2, -nutH / 2, nutW, nutH, 'brass', 1.2); R.line(-nutW / 2, nutH / 2 - 1.4, nutW / 2, nutH / 2 - 1.4, 0.6); R.line(-nutW / 2, -nutH / 2 + 1.4, nutW / 2, -nutH / 2 + 1.4, 0.6); });
    m.script(nR, t => ({ x: xR(t), y: 0, a: 0 })); m.script(nL, t => ({ x: xL(t), y: 0, a: 0 }));
    // the screw, side-on. A thread of hand h (+1 right, -1 left) turned by psi about +x: its near-side crest at local angle θ (from +y towards
    // the viewer) lies at x = h·p·θ/2π; a crest in world angle a = θ + psi is seen at height rs·cos a while sin a > 0.
    const thread = (R, xa, xb, h, ps) => { const g = R.g; g.save(); g.beginPath(); g.rect(xa, -rs - 1, xb - xa, 2 * rs + 2); g.clip();
      R.rect(xa, -rs, xb - xa, 2 * rs, 'steel', 1.1);
      const k0 = Math.floor(xa / p) - 2, k1 = Math.ceil(xb / p) + 2;
      for (let k = k0; k <= k1; k++) { const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI, th = a - ps, x = h * p * th / TAU + k * p; pts.push([x, rs * Math.cos(a)]); } R.polyline(pts, 'ink', 0.9); }
      g.restore(); R.rect(xa, -rs, xb - xa, 2 * rs, null, 1.1); };
    // the screw lies under the nuts (which are parts); the wheel and worm are drawn over
    m.drawUnder(R => {
      const ps = psi(m.phase());
      for (const s of [-1, 1]) { R.rect(s * (L + 3) - 2.5, -rs - 9, 5, 2 * rs + 6, 'iron', 1.1); R.hatchRect(s * (L + 3) - 5, -rs - 11, 10, 2, 1.2); }
      R.rect(-L - 6, -rs + 0.6, 2 * L + 12, 2 * rs - 1.2, 'steel', 1);
      thread(R, 5, L, 1, ps); thread(R, -L, -5, -1, ps);
    });
    m.drawOver(R => {
      const t = m.phase(), ps = psi(t), f = phi(t), g = R.g;
      // the worm-wheel edge-on: teeth at a = ps + i·2π/z seen at y = Rw·cos a while on the near side (they move down as ps grows)
      const ro = Rw + mo, wt = 5;
      R.rect(-wt / 2, -ro, wt, 2 * ro, 'brass', 1.1); R.rect(-wt / 2 - 1.5, -rs - 1.5, wt + 3, 2 * rs + 3, 'brass', 1);
      g.save(); g.beginPath(); g.rect(-wt / 2, -ro, wt, 2 * ro); g.clip();
      for (let i = 0; i < z; i++) { const a = ps + i * TAU / z; if (Math.sin(a) <= 0) continue; const y = ro * Math.cos(a); R.line(-wt / 2, y + 0.5, wt / 2, y - 0.5, 0.6 + 0.6 * Math.sin(a)); }
      g.restore(); R.rect(-wt / 2, -ro, wt, 2 * ro, null, 1.1);
      R.rect(-wt / 2 - 1.5, -rs - 1.5, wt + 3, 2 * rs + 3, 'brass', 1);
      // the worm end-on, its shaft cut through; the thread's end shows it turning
      R.circle(0, yW, rw + mo, 'steel', 1.2); R.circle(0, yW, rw - 1.25 * mo, null, 0.7);
      g.save(); g.translate(0, yW); g.rotate(f); R.poly([[rw - 1.25 * mo, -0.9], [rw + mo, -0.9], [rw + mo, 0.9], [rw - 1.25 * mo, 0.9]], 'ink', 0.5); g.restore();
      shaftSection(R, 0, yW, ws);
      const v = psi(t + 0.01) - ps;
      R.text(Math.abs(v) < 1e-4 ? '' : v < 0 ? 'worm one way: the nuts move apart' : 'worm the other way: the nuts close', 0, -Math.max(20, Rw + mo + 5), { size: 11 });
    });
    const dPsi = mm => Math.abs(psi(mm.phase() + 0.01) - psi(mm.phase())) > 1e-4;
    m.rel('the worm-wheel and screw turn 1/' + z + ' of the worm (right-handed worm)', mm => phi(mm.phase()), mm => psi(mm.phase()), -1 / z, 0.01, dPsi);
    m.rel('the right-hand nut moves −p per turn of the screw', mm => psi(mm.phase()), mm => xR(mm.phase()), -p / TAU, 0.01, dPsi);
    m.rel('the nuts move equal distances in opposite ways', mm => nR.body.getPosition().x, mm => nL.body.getPosition().x, -1, 0.01, dPsi);
    m.touch('worm and wheel pitch circles touch', () => yW - (Rw + rw), 1e-9);
    m.touch('each nut stays on its own thread', () => { const a = nR.body.getPosition().x, b = nL.body.getPosition().x; return Math.max(0, 5 + nutW / 2 - a, a + nutW / 2 - L, 5 + nutW / 2 + b, -b + nutW / 2 - L); }, 1e-6);
    m.measure('Nut travel per worm turn', () => (p / z).toFixed(3) + ' mm (each nut)');
    m.analysis = { input: { label: 'Worm', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Right-hand nut', unit: 'mm', fn: mm => xR(mm.phase()) }, { label: 'Left-hand nut', unit: 'mm', fn: mm => xL(mm.phase()) }, { label: 'Screw', unit: '°', fn: mm => psi(mm.phase()) * 180 / PI, force: false /* no force block: the screw carries the wheel’s turn to the nuts; the load is on the nuts */ }],
      keys: ['ratio', 'travel'], cycle: T / 2,
      extra: [{ label: 'Travel of each nut per turn of the worm (pitch ÷ teeth)', unit: 'mm', reduce: 'value', fn: () => p / z, digits: 3 }], notes: ['One stroke of the worm one way: the nuts close (or open) by p/z each per turn of the worm.'] };
    { // two screw pairs in series: the worm (single, axial pitch 2π Rw ÷ z, on pitch radius rw) and the nuts' V-threads (pitch p, outside
      // radius rs, mean radius about rs − 0.3 p); μ ≈ 0.1, ×1 ÷ cos 30° on the V-thread
      const phi = Math.atan(0.1), phiV = Math.atan(0.1 / Math.cos(PI / 6)), lw = Math.atan(Rw / (z * rw)), ls = Math.atan(p / (TAU * (rs - 0.3 * p)));
      const ew = Math.tan(lw) / Math.tan(lw + phi), es = Math.tan(ls) / Math.tan(ls + phiV);
      m.analysis.eff = ew * es;
      m.analysis.notes.push(`Efficiency allowed for: ${Math.round(100 * ew * es)}%: the worm ${Math.round(100 * ew)}% (lead angle ${(lw * 180 / PI).toFixed(1)}°) times the nuts’ threads ${Math.round(100 * es)}% (${(ls * 180 / PI).toFixed(1)}°), each tan λ ÷ tan(λ + φ) with a friction coefficient of about 0.1.`,
        'The force shown for each nut is with the other free; when both bear on the work, as in a clamp, the effort is shared and each gets half.'); }
    m.touch('the worm’s thread leaves its shaft whole', () => Math.max(0, ws - (rw - 1.25 * mo)), 1e-9);
    m.setView(-L - 9, -Math.max(24, Rw + mo + 7), L + 9, yW + Math.max(9, rw + mo + 2));
  };
  S[151] = m => rlScrew(m.params)(m);
  S[151].params = [
    { key: 'z', label: 'Teeth on the worm-wheel', min: 6, max: 30, step: 1, value: 14, unit: '' },
    { key: 'p', label: 'Pitch of the screw threads', min: 1.5, max: 6, step: 0.5, value: 3, unit: 'mm' },
    { key: 'Rw', label: 'Worm-wheel pitch radius', min: 8, max: 16, step: 0.5, value: 12, unit: 'mm' },
    { key: 'turns', label: 'Turns of the screw each way', min: 0.5, max: 3, step: 0.25, value: 1.5, unit: '' }
  ];
  S[151].feasible = p => 22 + p.p * p.turns + 3.5 > 34 ? 'The nuts would run off the outer ends of their threads: fewer turns or a finer pitch.' : null;
})();
