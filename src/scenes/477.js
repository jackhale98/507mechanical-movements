/* No. 477: Hoard & Wiggin's steam trap: a sealed, liquid-filled valve D with a flexible bottom rises to its seat when steam heats it, and falls to let the cooler condensed water out. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const arrow = (R, x0, y0, x1, y1, c = 'accent') => { R.line(x0, y0, x1, y1, 1.3, c); const a = Math.atan2(y1 - y0, x1 - x0), h = R.lw(6); R.path([[x1, y1], [x1 - h * Math.cos(a - 0.45), y1 - h * Math.sin(a - 0.45)], [x1 - h * Math.cos(a + 0.45), y1 - h * Math.sin(a + 0.45)]]); R.g.fillStyle = R.col(c); R.g.fill(); };
  /* Brown's figure: the box joined at A to the end of the coil, the outlet B below; inside, the hollow valve D (its stem guided up in
     A's neck), filled with liquid and sealed, its bottom a flexible diaphragm resting on a bridge over the outlet. Steam about it heats
     the liquid; the diaphragm swells and lifts D up against the seat a, a, which shuts the way from A to B. Condensed water gathering
     above the seat cools it; the liquid shrinks, D settles and the water runs off to B, until the steam comes down to the valve again.
     D's lift is taken in proportion to how far its liquid is above the temperature at which it just touches the bridge. */
  S[477] = m => {
    const { lift, Topen } = m.params, Th = 100, yS = 0, zc = lift, Tc = Topen + 2, T0 = Topen - 4, Tlow = T0 - 2, kz = zc / (Tc - T0), C = 12;
    const D = [5, 2, 2, 3], st = t => K.stages(t, D);
    // the liquid in D: hot while steam is about it, chilled by the condensed water gathered over the seat, warmed again by the hotter
    // water that follows; D shuts before the steam itself comes down, holding a little water over the seat
    const Tb = Tc - 0.4, Tl = t => { const [i, f] = st(t); return i === 0 ? Th - (Th - Tb) * K.smooth(f) : i === 1 ? Tb - (Tb - Tlow) * K.smooth(f) : i === 2 ? Tlow + (Tb - Tlow) * K.smooth(f) : Tb + (Th - Tb) * K.smooth(f); };
    const z = t => K.clamp(kz * (Tl(t) - T0), 0, zc);                      // D's lift above its lowest (open) place
    const open = t => z(t) < zc - 1e-9;
    const hMax = yS + 14, h1 = yS + 3, hM = (hMax + h1) / 2;
    const lvl = t => { const [i, f] = st(t); return i === 0 ? h1 + (hMax - h1) * f : i === 1 ? hMax - (hMax - hM) * K.smooth(f) : i === 2 ? hM - (hM - h1) * K.smooth(f) : h1; };
    const hMin = h1;
    m.baseSpeed = 1;
    const valve = m.kin(0, 0, 0, 3); valve.label = 'hollow valve D';
    m.draw(valve, R => { R.rect(-1.6, 0, 3.2, 26, 'steel', 1); R.poly([[-3, 0], [3, 0], [5, -2], [9, -6], [9, -12], [-9, -12], [-9, -6], [-5, -2]], 'brass', 1.2); R.poly([[-7.5, -6.5], [7.5, -6.5], [7.5, -11], [-7.5, -11]], 'water', 0.6); });
    m.script(valve, t => ({ x: 0, y: yS - 1.5 - zc + z(t), a: 0 }));
    m.drawUnder(R => { const t = m.phase(), g = R.g, l = lvl(t), hot = Tl(t) > Topen + 0.5;
      // the box: upper chamber (from A) and lower chamber (to B); the seat a, a between; the bridge over the outlet
      R.rect(-24, -26, 48, 2, 'iron', 1); R.rect(-24, -24, 2, 40, 'iron', 1); R.rect(22, -24, 2, 40, 'iron', 1); R.rect(-28, 16, 56, 2.5, 'iron', 1.1);
      g.save(); g.globalAlpha = hot ? 0.35 : 0.12; R.rect(-22, l, 44, 16 - l, 'steel', 0.1); g.restore();
      g.fillStyle = R.colors.water; g.fillRect(-22, yS, 44, l - yS);
      R.rect(-22, yS - 1.5, 17, 1.5, 'iron', 1); R.rect(5, yS - 1.5, 17, 1.5, 'iron', 1); R.text('a', -8, yS + 3, { size: 10 }); R.text('a', 8, yS + 3, { size: 10 });
      // the lower chamber: water running to B while D is down
      if (open(t)) { g.fillStyle = R.colors.water; g.fillRect(-22, -24, 44, 3); g.fillRect(-3, -36, 6, 12); }
      const bt = yS - 1.5 - zc - 12.6; R.rect(-14, bt - 1.6, 28, 1.6, 'iron', 1); R.rect(-14, -24, 1.6, bt - 1.6 + 24, 'iron', 1); R.rect(12.4, -24, 1.6, bt - 1.6 + 24, 'iron', 1);
      R.rect(-5, -36, 2, 10, 'iron', 1); R.rect(3, -36, 2, 10, 'iron', 1);
      // A: the inlet from the coil, its neck guiding D's stem
      R.rect(-5, 18.5, 2, 16, 'iron', 1); R.rect(3, 18.5, 2, 16, 'iron', 1); g.save(); g.globalAlpha = 0.35; R.rect(-3, 18.5, 6, 16, 'steel', 0.1); g.restore();
      R.text('A', 9, 32, { size: 11 }); R.text('B', 9, -34, { size: 11 }); R.text('D', -14, -10, { size: 11 }); });
    m.drawOver(R => { const t = m.phase(), g = R.g, zz = z(t), yb = yS - 1.5 - zc + zz - 12;
      // the diaphragm: swelling down against the bridge as the liquid expands (D's lift is what it swells)
      const sw = zz;
      const dia = []; for (let i = 0; i <= 16; i++) { const x = -9 + 18 * i / 16; dia.push([x, yb - (sw + 0.6) * (1 - (x / 9) ** 2)]); } R.polyline(dia, 'ink', 1.3);
      if (open(t)) { arrow(R, -12, yS + 2, -7, yS - 4); arrow(R, 0, -24, 0, -32); }
      R.text(open(t) ? 'cooled by the water: D settles, the water runs off to B' : 'hot: D swells up against the seat a, a, shut', 0, -42, { size: 9.5 });
      R.text(Tl(t).toFixed(0) + '°', 14, -10, { size: 9 }); });
    // ---- what must hold
    m.touch('water always stands over the seat while D is open (no steam passes)', mm => { const t = mm.phase(); return open(t) && lvl(t) < yS + 1 ? 1 : 0; }, 1e-9);
    m.touch('water runs off only while D is down off its seat', mm => { const t = mm.phase(); return lvl(t + 1e-3) < lvl(t - 1e-3) - 1e-9 && !open(t) ? 1 : 0; }, 1e-9);
    m.touch('the diaphragm stays on the bridge: D rises just as far as it swells', mm => { const t = mm.phase(), zz = z(t), bottom = (yS - 1.5 - zc + zz - 12) - (zz + 0.6); return bottom - (yS - 1.5 - zc - 12.6); }, 1e-9);
    m.touch('D is shut while the liquid in it is hot (at or above its shutting temperature)', mm => { const t = mm.phase(); return Tl(t) >= Tc - 1e-9 && open(t) ? 1 : 0; }, 1e-9);
    m.setView(-30, -46, 30, 36);
    m.analysis = {
      input: { label: 'Cycle', unit: '', fn: mm => K.mod(mm.phase(), C) / C }, cycle: 12,
      outputs: [{ label: 'D’s lift', unit: 'mm', fn: mm => z(mm.phase()) }, { label: 'Liquid in D', unit: '°', fn: mm => Tl(mm.phase()) }, { label: 'Water over the seat', unit: 'mm', fn: mm => lvl(mm.phase()) - yS }],
      keys: ['travel'],
      notes: ['The trap discharges water in gulps: it shuts while steam is about the valve and opens only when enough cooler water has gathered to chill it.']
    };
  };
  S[477].params = [
    { key: 'lift', label: 'D’s lift to shut', min: 1, max: 4, step: 0.25, value: 2.5, unit: 'mm' },
    { key: 'Topen', label: 'Temperature at which D settles', min: 70, max: 90, step: 1, value: 80, unit: '°' }
  ];
})();
