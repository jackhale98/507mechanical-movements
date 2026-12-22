/* No. 493: lewis for lifting stone: a taper pin between two packing-pieces in a hole in the stone; hoisting the pin wedges the pieces out against the hole's sides. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: a section through the stone and the hole drilled in it, the three pieces standing in the hole, the middle one a
     taper pin, wider at the bottom, with the shackle on its head; the two packing-pieces outside it, each thin at the bottom and thick
     at the top, so their outer faces stand upright against the hole's sides. The cycle: the hoist takes up and draws the pin up
     a little; its sloping faces (half-angle alpha) drive the packing-pieces out u·tan(alpha) for a rise u, until they bear on the
     hole's sides; then the whole stone comes up; it is set down again and the pin let back, the pieces falling in after it. The
     grip: with pull T on the pin and friction mu on its faces, each piece presses the stone with N = T·cos(alpha) / (2(sin(alpha) +
     mu·cos(alpha))); friction mu_s at the stone holds it if 2·mu_s·N ≥ T, that is mu_s ≥ tan(alpha) + mu. */
  S[493] = m => {
    const { alpha, gap, mu } = m.params, ta = Math.tan(alpha * PI / 180), D = 24, wh = 15, yb0 = -D + 0.6, wb = 2 * (1.6 - yb0 * ta), lift = 8;                               // the pin tapers up to a neck 3.2 wide at the stone's top
    const uc = gap / ta;                                                                          // the pin's rise that closes the gaps
    const lens = [0.7, 1.0, 1.5, 0.7, 1.5, 1.0];
    const st = t => { const [i, f] = K.stages(t, lens), s = K.smooth(f); const u = i === 0 ? 0 : i === 1 ? uc * s : i === 5 ? uc * (1 - s) : uc, L = i === 2 ? lift * s : i === 3 ? lift : i === 4 ? lift * (1 - s) : 0; return { i, u, L }; };
    const out = u => u * ta;                                                                      // each packing-piece's movement outward
    const half = (y, u) => wb / 2 - (Math.min(y, u) - (yb0 + u)) * ta;                              // the pin's half-width at height y (stone frame): tapered, then a straight neck
    const pk0 = wh / 2 - gap;                                                                      // the pieces' outer faces at rest
    m.baseSpeed = 1;
    m.drawUnder(R => { const s = st(m.phase()), L = s.L, g = R.g;
      // the stone, cut through the hole
      const sx = 38, sb = -42; R.poly([[-sx, sb + L], [sx, sb + L], [sx, L], [wh / 2, L], [wh / 2, -D + L], [-wh / 2, -D + L], [-wh / 2, L], [-sx, L]], 'paper', 1.2);
      R.hatchPoly([[-sx, sb + L], [sx, sb + L], [sx, L], [wh / 2, L], [wh / 2, -D + L], [-wh / 2, -D + L], [-wh / 2, L], [-sx, L]], 2.2);
      R.rect(-wh / 2, -D + L, wh, 0.01, null, 1);
      if (L < 0.01) R.ground(-sx - 6, sb, sx + 6, sb);
      else { R.ground(-sx - 6, sb, sx + 6, sb); }
    });
    m.drawOver(R => { const s = st(m.phase()), u = s.u, L = s.L, g = R.g, top = 5, o = out(u);
      // the packing-pieces: outer faces upright, inner faces on the pin's slopes
      for (const sg of [-1, 1]) { const xo = sg * (pk0 + o), yl = -D + 0.6, yt = top;
        const xi = y => sg * (half(Math.min(y, 0), 0) + o); R.poly([[xo, yl + L], [xo, yt + L], [xi(yt), yt + L], [xi(0), L], [xi(yl), yl + L]], 'steel', 1.1); }
      // the pin, its head and the shackle
      const yt = top + 4, nk = half(u, u); R.poly([[-half(yb0 + u, u), yb0 + u + L], [half(yb0 + u, u), yb0 + u + L], [nk, u + L], [nk, yt + u + L], [-nk, yt + u + L], [-nk, u + L]], 'iron', 1.1);
      const hy = yt + u + L; R.circle(0, hy + 1.2, 1.3, 'steel', 1);
      g.beginPath(); g.arc(0, hy + 1.2, 4.2, -PI * 0.08, PI * 1.08); g.strokeStyle = R.col('ink'); g.lineWidth = R.lw(4); g.stroke(); g.strokeStyle = R.col('steel'); g.lineWidth = R.lw(2.6); g.stroke();
      R.line(-5, hy + 0.3, 5, hy + 0.3, 2.2); R.rope([[0, hy + 5.6], [0, 33]], 1.8); R.circle(0, hy + 5.6, 1, 'ink', 0.5);
      if (s.i === 1 || s.i === 2) { R.line(4, 25, 4, 30, 1.2, 'accent'); R.poly([[4, 32.4], [2.8, 30], [5.2, 30]], 'accent', 0.2); }
      R.text(['slack', 'the pin drawn up: the pieces are driven out', 'gripped: the stone comes up', 'hanging', 'set down', 'the pin let back: the pieces fall in'][s.i], 0, -49, { size: 9.5 }); });
    // ---- what must hold
    m.touch('each packing-piece’s sloping face lies on the pin’s (no gap, no overlap)', mm => { const s = st(mm.phase()), o = out(s.u); let e = 0;
      for (const y of [-D + 0.6, -D / 2, 0]) { const pin = half(y, s.u), piece = (pk0 + o) - ((pk0 - half(y, 0))); e = Math.max(e, Math.abs(pin - piece)); } return e; }, 1e-9);
    m.touch('the pieces never pass into the stone, and bear on it while it hangs', mm => { const s = st(mm.phase()), gp = wh / 2 - (pk0 + out(s.u)); return gp < -1e-9 ? 1 : (s.L > 1e-6 ? gp : 0); }, 1e-9);
    m.rel('the pieces go out tan(alpha) times the pin’s rise', mm => st(mm.phase()).u, mm => out(st(mm.phase()).u), ta, 1e-6, mm => st(mm.phase()).i === 1);
    m.rel('once gripped, the stone rises with the pin', mm => st(mm.phase()).L + st(mm.phase()).u, mm => st(mm.phase()).L, 1, 1e-6, mm => st(mm.phase()).i === 2);
    const N = 1 / (2 * (Math.sin(alpha * PI / 180) + mu * Math.cos(alpha * PI / 180))) * Math.cos(alpha * PI / 180);
    m.measure('Each piece presses the stone with', () => N.toFixed(2) + ' × the pull');
    m.touch('the shackle stays below the rope’s top (the rope ends on it)', mm => { const s = st(mm.phase()); return Math.max(0, 9 + s.u + s.L + 5.6 - 32); }, 1e-9);
    m.setView(-46, -52, 46, 34);
    m.analysis = {
      input: { label: 'Time', unit: 's', fn: mm => mm.phase() }, cycle: lens.reduce((a, b) => a + b, 0),
      outputs: [{ label: 'Pin drawn up (in the stone)', unit: 'mm', fn: mm => st(mm.phase()).u }, { label: 'Stone lifted', unit: 'mm', fn: mm => st(mm.phase()).L }],
      keys: ['travel'],
      extra: [{ label: 'Side force on the stone from each piece ÷ the pull', unit: '', reduce: 'value', fn: () => N }, { label: 'Friction needed at the stone (tan α + μ)', unit: '', reduce: 'value', fn: () => ta + mu, warn: v => v > 0.55 ? 'More friction than dry stone on iron can be counted on for: the lewis may draw out. Make the pin’s taper finer, or dovetail the hole.' : null }],
      notes: ['The finer the taper, the harder the pieces press for a given pull, and the more the pin must rise to take up the clearance (gap / tan α).', 'A hole cut wider at the bottom (a dovetail) holds the pieces by its shape rather than by friction; the drilled parallel hole here relies on the grip.']
    };
  };
  S[493].params = [
    { key: 'alpha', label: 'Taper of the pin, each side', min: 4, max: 9, step: 0.5, value: 5, unit: '°' },
    { key: 'gap', label: 'Clearance of each piece in the hole', min: 0.2, max: 0.7, step: 0.1, value: 0.5, unit: 'mm' },
    { key: 'mu', label: 'Friction on the pin’s faces', min: 0, max: 0.3, step: 0.02, value: 0.1, unit: '' }
  ];
  S[493].feasible = p => p.gap / Math.tan(p.alpha * PI / 180) > 8 ? 'The pin would have to rise out of its pieces before they bore on the stone: less clearance or more taper.' : null;
})();
