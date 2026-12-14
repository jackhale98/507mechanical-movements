/* No. 404: cyclograph with an elastic arched bar, bent by a screw against a straight bar, its ends held to the straight bar by small rollers; its outer edge gives the arc through three points. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the straight bar below, the arched bar above it, joined at the ends by straps whose rollers let the arch's
     ends run along the straight bar, and the screw through the straight bar's middle, with a thumb-nut under, bearing up on the
     arch. Screwing it up bends the arch more: the arc's length stays the same, so its ends draw in as it rises. Brown has the arch
     made half as deep at the ends as in the middle and its edge shaped to be a true circle at its greatest bend; the edge is drawn
     here as the circle through the three points it is set to (ends and top), which is what the instrument is meant to give. */
  S[404] = m => {
    const { Lb, h0, h1, p } = m.params, yb = 0, d0 = 3.4;
    const rise = t => h0 + (h1 - h0) * (0.5 - 0.5 * Math.cos(t));
    const arcOf = h => { let lo = 1e-4, hi = PI / 2; for (let i = 0; i < 60; i++) { const a = (lo + hi) / 2; if ((Lb / (2 * a)) * (1 - Math.cos(a)) < h) lo = a; else hi = a; } const a = (lo + hi) / 2, R = Lb / (2 * a); return { a, R, c: R * Math.sin(a), yc: yb + h - R }; };
    const ys = yb + 2.6;                                                            // the arch's ends ride this far over the straight bar (on their rollers)
    m.baseSpeed = 0.5;
    m.drawUnder(R => { R.rect(-Lb / 2 - 6, yb - 7, Lb + 12, 5, 'wood', 1.2); R.rect(-2.2, yb - 7, 4.4, 5, 'iron', 1); });
    m.drawOver(R => { const t = m.phase(), h = rise(t), q = arcOf(h), cy = q.yc + ys - yb;
      // the arch: outer edge a circle of radius R; depth d0 in the middle, d0/2 at the ends
      const out = [], inn = []; for (let i = 0; i <= 40; i++) { const u = -q.a + 2 * q.a * i / 40, d = d0 * (1 - 0.5 * Math.abs(u) / q.a); out.push([q.R * Math.sin(u), cy + q.R * Math.cos(u)]); inn.push([(q.R - d) * Math.sin(u), cy + (q.R - d) * Math.cos(u)]); }
      R.poly(out.concat(inn.reverse()), 'wood', 1.2);
      // the end straps and their rollers on the straight bar
      for (const s of [-1, 1]) { const e = [s * q.c, ys]; R.rect(e[0] - 1.4, yb - 2, 2.8, ys - yb + 3.5, 'iron', 1); R.circle(e[0], yb - 2 - 1.1 + 2.2, 1.1, 'steel', 0.9); R.circle(e[0], ys + 0.6, 0.6, 'paper', 0.6); }
      // the screw: its top bears on the arch's inner edge at the middle; the thumb-nut under the straight bar
      const yTip = cy + q.R - d0, turn = TAU * (h - h0) / p;
      R.rect(-1.3, yb - 13, 2.6, yTip - yb + 13, 'steel', 1); R.g.save(); R.g.beginPath(); R.g.rect(-1.3, yb - 13, 2.6, yTip - yb + 13); R.g.clip(); for (let y = yb - 14 + K.mod(-(h - h0), p); y < yTip; y += p) R.line(-1.3, y, 1.3, y + p * 0.5, 0.5); R.g.restore();
      const w = 5 * Math.cos(turn); R.poly([[-Math.abs(w) - 1.5, yb - 13], [Math.abs(w) + 1.5, yb - 13], [Math.abs(w) + 1.5, yb - 16], [-Math.abs(w) - 1.5, yb - 16]], 'brass', 1);
      // the three points and the arc they fix
      R.g.save(); R.g.setLineDash([R.lw(2), R.lw(2)]); R.polyline(K.arcPts(0, cy, q.R, PI / 2 - q.a - 0.25, PI / 2 + q.a + 0.25, 40), 'accent', 0.8); R.g.restore();
      for (const pt of [[-q.c, ys], [q.c, ys], [0, cy + q.R]]) R.circle(pt[0], pt[1], 0.7, 'accent', 0.6);
      R.text('radius ' + q.R.toFixed(1), 0, cy + q.R + 4, { size: 9 }); });
    // ---- what must hold
    m.touch('the arch keeps its length as it is bent (arc = 2R·a)', mm => { const q = arcOf(rise(mm.phase())); return 2 * q.R * q.a - Lb; }, 1e-6);
    m.touch('its ends stay on the straight bar’s line and its top on the screw', mm => { const h = rise(mm.phase()), q = arcOf(h); return Math.abs(q.yc + q.R * Math.cos(q.a) - yb) + Math.abs(q.yc + q.R - (yb + h)); }, 1e-6);
    m.rel('the arch rises one pitch per turn of the screw (screwing up)', mm => TAU * (rise(mm.phase()) - h0) / p, mm => rise(mm.phase()), p / TAU, 1e-6, mm => Math.sin(mm.phase()) > 0.02);
    m.measure('Radius of the arc', () => arcOf(rise(m.phase())).R.toFixed(1) + ' mm');
    m.setView(-Lb / 2 - 8, yb - 20, Lb / 2 + 8, yb + h1 + 12);
    m.analysis = {
      force: false, // no force block: a drawing instrument: the bar is bent to the arc by hand and carries no load
      input: { label: 'Rise at the middle', unit: 'mm', fn: mm => rise(mm.phase()) }, cycle: TAU,
      outputs: [{ label: 'Radius of the arc', unit: 'mm', fn: mm => arcOf(rise(mm.phase())).R }, { label: 'Chord (ends apart)', unit: 'mm', fn: mm => 2 * arcOf(rise(mm.phase())).c }],
      keys: ['travel'],
      notes: ['Being of fixed length, the bar’s ends draw in as it is bent: the chord shortens. For the edge to bend to a true circle the bar’s stiffness must fall toward the ends in step with the bending moment (which falls to nothing at the ends): Brown’s halving of the depth at the ends, with the edge shaped for the greatest bend, makes it close to a circle at other settings, not exactly one.']
    };
  };
  S[404].feasible = p => p.h1 > 0.9 * p.Lb / PI ? 'The bar is too short to be bent that far (its ends would come round past square).' : p.h0 >= p.h1 ? 'The least rise must be less than the greatest.' : null;
  S[404].params = [
    { key: 'Lb', label: 'Arched bar, length', min: 40, max: 80, step: 1, value: 64, unit: 'mm' },
    { key: 'h0', label: 'Least rise', min: 2, max: 8, step: 0.5, value: 4, unit: 'mm' },
    { key: 'h1', label: 'Greatest rise', min: 8, max: 18, step: 0.5, value: 13, unit: 'mm' },
    { key: 'p', label: 'Screw pitch', min: 0.8, max: 2, step: 0.1, value: 1.2, unit: 'mm' }
  ];
})();
