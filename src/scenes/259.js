/* No. 259: V-grooved pulley with its groove notched to grip the band. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod } = K;
  /* Brown's notched V pulley: the sides of the V groove are cut with notches (seen as chevrons in his edge view) that bite on the round band, wedged between them, and increase its grip.
     Drawn two ways: Brown's edge view on the right (the shaft across, the rim's profile at top and bottom, the band cut through
     where it passes over the top, and the near run of the band coming down in front of the rim), and a face view on the left in
     which the pulley turns and the band runs on it (the band in a groove is hidden by the rim's near side except where it stands out). The rim's surface is given as its radius r(z) across the face; the band is
     placed on it by contact, and runs at the pulley's turning times the radius of its centre line. The near run in the edge view is
     the face view's right-hand run (the edge view is seen from the right), which goes up as the pulley turns anticlockwise. */
  // the rim's radius across the face (z = 0 at the middle), the band's centre radius and its contact with the rim
  function groove(kind, P) {
    const R = P.R, fw = P.fw / 2;
    if (kind === 'flat') { const tb = 0.9; return { R, fw, edges: [], r: () => R, rc: R + tb / 2, flat: { bw: P.bw, tb },
      seat: () => Math.max(0, P.bw / 2 - fw) }; }
    if (kind === 'concave') { const rg = P.rg, dg = P.dg, hw = Math.sqrt(Math.max(0, rg * rg - (rg - dg) ** 2)), cG = R - dg + rg, rb = P.rb, rc = R - dg + rb;
      return { R, fw, edges: [-hw, hw], r: z => Math.abs(z) < hw ? cG - Math.sqrt(rg * rg - z * z) : R, rc, rb,
        seat: () => Math.abs((cG - rc) - (rg - rb)) + Math.max(0, rb - rg) + Math.max(0, hw - fw + 0.4) }; }
    const ga = P.gamma * PI / 180, dv = P.dv, hv = dv * Math.tan(ga), rb = P.rb, rc = R - dv + rb / Math.sin(ga);
    return { R, fw, edges: [-hv, 0, hv], r: z => Math.abs(z) < hv ? R - dv + Math.abs(z) / Math.tan(ga) : R, rc, rb, ga, hv, dv,
      // both flanks touch the band (centre at rb from each), the band clears the groove's bottom, and its contacts lie on the flanks
      seat: () => { const dist = (rc - (R - dv)) * Math.sin(ga); return Math.abs(dist - rb) + Math.max(0, (R - dv) - (rc - rb) + 1e-6) + Math.max(0, rb * Math.cos(ga) - hv); } };
  }
  const fn = (o = {}) => m => {
    const P = Object.assign({}, m.params, o), G = groove('vee', P), R = G.R, fw = G.fw, w = o.w ?? 0.6;
    const hubR = 0.28 * R, hubL = fw + 0.36 * R, sR = 0.14 * R, F = [-R - 8, 0], X = R + 0.5 * hubL + 6, yb = -R - 12;
    const th = t => w * t, travel = t => w * t * G.rc;
    m.baseSpeed = 1;
    const pul = m.kin(F[0], F[1], 0, 1); pul.label = 'pulley';
    m.draw(pul, Rr => { Rr.circle(0, 0, R, 'iron', 1.2); if (G.edges.length) Rr.circle(0, 0, G.r(0), null, 0.6); Rr.circle(0, 0, R - 0.12 * R, null, 0.6);
      for (let i = 0; i < 5; i++) { Rr.g.save(); Rr.g.rotate(i * TAU / 5 + 0.3); Rr.rect(hubR * 0.8, -0.07 * R, R * 0.78 - hubR * 0.8, 0.14 * R, 'iron', 0.8); Rr.g.restore(); }
      Rr.circle(0, 0, hubR, 'iron', 1); Rr.circle(0, 0, sR, 'steel', 1);
      const nN = Math.round(P.notches); for (let i = 0; i < nN; i++) { const a = i * TAU / nN; Rr.line((R - G.dv) * Math.cos(a), (R - G.dv) * Math.sin(a), R * Math.cos(a), R * Math.sin(a), 0.5); } });
    m.script(pul, t => ({ x: F[0], y: F[1], a: th(t) }));
    const bandW = G.flat ? G.flat.tb : 2 * G.rb;
    const bandPath = () => [[F[0] - G.rc, yb]].concat(K.arcPts(F[0], F[1], G.rc, PI, 0, 40), [[F[0] + G.rc, yb]]);
    m.drawUnder(Rr => { const t = m.phase(), g = Rr.g;
      // face view: the band over the top of the pulley, behind its near side, its marks running with it (anticlockwise: up the right, down the left)
      const pts = bandPath(); Rr.polyline(pts, 'ink', (bandW + 0.5) / Rr.px); Rr.polyline(pts, 'wood', bandW / Rr.px);
      g.save(); Rr.path(pts, false); g.setLineDash([0.35, 3.65]); g.lineDashOffset = travel(t); g.strokeStyle = Rr.colors.ink; g.lineWidth = bandW; g.lineCap = 'butt'; g.stroke(); g.restore(); });
    m.drawOver(Rr => { const t = m.phase(), g = Rr.g;
      Rr.arrowArc(F[0], F[1], R * 0.5, -0.4, 0.5);
      // edge view
      Rr.rect(X - hubL - 0.9 * R, -sR, 2 * hubL + 1.8 * R, 2 * sR, 'steel', 1); Rr.rect(X - hubL, -hubR, 2 * hubL, 2 * hubR, 'iron', 1.1);
      const top = [], bot = []; for (let i = 0; i <= 80; i++) { const z = -fw + 2 * fw * i / 80, r = G.r(z); top.push([X + z, r]); bot.push([X + z, -r]); }
      Rr.poly(top.concat(bot.reverse()), 'iron', 1.2);
      for (const z of G.edges) Rr.line(X + z, -G.r(z), X + z, G.r(z), 0.9);
      { const nN = Math.round(P.notches); for (let i = 0; i < nN; i++) { const a = th(t) + i * TAU / nN; if (Math.cos(a) < 0.08) continue; const rr = R - G.dv * 0.4, y = rr * Math.sin(a), s = 0.9 * Math.cos(a); Rr.line(X - G.hv, y - s, X, y, 0.7); Rr.line(X, y, X + G.hv, y - s, 0.7); } }
      // the band in the edge view: cut through on top of the rim, and its near run coming down in front
      if (G.flat) { Rr.rect(X - G.flat.bw / 2, R, G.flat.bw, G.flat.tb, 'wood', 1); Rr.rect(X - G.flat.bw / 2, yb, G.flat.bw, -yb, 'wood', 1); }
      else { Rr.circle(X, G.rc, G.rb, 'wood', 1); Rr.hatchPoly(window.MechKit.circlePts(G.rb, 16, X, G.rc), 0.5); Rr.circle(X, G.rc, G.rb, null, 1); Rr.rect(X - G.rb, yb, 2 * G.rb, -yb, 'wood', 1); }
      const half = G.flat ? G.flat.bw / 2 : G.rb; g.save(); g.beginPath(); g.rect(X - half, yb, 2 * half, -yb); g.clip(); for (let k = 0; k < 30; k++) { const y = yb + mod(travel(t) + k * 4, 4 * 30) ; if (y < 0) Rr.line(X - half, y, X + half, y, 0.8); } g.restore();
      Rr.text('face view', F[0], R + 3.5, { size: 9 }); Rr.text('edge view, as Brown draws it', X, R + 3.5, { size: 9 });
    });
    m.rel('the band runs with the pulley at the radius of its centre line', pul, mm => travel(mm.phase()), G.rc, 0.001);
    m.touch('the band sits on the rim as its shape requires (contact)', () => G.seat(), 1e-6);
    m.measure('Band speed', () => (G.rc).toFixed(2) + ' × the pulley’s turning (radians)');
    m.analysis = { input: { label: 'Pulley', unit: '°', fn: () => pul.body.getAngle() * 180 / PI }, outputs: [{ label: 'Band travel', unit: 'mm', fn: mm => travel(mm.phase()) }], keys: ['ratio'],
      extra: [{ label: 'Band runs at radius', unit: 'mm', reduce: 'value', fn: () => G.rc }] };
    m.setView(...(o.view || [F[0] - R - 4, yb, X + hubL + 0.9 * R + 2, R + 6]));
  };
  S[259] = fn();
  S[259].params = [
    { key: 'R', label: 'Pulley radius', min: 12, max: 30, step: 0.5, value: 26.5, unit: 'mm' },
    { key: 'fw', label: 'Rim width', min: 8, max: 24, step: 0.5, value: 13.5, unit: 'mm' },
    { key: 'gamma', label: 'Groove: half-angle of the V', min: 21, max: 45, step: 0.5, value: 26.5, unit: '\u00b0' },
    { key: 'dv', label: 'Groove depth', min: 4, max: 8, step: 0.1, value: 5, unit: 'mm' },
    { key: 'rb', label: 'Band radius', min: 1, max: 2.8, step: 0.1, value: 2.2, unit: 'mm' },
    { key: 'notches', label: 'Notches round the groove', min: 24, max: 120, step: 1, value: 72, unit: '' }
  ];
  S[259].feasible = p => { const g = p.gamma * Math.PI / 180, hv = p.dv * Math.tan(g); return hv > p.fw / 2 - 0.4 ? 'The groove is wider than the rim.' : p.rb * Math.cos(g) > hv ? 'The band is too large for the groove: it would ride on its edges.' : null; };
  S[259].note = 'Brown draws only the edge view (on the right); a face view is added beside it so that the turning and the band\u2019s run can be seen.';
})();
