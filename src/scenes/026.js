/* No. 26. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU, drumSide } = window.SceneKit;
  S[26] = m => { // crown wheel and pinion. Brown draws it from the side; here we look at the crown wheel's toothed face so its
    // turning shows, with the spur pinion standing in front of the face at the top, its axle vertical, seen edge-on
    const drv = m.body(-80, 80, 0); m.pivot(drv, -80, 80, m.ground, { hidden: true, noMount: true }); m.hitCircle(drv, 1); m.drive(drv, 1);
    const { z, zp } = m.params, Rc = 22, mm = 2 * Rc / z, rp = mm * zp / 2, w = 6; // same settings as the 3D view
    const crown = m.kin(0, 0, 0, 1); crown.label = 'crown wheel';
    m.draw(crown, R => { R.circle(0, 0, Rc + 4, 'iron', 1.2); R.circle(0, 0, Rc - 4, 'iron', 0.8); const g = R.g;
      for (let i = 0; i < z; i++) { g.save(); g.rotate(i / z * TAU); R.rect(Rc - 3.4, -TAU * Rc / z * 0.22, 6.8, TAU * Rc / z * 0.44, 'brass', 0.7); g.restore(); }
      R.circle(0, 0, 3, 'steel', 1); R.line(3, 0, Rc - 5, 0, 1.6); });
    m.addPin(crown, m.ground, 0, 0);
    const crownAng = ph => -ph * zp / z, pinFront = ph => -ph * rp; // pinion turns ph; its near face's travel along x
    m.script(crown, ph => ({ x: 0, y: 0, a: crownAng(ph) }));
    m.drawOver(R => { const ph = m.phase();
      // the pinion's far side meshes with the crown teeth at the top, so its near face moves the other way to the crown's top
      drumSide(R, 0, Rc, w, 2 * rp + 2, pinFront(ph), { r: 1.0, fill: 'steel', teeth: true, pitch: TAU * rp / zp, shaft: false, vertical: true });
      R.rect(-1.4, Rc + w / 2, 2.8, 14, 'steel', 1); R.rect(-1.4, Rc - w / 2 - 4, 2.8, 4, 'steel', 1);
      R.text('pinion stands in front of the toothed face', 0, -Rc - 8, { size: 10.5 }); });
    // checks: the crown turns zp/z of the pinion; at the mesh (top of the crown, pitch radius Rc) the crown's teeth move +x when it
    // turns clockwise, and the pinion's far side moves with them, so its near face moves -x at the same speed
    m.rel('crown wheel turns zp/z of the pinion', drv, crown, -zp / z);
    m.rel('pinion pitch line matches the crown teeth at the mesh', mm2 => -crownAng(mm2.phase()) * Rc, mm2 => pinFront(mm2.phase()), -1);
    m.setView(-34, -34, 34, 44);
    m.measure('Crown turns per pinion turn', () => (zp / z).toFixed(2));
    const deg = 180 / Math.PI;
    m.analysis = { input: { label: 'Pinion', unit: '°', fn: () => m.phase() * deg }, outputs: [{ label: 'Crown wheel', unit: '°', fn: () => -crownAng(m.phase()) * deg }],
      keys: ['ratio'], extra: [{ label: 'Speed ratio, crown ÷ pinion', unit: '', reduce: 'value', fn: () => zp / z, digits: 3 }, { label: 'Module', unit: 'mm', reduce: 'value', fn: () => mm }] };
  };
  S[26].params = [
    { key: 'z', label: 'Teeth on the crown wheel', min: 16, max: 72, step: 1, value: 40, unit: '' },
    { key: 'zp', label: 'Teeth on the pinion', min: 6, max: 36, step: 1, value: 10, unit: '' }
  ];
  // same limit as the 3D view, which cuts the crown's teeth with the pinion itself, so a big pinion works too
  S[26].feasible = p => p.zp > p.z ? `With ${p.zp} teeth the “pinion” would be larger than the crown wheel (${p.z} teeth) and reach across its shaft. Give the pinion no more teeth than the crown.` : null;
})();
