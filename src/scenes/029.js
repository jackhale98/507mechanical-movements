/* No. 29: disk wheel and spur gear. Shared helpers come from src/scenes/kit.js through window.SceneKit. */
(function () {
  'use strict';
  const { S, TAU, drumSide, smooth, clamp, mod } = window.SceneKit;
  // Plan view, as Brown draws it. The thread on the disk's face is a single turn that runs round at one radius for most of the turn and
  // steps out by one tooth pitch over a short stretch; its two ends overlap with a gap between them. The spur gear's shaft lies across the
  // disk face, so its lowest teeth straddle the thread like a rack. While the circular part passes under the gear the thread holds it still;
  // the short stretch carries its lowest tooth inward one pitch. So the gear moves the distance of one tooth at every revolution, then waits.
  const disk29 = (o = {}) => m => {
    const RD = o.RD ?? 26, p = o.pitch ?? 2.6, z = o.z ?? 24, rw = p * z / TAU, r0 = o.r0 ?? 15, dl = o.shift ?? 0.7, w = 4, xc = r0 + p / 2;
    m.baseSpeed = o.speed ?? 0.9;
    const rAt = th => r0 + p * smooth((th - (TAU - dl)) / dl); // thread radius at the disk's own angle th (0..TAU): one step near the end
    const thread = []; for (let i = 0; i <= 360; i++) { const th = 0.03 + (TAU - 0.06) * i / 360, r = rAt(th); thread.push([r * Math.cos(th), r * Math.sin(th)]); }
    const D = m.kin(0, 0, 0, 0); D.label = 'disk';
    m.draw(D, R => { R.circle(0, 0, RD, 'iron', 1.2); R.polyline(thread, 'ink', 2.6); R.polyline(thread, 'brass', 1.4); R.circle(0, 0, 4.2, 'steel', 1); R.line(4.2, 0, 9, 0, 1.4); });
    m.addPin(D, m.ground, 0, 0);
    m.script(D, ph => ({ x: 0, y: 0, a: ph })); // anticlockwise: under the gear (the +x side) the disk's angles pass in decreasing order
    // the thread under the gear sits at rAt(TAU - u), u = how far this revolution has gone: it steps inward by p during u in [0, dl]
    const advance = ph => { const k = Math.floor(ph / TAU), u = ph - k * TAU; return k + smooth(clamp(u / dl, 0, 1)); }; // teeth moved so far
    const underGear = ph => rAt(TAU - mod(ph, TAU));
    const gearSurf = ph => advance(ph) * p; // the gear's lowest teeth move inward with the thread; its top (in view) moves outward
    m.drawOver(R => { const ph = m.phase();
      R.rect(xc - 1.1, -RD - 8, 2.2, 2 * RD + 16, 'steel', 1);
      for (const s of [-1, 1]) { R.rect(xc - 3.5, s * (RD + 5) - 2, 7, 4, 'iron', 1); R.hatchRect(xc - 3.5, s * (RD + 5) - 2, 7, 4, 1.3); }
      drumSide(R, xc, 0, w, 2 * rw + 2, gearSurf(ph), { vertical: true, r: 1, fill: 'brass', teeth: true, pitch: p, shaft: false });
      R.text(advance(ph) % 1 > 0.001 && advance(ph) % 1 < 0.999 ? 'the step in the thread moves the gear one tooth' : 'the circular thread holds the gear', 0, -RD - 12, { size: 10.5 }); });
    // checks: the gear moves exactly one tooth per revolution, and only while the step passes; its lowest teeth stay with the thread
    m.touch('one tooth per revolution', mm => advance(mm.phase() + TAU) - advance(mm.phase()) - 1, 1e-9);
    m.touch('gear stands while the circular part of the thread passes', mm => { const u = mod(mm.phase(), TAU); return u > dl && u < TAU - 0.01 ? (advance(mm.phase() + 0.01) - advance(mm.phase())) * 100 : 0; }, 1e-9);
    m.touch('the thread under the gear moves with the gear’s lowest teeth', mm => { const ph = mm.phase(), u = mod(ph, TAU); if (u < 0.02 || u > TAU - 0.02) return 0;
      return (underGear(ph) - r0) - (p - (advance(ph) - Math.floor(ph / TAU)) * p); }, 1e-6);
    m.setView(-30, -41, 34, 36);
    m.measure('Gear advance', () => 'one tooth per turn of the disk');
  };
  S[29] = disk29();
})();
