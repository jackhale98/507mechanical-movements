/* No. 33. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU, rollingTable } = window.SceneKit;
  S[33] = m => { // elliptical gears pivoted at their foci
    const a = 18, e = 0.45, c = a * e, d = 2 * a;
    const rE = psi => a * (1 - e * e) / (1 - e * Math.cos(psi));
    const ell = []; for (let i = 0; i < 160; i++) { const t = i / 160 * TAU; ell.push([c + a * Math.cos(t), a * Math.sqrt(1 - e * e) * Math.sin(t)]); }
    const toothy = R => { R.poly(ell, null, 1.2); const g = R.g; g.save(); R.path(ell); g.clip(); g.restore(); };
    const drv = m.body(-a, 0, 0); m.hitCircle(drv, a * 0.8, c, 0); m.pivot(drv, -a, 0);
    const fol = m.kin(a, 0, 0, 1);
    const drawE = fill => R => { R.poly(ell, fill, 1.2); const g = R.g; g.save(); g.setLineDash([R.lw(1.5), R.lw(2.5)]); const inner = ell.map(p => [c + (p[0] - c) * 0.9, p[1] * 0.9]); R.polyline(inner.concat([inner[0]]), 'ink', 0.6); g.restore(); R.circle(0, 0, 1.6, 'paper', 1); R.circle(c, 0, 0.5, 'ink', 0.4); };
    m.draw(drv, drawE('brass')); m.draw(fol, drawE('steel'));
    const f2 = r1 => d - r1;
    const map = rollingTable(psi => rE(psi), r1 => d - r1);
    m.script(fol, phi => ({ x: a, y: 0, a: map(phi) + 0 }));
    m.addPin(fol, m.ground, a, 0); m.mount(a, 0);
    m.drive(drv, 0.9);
    m.setView(-46, -24, 50, 24);
    m.measure('Follower speed', () => 'from ' + ((1 - e) / (1 + e)).toFixed(2) + '× to ' + ((1 + e) / (1 - e)).toFixed(2) + '×');
  };
})();
