/* No. 275: worm and rack: turning the worm, its axis along the rack, moves the rack one thread's lead per turn. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const mod = (a, n) => ((a % n) + n) % n;
  /* Brown's figure: an upright rack, its teeth facing right, and beside it a worm on an upright spindle, the threads standing in
     the spaces of the rack. Seen from the side, the worm's thread meets the rack along the worm's left edge, where its axial
     section is a row of trapezoidal teeth; the rack's teeth are cut to that section (inclined to the thread's helix across the
     rack's face, which is not seen here). Turning the worm, the thread at its left edge moves along the axis by one lead per turn,
     and the rack with it. The worm is turned to and fro through a few turns so the rack goes up and down. Single thread: lead = pitch. */
  function prof(u, rc, ro) { // thread radius at axial fraction u of a lead (crest in the middle)
    u = mod(u, 1); const a = Math.abs(u - 0.5);
    return a < 0.13 ? ro : a > 0.3 ? rc : ro - (ro - rc) * (a - 0.13) / 0.17;
  }
  S[275] = m => {
    const { lead, ro, turns } = m.params, rc = ro - 0.62 * lead, half = 2.5 * lead + 4, per = 7, cl = 0.15;
    m.baseSpeed = 1 / per;                                            // phase = number of to-and-fro cycles
    const phi = t => TAU * turns * (1 - Math.cos(TAU * t)) / 2;     // worm angle: turned through `turns` and back
    const yR = t => -lead * phi(t) / TAU;                           // rack: the thread at the worm's left edge goes down as the worm turns on
    const xr = -ro - cl;                                            // rack's tooth line (its tips reach -rc - cl)
    // the worm: silhouette from the thread's axial section at its two edges, crest lines across its near face
    const uAt = (y, th, f) => (y - lead * (th - f) / TAU) / lead;   // axial fraction at height y on azimuth th (x = r cos th, near side th in 0..PI)
    m.drawOver(R => {
      const f = phi(m.phase()), y0 = -half, y1 = half, n = 160, left = [], right = [];
      R.rect(-1.6, y1, 3.2, 14, 'steel', 1); R.rect(-1.6, y0 - 14, 3.2, 14, 'steel', 1);            // the spindle
      for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; right.push([prof(uAt(y, 0, f), rc, ro), y]); left.push([-prof(uAt(y, PI, f), rc, ro), y]); }
      R.poly(right.concat(left.reverse()), 'steel', 1.1);
      // crest and root edges of the thread on the near face (azimuth 0..PI), clipped to the worm's length
      const g = R.g; g.save(); g.beginPath(); g.rect(-ro - 1, y0, 2 * ro + 2, y1 - y0); g.clip();
      for (let k = -8; k <= 8; k++) for (const [u, r, w] of [[0.37, ro, 0.8], [0.63, ro, 0.8], [0.2, rc, 0.5], [0.8, rc, 0.5]]) {
        const pts = []; for (let i = 0; i <= 24; i++) { const th = PI * i / 24; pts.push([r * Math.cos(th), lead * ((th - f) / TAU + k + u)]); }
        R.polyline(pts, 'ink', w); }
      g.restore();
      // the turning handle mark: a flat on the spindle's top seen side-on
      const s = Math.cos(f); R.rect(-1.6, y1 + 10, 3.2, 2, 'brass', 0.8); R.line(0, y1 + 11, 3.5 * s, y1 + 11, 1.6);
      R.arrowArc(0, y1 + 17, 4, PI * 1.25, PI * 1.75);
    });
    // the rack: teeth cut to the thread's axial section (with a little clearance)
    const rack = m.kin(0, 0, 0, 1); rack.label = 'rack';
    const rackLen = 2 * half + 2 * turns * lead + 12, rackPts = (() => { const pts = [], n = 400, ya = -rackLen / 2, yb = rackLen / 2;
      pts.push([xr - 6.5, ya]); for (let i = 0; i <= n; i++) { const y = ya + (yb - ya) * i / n; pts.push([-prof(uAt(y, PI, 0), rc, ro) - cl, y]); } pts.push([xr - 6.5, yb]); return pts; })();
    m.draw(rack, R => { R.poly(rackPts, 'iron', 1.1); for (let y = -rackLen / 2 + 3; y < rackLen / 2; y += 4 * lead) R.circle(xr - 4.2, y, 0.6, 'paper', 0.7); });
    m.script(rack, t => ({ x: 0, y: yR(t), a: 0 }));
    m.drawUnder(R => { for (const s of [-1, 1]) R.guide(xr - 6.5 - 0.6, s * (half + 8), xr - 6.5 - 0.6, s * (half + 8) - s * 10, -s); R.mount(0, -half - 14, 'down'); });
    m.drawOver(R => { const dy = yR(m.phase() + 0.01) - yR(m.phase()); R.text(dy < -1e-9 ? 'rack going down' : dy > 1e-9 ? 'rack going up' : '', ro + 9, -half - 4, { size: 10 }); });
    // ---- what must hold
    m.rel('the rack moves one lead per turn of the worm (down as the worm turns on)', mm => phi(mm.phase()), mm => rack.body.getPosition().y, -lead / TAU, 1e-4, mm => { const f = ((mm.phase() % 1) + 1) % 1; return f > 0.02 && f < 0.48; });   // one way only (to and fro would cancel)
    m.touch('the rack’s teeth stay in the worm’s thread at its left edge (rack and thread in the same axial phase)', mm => { const d = rack.body.getPosition().y + lead * phi(mm.phase()) / TAU;
      return (mod(d / lead + 0.5, 1) - 0.5) * lead; }, 1e-6);
    m.measure('Rack travel', () => Math.abs(yR(m.phase())).toFixed(1) + ' mm down');
    m.measure('Per turn of the worm', () => lead.toFixed(1) + ' mm (one lead)');
    const H = half + Math.max(18, turns * lead / 2 + 6);
    m.setView(-ro - 27, -H - 4, ro + 19, H + 6);
    const rm = (ro + rc) / 2, lam = Math.atan(lead / (TAU * rm)), eta = Math.tan(lam) / Math.tan(lam + Math.atan(0.1)); // lead angle at the mean radius, efficiency at μ ≈ 0.1
    m.analysis = {
      input: { label: 'Worm angle', unit: '°', fn: mm => phi(mm.phase()) * 180 / PI },
      outputs: [{ label: 'Rack', unit: 'mm', fn: mm => yR(mm.phase()) }],
      keys: ['travel', 'ratio'], cycle: 1,
      eff: eta,
      notes: ['One turn of the worm moves the rack one lead (here one pitch: a single thread). ' + (lam <= Math.atan(0.1) ? 'The rack cannot drive the worm back: the thread is too flat.' : 'With μ ≈ 0.1 the rack could drive the worm back: the thread\u2019s lead angle (' + (lam * 180 / PI).toFixed(1) + '°) is above the friction angle (5.7°); a finer lead or a larger worm makes it lock.'),
        'Efficiency allowed for: lead angle λ = ' + (lam * 180 / PI).toFixed(1) + '° at the thread\u2019s mean radius ' + rm.toFixed(1) + ', μ ≈ 0.1: η = tan λ / tan(λ + φ) = ' + (100 * eta).toFixed(0) + '%.'],
      warns: lam <= Math.atan(0.1) ? ['The worm is self-locking at μ ≈ 0.1: the rack cannot turn it back, so a load on the rack is held when the worm stops, and under half the work put in reaches the rack.'] : []
    };
  };
  S[275].params = [
    { key: 'lead', label: 'Thread lead (= pitch)', min: 2.5, max: 8, step: 0.1, value: 5, unit: 'mm' },
    { key: 'ro', label: 'Worm outside radius', min: 5, max: 14, step: 0.5, value: 7, unit: 'mm' },
    { key: 'turns', label: 'Turns each way', min: 1, max: 6, step: 0.5, value: 3, unit: '' }
  ];
  S[275].feasible = p => p.ro - 0.62 * p.lead < 1.8 ? 'The thread is too deep for the worm: nothing would be left of its core.' : null;
})();
