/* No. 118. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI } = window.SceneKit;
  S[118] = m => { // pinion between a fixed rack and a moving rack: the top rack travels twice as far as the pinion centre
    const r = 18, pitch = PI * 2;
    const rackPts = (x0, x1, up) => { const pts = []; for (let x = x0; x < x1; x += pitch) { const s = up ? 1 : -1; pts.push([x, -s * 2.5], [x + pitch * 0.2, s * 2], [x + pitch * 0.45, s * 2], [x + pitch * 0.65, -s * 2.5]); } return pts; };
    m.drawUnder(R => { R.poly([[-72, -27]].concat(rackPts(-72, 72, true).map(p => [p[0], p[1] - r])).concat([[72, -27]]), 'iron'); R.hatchRect(-72, -31, 144, 4, 1.5); });
    const p = m.gear({ x: 0, y: 0, z: 18, m: 2, fill: 'brass', kin: true });
    const top = m.kin(0, r, 0, 2);
    m.draw(top, R => R.poly([[-46, 8]].concat(rackPts(-46, 46, false)).concat([[46, 8]]), 'steel'));
    const X = t => 16 * Math.sin(t);
    m.script(p, t => ({ x: X(t), y: 0, a: -X(t) / r + PI / 18 }));
    m.script(top, t => ({ x: 2 * X(t), y: r, a: 0 }));
    m.drawOver(R => { R.pinDot(0); const x = X(m.phase()); R.g.translate(x, 0); R.pinDot(0); });
    m.baseSpeed = 1;
    m.setView(-72, -34, 72, 30);
    m.measure('Top rack travel', () => '2 × pinion travel');
  };
})();
