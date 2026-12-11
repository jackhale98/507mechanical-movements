/* No. 102. Shared helpers come from src/scenes/kit.js through window.SceneKit. Parametric (Tune panel): pitch, handle radius. */
(function () {
  'use strict';
  const { S, TAU, mod, PI } = window.SceneKit;
  S[102] = m => { // screw and nut: the screw turns in a fixed bearing (with a handle at its end) and the nut, kept from turning by the bed,
    // travels along it one pitch per turn. Brown draws a plain bolt and nut; here the screw is laid along a bed so the travel shows.
    // Right-hand thread: on the near side the thread runs down to the right; turning the screw positively about +x (near side moving
    // down) shifts the helix, and so the nut, toward -x by pitch / TAU per radian.
    const sh = m.body(-70, -60, 0); m.pivot(sh, -70, -60, m.ground, { hidden: true, noMount: true }); m.hitCircle(sh, .5);
    m.drive(sh, 2.4); m.swing = [-9, 9];
    const { pitch, rh } = m.params, hand = +1; // +1 right-hand
    const threadShift = phi => -hand * phi / TAU * pitch; // how far the helix appears to move along +x
    const nutX = phi => 2 + threadShift(phi);
    m.drawUnder(R => { R.rect(-50, -14, 6, 28, 'iron', 1.1); R.hatchRect(-50, -18, 60, 4); R.ground(-50, -14, 52, -14); });
    m.drawOver(R => {
      const phi = m.phase(), g = R.g, x0 = -54, x1 = 48;
      R.rect(x0, -5, x1 - x0, 10, 'steel', 1.1); g.save(); g.beginPath(); g.rect(x0, -5, x1 - x0, 10); g.clip();
      for (let x = x0 - pitch + mod(threadShift(phi), pitch); x < x1 + pitch; x += pitch) R.line(x - hand * pitch / 4, 5, x + hand * pitch / 4, -5, 0.9);
      g.restore();
      // the handle: a crank on the screw's end, seen from the side; turning positively about +x its top comes toward us and goes down
      const hy = rh * Math.cos(phi), front = Math.sin(phi) > 0;
      R.rect(-60, -3, 6, 6, 'iron', 1); R.line(-60, 0, -60, hy, 2.4); R.circle(-60, hy, 1.6, front ? 'paper' : 'steel', 1.1);
      const nx = nutX(phi); R.rect(nx - 6, -8, 12, 16, 'brass', 1.2); R.rect(nx - 6, -12, 12, 4, 'brass', 1); R.hatchRect(nx - 6, -12, 12, 4, 1.2);
    });
    const ph = mm => mm.phase();
    m.rel('right-hand screw: nut moves -x one pitch per turn', ph, mm => nutX(ph(mm)), -pitch / TAU);
    m.rel('the nut moves with the thread (no slip along the screw)', mm => threadShift(ph(mm)), mm => nutX(ph(mm)), 1);
    m.touch('nut stays on the threaded part', mm => { const x = nutX(ph(mm)); return Math.max(0, -44 + 6 - x, x - (48 - 6)); }, 0.001);
    m.setView(-66, -Math.max(22, rh + 4), 56, Math.max(22, rh + 4));
    m.analysis = {
      input: { label: 'Screw', unit: '°', fn: mm => ph(mm) * 180 / PI },
      outputs: [{ label: 'Nut', unit: 'mm', fn: mm => nutX(ph(mm)) }],
      keys: ['travel', 'ratio', 'ma'],
      ma: { label: 'Thrust on the nut ÷ force on the handle (no friction)', scale: rh },
      notes: ['Friction in the thread takes much of the ideal advantage: with a plain V-thread in iron the screw usually gives back a third of it or less, and that friction is also what keeps the nut from running back under load.']
    };
    m.measure('Nut travel per turn', () => 'one pitch');
  };
  S[102].params = [
    { key: 'pitch', label: 'Pitch (advance per turn)', min: 1, max: 10, step: 0.5, value: 4, unit: 'mm' },
    { key: 'rh', label: 'Handle radius', min: 4, max: 20, step: 0.5, value: 12, unit: 'mm' }
  ];
})();
