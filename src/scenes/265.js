/* No. 265: conical drum and friction roller. The drum turns steadily; the roller, traversed along it, turns faster or slower with the drum's radius under it. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { TAU, PI, mod, smooth } = K;
  /* Brown's side view: the flared ("conical") drum on its shaft, and on top of it the friction roller, a disc seen edge on, on a long
     spindle that runs down to the right. Here the spindle's far end is taken to be pivoted (P), so that as the roller is slid along
     it, the spindle tilts and the roller's rim stays on the drum (the drum's outline is curved, so a fixed straight spindle could not
     keep it in contact). The roller is turned by the drum without slipping: its speed is the drum's speed times the drum's radius
     where it touches, over the roller's radius, so it runs fastest at the drum's large end. */
  const fn = (o = {}) => m => {
    const Pm = Object.assign({}, m.params, o), R0 = Pm.R0, R1 = Pm.R1, Ld = 33, kk = 1.4, rr = Pm.rr, wd = o.w ?? 1.2, T = o.period ?? 12;
    const rad = x => { const u = Math.max(0, Math.min(1, x / Ld)); return R1 + (R0 - R1) * Math.pow(1 - u, kk); };
    const P0 = [54, 7.3];
    const xLo = 4, xHi = Ld - 5;
    // the contact for a given spindle length s from P: tilt the spindle until the roller's lowest rim point lies on the drum's outline
    const pose = s => { const at = a => { const u = [-Math.cos(a), Math.sin(a)], n = [-Math.sin(a), -Math.cos(a)], C = [P0[0] + s * u[0], P0[1] + s * u[1]], E = [C[0] + rr * n[0], C[1] + rr * n[1]]; return { a, u, n, C, E }; };
      let lo = -0.4, hi = 0.8; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2, q = at(mid); if (q.E[1] - rad(q.E[0]) < 0) lo = mid; else hi = mid; } return at((lo + hi) / 2); };
    // the roller is slid to and fro so that its contact goes from near the large end to near the small end: find the spindle lengths
    const sFor = x => { let lo = 5, hi = 60; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (pose(mid).E[0] > x) lo = mid; else hi = mid; } return (lo + hi) / 2; };
    const sA = sFor(xHi), sB = sFor(xLo), sOf = t => sA + (sB - sA) * (0.5 - 0.5 * Math.cos(TAU * t / T));
    // the roller's angle: integrated once over a cycle from the rolling contact (drum speed × radius under it / roller radius)
    const N = 720, tab = new Float64Array(N + 1); { let a = 0, prev = wd * rad(pose(sOf(0)).E[0]) / rr; for (let i = 1; i <= N; i++) { const r = wd * rad(pose(sOf(i / N * T)).E[0]) / rr; a += (prev + r) / 2 * T / N; tab[i] = a; prev = r; } }
    const per = tab[N], roll = t => { const c = Math.floor(t / T), f = (t - c * T) / T * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return c * per + tab[i] * (1 - u) + tab[i + 1] * u; };
    const drumA = t => wd * t;
    m.baseSpeed = 1;
    const outline = []; for (let i = 0; i <= 40; i++) { const x = i / 40 * Ld; outline.push([x, rad(x)]); } for (let i = 40; i >= 0; i--) { const x = i / 40 * Ld; outline.push([x, -rad(x)]); }
    m.drawUnder(R => { R.rect(-8, -1.2, Ld + 16, 2.4, 'steel', 1); });
    m.drawOver(R => { const t = m.phase(), a = drumA(t), g = R.g, q = pose(sOf(t));
      R.poly(outline, 'iron', 1.2); R.rect(-1.2, -R0, 1.2, 2 * R0, 'iron', 1.1);
      // lines along the drum, turning with it (near side): the near side moves down as the drum turns positively about its shaft line
      for (let k = 0; k < 14; k++) { const ps = -a + k * TAU / 14; if (Math.cos(ps) < 0.05) continue; const pts = []; for (let i = 0; i <= 30; i++) { const x = i / 30 * Ld; pts.push([x, rad(x) * Math.sin(ps)]); } R.polyline(pts, 'ink', 0.5); }
      // the spindle from its pivot, and the roller on it, edge on (its near side moves up: the drum's top runs toward us)
      const far = [P0[0] + 50 * q.u[0], P0[1] + 50 * q.u[1]]; R.line(P0[0], P0[1], far[0], far[1], 1.3); R.pinAt(P0[0], P0[1]); R.text('P', P0[0] + 1.6, P0[1] + 2, { size: 9 });
      g.save(); g.translate(q.C[0], q.C[1]); g.rotate(Math.atan2(q.n[1], q.n[0]) + PI / 2);   // local x along the spindle side, y along -n (up the roller)
      const th = 2.4; R.rect(-th / 2, -rr, th, 2 * rr, 'wood', 1.1); g.beginPath(); g.rect(-th / 2, -rr, th, 2 * rr); g.clip(); const tr = roll(t) * rr;
      for (let k = -2; k < 12; k++) { const y = -rr + mod(tr + k * 1.6, 2 * rr + 3.2) - 1.6; R.line(-th / 2, y, th / 2, y, 0.6); } g.restore();
      R.arrowArc(0, 0, R0 * 0.55, PI * 0.8, PI * 1.2);
      R.text('roller ' + (rad(q.E[0]) / rr).toFixed(2) + ' × drum speed', 22, -R0 - 3, { size: 9 });
    });
    m.touch('the roller’s rim lies on the drum', mm => { const q = pose(sOf(mm.phase())); return q.E[1] - rad(q.E[0]); }, 1e-6);
    m.touch('the roller turns with the drum without slipping (speed = drum speed × r / rr)', mm => { const t = mm.phase(), d = 0.002; return (roll(t + d) - roll(t - d)) / (2 * d) - wd * rad(pose(sOf(t)).E[0]) / rr; }, 0.01);
    m.touch('the roller stays on the drum, where it is larger than the roller', mm => { const x = pose(sOf(mm.phase())).E[0]; return Math.max(0, 0.5 - x, x - Ld + 0.5, rr - rad(x)); }, 1e-9);
    m.measure('Roller speed', () => (rad(pose(sOf(m.phase())).E[0]) / rr).toFixed(2) + ' × the drum');
    m.analysis = { notes: ['The roller is turned by friction alone: the torque it can pass is at most μ × the pressure holding it on the drum × its radius (about a tenth of the pressure × radius, dry); beyond that it slips, whatever the figures here say.'], cycle: T, input: { label: 'Drum', unit: '°', fn: mm => drumA(mm.phase()) * 180 / PI }, outputs: [{ label: 'Roller', unit: '°', fn: mm => roll(mm.phase()) * 180 / PI }, { force: false /* no force block: traversing the roller sets the speed: not a drive */, label: 'Roller’s place along the drum', unit: 'mm', fn: mm => pose(sOf(mm.phase())).E[0] }], keys: ['ratio'] };
    m.setView(...(o.view || [-10, -R0 - 6, 58, R0 + 12]));
  };
  S[265] = fn();
  S[265].params = [
    { key: 'R0', label: 'Drum, large end radius', min: 9, max: 18, step: 0.5, value: 14.5, unit: 'mm' },
    { key: 'R1', label: 'Drum, small end radius', min: 3.8, max: 9, step: 0.1, value: 5.3, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 2, max: 6, step: 0.1, value: 4.5, unit: 'mm' }
  ];
  S[265].feasible = p => p.R1 >= p.R0 - 2 ? 'The drum must be much larger at one end than the other.'
    : p.rr > p.R1 + (p.R0 - p.R1) * Math.pow(5.2 / 33, 1.4) ? 'The roller is larger than the small end of the drum: make it smaller, or that end larger.' : null;
  S[265].note = 'Brown’s spindle is straight and the drum’s outline curved, so the roller could not stay on the drum along its whole length; here the spindle is pivoted at its far end and tilts as the roller is slid along it. The roller is drawn smaller than Brown’s so that it bears on the drum properly at the small end too.';
})();
