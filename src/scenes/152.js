/* No. 152. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[152] = m => { // ellipsograph: studs on the bar slide in crossed grooves; a point on the bar beyond them draws an ellipse
    const L = 30, P = 18;
    m.drawUnder(R => { R.rect(-50, -2.5, 100, 5, 'wood', 1); R.rect(-2.5, -40, 5, 80, 'wood', 1); R.rect(-50, -0.9, 100, 1.8, 'paper', 0.7); R.rect(-0.9, -40, 1.8, 80, 'paper', 0.7); });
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
    m.setView(-50, -40, 50, 40);
  };
})();
