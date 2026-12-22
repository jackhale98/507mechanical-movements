/* No. 57: an annulus and an inner gear driven opposite ways by open and crossed bands carry a pinion round between them. Parametric (Tune panel): teeth, module, band radii. */
(function () {
  'use strict';
  const { S, PI, band, loopPath, pulleyAt } = window.SceneKit;
  S[57] = m => { // the small pulley drives the annular wheel one way by an open band and the inner gear the other way by a crossed band;
    // the pinion between them spins on its own axle and is carried round the common centre
    const { zS, zQ, mod: mm, rp, rim, rHub } = m.params, zR = zS + 2 * zQ, rR = zR * mm / 2, rRing = rR + rim, P = [0, rRing + rp + 9], rS = zS * mm / 2, rQ = zQ * mm / 2;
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
    m.drawOver(R => { band(R, crossed.pts.concat([crossed.pts[0]]), m.phase() * rp); pulleyAt(R, P[0], P[1], rp, m.phase(), 'iron', 0); R.line(P[0], P[1], P[0], P[1] + 8, 1.4); R.ground(-8, P[1] + 8, 8, P[1] + 8); });
    m.rel('open band: annulus turns with the pulley', mm2 => mm2.phase(), ring, rp / rRing);
    m.rel('crossed band: inner gear turns against it', mm2 => mm2.phase(), sun, -rp / rHub);
    m.rel('pinion rolls on the annulus (teeth pass at the same rate)', mm2 => mm2.phase() * (wQ - wA) * zQ, mm2 => mm2.phase() * (wR - wA) * zR, 1);
    m.rel('pinion rolls on the inner gear', mm2 => mm2.phase() * (wQ - wA) * zQ, mm2 => mm2.phase() * (wS - wA) * zS, -1);
    const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], deg = 180 / PI;
    m.setView(...grow([-36, -36, 36, 56], [-rRing - 6, -rRing - 6, rRing + 6, P[1] + 12]));
    m.analysis = {
      input: { label: 'Driving pulley', unit: '°', fn: mm2 => mm2.phase() * deg },
      outputs: [{ label: 'Pinion carried round (arm)', unit: '°', fn: mm2 => wA * mm2.phase() * deg }, { label: 'Annulus', unit: '°', fn: mm2 => wR * mm2.phase() * deg, force: false /* no force block: the annulus is driven by its band and passes the drive on to the pinion; the load is on the arm */ }, { label: 'Inner gear', unit: '°', fn: mm2 => wS * mm2.phase() * deg, force: false /* no force block: the inner gear is driven by its crossed band and passes the drive on to the pinion; the load is on the arm */ }],
      keys: ['ratio'],
      extra: [{ label: 'Annulus’s band rim, radius', unit: 'mm', reduce: 'value', fn: () => rRing }, { label: 'Teeth on the annulus', unit: '', reduce: 'value', fn: () => zR, digits: 0 }, { label: 'Pinion’s own turns per turn of the pulley', unit: '', reduce: 'value', fn: () => wQ, digits: 3 }]
    };
    m.measure('Pinion carried round', () => Math.abs(wA).toFixed(3) + ' of a turn for each turn of the pulley, ' + (Math.abs(wA) < 1e-9 ? 'it stands' : wA > 0 ? 'the same way' : 'the other way'));
  };
  S[57].params = [
    { key: 'zS', label: 'Teeth on the inner gear', min: 16, max: 40, step: 1, value: 20, unit: '' },
    { key: 'zQ', label: 'Teeth on the pinion', min: 6, max: 20, step: 1, value: 12, unit: '' },
    { key: 'mod', label: 'Module (tooth size)', min: 0.9, max: 1.6, step: 0.1, value: 1.1, unit: 'mm' },
    { key: 'rp', label: 'Driving pulley radius', min: 2, max: 10, step: 0.5, value: 5, unit: 'mm' },
    { key: 'rim', label: 'Annulus’s band rim, beyond its teeth', min: 3.6, max: 20, step: 0.1, value: 5.8, unit: 'mm' },
    { key: 'rHub', label: 'Inner gear’s band hub, radius', min: 3, max: 9, step: 0.5, value: 7, unit: 'mm' }
  ];
  S[57].feasible = p => { const rS = p.zS * p.mod / 2;
    if (p.rHub > rS - 1.5 * p.mod) return 'The inner gear’s hub must lie inside its teeth: make the hub smaller.';
    return null; };
})();
