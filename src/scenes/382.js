/* No. 382: adjustable stand for a mirror (or a camera): the stem slides and turns in the pillar's socket, held by a set screw; the glass tilts on a hinge held by another. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, clamp, smooth } = K;
  /* Brown's figure: a pillar on a round foot; a stem fitted in the pillar's socket and held by a set screw in its side; at the stem's
     top a knuckle (hinge) carrying the framed glass, with a set screw to tighten the hinge. So the glass can be raised or lowered
     (stem sliding in the socket), turned right or left (stem turning in it) and tilted (on the hinge). Shown in turn: the pillar's
     screw slackened, the glass raised and turned; the screw tightened, the hinge screw slackened, the glass tilted; then all put back.
     The frame is drawn in true projection as it turns and tilts (turned psi about the upright, tilted beta about the hinge, which
     lies across the glass). */
  S[382] = m => {
    const { H, yawMax, tiltMax } = m.params, yS = 6, ins0 = 14, W = 20, Hm = 26, Tc = 14;
    const st = [0.8, 1.8, 1.8, 0.8, 0.8, 1.8, 0.8, 0.8, 2.8, 1.6];
    const S0 = t => K.stages(t, st);
    const pose = t => { const [i, f] = S0(t), sf = smooth(f);
      const h = i < 1 ? 0 : i === 1 ? H * sf : i < 8 ? H : i === 8 ? H * (1 - sf) : 0;
      const psi = (i < 2 ? 0 : i === 2 ? sf : i < 8 ? 1 : i === 8 ? 1 - sf : 0) * yawMax * PI / 180;
      const beta = (i < 5 ? 0 : i === 5 ? sf : i < 8 ? 1 : i === 8 ? 1 - sf : 0) * -tiltMax * PI / 180;
      const loose1 = i === 0 ? sf : i <= 2 ? 1 : i === 3 ? 1 - sf : i === 7 ? sf : i === 8 ? 1 : i === 9 ? 1 - sf : 0;
      const loose2 = i === 4 ? sf : i === 5 ? 1 : i === 6 ? 1 - sf : i === 7 ? sf : i === 8 ? 1 : i === 9 ? 1 - sf : 0;
      return { h, psi, beta, loose1, loose2, i }; };
    m.baseSpeed = 1;
    const proj = (q, u, v, cx, cy) => { const c = Math.cos(q.psi), s = Math.sin(q.psi), cb = Math.cos(q.beta), sb = Math.sin(q.beta);
      // a point (u across the glass, v up it) on the glass: tilt about the hinge (x), then turn about the upright (y)
      const x = u, y = v * cb, z = v * sb, X = x * c + z * s, Z = -x * s + z * c; return [cx + X, cy + y, Z]; };
    const rr = (w, h, r) => { const o = []; for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const a0 = Math.atan2(sy, sx) - PI / 4; for (let j = 0; j <= 5; j++) { const a = a0 + j / 5 * PI / 2; o.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]); } } return o; };
    const outer = rr(W, Hm, 4), inner = rr(W - 5, Hm - 5, 2.5);
    m.drawUnder(R => {
      R.ground(-30, -36, 30, -36);
      R.poly([[-16, -36], [16, -36], [14, -33.5], [4, -32], [3.2, -28], [5.5, -18], [5, -8], [3.4, -2], [3.6, yS], [-3.6, yS], [-3.4, -2], [-5, -8], [-5.5, -18], [-3.2, -28], [-4, -32], [-14, -33.5]], 'wood', 1.2);
      const g = R.g; g.save(); g.setLineDash([R.lw(3), R.lw(2)]); R.rect(-1.3, yS - ins0 - 0, 2.6, ins0, null, 0.7); g.restore();
    });
    m.drawOver(R => {
      const t = m.phase(), q = pose(t), g = R.g, top = yS + 8 + q.h;
      // the knuckle and the glass
      const C = [0, top + 2], back = proj(q, 0, 0, C[0], C[1]);
      const sh = (pts, f) => { const P = pts.map(([u, v]) => proj(q, u, v, C[0], C[1])); return P.map(p => [p[0], p[1]]); };
      const facing = Math.cos(q.psi) * Math.cos(q.beta);
      g.beginPath(); for (const ring of [sh(outer), sh(inner)]) { g.moveTo(ring[0][0], ring[0][1]); for (const p of ring) g.lineTo(p[0], p[1]); g.closePath(); } R.fillStroke('wood', 1.2);
      const gl = sh(inner); R.poly(gl, 'paper', 0.9); if (facing > 0.1) { const a = proj(q, -4, 6, C[0], C[1]), b = proj(q, 2, -2, C[0], C[1]); R.line(a[0], a[1], b[0], b[1], 0.5, 'faint'); }
      // the stem (seen turning: a flat on it), its set screw in the pillar's side
      R.rect(-1.3, yS - ins0 + q.h, 2.6, top - (yS - ins0 + q.h), 'steel', 1); const fx = 1.3 * Math.sin(q.psi * 2 + 0.6); R.line(fx * 0.8, yS + q.h + 1, fx * 0.8, top - 1, 0.6);
      R.rect(3.4, yS - 4.4, 1.6 + q.loose1 * 0.8, 1.6, 'steel', 0.9); R.rect(5 + q.loose1 * 0.8, yS - 5.4, 2.2, 3.6, 'steel', 1);
      R.rect(-1.8, top - 1.5, 3.6, 3.5, 'steel', 1); R.circle(C[0], C[1], 1.3, 'steel', 1); R.rect(1.3, C[1] - 0.8, 1.6 + q.loose2 * 0.8, 1.6, 'steel', 0.9); R.rect(2.9 + q.loose2 * 0.8, C[1] - 1.6, 1.8, 3.2, 'steel', 1);
      R.text(['slacken the pillar’s screw', 'raise the glass', 'turn it', 'tighten', 'slacken the hinge screw', 'tilt the glass', 'tighten', 'slacken both', 'put it back', 'tighten both'][q.i], 0, -40, { size: 10 });
    });
    // ---- what must hold
    m.touch('the stem stays well into its socket', mm => Math.max(0, 4 - (ins0 - pose(mm.phase()).h)), 1e-9);
    m.touch('the stem moves (up or round) only while its set screw is slack', mm => { const t = mm.phase(), a = pose(t), b = pose(t + 0.01); return (Math.abs(b.h - a.h) + Math.abs(b.psi - a.psi)) > 1e-9 && a.loose1 < 0.999 ? 1 : 0; }, 0.5);
    m.touch('the glass tilts only while the hinge screw is slack', mm => { const t = mm.phase(), a = pose(t), b = pose(t + 0.01); return Math.abs(b.beta - a.beta) > 1e-9 && a.loose2 < 0.999 ? 1 : 0; }, 0.5);
    m.touch('the glass turns about the knuckle on the stem’s top (its hinge point stays there)', mm => { const q = pose(mm.phase()), p = proj(q, 0, 0, 0, yS + 10 + q.h); return Math.hypot(p[0], p[1] - (yS + 10 + q.h)); }, 1e-9);
    m.analysis = { cycle: Tc, input: { label: 'Time', unit: 's', fn: mm => mm.phase() },
      outputs: [{ label: 'Glass raised', unit: 'mm', fn: mm => pose(mm.phase()).h }, { label: 'Turned', unit: '°', fn: mm => pose(mm.phase()).psi * 180 / PI }, { label: 'Tilted', unit: '°', fn: mm => -pose(mm.phase()).beta * 180 / PI }],
      keys: ['travel'], notes: ['Three independent settings, each held by friction under a set screw: height and turn by the one screw, tilt by the other.'] };
    m.setView(-30, -43, 30, yS + 12 + H + Hm / 2 + 3);
  };
  S[382].params = [
    { key: 'H', label: 'Raised by', min: 2, max: 9, step: 0.5, value: 6, unit: 'mm' },
    { key: 'yawMax', label: 'Turned by', min: 10, max: 80, step: 5, value: 50, unit: '°' },
    { key: 'tiltMax', label: 'Tilted by', min: 5, max: 40, step: 1, value: 25, unit: '°' }
  ];
  S[382].feasible = p => p.H > 10 ? 'The stem would come out of its socket.' : null;
})();
