/* No. 317: compound-bar compensation pendulum: a brass-and-steel bar bends up with heat and lifts two weights as the rod lets the bob down. */
(function () {
  'use strict';
  const deg0 = v => { const r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r); };   // whole degrees with their sign
  const K = window.SceneKit, S = K.S, PI = Math.PI;
  /* Brown 317: "C is a compound bar of brass and iron or steel, brazed together with brass downward. As brass expands more than iron, the
     bar will bend upward as it gets warmer, and carry the weights, W, W, up with it, raising the center of the aggregate weight, M, W, to
     raise the center of oscillation as much as elongation of the pendulum-rod would let it down." His figure: the rod ends in the bob M;
     the bar C is fixed across the top of M, a weight W on each end.
     Shown here: the temperature goes up and down (phase); the rod lengthens by α·D·ΔT, letting M and C down; the bar's ends rise. The
     centre of M and the two W's stays put if each W rises (M + 2W)/(2W) times the rod's growth. A strip of equal layers of brass and steel
     curls to the curvature 3/2·Δα·ΔT ÷ thickness, and its ends then rise by half that times the square of its half-length: the bar is given
     just the half-length that this needs. The movements are magnified (×X), and the bar is drawn thicker than it is. */
  // half-length (mm) at which the bar's ends rise by (M + 2W)/(2W) times the rod's growth: 3/4·Δα/th·s² = (ratio + 2)/2·α·D
  const dAl = 19e-6 - 11.7e-6, halfBar = p => Math.sqrt((p.ratio + 2) / 2 * 11.7e-6 * p.D * p.th / (0.75 * dAl));
  S[317] = m => {
    const { D, dT, X, ratio, th } = m.params, a = 11.7e-6, sc = 0.2;                 // steel rod; ratio = M / W; sc: drawing units per mm
    const sMm = halfBar(m.params), s = sMm * sc;                                    // the bar's half-length, mm and as drawn
    const T = t => dT * Math.sin(t), drop = t => a * D * T(t) * X * sc;              // drawing units
    const need = t => drop(t) * (ratio + 2) / 2;                                      // rise of each W wanted (relative to the bar's middle)
    // the bar bends to a circular arc of curvature k: its end (arc length s) rises (1 − cos ks)/k; solved for the rise wanted
    const rise = k => Math.abs(k) < 1e-9 ? k * s * s / 2 : (1 - Math.cos(k * s)) / k;
    const kOf = y => { let lo = -PI / s * 0.9, hi = PI / s * 0.9; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (rise(mid) < y) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const end = k => Math.abs(k) < 1e-9 ? [s, k * s * s / 2] : [Math.sin(k * s) / k, (1 - Math.cos(k * s)) / k];
    const Mh = 22, Mw = 16, wW = 4.2, hW = 3.6;
    m.baseSpeed = 0.5;
    const bob = m.kin(0, 0, 0, 1); bob.label = 'bob M and bar C';
    m.draw(bob, (R, mm) => {
      const k = kOf(need(mm.phase())), seg = n => { const o = []; for (let i = 0; i <= 24; i++) { const u = n * s * i / 24; o.push(Math.abs(k) < 1e-9 ? [u, 0] : [Math.sin(k * u) / k, (1 - Math.cos(k * u)) / k]); } return o; };
      // M: a bell hung under the bar's middle
      R.poly([[-Mw / 2, -Mh - 2], [Mw / 2, -Mh - 2], [Mw / 2, -8], [Mw / 2 - 2, -3.2], [-Mw / 2 + 2, -3.2], [-Mw / 2, -8]], 'iron', 1.2); R.text('M', 0, -Mh / 2 - 3, { size: 12 });
      R.rect(-0.8, -Mh - 5.5, 1.6, 3.5, 'steel', 0.9); R.rect(-2, -Mh - 4.5, 4, 1.2, 'steel', 0.9);
      R.poly([[-2.2, -3.2], [2.2, -3.2], [1.2, 0], [-1.2, 0]], 'iron', 1); R.text('C', 2.6, 2.2, { size: 11 });
      // the compound bar: brass below, steel above, bent to curvature k (both halves)
      for (const sg of [-1, 1]) { const mid = seg(sg);
        const off = (pts, d) => pts.map(([x, y], i) => { const ang = Math.abs(k) < 1e-12 ? 0 : k * (sg * s * i / 24); return [x - d * Math.sin(ang), y + d * Math.cos(ang)]; });
        const top = off(mid, 0.8), md = mid, bot = off(mid, -0.8);
        R.poly(md.concat(bot.slice().reverse()), 'brass', 0.9); R.poly(top.concat(md.slice().reverse()), 'steel', 0.9);
        const e = mid[24], ang = Math.abs(k) < 1e-12 ? 0 : k * sg * s;
        R.g.save(); R.g.translate(e[0], e[1]); R.g.rotate(ang); R.rect(-wW / 2, -hW / 2, wW, hW, 'iron', 1.1); R.rect(-0.5, hW / 2, 1, 1.2, 'steel', 0.8); R.text('W', 0, hW / 2 + 3, { size: 11 }); R.g.restore(); }
    });
    m.script(bob, t => ({ x: 0, y: -drop(t), a: 0 }));
    const top = 24;
    const cg = mm => { const t = mm.phase(), y0 = -drop(t), e = end(kOf(need(t))); return (ratio * (y0 - Mh / 2) + 2 * (y0 + e[1])) / (ratio + 2); };
    const cg0 = (ratio * (-Mh / 2)) / (ratio + 2);
    m.drawUnder(R => { const y = -drop(m.phase()); R.rect(-0.9, y, 1.8, top - y, 'steel', 1);
      R.g.save(); R.g.setLineDash([R.lw(5), R.lw(3)]); R.line(-s - 6, cg0, s + 6, cg0, 0.8, 'accent'); R.g.restore();
      R.text('to the suspension, ' + D + ' mm above', 1.8, top - 1.5, { size: 9, align: 'left' }); });
    m.drawOver(R => { R.text('centre of M, W, W:', -Mw / 2 - 1, cg0 - 1.8, { size: 9, align: 'right' }); R.text('stays here', -Mw / 2 - 1, cg0 - 4.2, { size: 9, align: 'right' }); const t = T(m.phase()); R.text(deg0(t) + ' °C', -s - 4, top - 3, { size: 12, align: 'left' }); R.text('movements ×' + X, -s - 4, top - 6.5, { size: 9, align: 'left' });
      R.circle(0, cg(m), 0.7, 'accent', 0.8); });
    m.touch('the centre of M and the two W’s stays at the same height', mm => cg(mm) - cg0, 1e-9);
    m.touch('each W rises (M + 2W)/(2W) times as far as the rod lets M down', mm => end(kOf(need(mm.phase())))[1] - drop(mm.phase()) * (ratio + 2) / 2, 1e-9);
    m.touch('a bar of this length and thickness really bends so far (heated brass and steel strip, true size)', mm => { const t = T(mm.phase()); return (1.5 * dAl * t / th * sMm * sMm / 2 - a * D * t * (ratio + 2) / 2) / 1; }, 1e-6);
    m.measure('Bar needed to make good the rod’s growth', () => (2 * sMm).toFixed(0) + ' mm long');
    m.analysis = {
      input: { label: 'Temperature change', unit: '°C', fn: mm => T(mm.phase()) },
      outputs: [{ label: 'Rise of each W (true size)', unit: 'mm', fn: mm => end(kOf(need(mm.phase())))[1] / (X * sc) }, { label: 'Bob let down by the rod (true size)', unit: 'mm', fn: mm => a * D * T(mm.phase()) }],
      keys: ['travel', 'ratio']
    };
    m.setView(-s - 7, -Mh - 9, s + 7, top + 1);
  };
  S[317].params = [
    { key: 'D', label: 'Rod length, suspension to the bar', min: 500, max: 1500, step: 10, value: 1000, unit: 'mm' },
    { key: 'ratio', label: 'Weight of M ÷ weight of one W', min: 3, max: 12, step: 0.5, value: 6, unit: '' },
    { key: 'th', label: 'Thickness of the compound bar', min: 1, max: 2, step: 0.1, value: 1, unit: 'mm' },
    { key: 'dT', label: 'Temperature swing (each way)', min: 5, max: 40, step: 1, value: 25, unit: '°C' },
    { key: 'X', label: 'Magnification of the movements', min: 1, max: 40, step: 1, value: 20, unit: '×' }
  ];
  S[317].feasible = p => { const y = 11.7e-6 * p.D * p.dT * p.X * 0.2 * (p.ratio + 2) / 2; const s = halfBar(p) * 0.2;
    return s < 10.5 ? 'The bar would be too short for its weights to clear the bob M: lengthen the rod, or make M heavier or the bar thicker.' : y > 0.55 * s ? 'At this magnification the bar would have to curl too far: lower the magnification.' : null; };
})();
