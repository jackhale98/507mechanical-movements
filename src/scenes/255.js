/* No. 255. Merged from scenes-fixes-b.js. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, deg, clamp, smooth, cc, arcPts, band } = K;
  const V = (x, y) => ({ x, y });
  const wp = (part, x = 0, y = 0) => { const p = part.body.getWorldPoint(V(x, y)); return [p.x, p.y]; };
  // a kinematic bar drawn from its origin along +x, scripted to run between two moving points
  const kbar = (m, L, w, fill, holes, z = 2) => { const b = m.kin(0, 0, 0, z); m.draw(b, R => R.link(L, w, fill, holes ?? [0, L], null, [])); return b; };
  const between = (p, q) => ({ x: p[0], y: p[1], a: Math.atan2(q[1] - p[1], q[0] - p[0]) });
  // a ring of hatching: a shaft or spindle cut through, as Brown draws it
  const shaftSection = (R, x, y, r) => { R.circle(x, y, r, 'paper', 1.1); R.hatchPoly(window.MechKit.circlePts(r, 24, x, y), 0.9); R.circle(x, y, r, null, 1.1); };
  /* ---------------- 255: flanged pulley ----------------
     Brown draws the pulley edge-on, the shaft across the figure: a face for the flat belt between two flanges, which keep the belt from running
     off as it wanders sideways. Shown here with a face view beside it so the turning and the belt's run can be seen. */
  S[255] = m => {
    const P = m.params, Rp = P.Rp ?? 12, fw = (P.face ?? 10) / 2, bw = P.bw ?? 7.6, Rf = Rp + 3, F = [-22, 6], X = 24, flw = 1.6;
    const w = 0.9, th = t => w * t, clear = fw - bw / 2;
    const side = t => clear * Math.sin(0.36 * t) * 1.25; // the belt wanders sideways...
    const zb = t => clamp(side(t), -clear, clear); // ...but the flanges stop it
    m.baseSpeed = 1;
    const pul = m.kin(F[0], F[1], 0, 1); pul.label = 'pulley';
    m.draw(pul, R => { R.circle(0, 0, Rf, 'iron', 1.2); R.circle(0, 0, Rp - 1.5, null, 0.6);
      for (let i = 0; i < 5; i++) { R.g.save(); R.g.rotate(i * TAU / 5 + 0.3); R.rect(3, -1.2, Rp - 5, 2.4, 'iron', 0.8); R.g.restore(); }
      R.circle(0, 0, 3.6, 'iron', 1); R.rect(-0.4, Rp - 0.4, 0.8, Rf - Rp, 'ink', 0.3); });
    m.script(pul, t => ({ x: F[0], y: F[1], a: th(t) }));
    m.drawUnder(R => { // in the face view the belt lies on the face behind the near flange; its runs come out below the flange
      const t = m.phase(); band(R, [[F[0] - Rp - 0.5, -44], [F[0] - Rp - 0.5, F[1]]].concat(arcPts(F[0], F[1], Rp + 0.5, PI, 0, 30), [[F[0] + Rp + 0.5, -44]]), -th(t) * Rp, 1); });
    m.drawOver(R => { const t = m.phase(), a = th(t), z = zb(t), g = R.g;
      shaftSection(R, F[0], F[1], 1.8);
      // edge view (Brown's): the shaft across, the hub, the face between two flanges, the belt on the face
      R.rect(X - 22, F[1] - 1.8, 44, 3.6, 'steel', 1);
      R.rect(X - fw - flw - 3, F[1] - 4.5, 2 * (fw + flw + 3), 9, 'iron', 1);
      R.rect(X - fw, F[1] - Rp, 2 * fw, 2 * Rp, 'iron', 1.1);
      // the belt: seen from the right of the face view, the near run is the face view's right-hand run, which rises as the pulley turns
      // anticlockwise there, so the belt's marks move up here
      const bx = X + z - bw / 2; R.rect(bx, -44, bw, F[1] + Rp + 0.8 + 44, 'band', 1);
      g.save(); g.beginPath(); g.rect(bx, -44, bw, F[1] + Rp + 0.8 + 44); g.clip(); for (let k = -2; k < 14; k++) { const y = -48 + mod(a * Rp + k * 5, 70); R.line(bx, y, bx + bw, y, 1, 'paper'); } g.restore();
      for (const sg of [-1, 1]) R.rect(X + sg * (fw + flw / 2) - flw / 2, F[1] - Rf, flw, 2 * Rf, 'iron', 1.2);
      R.text('face view', F[0], F[1] + Rf + 6, { size: 10 }); R.text('edge view, as Brown draws it', X, F[1] + Rf + 6, { size: 10 });
      if (Math.abs(z) > clear - 0.02) R.text('belt runs against a flange', X, F[1] + Rf + 12, { size: 10 });
    });
    m.rel('belt moves with the pulley face (Rp per radian)', mm => th(mm.phase()), mm => th(mm.phase()) * Rp, Rp, 0.01);
    m.touch('belt stays between the flanges', mm => Math.max(0, Math.abs(zb(mm.phase())) + bw / 2 - fw), 0.001);
    m.measure('Belt', () => { const z = zb(m.phase()); return Math.abs(z) > clear - 0.02 ? 'against a flange' : 'running clear of the flanges'; });
    m.analysis = { cycle: TAU / w, input: { label: 'Pulley', unit: '°', fn: () => pul.body.getAngle() * 180 / PI }, outputs: [{ label: 'Belt, driven', unit: 'mm', fn: mm => th(mm.phase()) * Rp }], keys: ['ratio'],
      extra: [{ label: 'Belt’s side play between the flanges', unit: 'mm', reduce: 'value', fn: () => 2 * clear, digits: 1 }, { label: 'Belt travel per turn', unit: 'mm', reduce: 'value', fn: () => TAU * Rp }] };
    m.setView(-44, -44, 50, Math.max(36, F[1] + Rf + 15));
  };
  S[255].params = [
    { key: 'Rp', label: 'Pulley face, radius', min: 8, max: 18, step: 0.5, value: 12, unit: 'mm' },
    { key: 'face', label: 'Face, between the flanges', min: 6, max: 18, step: 0.2, value: 10, unit: 'mm' },
    { key: 'bw', label: 'Belt width', min: 3, max: 10, step: 0.2, value: 7.6, unit: 'mm' }
  ];
  S[255].feasible = p => p.bw > p.face - 0.4 ? 'The belt is too wide to lie between the flanges.' : null;
})();
