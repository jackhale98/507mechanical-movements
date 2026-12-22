/* No. 135: Paris Mint valve gear: a rounded triangular tappet on a turning disk works a yoke and valve-rod up and down. Parametric (Tune panel): side of the triangle, rounding of its corners, place of the shaft. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S;
  const { PI, TAU, deg } = K;

  /* Brown's figure: a yoke (an open rectangle) with the valve-rod above and below it, and inside it a rounded triangle - a Reuleaux
     triangle with its corners rounded - fixed on the square end of the shaft, which also carries the disk behind. The tappet has the
     same width in every direction, equal to the yoke's opening, so it always touches both the top and the bottom bars of the yoke.
     The shaft is off the triangle's centre (Brown puts it about two-fifths of the way down from the upper corner), so the yoke makes one
     double stroke per turn: it stops only for an instant at each end and is pushed quickly across between.
     Exact: the yoke's place is the tappet's support function (its highest point above the shaft) for the current angle.
     Parameters: triangle width w0, corner radius rc, shaft position d below the upper corner. */
  const triTappet = (o = {}) => m => {
    const P0 = m.params, w0 = P0.w0 ?? o.w0 ?? 36, rc = P0.rc ?? o.rc ?? 3, W = w0 + 2 * rc, R0 = w0 / Math.sqrt(3), d = o.d ?? (P0.df ?? 0.39) * W;
    const s = [0, R0 + rc - d]; // the shaft, in the triangle's frame (centroid at the origin, a corner straight up)
    const Vs = [0, 1, 2].map(i => { const a = PI / 2 + i * TAU / 3; return [R0 * Math.cos(a) - s[0], R0 * Math.sin(a) - s[1]]; }); // corners relative to the shaft
    const Vd = [0, 1, 2].map(i => PI / 2 + i * TAU / 3); // their directions from the centroid
    const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    // boundary point with outward normal at angle q (triangle frame): on the arc opposite a corner, or on the rounded corner
    const bpt = q => { for (let i = 0; i < 3; i++) if (near(q, Vd[i] + PI) <= PI / 6) return [Vs[i][0] + (w0 + rc) * Math.cos(q), Vs[i][1] + (w0 + rc) * Math.sin(q)];
      let j = 0; for (let i = 0; i < 3; i++) if (near(q, Vd[i]) < near(q, Vd[j])) j = i; return [Vs[j][0] + rc * Math.cos(q), Vs[j][1] + rc * Math.sin(q)]; };
    const shape = []; for (let i = 0; i < 360; i++) shape.push(bpt(i / 360 * TAU));
    // the highest point of the tappet above the shaft when it has turned through th: support in the direction (0, 1) rotated back by th
    const hUp = th => { const q = PI / 2 - th, p = bpt(q); return p[0] * Math.cos(q) + p[1] * Math.sin(q); };
    const Yk = th => hUp(th) - W / 2; // the yoke's centre (its opening is W high)
    m.baseSpeed = 0.8;
    const disk = m.kin(0, 0, 0, 1); disk.label = 'disk';
    const rmax = shape.reduce((v, q) => Math.max(v, Math.hypot(q[0], q[1])), 0), Rdk = Math.max(36, rmax + 3); // the tappet's reach from the shaft
    m.draw(disk, R => { R.circle(0, 0, Rdk, 'iron', 1.2); R.circle(0, 0, Rdk - 1.4, null, 0.5); R.circle(0, Rdk - 6, 2.2, 'paper', 1); });
    m.script(disk, t => ({ x: 0, y: 0, a: t }));
    const yoke = m.kin(0, 0, 0, 2); yoke.label = 'yoke and valve-rod';
    const hw = Math.max(31, rmax + 1), T = 5, gap = W / 2;
    m.draw(yoke, R => { const g = R.g; g.beginPath(); g.rect(-hw - T, -gap - T, 2 * (hw + T), 2 * (gap + T)); g.rect(-hw, -gap, 2 * hw, 2 * gap); R.fillStroke('steel', 1.3);
      for (const sg of [-1, 1]) { R.rect(-3, sg > 0 ? gap + T : -gap - T - 44, 6, 44, 'steel', 1.1); R.poly([[-5, 0], [-2.5, 4], [2.5, 4], [5, 0], [2.5, -4], [-2.5, -4]].map(([x, y]) => [x, sg * (gap + T + 5) + y]), 'steel', 1); } });
    m.script(yoke, t => ({ x: 0, y: Yk(t), a: 0 }));
    const tap = m.kin(0, 0, 0, 3); tap.label = 'tappet';
    m.draw(tap, R => { R.poly(shape, 'brass', 1.2); R.rect(-3, -3, 6, 6, 'paper', 1.1); R.hatchRect(-3, -3, 6, 6, 1); R.rect(-3, -3, 6, 6, null, 1.1); });
    m.script(tap, t => ({ x: 0, y: 0, a: t }));
    m.addPin(disk, m.ground, 0, 0);
    m.drawUnder(R => { const yr = gap + T + 36; for (const sg of [-1, 1]) for (const sx of [-1, 1]) R.guide(sx * 3.6, sg * yr - 4, sx * 3.6, sg * yr + 4, sx); });
    const maxY = th => { let v = -1e9; for (const [x, y] of shape) v = Math.max(v, x * Math.sin(th) + y * Math.cos(th)); return v; };
    const minY = th => { let v = 1e9; for (const [x, y] of shape) v = Math.min(v, x * Math.sin(th) + y * Math.cos(th)); return v; };
    m.touch('the tappet touches the top bar of the yoke', mm => { const th = tap.body.getAngle(), y = yoke.body.getPosition().y; return maxY(th) - (y + gap); }, 0.03);
    m.touch('and the bottom bar at the same time (constant width)', mm => { const th = tap.body.getAngle(), y = yoke.body.getPosition().y; return minY(th) - (y - gap); }, 0.03);
    let lo = 1e9, hi = -1e9; for (let i = 0; i < 720; i++) { const v = Yk(i / 720 * TAU); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    // the turning points of the valve over one turn: at each end it goes out, falls back a little and goes out again before it crosses
    const ext = []; for (let i = 0; i < 720; i++) { const a = Yk((i - 1) / 720 * TAU), b = Yk(i / 720 * TAU), c = Yk((i + 1) / 720 * TAU); if ((b - a) * (c - b) < 0 || (b !== a && b === c)) ext.push(b); }
    let back = hi - lo; for (let i = 0; i < ext.length; i++) back = Math.min(back, Math.abs(ext[i] - ext[(i + 1) % ext.length]));
    const three = back > 0.9 * (hi - lo), one = ext.length < 4 || back < 0.1;
    m.measure('Valve travel', () => (hi - lo).toFixed(1) + ' mm, ' + (three ? 'three strokes' : 'one stroke') + ' each way per turn');
    if (!three && !one) m.measure('Falls back at each end', () => back.toFixed(1) + ' mm');
    const xm = Math.max(50, hw + T + 14, Rdk + 6);
    m.setView(-xm, -gap - T - 42, xm, gap + T + 42);
    m.analysis = {
      input: { label: 'Disk', unit: '°', fn: mm => mm.phase() * 180 / PI },
      outputs: [{ label: 'Valve-rod', unit: 'mm', fn: () => yoke.body.getPosition().y }],
      keys: ['travel', 'dwell', 'ratio', 'accel'],
      notes: [three ? 'With the shaft this near the middle of the tappet, all three corners drive the valve almost equally: it makes three strokes each way per turn.'
        : one ? 'The valve makes one stroke each way per turn.'
          : 'At each end of its stroke the valve is not quite still: it falls back ' + back.toFixed(1) + ' mm and comes out again as the next corner passes, then crosses quickly to the other end. The nearer the shaft lies to one corner, the less it falls back.']
    };
  };
  S[135] = triTappet();
  S[135].params = [
    { key: 'w0', label: 'Side of the triangle (corner to corner)', min: 20, max: 48, step: 0.5, value: 36, unit: 'mm' },
    { key: 'rc', label: 'Rounding of the corners', min: 1, max: 8, step: 0.25, value: 3, unit: 'mm' },
    { key: 'df', label: 'Shaft below the top corner, share of the width', min: 0.2, max: 0.6, step: 0.01, value: 0.39, unit: '' }
  ];
})();
