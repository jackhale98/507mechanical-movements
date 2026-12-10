/* No. 57. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, PI, band, loopPath, pulleyAt } = window.SceneKit;
  S[57] = m => { // the small pulley drives the annular wheel one way by an open band and the inner gear the other way by a crossed band;
    // the pinion between them spins on its own axle and is carried round the common centre
    const P = [0, 44], rp = 5, zR = 44, zS = 20, zQ = 12, mm = 1.1, rR = zR * mm / 2, rS = zS * mm / 2, rQ = zQ * mm / 2, rRing = 30, rHub = 7;
    const wR = rp / rRing, wS = -rp / rHub, wA = (zR * wR + zS * wS) / (zR + zS), wQ = wA - (wS - wA) * zS / zQ;
    const thQ0 = -PI / 2 - (PI + zR * (-PI / 2)) / zQ, thS0 = -PI / 2 + (PI - zQ * (PI / 2 - thQ0)) / zS; // teeth interleave at the start
    const ring = m.kin(0, 0, 0, 0), sun = m.kin(0, 0, 0, 2), arm = m.kin(0, 0, 0, 3), pin = m.kin(0, -(rS + rQ), 0, 4);
    const oR = window.MechKit.gearOutline(zR, rR, mm, true), oS = window.MechKit.gearOutline(zS, rS, mm, false), oQ = window.MechKit.gearOutline(zQ, rQ, mm, false);
    m.draw(ring, R => { R.circle(0, 0, rRing, 'iron', 1.2); R.ring(oR, rR + 2.6, 'iron'); R.line(0, rR + 3, 0, rRing - 0.5, 1.6); });
    m.draw(sun, R => { R.gearBody(oS, rS, mm, 'steel', 'solid', 1.4); R.circle(0, 0, rHub, 'steel', 1); R.line(0, 2, 0, rHub - 0.6, 1.6); });
    m.draw(arm, R => R.arm(rS + rQ, 3, 'iron'));
    m.draw(pin, R => R.gearBody(oQ, rQ, mm, 'brass', 'solid', 1));
    m.script(ring, ph => ({ x: 0, y: 0, a: wR * ph })); m.script(sun, ph => ({ x: 0, y: 0, a: thS0 + wS * ph })); m.script(arm, ph => ({ x: 0, y: 0, a: -PI / 2 + wA * ph }));
    m.script(pin, ph => { const a = -PI / 2 + wA * ph; return { x: (rS + rQ) * Math.cos(a), y: (rS + rQ) * Math.sin(a), a: thQ0 + wQ * ph }; });
    m.addPin(arm, m.ground, 0, 0);
    m.baseSpeed = 2.4;
    const open = loopPath([{ c: P, r: rp, s: 1 }, { c: [0, 0], r: rRing + 0.6, s: 1 }]), crossed = loopPath([{ c: P, r: rp, s: 1 }, { c: [0, 0], r: rHub + 0.6, s: -1 }]);
    m.drawUnder(R => band(R, open.pts.concat([open.pts[0]]), m.phase() * rp));
    m.drawOver(R => { band(R, crossed.pts.concat([crossed.pts[0]]), m.phase() * rp); pulleyAt(R, P[0], P[1], rp, m.phase(), 'iron', 0); R.line(P[0], P[1], P[0], 52, 1.4); R.ground(-8, 52, 8, 52); });
    m.rel('open band: annulus turns with the pulley', mm2 => mm2.phase(), ring, rp / rRing);
    m.rel('crossed band: inner gear turns against it', mm2 => mm2.phase(), sun, -rp / rHub);
    m.rel('pinion rolls on the annulus (teeth pass at the same rate)', mm2 => mm2.phase() * (wQ - wA) * zQ, mm2 => mm2.phase() * (wR - wA) * zR, 1);
    m.rel('pinion rolls on the inner gear', mm2 => mm2.phase() * (wQ - wA) * zQ, mm2 => mm2.phase() * (wS - wA) * zS, -1);
    m.setView(-36, -36, 36, 56);
    m.measure('Pinion carried round', () => (wA / (rp / 1) * rp).toFixed(3) + ' turns per pulley turn');
  };
})();
