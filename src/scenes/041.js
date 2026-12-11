/* No. 41: oblique-tooth (helical) gears seen edge-on. Parametric (Tune panel): pitch radii, helix angle. */
(function () {
  'use strict';
  const { S, PI, drumSide } = window.SceneKit;
  const deg = 180 / PI;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  S[41] = m => { // oblique-tooth (helical) gears, seen edge-on, one above the other, as Brown draws them.
    // Equal gears, pitch radius 13: they turn opposite ways at the same speed. The two must be of opposite hand, so on the near faces
    // the upper gear's teeth slant one way and the lower's the other, and they meet tooth to tooth at the pitch line between them.
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 1);
    const { rU, rL, helix } = m.params, sl = Math.tan(helix / deg) * 6, slU = sl, slL = -sl; // sl: the stripes' rise over half the 12-wide face
    // near-face travel (+y) of each gear: upper turning positively, its near face rises; the lower turns the other way and its near face falls
    const upAng = ph => ph, loAng = ph => -ph * rU / rL, nearU = ph => upAng(ph) * rU, nearL = ph => loAng(ph) * rL;
    m.drawOver(R => { const a = m.phase(); const o = { r: 6, fill: 'brass', teeth: true, pitch: 2.4, pattern: 'oblique' };
      drumSide(R, 0, rU, 12, 2 * rU, nearU(a) / 6, Object.assign({}, o, { slant: slU, shaft: true })); drumSide(R, 0, -rL, 12, 2 * rL, nearL(a) / 6, Object.assign({}, o, { slant: slL }));
      for (const y of [rU, -rL]) { R.rect(-22, y - 1.6, 10, 3.2, 'steel', 1); R.rect(12, y - 1.6, 10, 3.2, 'steel', 1); } });
    const ph = mm => mm.phase();
    m.rel('the lower gear turns the other way, rU/rL as fast', mm => upAng(ph(mm)), mm => loAng(ph(mm)), -rU / rL);
    // at the pitch line the upper's surface comes toward us from behind and so must the lower's: their near faces move apart equally
    m.rel('pitch surfaces move together at the mesh', mm => nearU(ph(mm)), mm => -nearL(ph(mm)), 1);
    m.touch('opposite hands: the slants mirror at the pitch line', () => slU + slL, 0.001);
    m.setView(...grow([-30, -30, 30, 30], [-30, -2 * rL - 4, 30, 2 * rU + 4]));
    m.analysis = {
      input: { label: 'Upper gear', unit: '°', fn: mm => upAng(ph(mm)) * deg },
      outputs: [{ label: 'Lower gear', unit: '°', fn: mm => loAng(ph(mm)) * deg }],
      keys: ['ratio'],
      extra: [{ label: 'Helix angle', unit: '°', reduce: 'value', fn: () => m.params.helix, digits: 0 },
        { label: 'End thrust on each shaft per unit of driving force', unit: '', reduce: 'value', fn: () => Math.tan(m.params.helix / deg), digits: 2,
          warn: v => v > 0.6 ? 'Steep teeth push hard along the shafts: the bearings need thrust collars (or use the double-helical form, No. 40).' : null }]
    };
  };
  S[41].params = [
    { key: 'rU', label: 'Upper (driving) gear, pitch radius', min: 6, max: 24, step: 0.5, value: 13, unit: 'mm' },
    { key: 'rL', label: 'Lower gear, pitch radius', min: 6, max: 24, step: 0.5, value: 13, unit: 'mm' },
    { key: 'helix', label: 'Helix angle of the teeth', min: 5, max: 45, step: 0.1, value: 26.6, unit: '°' }
  ];
})();
