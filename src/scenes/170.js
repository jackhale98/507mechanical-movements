/* No. 170: a steam-engine governor whose arms cross at their pivot and run up beyond it, where two short links work the valve-rod. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, bevelElev } = K;

  /* Brown's elevation: the spindle, driven by bevels at the foot; the two arms pinned together on the spindle and crossing there, each
     carrying a ball below and running up past the pin; two short links from their upper ends to the head of the valve-rod, which goes up
     the middle; a curved guide fixed to the spindle, struck from the pivot, steadies the arms. As in No. 161 the balls go round with the
     spindle, so in elevation they swing across and back. The engine's speed is made to wander slowly: faster, the balls fly out, the upper
     ends of the arms spread and come down, and the links draw the valve-rod down; slower, the rod rises. The arms stand where
     ω²·r = g·tanθ (pivot on the axis: cos θ = g / (ω²·L)); links and rod are closed form. Parameters: L ball arm, a upper arm, l links. */
  const crossedGovernor = (o = {}) => m => {
    const L = o.L ?? 47, a = o.a ?? 15.3, l = o.l ?? 15.3, rb = o.rb ?? 10, Rg = o.Rg ?? 33, yB = o.yB ?? -76, Li = 7, Lo = 13, z = 18;
    const w0 = o.w0 ?? 3.4, eps = o.eps ?? 0.05, nu = o.nu ?? 0.3, th0 = o.th0 ?? 30 * PI / 180;
    const om = t => w0 * (1 + eps * Math.sin(nu * t)), phi = t => w0 * (t - eps / nu * (Math.cos(nu * t) - 1));
    const g = w0 * w0 * L * Math.cos(th0);
    const theta = t => Math.acos(Math.min(1, g / (om(t) ** 2 * L)));
    const U = th => [a * Math.sin(th), a * Math.cos(th)];                  // an upper end, in its arm's plane
    const V = th => { const u = U(th); return u[1] + Math.sqrt(l * l - u[0] * u[0]); }; // the valve-rod's head, on the axis
    m.baseSpeed = 1;
    const arm = (R, th, c) => { // c: cos of the arm's plane's azimuth; its ball is on the -c side, its upper end on the +c side
      const bx = -L * Math.sin(th) * c, by = -L * Math.cos(th), u = U(th), ux = u[0] * c, v = V(th);
      R.line(ux, u[1], 0, v, 2.4); R.line(ux, u[1], 0, v, 1.1, 'steel');
      R.line(ux, u[1], bx, by, 3.2); R.line(ux, u[1], bx, by, 1.6, 'steel');
      const bc = [bx * (L + rb * 0.9) / L, by * (L + rb * 0.9) / L]; R.circle(bc[0], bc[1], rb, 'paper', 1.2);
      R.circle(ux, u[1], R.lw(3), 'paper', 1); };
    m.drawOver(R => { const t = m.phase(), f = phi(t), th = theta(t), v = V(th), gg = R.g;
      R.rect(-42, yB - 1.5, 42 - Lo * Math.cos(PI / 4), 3, 'steel', 1); // the driving shaft
      const ks = [0, PI].map(k => ({ c: Math.cos(f + k), s: Math.sin(f + k) })).sort((A, B) => A.s - B.s);
      arm(R, th, ks[0].c);
      R.rect(-1.5, yB - 14, 3, -yB + 14 - 3, 'steel', 1);   // the spindle, up to the arms' pin
      R.rect(-1, v, 2, 60, 'steel', 1);                    // the valve-rod, going up
      R.rect(-2.4, v - 1.6, 4.8, 3.2, 'iron', 1);          // its head
      // the curved guide, struck from the pivot, fixed to the spindle (seen edge on it is the arc between the two arm planes)
      { const c = Math.abs(ks[0].c), pts = [], pts2 = [];
        for (let i = 0; i <= 30; i++) { const s = -1 + 2 * i / 30, al = s * (th + 0.18); pts.push([Rg * Math.sin(al) * c, -Rg * Math.cos(al)]); pts2.push([(Rg + 2.4) * Math.sin(al) * c, -(Rg + 2.4) * Math.cos(al)]); }
        R.poly(pts.concat(pts2.reverse()), 'iron', 1); R.rect(-2.2, -Rg - 3, 4.4, 4, 'iron', 1); }
      gg.save(); gg.translate(0, yB); bevelElev(R, [0, 1], PI / 4, Li, Lo, z, f, 'brass'); bevelElev(R, [-1, 0], PI / 4, Li, Lo, z, -f + PI / z, 'brass'); gg.restore();
      arm(R, th, ks[1].c);
      R.circle(0, 0, 3, 'steel', 1.1); R.circle(0, 0, 1.2, 'paper', 1);
      R.text('to the valve', 4, v + 50, { size: 9.5, align: 'left' });
      const dv = V(theta(t + 0.05)) - v; R.text(Math.abs(dv) < 1e-4 ? '' : dv < 0 ? 'faster: balls fly out, valve-rod drawn down' : 'slower: balls fall in, valve-rod pushed up', 0, yB - 18, { size: 10 }); });
    // checks
    m.touch('the balls ride where the speed puts them: ω²·r = g·tanθ', mm => { const t = mm.phase(), th = theta(t); return om(t) ** 2 * L * Math.sin(th) / (g * Math.tan(th)) - 1; }, 0.005);
    m.touch('each link keeps its length from the arm’s upper end to the rod’s head', mm => { const th = theta(mm.phase()), u = U(th); return Math.hypot(u[0], V(th) - u[1]) - l; }, 1e-6);
    m.touch('faster lowers the valve-rod', mm => { const t = mm.phase(); return Math.max(0, (om(t + 0.05) - om(t)) * (V(theta(t + 0.05)) - V(theta(t)))); }, 1e-9);
    // the height of the cone fixes the speed (h = g/ω²): with lengths in millimetres, 9.81 m/s²
    const rpm = Math.sqrt(9810 / (L * Math.cos(th0))) * 30 / PI;
    m.measure('Speed', () => (om(m.phase()) / w0 * 100).toFixed(0) + '% of the mean, ' + (om(m.phase()) / w0 * rpm).toFixed(0) + ' rev/min');
    m.analysis = { input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, outputs: [{ label: 'Valve-rod', unit: 'mm', fn: mm => V(theta(mm.phase())) }, { label: 'Speed', unit: '%', fn: mm => om(mm.phase()) / w0 * 100 }], keys: ['travel'], cycle: 2 * PI / nu,
      extra: [{ label: 'Mean speed that holds the arms at ' + (th0 * 180 / PI).toFixed(0) + '°', unit: 'rev/min', reduce: 'value', fn: () => rpm, digits: 0 },
        { label: 'Valve-rod’s travel for 1% more speed, at the mean', unit: 'mm', reduce: 'value', fn: () => { const V1 = s => V(Math.acos(Math.min(1, Math.cos(th0) / (s * s)))); return Math.abs(V1(1.005) - V1(0.995)); }, digits: 3 }],
      notes: ['The speed in rev/min is for the drawing read in millimetres: it depends only on the height from the pin to the balls (h = g ÷ ω²), so longer ball arms run slower. The picture is shown much slowed down.', 'The engine’s speed is made to wander ' + (eps * 100).toFixed(0) + '% either way of its mean, so that the governor can be seen to answer.'] };
    m.setView(-46, yB - 24, 46, V(theta(0)) + 40);
  };
  S[170] = m => crossedGovernor(Object.assign({}, m.params, { eps: m.params.eps / 100 }))(m);
  S[170].params = [
    { key: 'L', label: 'Ball arm', min: 36, max: 56, step: 1, value: 47, unit: 'mm' },
    { key: 'a', label: 'Arm above the pin', min: 10, max: 19, step: 0.5, value: 15.5, unit: 'mm' },
    { key: 'l', label: 'Links', min: 12.5, max: 24, step: 0.5, value: 15.5, unit: 'mm' },
    { key: 'eps', label: 'Swing of the engine’s speed, each way', min: 1, max: 6, step: 0.5, value: 5, unit: '%' }
  ];
  S[170].feasible = p => p.l < p.a * 0.8 ? 'The links are too short to reach the rod when the arms spread.' : null;
})();
