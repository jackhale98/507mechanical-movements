/* No. 152. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): distance between the studs, pencil beyond the stud. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[152] = m => { // ellipsograph: studs on the bar slide in crossed grooves; a point on the bar beyond them draws an ellipse
    const { L, P } = m.params, gx = Math.max(50, P + 6), gy = Math.max(40, L + P + 4); // grooves 100 x 80 at Brown's
    m.drawUnder(R => { R.rect(-gx, -2.5, 2 * gx, 5, 'wood', 1); R.rect(-2.5, -gy, 5, 2 * gy, 'wood', 1); R.rect(-gx, -0.9, 2 * gx, 1.8, 'paper', 0.7); R.rect(-0.9, -gy, 1.8, 2 * gy, 'paper', 0.7); });
    const S1 = phi => [L * Math.cos(phi), 0], S2 = phi => [0, L * Math.sin(phi)];
    const bar = m.kin(L, 0, PI, 3);
    m.draw(bar, R => R.link(L + P, 3, 'brass', [0, L, L + P], null, []));
    m.script(bar, phi => { const a = S1(phi), b = S2(phi); return { x: a[0], y: a[1], a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; });
    const sx = m.kin(L, 0, 0, 2), sy = m.kin(0, 0, 0, 2);
    m.draw(sx, R => R.block(3.6, 2.2)); m.draw(sy, R => R.block(2.2, 3.6));
    m.script(sx, phi => ({ x: S1(phi)[0], y: 0, a: 0 })); m.script(sy, phi => ({ x: 0, y: S2(phi)[1], a: 0 }));
    // the driving crank turns about the crossing point and carries the middle of the bar (a construction aid, drawn faint)
    const crank = m.crank({ x: 0, y: 0, r: L / 2, w: 2.4, noMount: true, fill: 'iron' }); crank.z = 4;
    crank.draws = [R => { R.g.globalAlpha = 0.35; R.arm(L / 2, 2.4, 'iron'); }];
    m.drawOver(R => { const phi = m.phase(), a = S1(phi), b = S2(phi), k = (L + P) / L, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; R.circle(p[0], p[1], 1.6, 'accent', 1); });
    m.trail(bar, L + P, 0, { max: 900 });
    m.drive(crank, 0.8);
    bar.label = 'traverse bar';
    // checks, from the bar's own pose: its stud at 0 stays in the horizontal groove, its stud at L in the upright groove, and the pencil
    // at L + P lies on the ellipse with semi-axes P (across) and L + P (up)
    const on = s => { const q = bar.body.getPosition(), a = bar.body.getAngle(); return [q.x + s * Math.cos(a), q.y + s * Math.sin(a)]; };
    m.touch('stud A in the horizontal groove', () => on(0)[1], 0.01);
    m.touch('stud B in the upright groove', () => on(L)[0], 0.01);
    m.touch('pencil on the ellipse x²/P² + y²/(L+P)² = 1', () => { const [x, y] = on(L + P); return Math.sqrt((x / P) ** 2 + (y / (L + P)) ** 2) - 1; }, 0.002);
    m.setView(-Math.max(50, gx, L + 4), -gy, Math.max(50, gx, L + 4), gy);
    const pen = () => on(L + P);
    m.analysis = {
      input: { label: 'Traverse bar', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Pencil', kind: 'path', unit: 'mm', x: () => pen()[0], y: () => pen()[1], origin: [0, 0], originLabel: 'x, y in mm from the crossing of the grooves' },
        { label: 'Stud in the horizontal groove', unit: 'mm', fn: () => on(0)[0], force: false /* no force block: the studs only guide the bar; the pencil traces the ellipse and nothing is loaded */ }],
      keys: ['travel', 'ratio', 'accel'],
      extra: [{ label: 'Ellipse, across (2P)', unit: 'mm', reduce: 'value', fn: () => 2 * P }, { label: 'Ellipse, along the upright groove (2(L + P))', unit: 'mm', reduce: 'value', fn: () => 2 * (L + P) }]
    };
  };
  S[152].params = [
    { key: 'L', label: 'Between the studs', min: 6, max: 40, step: 0.5, value: 30, unit: 'mm' },
    { key: 'P', label: 'Pencil beyond the second stud', min: 2, max: 40, step: 0.5, value: 18, unit: 'mm' }
  ];
})();
