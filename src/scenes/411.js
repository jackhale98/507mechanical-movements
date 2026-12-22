/* No. 411: self-recording level: a two-wheeled carriage whose pendulum, hanging from the apex of its triangular frame, marks the ground's slope on a drum turned from a wheel. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: the carriage, its frame an isosceles triangle on the line of the two axles (the base), the pendulum hanging
     from the apex, crossing the drum, which lies along the base and is turned by gearing from a wheel. Each wheel's circumference
     equals the base, so one turn of a wheel is one base-length of ground. On level ground the pendulum hangs over the middle of
     the base; on a slope the frame tilts and the pendulum, hanging plumb, stands off the middle by L sin(slope): the pencil moves
     along the drum by that much while the drum turns with the distance run. The record (drawn unrolled above) is therefore the
     slope (rise per base-length, L sin a) against distance: in each ruled section (one base-length) the pencil's offset gives the
     rise of that section, and the profile is had by adding the sections up, as shown under the record. Brown says the pencil traces
     the profile itself; strictly it traces the slope. The carriage is run along a hilly road and back. */
  S[411] = m => {
    const { rw, kd } = m.params, Bb = TAU * rw, Ht = Bb * 0.62, Lp = m.params.Lp * Ht, rd = 3;          // base = wheel circumference; apex height; drum radius
    const gr = x => 3.2 * Math.sin(x / 13) + 1.6 * Math.sin(x / 7 + 1) - 22, gd = x => 3.2 / 13 * Math.cos(x / 13) + 1.6 / 7 * Math.cos(x / 7 + 1);
    const cen = x => { const d = gd(x), n = Math.hypot(1, d); return [x - rw * d / n, gr(x) + rw / n]; };   // wheel centre over the contact at x
    const N = 600, x0 = -70, x1 = 70, Sx = new Float64Array(N + 1); { let s = 0, p = cen(x0); for (let i = 1; i <= N; i++) { const q = cen(x0 + (x1 - x0) * i / N); s += Math.hypot(q[0] - p[0], q[1] - p[1]); Sx[i] = s; p = q; } }
    const sAt = x => { const f = (x - x0) / (x1 - x0) * N, i = Math.max(0, Math.min(N - 1, Math.floor(f))), u = f - i; return Sx[i] * (1 - u) + Sx[i + 1] * u; };
    const xr = t => -44 + 22 * (1 - Math.cos(t));                                    // rear wheel's contact: along and back
    const pose = t => { const x = xr(t), Cr = cen(x); let lo = x + Bb * 0.5, hi = x + Bb * 1.5; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2, q = cen(mid); if (Math.hypot(q[0] - Cr[0], q[1] - Cr[1]) < Bb) lo = mid; else hi = mid; }
      const xf = (lo + hi) / 2, Cf = cen(xf), al = Math.atan2(Cf[1] - Cr[1], Cf[0] - Cr[0]); return { x, xf, Cr, Cf, al, wr: -(sAt(x) - sAt(-44)) / rw, wf: -(sAt(xf) - sAt(-44)) / rw }; };
    const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
    const off = t => Lp * Math.sin(pose(t).al);                                       // the pencil's place along the drum (+ toward the front wheel when the front is lower)
    m.baseSpeed = 0.35;
    const car = m.kin(0, 0, 0, 2); car.label = 'carriage';
    m.draw(car, R => { R.poly([[0, 0], [Bb / 2, Ht], [Bb, 0], [Bb - 2, 0], [Bb / 2, Ht - 2.6], [2, 0]], 'wood', 1.1); R.rect(0, -0.9, Bb, 1.8, 'wood', 1);
      R.circle(Bb / 2, Ht, 1.2, 'paper', 0.9); R.rect(2.5, Ht * 0.32 - 0.6, Bb - 5, 1.2, 'steel', 0.8); });
    m.script(car, t => { const q = pose(t); return { x: q.Cr[0], y: q.Cr[1], a: q.al }; });
    for (const f of [0, 1]) { const w = m.kin(0, 0, 0, 3); w.label = f ? 'front wheel' : 'rear wheel';
      m.draw(w, R => { R.pulley(rw, 'iron', 6); if (!f) R.circle(0, 0, rw * 0.45, 'brass', 0.8); });
      m.script(w, t => { const q = pose(t); return { x: (f ? q.Cf : q.Cr)[0], y: (f ? q.Cf : q.Cr)[1], a: f ? q.wf : q.wr }; }); }
    const yRec = 30, xRec = -50, wRec = 100, sc = 1.0;                              // the record, unrolled: distance along, offset up
    m.drawUnder(R => { const pts = []; for (let i = 0; i <= 140; i++) { const x = -56 + 112 * i / 140; pts.push([x, gr(x)]); } R.polyline(pts, 'ink', 1.3);
      const fill = pts.concat([[56, -34], [-56, -34]]); R.g.save(); R.path(fill); R.g.clip(); R.hatchRect(-56, -34, 112, 20, 1.6); R.g.restore();
      R.rect(xRec, yRec - 8, wRec, 16, 'paper', 0.8); for (let k = 0; k * Bb * kd * rd / rw <= wRec; k++) R.line(xRec + k * Bb * kd * rd / rw, yRec - 8, xRec + k * Bb * kd * rd / rw, yRec + 8, 0.4, 'faint'); R.line(xRec, yRec, xRec + wRec, yRec, 0.5, 'faint');
      R.text('the record, unrolled (one section per turn of the wheel)', xRec + 1, yRec + 11, { size: 8.5, align: 'left' }); });
    m.drawOver(R => { const t = m.phase(), q = pose(t), Ap = rot([Bb / 2, Ht], q.al), A = [q.Cr[0] + Ap[0], q.Cr[1] + Ap[1]], P = [A[0], A[1] - Lp];
      // the drum along the base, turned from the rear wheel through gearing; the pendulum, plumb, its pencil on the drum
      const dc = rot([Bb / 2, Ht * 0.32], q.al); R.g.save(); R.g.translate(q.Cr[0] + dc[0], q.Cr[1] + dc[1]); R.g.rotate(q.al); K.drumSide(R, 0, 0, Bb - 10, 2 * rd, kd * q.wr, { r: rd, fill: 'paper', pitch: 1.2, shaft: false }); R.g.restore();
      R.line(A[0], A[1], P[0], P[1] - 2.5, 1.4); R.rect(P[0] - 1.6, P[1] - 5, 3.2, 3, 'iron', 1); R.circle(A[0], A[1], 0.8, 'ink', 0.5); R.circle(P[0], P[1], 0.6, 'accent', 0.6);
      R.g.save(); R.g.setLineDash([R.lw(2), R.lw(2)]); const mid = rot([Bb / 2, 0], q.al); R.line(A[0], A[1], q.Cr[0] + mid[0], q.Cr[1] + mid[1], 0.5, 'faint'); R.g.restore();
      // the record so far: offset against the drum's turn (distance); below it the profile built up section by section
      const pts = [], prof = []; const nS = 80; for (let i = 0; i <= nS; i++) { const u = t * i / nS, qq = pose(u); pts.push([xRec - kd * qq.wr * rd, yRec + sc * Lp * Math.sin(qq.al)]); }
      R.polyline(pts, 'accent', 1.2); R.text('A', A[0] + 2, A[1] + 2, { size: 9 }); });
    // ---- what must hold
    const near = c => { let d = 1e9; for (let i = 0; i <= 280; i++) { const x = -70 + 140 * i / 280, x2 = x + 0.5; const a = [x, gr(x)], b = [x2, gr(x2)], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(c[0] - a[0] - u * dx, c[1] - a[1] - u * dy)); } return d; };
    m.touch('both wheels stand on the ground (centres a wheel’s radius from it)', mm => { const q = pose(mm.phase()); return Math.max(Math.abs(near(q.Cr) - rw), Math.abs(near(q.Cf) - rw)); }, 0.02);
    m.touch('the axles stay a base-length apart (= a wheel’s circumference)', mm => { const q = pose(mm.phase()); return Math.hypot(q.Cf[0] - q.Cr[0], q.Cf[1] - q.Cr[1]) - TAU * rw; }, 1e-6);
    m.touch('the pendulum hangs plumb: the pencil is L sin(slope) off the middle of the base', mm => { const q = pose(mm.phase()), A = rot([Bb / 2, Ht], q.al), P = [A[0], A[1] - Lp], Pl = rot([P[0], P[1]], -q.al); return (Pl[0] - Bb / 2) + Lp * Math.sin(q.al); }, 1e-9);
    m.rel('the drum turns with the rear wheel through its gearing (' + kd + ' : 1), running forward', mm => pose(mm.phase()).wr, mm => kd * pose(mm.phase()).wr, kd, 1e-6, mm => Math.sin(mm.phase()) > 0.02);
    m.measure('Slope under the carriage', () => { const a = pose(m.phase()).al * 180 / PI; return Math.abs(a).toFixed(1) + '°, ' + (a < 0 ? 'falling' : 'rising'); });
    m.setView(-54, -34, 54, yRec + 14);
    m.analysis = {
      force: false, // no force block: a surveying instrument: the pencil and the base carry no load
      input: { label: 'Distance run (rear wheel)', unit: 'mm', fn: mm => xr(mm.phase()) + 44 }, cycle: TAU,
      outputs: [{ label: 'Pencil off the middle (the record)', unit: 'mm', fn: mm => -off(mm.phase()) }, { label: 'Slope of the base', unit: '°', fn: mm => pose(mm.phase()).al * 180 / PI }],
      keys: ['travel'],
      notes: ['Offset = L sin(slope) = L × (rise over one base-length) / base. With the base equal to a wheel’s circumference, each turn of the wheel is one section of the ruled paper and the offset in it gives that section’s rise; the sections are added up to plot the profile.']
    };
  };
  S[411].params = [
    { key: 'rw', label: 'Wheel radius (base = 2π × this)', min: 5, max: 8, step: 0.25, value: 7, unit: 'mm' },
    { key: 'Lp', label: 'Pendulum, apex to pencil (as a share of the apex’s height)', min: 0.6, max: 0.85, step: 0.01, value: 0.78, unit: '' },
    { key: 'kd', label: 'Drum’s turns per turn of the wheel', min: 1, max: 3, step: 0.25, value: 2, unit: '' }
  ];
  S[411].note = 'Brown says the pencil traces the profile of the ground; what it traces is the slope (rise per base-length) against distance, from which the profile is plotted section by section.';
})();
