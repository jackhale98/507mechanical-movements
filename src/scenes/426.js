/* No. 426: rotary engine with two fixed abutments in the cylinder and two pistons sliding radially in the hub, drawn in to pass the abutments. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  const fillA = (R, pts, col, al) => { const g = R.g; g.save(); g.globalAlpha = al; R.path(pts); g.fillStyle = R.col(col); g.fill(); g.restore(); };
  /* Brown's figure: the cylinder with two abutments D, D (left and right) coming in to the hub C on the main shaft B; two pistons
     A, A sliding in a groove through the hub, pressed out to the cylinder; steam and exhaust passages either side of each abutment
     (his arrows show the hub turning anticlockwise). Each piston is kept on the cylinder's wall: it runs out along the ramp after
     an abutment and is pushed back in along the ramp before the next. The steam enters just after each abutment and drives the
     piston ahead of it; the space ahead of the piston exhausts just before the next abutment. Both pistons are driven at once;
     both pass their abutments at the same moment, and there the engine is dead (a fly-wheel carries it over). */
  S[426] = m => {
    const { Rb, rh, ramp } = m.params, pa = 0.16, pr = ramp * PI / 180, tp = 2.2, rs = 2.2, Lp = rh - rs - 1.2;
    const prof = ph => { const u = Math.abs(K.wrap(ph)), d = Math.min(u, PI - u); if (d <= pa) return rh; if (d >= pa + pr) return Rb; return rh + (Rb - rh) * (0.5 - 0.5 * Math.cos(PI * (d - pa) / pr)); };
    const ang = (t, k) => t + 0.5 + k * PI;
    const region = (a0, a1) => { const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) * 20)), out = [], inn = []; for (let i = 0; i <= n; i++) { const p = a0 + (a1 - a0) * i / n, r = prof(p); out.push([r * Math.cos(p), r * Math.sin(p)]); inn.push([rh * Math.cos(p), rh * Math.sin(p)]); } return out.concat(inn.reverse()); };
    const area = pts => { let A = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) A += (pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]); return Math.abs(A) / 2; };
    // the piston in the upper half lies between the right abutment (0) and the left (PI): steam behind it, exhaust ahead
    const split = t => { const a = K.mod(ang(t, 0), PI); return a; };
    m.baseSpeed = 0.7;
    const hub = m.kin(0, 0, 0, 2); hub.label = 'hub C';
    m.draw(hub, R => { R.circle(0, 0, rh - 0.15, 'iron', 1.2); R.rect(-rh + 0.2, -tp / 2 - 0.3, 2 * rh - 0.4, tp + 0.6, 'paper', 0.8); R.circle(0, 0, rs + 1.2, 'iron', 1); R.circle(0, 0, rs, 'steel', 1); R.rect(-0.6, rs - 1.4, 1.2, 1.2, 'ink', 0.3); });
    m.script(hub, t => ({ x: 0, y: 0, a: ang(t, 0) }));
    m.addPin(hub, m.ground, 0, 0);
    const pis = [0, 1].map(k => { const p = m.kin(0, 0, 0, 3); p.label = 'piston A';
      m.draw(p, R => { R.rect(-Lp, -tp / 2, Lp, tp, 'brass', 1.1); R.hatchRect(-Lp, -tp / 2, Lp, tp, 1); R.rect(-Lp, -tp / 2, Lp, tp, null, 1.1); });
      m.script(p, t => { const a = ang(t, k), r = prof(a); return { x: r * Math.cos(a), y: r * Math.sin(a), a }; }); return p; });
    const Ro = Rb + 4;
    m.drawUnder(R => { const t = m.phase();
      // the casing, with the bore and the abutments as one outline
      R.poly([[-Ro - 3, -Ro - 2], [Ro + 3, -Ro - 2], [Ro + 3, -Ro + 2], [-Ro - 3, -Ro + 2]], 'iron', 1); R.ground(-Ro - 8, -Ro - 2, Ro + 8, -Ro - 2);
      R.circle(0, 0, Ro, 'iron', 1.2); R.hatchPoly(K.arcPts(0, 0, Ro, 0, TAU, 64), 1.6);
      for (const s of [-1, 1]) R.rect(s > 0 ? Ro - 3 : -Ro - 10, -7.5, 13, 15, 'iron', 1.1);
      const bore = []; for (let i = 0; i < 240; i++) { const p = i / 240 * TAU, r = prof(p); bore.push([r * Math.cos(p), r * Math.sin(p)]); } R.poly(bore, 'paper', 1.2);
      // the four passages: right side steam above, exhaust below; left side exhaust above, steam below
      const pass = (s, up) => { const dl = pa + 0.06, a = s > 0 ? (up ? dl : -dl) : (up ? PI - dl : PI + dl), r = prof(a) + 0.6, p = [r * Math.cos(a), r * Math.sin(a)], h = up ? 2 : -2;
        return [p, [s * (Ro + 10), p[1]], [s * (Ro + 10), p[1] + h], [p[0] - s * 1.5, p[1] + h]]; };
      const steamAt = (s, up) => (s > 0) === up;
      for (const s of [-1, 1]) for (const up of [true, false]) { const q = pass(s, up); R.poly(q, 'paper', 0.8); fillA(R, q, steamAt(s, up) ? 'accent' : 'faint', 0.45); }
      // the spaces: in each half, steam from the abutment behind the piston to it, exhaust from it to the next abutment
      const a = split(t);
      if (a > pa) fillA(R, region(0.02, a - 0.04), 'accent', 0.45); if (a < PI - pa) fillA(R, region(a + 0.04, PI - 0.02), 'faint', 0.4);
      if (a > pa) fillA(R, region(PI + 0.02, PI + a - 0.04), 'accent', 0.45); if (a < PI - pa) fillA(R, region(PI + a + 0.04, TAU - 0.02), 'faint', 0.4);
    });
    m.drawOver(R => { const t = m.phase(), a = split(t);
      R.text('D', Rb * 0.98, 3.5, { size: 11 }); R.text('D', -Rb * 0.98, 3.5, { size: 11 }); R.text('B', 0, -rs - 3.2, { size: 10 });
      for (const k of [0, 1]) { const q = ang(t, k), r = prof(q) + 3; R.text('A', r * Math.cos(q), r * Math.sin(q), { size: 10 }); }
      R.arrowArc(0, 0, rh * 0.62, 0.15 * PI, 0.45 * PI);
      R.text('steam', Ro + 11, 4, { size: 8, align: 'left' }); R.text('exhaust', Ro + 11, -4, { size: 8, align: 'left' }); R.text('exhaust', -Ro - 11, 4, { size: 8, align: 'right' }); R.text('steam', -Ro - 11, -4, { size: 8, align: 'right' });
      if (a < pa + 0.02 || a > PI - pa - 0.02) R.text('both pistons at the abutments: dead point', 0, Ro + 4, { size: 9 }); });
    // ---- what must hold
    m.touch('each piston’s end bears on the cylinder (or the abutment) all round', mm => Math.max(...pis.map((p, k) => { const q = p.body.getPosition(), a = ang(mm.phase(), k); return Math.abs(Math.hypot(q.x, q.y) - prof(a)); })), 1e-9);
    m.touch('each piston stays radial, in its groove', mm => Math.max(...pis.map((p, k) => Math.abs(K.wrap(p.body.getAngle() - ang(mm.phase(), k))))), 1e-9);
    m.touch('each piston keeps enough of its length in the hub (never thrown out of its groove)', mm => Math.max(...pis.map((p, k) => Math.max(0, prof(ang(mm.phase(), k)) - rh + 2 - Lp))), 1e-9);
    m.touch('the two pistons, sliding in one groove, never meet at the shaft', mm => Math.max(0, (rs + 0.4) - Math.min(...pis.map(p => Math.hypot(p.body.getPosition().x, p.body.getPosition().y) - Lp))), 1e-9);
    m.rel('the hub turns steadily anticlockwise, each piston with it', mm => mm.phase(), hub, 1, 1e-6);
    // the steam taken in since the start: what the spaces hold now, and the full spaces let out at each passing of the abutments
    const sFull = 2 * area(region(0.02, PI - pa - 0.04)), taken = t => { const u = t + 0.5, a = split(t); return Math.floor(u / PI) * sFull + (a > pa ? 2 * area(region(0.02, Math.min(a, PI - pa) - 0.04)) : 0); };
    const sA = t => { const a = split(t); return a > pa ? 2 * area(region(0.02, a - 0.04)) : 0; };
    m.touch('the steam spaces grow as the hub turns (the steam drives it)', mm => { const t = mm.phase(), a = split(t); if (a < pa + pr + 0.05 || a > PI - pa - 0.08) return 0; return sA(t + 0.01) < sA(t) ? 1 : 0; }, 0.5);
    m.measure('Each piston out of the hub, at most', () => (Rb - rh).toFixed(1) + ' mm');
    m.setView(-Ro - 24, -Ro - 5, Ro + 24, Ro + 7);
    m.analysis = {
      force: false, // no force block: the steam presses straight on pistons that turn with the shaft (no linkage between them to analyse), and the outputs here are the parts it does not drive; its turning effort is in the notes
      input: { label: 'Hub', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Piston A, out of the hub', unit: 'mm', fn: mm => prof(ang(mm.phase(), 0)) - rh }, { label: 'Steam taken in (both spaces)', unit: 'mm²', fn: mm => taken(mm.phase()) }],
      keys: ['travel', 'ratio', 'dwell', 'accel'],
      notes: ['Each piston is thrust out and drawn in once each half-turn: its radial speed and acceleration grow as the ramps are made shorter, which is why the ramps are long and gentle.', 'Turning effort ∝ p × (piston out of the hub) × (mean radius of its face): it falls to nothing as the pistons pass the abutments together. The slope of the steam taken in is the same thing: the turning moment for each unit of steam pressure and of the cylinder’s length.']
    };
  };
  S[426].params = [
    { key: 'Rb', label: 'Cylinder radius', min: 18, max: 22.5, step: 0.5, value: 22, unit: 'mm' },
    { key: 'rh', label: 'Hub radius (to the abutments)', min: 14, max: 18, step: 0.5, value: 14, unit: 'mm' },
    { key: 'ramp', label: 'Ramp either side of an abutment', min: 20, max: 60, step: 1, value: 40, unit: '°' }
  ];
  S[426].feasible = p => p.Rb - p.rh + 2 > p.rh - 3.4 ? 'The pistons would run out of their groove: the hub is too small for so deep a cylinder.' : p.Rb - p.rh < 3 ? 'The cylinder is hardly deeper than the hub.' : null;
})();
