/* No. 442: the Eisach (Tyrol) water-raising wheel: the current turns it by its paddles; pots fixed slantwise on its rim fill as they dip and empty into a trough above the stream. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const area = pts => { let A = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) A += (pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]); return Math.abs(A) / 2; };
  const clipBelow = (pts, y0) => { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ia = a[1] <= y0, ib = b[1] <= y0; if (ia) out.push(a); if (ia !== ib) { const u = (y0 - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * u, y0]); } } return out; };
  /* Brown's figure (a view in perspective): an undershot wheel in a rocky stream, a row of pots lashed slantwise to its rim, and
     a trough on posts beside the wheel near its top, into which the pots empty; his arrow shows the wheel rising on the right, so it
     turns anticlockwise with the current running to the right under it. Drawn here in side view. Each pot's mouth looks forward
     and outward: it scoops up water as it passes through the stream, holds it while rising, and pours as its mouth turns down on
     the far side of the top; what it holds at any moment is what lies below its lower lip, worked out from its outline. */
  S[442] = m => {
    const { Rw, gam, np } = m.params, n = Math.round(np), imm = Rw * 0.26, yWl = -Rw + imm, gm = gam * PI / 180, Lp = 7, Wp = 3.6, off = 1.2;
    const th = (t, k) => 0.2 + t + k * TAU / n;
    // the pot in the wheel's frame at angle 0 (radial = +x): base at the rim, mouth outward and forward (turned gm anticlockwise)
    const half = Wp / 2, shape = [[Lp, -half * 0.5], [Lp - 0.6, -half * 0.55], [Lp * 0.65, -half], [Lp * 0.15, -half * 0.85], [0, -half * 0.4], [0, half * 0.4], [Lp * 0.15, half * 0.85], [Lp * 0.65, half], [Lp - 0.6, half * 0.55], [Lp, half * 0.5]];   // a jar, its mouth at +x
    const inner = shape.map(([x, y]) => [Math.min(Lp - 0.05, Math.max(0.4, x * 0.96 + 0.25)), y * 0.8]), capFull = area(inner);
    const potAt = (t, k, pts) => { const a = th(t, k), base = [(Rw + off) * Math.cos(a), (Rw + off) * Math.sin(a)], dir = a + gm; return pts.map(p => { const q = rot(p, dir); return [base[0] + q[0], base[1] + q[1]]; }); };
    const mouth = (t, k) => { const ip = potAt(t, k, inner); return [ip[0], ip[ip.length - 1]]; };
    const keep = ip => { const y0 = Math.min(ip[0][1], ip[ip.length - 1][1]), c = clipBelow(ip, y0); return c.length > 2 ? area(c) : 0; };
    const N = 1440, tab = (() => { const tb = new Float64Array(N + 1); let w = 0; for (let rep = 0; rep < 2; rep++) for (let i = 0; i <= N; i++) { const t = i / N * TAU, ip = potAt(t, 0, inner), mo = [ip[0], ip[ip.length - 1]];
      if (Math.max(mo[0][1], mo[1][1]) < yWl) w = Math.min(capFull, w + capFull / (N / 30)); else w = Math.min(w, keep(ip)); if (rep === 1) tb[i] = w; } return tb; })();
    const water = (t, k) => { const f = K.mod(t + k * TAU / n, TAU) / TAU * N, i = Math.min(N - 1, Math.floor(f)), u = f - i; return tab[i] * (1 - u) + tab[i + 1] * u; };
    // where water leaves a pot: spilt back into the stream as it comes out, or poured at the top
    const pours = [], spills = []; for (let i = 1; i <= N; i++) if (tab[i] < tab[i - 1] - 1e-6) { const t = i / N * TAU, mo = mouth(t, 0), lip = mo[0][1] < mo[1][1] ? mo[0] : mo[1], a = K.mod(th(t, 0), TAU); (a > PI / 4 && a < 1.5 * PI ? pours : spills).push(lip); }
    const px = pours.map(p => p[0]), py = pours.map(p => p[1]), trX = [Math.min(...px) - 2, Math.max(...px) + 2], trY = Math.min(...py) - 4;
    m.baseSpeed = 0.4;
    const wheel = m.kin(0, 0, 0, 2); wheel.label = 'wheel';
    m.draw(wheel, R => { const g = R.g; R.circle(0, 0, Rw, null, 2.2); R.circle(0, 0, Rw - 1.6, null, 0.8);
      for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * TAU / 8); R.rect(2, -0.7, Rw - 2.6, 1.4, 'wood', 0.9); g.restore(); }
      for (let k = 0; k < 16; k++) { g.save(); g.rotate(k * TAU / 16 + 0.1); R.rect(Rw - 5, -0.6, 6.4, 1.2, 'wood', 0.9); g.restore(); }   // the paddles
      R.circle(0, 0, 3, 'wood', 1.1); R.circle(0, 0, 1.2, 'iron', 0.8); });
    m.script(wheel, t => ({ x: 0, y: 0, a: th(t, 0) }));
    m.addPin(wheel, m.ground, 0, 0);
    m.drawUnder(R => { const t = m.phase(), g = R.g;
      // the trough beside the wheel, on its posts
      R.rect(trX[0], trY, trX[1] - trX[0], 3, 'wood', 1.1); R.rect(trX[0] + 0.6, trY + 0.6, trX[1] - trX[0] - 1.2, 1.6, 'water', 0.6);
      R.rect(trX[0] - 12, trY + 0.4, 12, 2.2, 'wood', 0.9); for (const x of [trX[0] - 10, trX[1] - 1]) R.rect(x, -Rw - 6, 1.4, trY + Rw + 6, 'wood', 0.8);
      R.text('the trough stands beside the wheel', 0, -Rw - 10, { size: 8.5 }); });
    m.drawOver(R => { const t = m.phase(), g = R.g;
      fillA(R, [[-Rw - 10, -Rw - 6], [Rw + 10, -Rw - 6], [Rw + 10, yWl], [-Rw - 10, yWl]], 'water', 0.4); R.ground(-Rw - 10, -Rw - 6, Rw + 10, -Rw - 6);
      g.save(); g.strokeStyle = R.col('paper'); g.lineWidth = R.lw(0.8); for (let i = 0; i < 9; i++) { const x = -Rw - 10 + K.mod(i * 9 + t * 6, 2 * Rw + 20), y = yWl - 1.5 - (i % 3) * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y); g.stroke(); } g.restore();
      for (let k = 0; k < n; k++) { const o = potAt(t, k, shape); R.poly(o, 'brass', 1); const a = th(t, k); R.line((Rw - 0.4) * Math.cos(a), (Rw - 0.4) * Math.sin(a), o[4][0], o[4][1], 1.2);
        const w = water(t, k); if (w > 0.05) { const ip = potAt(t, k, inner); let lo = Math.min(...ip.map(p => p[1])), hi = Math.max(...ip.map(p => p[1])); for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2, c = clipBelow(ip, mid); if ((c.length > 2 ? area(c) : 0) < w) lo = mid; else hi = mid; }
          const c = clipBelow(ip, hi); if (c.length > 2) fillA(R, c, 'water', 0.95);
          if (water(t + 0.02, k) < w - 1e-3) { const mo = mouth(t, k), lip = mo[0][1] < mo[1][1] ? mo[0] : mo[1]; g.save(); g.strokeStyle = R.col('water'); g.lineWidth = R.lw(2); g.beginPath(); g.moveTo(lip[0], lip[1]); g.lineTo(lip[0] - 0.6, trY + 2.4); g.stroke(); g.restore(); } } }
      R.arrowArc(0, 0, Rw + 9, -0.1 * PI, 0.2 * PI); });
    // ---- what must hold
    m.rel('the wheel turns anticlockwise: its foot goes with the current', mm => mm.phase(), wheel, 1, 1e-6);
    let dry = 0, left = 1e9; for (let i = 1; i <= N; i++) { const t = i / N * TAU, mo = mouth(t, 0); if (tab[i] > tab[i - 1] + 1e-6 && Math.max(mo[0][1], mo[1][1]) >= yWl) dry = 1; const a = K.mod(th(t, 0), TAU); if (a > PI * 1.05 && a < PI * 1.4) left = Math.min(left, tab[i]); }
    m.touch('a pot fills only where its mouth is under the stream', () => dry, 0.5);
    m.touch('the pots carry their water up and pour it over the trough', () => pours.length && pours.every(p => p[0] >= trX[0] && p[0] <= trX[1] && p[1] > trY + 2) ? 0 : 1, 0.5);
    m.touch('each pot is (nearly) empty before it comes down to the stream again', () => Math.max(0, left - capFull * 0.1), 1e-9);
    const carried = (() => { let c = 0; for (let i = 0; i <= N; i++) { const a = K.mod(th(i / N * TAU, 0), TAU); if (a > PI / 4 - 0.01 && a < PI / 4 + 0.01) c = tab[i]; } return c; })();
    m.touch('a pot only spills back into the stream as it comes out of it, never on the way up', () => spills.every(p => p[1] < yWl + 3 * imm) ? 0 : 1, 0.5);
    m.touch('each pot carries up at least a third of its fill', () => Math.max(0, capFull / 3 - carried), 1e-9);
    m.measure('Lift (stream to trough)', () => (trY - yWl).toFixed(0) + ' mm; each pot brings up ' + Math.round(100 * carried / capFull) + '% of what it holds under water');
    m.setView(-Rw - 12, -Rw - 13, Rw + 12, Rw + 12);
    m.analysis = {
      input: { label: 'Wheel', unit: '°', fn: mm => K.mod(mm.phase(), TAU) * 180 / PI },
      outputs: [{ label: 'Water in one pot (÷ full)', unit: '', fn: mm => water(mm.phase(), 0) / capFull }],
      keys: ['dwell'],
      notes: ['The slant of the pots sets where they fill and where they empty: more slant (mouths further forward) makes them empty sooner, lower over the top; less makes them hold their water further round, and empty lower on the far side.']
    };
  };
  S[442].params = [
    { key: 'Rw', label: 'Wheel radius', min: 22, max: 34, step: 1, value: 28, unit: 'mm' },
    { key: 'gam', label: 'Pots’ slant forward from the radius', min: 57, max: 80, step: 1, value: 65, unit: '°' },
    { key: 'np', label: 'Pots', min: 6, max: 14, step: 1, value: 10, unit: '' }
  ];
  S[442].note = 'Drawn as a side view instead of Brown’s perspective. The trough stands beside the wheel, placed under where the slanted pots are found to pour; each pot spills part of its water as it comes out of the stream, since a jar can only hold what lies below its lip.';
})();
