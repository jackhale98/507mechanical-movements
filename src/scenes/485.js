/* No. 485: common windmill: a round tower with a turning cap, its tail vane holding the sails square to the wind; the wind on the oblique sails turns the shaft. */
(function () {
  'use strict';
  const { S, PI, TAU } = window.SceneKit;
  /* Brown's figure: a round masonry tower with a domed cap, a long vane standing out behind the cap, and four lattice sails on the end of
     the wind-shaft, seen partly from the side. Here the shaft points 50° away from the viewer's line, to the left; a point u across, v up
     and w upwind of the tower's axis is drawn at x = u·cos − w·sin, y = v. The sails turn anticlockwise as seen by the wind's eye (from
     upwind). Each is a flat frame turned on its whip by the angle beta, its leading edge to the wind, so that the wind's push, square
     to the cloth, has a part along the sail's way. */
  S[485] = m => {
    const { n, beta, lam } = m.params, b = beta * PI / 180, ga = 50 * PI / 180, cg = Math.cos(ga), sg = Math.sin(ga), wh = 20, yh = 11, R0 = 8, R1 = 27, w0 = 4, w1 = 7.5;
    const yb = -36, yt = 7, rT = y => 13 + (8.5 - 13) * (y - yb) / (yt - yb);                                    // the tower: foot, top, radius
    const P = (u, v, w) => [u * cg - w * sg, yh + v];
    const hub = m.body(P(0, 0, wh)[0], yh, 0); m.hitCircle(hub, 24); m.pivot(hub, P(0, 0, wh)[0], yh, m.ground, { hidden: true }); hub.label = 'sails';
    m.drive(hub, 0.8);
    // a point of the sail on whip i: r along the whip, s across it (positive on the leading side), h off the cloth
    const at = (i, r, s) => { const a = hub.body.getAngle() + PI / 2 + i * TAU / n, c = Math.cos(a), q = Math.sin(a), sc = s * Math.cos(b); return [r * c - sc * q, r * q + sc * c, wh + s * Math.sin(b)]; };
    const half = r => (w0 + (w1 - w0) * (r - R0) / (R1 - R0)) / 2 * 1.35;
    m.drawUnder(R => { const g = R.g;
      R.ground(-34, yb, 34, yb);
      // the vane, standing out behind the cap; the tower; the cap on its curb
      g.beginPath(); g.moveTo(6, yh + 1); g.bezierCurveTo(16, yh + 1, 18, yh + 9, 29, yh + 8.5); g.bezierCurveTo(39, yh + 8, 39, yh - 7, 28, yh - 6); g.bezierCurveTo(18, yh - 5, 16, yh - 2, 6, yh - 1.5); g.closePath(); R.fillStroke('wood', 1.1);
      R.poly([[-rT(yb), yb], [rT(yb), yb], [rT(yt), yt], [-rT(yt), yt]], 'paper', 1.2);
      for (let k = 1; k < 12; k++) { const y = yb + k * (yt - yb) / 12, r = rT(y); R.line(-r, y, r, y, 0.4, 'faint'); }
      for (const x of [-4.5, 4.5]) { g.beginPath(); g.moveTo(x - 1.4, -13); g.lineTo(x - 1.4, -8.5); g.arc(x, -8.5, 1.4, PI, 0, true); g.lineTo(x + 1.4, -13); g.closePath(); R.fillStroke('iron', 0.9); }
      g.beginPath(); g.moveTo(-2.4, yb); g.lineTo(-2.4, yb + 7); g.arc(0, yb + 7, 2.4, PI, 0, true); g.lineTo(2.4, yb); g.closePath(); R.fillStroke('wood', 1);
      g.beginPath(); g.moveTo(-9, yt + 1.2); g.bezierCurveTo(-8.5, yt + 12.5, 8.5, yt + 12.5, 9, yt + 1.2); g.closePath(); R.fillStroke('wood', 1.1); R.rect(-9.6, yt - 0.6, 19.2, 1.8, 'iron', 1); R.circle(0, yt + 10, 0.9, 'iron', 0.8);
      const s0 = P(0, 0, 8), s1 = P(0, 0, wh); R.rect(s1[0], yh - 1.3, s0[0] - s1[0], 2.6, 'iron', 1);
      R.line(-46, 30, -36, 30, 1.4, 'accent'); R.poly([[-34, 30], [-37, 31.3], [-37, 28.7]], 'accent', 0.1); R.text('wind', -41, 33, { size: 9 });
      R.text('vane', 30, yh + 11, { size: 9 }); R.text('cap', 13, yt + 12, { size: 9 }); });
    m.drawOver(R => { const q = (i, r, s) => P(...at(i, r, s));
      for (let i = 0; i < n; i++) { const e = [[R0, 1], [R1, 1], [R1, -1], [R0, -1]].map(([r, s]) => q(i, r, s * half(r)));
        R.poly([q(i, 0, 0.8), q(i, R1, 0.6), q(i, R1, -0.6), q(i, 0, -0.8)], 'wood', 0.9); R.g.save(); R.g.globalAlpha = 0.82; R.poly(e, 'paper', 0.1); R.g.restore(); R.poly(e, null, 1.1);
        for (let k = 1; k < 8; k++) { const r = R0 + (R1 - R0) * k / 8, a = q(i, r, half(r)), c = q(i, r, -half(r)); R.line(a[0], a[1], c[0], c[1], 0.5); }
        for (const s of [-0.5, 0, 0.5]) { const a = q(i, R0, s * half(R0)), c = q(i, R1, s * half(R1)); R.line(a[0], a[1], c[0], c[1], s ? 0.5 : 0.9); } }
      const c = P(0, 0, wh); R.g.save(); R.g.translate(c[0], c[1]); R.g.scale(cg, 1); R.circle(0, 0, 2.8, 'iron', 1.1); R.circle(0, 0, 1.2, 'steel', 0.9); R.g.restore(); });
    // the wind's push on a strip of cloth goes as the square of its speed square to the cloth: V·cos β, less the cloth's own ωr·sin β
    const V = 1, om = x => x * V / R1, rel = (r, x) => V * Math.cos(b) - om(x) * r * Math.sin(b);
    const torque = x => { let q = 0; for (let k = 0; k < 40; k++) { const r = R0 + (R1 - R0) * (k + 0.5) / 40, v = rel(r, x); q += v * Math.abs(v) * Math.sin(b) * r * half(r); } return q; };
    const T0 = torque(0); let best = 0; for (let x = 0; x < 12; x += 0.02) best = Math.max(best, x * torque(x));
    const wind = mm => mm.phase() * R1 / lam;                                                                      // the air's travel while the sails turn
    // ---- what must hold
    m.rel('the sails’ tips travel the chosen number of times as fast as the wind', wind, hub, lam / R1);
    m.touch('the wind drives every part of each sail the way it turns (it never overruns the wind’s push)', () => { let e = 0; for (let k = 0; k <= 10; k++) e = Math.max(e, -rel(R0 + (R1 - R0) * k / 10, lam)); return e + Math.max(0, -m.baseSpeed); }, 1e-9);
    m.touch('the sails clear the tower as they pass it', () => { let e = 0; for (let i = 0; i < n; i++) for (const r of [R0, (R0 + R1) / 2, R1]) for (const s of [-1, 1]) { const p = at(i, r, s * half(r)), y = yh + p[1]; if (y < yt) e = Math.max(e, rT(y) + 1 - p[2]); } return e; }, 1e-9);
    m.measure('Turning effort, ÷ that on the sails held still', () => (torque(lam) / T0).toFixed(2));
    m.setView(-48, yb - 5, 42, 42);
    m.analysis = {
      force: false, // no force block: the wind is not a part whose travel carries the whole of its work into the shaft
      input: { label: 'Wind gone by', unit: 'mm', fn: wind }, cycle: TAU,
      outputs: [{ label: 'Sails and shaft', unit: '°', fn: () => hub.body.getAngle() * 180 / PI }],
      keys: ['ratio'],
      extra: [{ label: 'Turning effort, ÷ that on the sails held still', unit: '×', reduce: 'value', fn: () => torque(lam) / T0 },
        { label: 'Power, ÷ the most these sails give at any speed', unit: '%', reduce: 'value', fn: () => 100 * lam * torque(lam) / best },
        { label: 'Tips’ speed at which the wind would cease to push them, ÷ the wind’s', unit: '×', reduce: 'value', fn: () => 1 / Math.tan(b) }],
      notes: ['The wind pushes square to the cloth. Only the part of that push along the sail’s way, as the sine of its slant, turns the shaft; the rest thrusts the shaft back into the mill.', 'The faster the sails go the more they run away from the wind: a flat sail of little slant can go faster, one of much slant pulls harder at starting. The figures take the wind’s push as the square of its speed square to the cloth.', 'Real sails are given more slant near the shaft than at the tips, because the inner part moves more slowly.']
    };
  };
  S[485].params = [
    { key: 'n', label: 'Sails', min: 3, max: 8, step: 1, value: 4, unit: '' },
    { key: 'beta', label: 'Slant of the sails to the plane they turn in', min: 8, max: 25, step: 1, value: 16, unit: '°' },
    { key: 'lam', label: 'Speed of the sails’ tips ÷ the wind’s', min: 0.4, max: 2, step: 0.1, value: 1.2, unit: '×' }
  ];
  S[485].note = 'The wind turns the cap about until the vane trails straight behind it, which brings the sails square to the wind; that is not worked here, the wind being taken as steady.';
})();
