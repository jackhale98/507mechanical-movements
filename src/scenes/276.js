/* No. 276: cam and rod: a three-lobed cam between two rollers on the rod gives it three to-and-fro strokes per turn, the rollers held to the cam both ways. */
(function () {
  'use strict';
  const K = window.SceneKit, S = K.S, PI = Math.PI, TAU = 2 * PI;
  /* Brown's figure: a three-lobed cam on its shaft between two rollers, one each side, carried by the rod, which runs across
     behind the cam (the text breaks off: "...gives a reciprocating rectilinear motion to [the rod]"). With two rollers on a
     line through the shaft at a fixed distance apart the cam must have constant breadth across them: the roller centres run on
     the pitch curve rho = c + a cos 3phi, and rho(phi) + rho(phi + 180°) = 2c for every phi, so both rollers bear at once
     and the rod is driven both ways with no spring. The cam's outline is that curve set in by the roller radius. The rod has a
     long slot where it passes the shaft. */
  const memo = new Map();
  function camOutline(c, a, rr) {
    const k = [c, a, rr].join(); if (memo.has(k)) return memo.get(k);
    const N = 720, P = [], out = [];
    for (let i = 0; i < N; i++) { const f = TAU * i / N, r = c + a * Math.cos(3 * f), dr = -3 * a * Math.sin(3 * f);
      const tx = dr * Math.cos(f) - r * Math.sin(f), ty = dr * Math.sin(f) + r * Math.cos(f), l = Math.hypot(tx, ty);
      P.push([r * Math.cos(f), r * Math.sin(f)]); out.push([r * Math.cos(f) - rr * ty / l, r * Math.sin(f) + rr * tx / l]); }
    const res = { pitch: P, prof: out }; memo.set(k, res); return res;
  }
  S[276] = m => {
    const { c, a, rr } = m.params, O = camOutline(c, a, rr), rho = f => c + a * Math.cos(3 * f);
    const cam = m.body(0, 0, 0, 'dynamic', { z: 2 }); cam.label = 'cam';
    m.hitCircle(cam, c - a - rr);
    m.draw(cam, R => { R.poly(O.prof, 'iron', 1.2); R.circle(0, 0, 4.2, 'steel', 1); R.circle(0, 0, 1.8, 'paper', 1); R.line(4.2, 0, c - a - rr - 1, 0, 1.2); });
    m.pivot(cam, 0, 0, m.ground, { noMount: true });
    // the rod: its pins at the two roller axles; x of the right roller = rho(-theta)
    const xRod = th => rho(-th) - c;                                     // rod displacement from mid stroke
    const rod = m.kin(0, 0, 0, 1); rod.label = 'rod';
    const yk = 2.2, lw = c + rr + 4;
    m.draw(rod, R => {
      R.rect(-c - 60, -yk, 55, 2 * yk, 'steel', 1.1);               // the rod coming from the left
      R.poly([[-c, -yk - 1.2], [-c, yk + 1.2], [c, yk + 1.2], [c, -yk - 1.2]], 'steel', 1.1);  // behind the cam, between the rollers
      R.g.save(); R.g.setLineDash([R.lw(4), R.lw(2.5)]); R.rect(-a - 5.5, -2, 2 * a + 11, 4, null, 0.7); R.g.restore();   // the slot round the shaft
      for (const s of [-1, 1]) { R.rect(s > 0 ? c : -c - 5, -4.5, 5, 9, 'steel', 1.1); R.circle(s * c, 0, rr, 'brass', 1.1); R.circle(s * c, 0, 1, 'paper', 0.9); }
      R.rect(c + 5, -yk, 12, 2 * yk, 'steel', 1.1);                     // its tail, through the right-hand guide
    });
    m.script(rod, th => ({ x: xRod(th), y: 0, a: 0 }));
    m.drawUnder(R => { for (const x of [-c - 30, c + 13]) for (const s of [-1, 1]) R.guide(x - 5, s * (yk + 0.4), x + 5, s * (yk + 0.4), -s); });
    m.drawOver(R => { R.text('cam', 0, -c - a - 3, { size: 10 }); });
    m.drive(cam, 0.9);
    // ---- what must hold
    const gap = (mm, s) => { const th = cam.body.getAngle(), x = rod.body.getPosition().x + s * c, cs = Math.cos(-th), sn = Math.sin(-th), qx = x * cs, qy = x * sn; let d = 1e9;
      const P = O.prof; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], bx = B[0] - A[0], by = B[1] - A[1], u = Math.max(0, Math.min(1, ((qx - A[0]) * bx + (qy - A[1]) * by) / (bx * bx + by * by))); d = Math.min(d, Math.hypot(qx - A[0] - u * bx, qy - A[1] - u * by)); }
      return d - rr; };
    m.touch('the right roller bears on the cam', mm => gap(mm, 1), 0.005);
    m.touch('the left roller bears on the cam at the same time (constant breadth: no spring needed)', mm => gap(mm, -1), 0.005);
    m.rel('passing mid stroke (cam at 30°, 150°, 270°) the rod moves 3a per radian, to the left', mm => m.angleOf(cam), mm => rod.body.getPosition().x, -3 * a, 0.03, mm => { const f = (m.angleOf(cam) % (TAU / 3) + TAU / 3) % (TAU / 3); return Math.abs(f - PI / 6) < 0.05; });
    m.measure('Rod position', () => window.SceneKit.num(xRod(cam.body.getAngle()), 2) + ' mm from mid stroke');
    m.setView(-c - 40, -c - a - 10, c + 26, c + a + 10);
    m.analysis = {
      input: { label: 'Cam angle', unit: '°', fn: () => m.angleOf(cam) * 180 / PI },
      outputs: [{ label: 'Rod', unit: 'mm', fn: () => rod.body.getPosition().x }],
      keys: ['travel', 'quickReturn', 'dwell', 'accel'],
      extra: [{ label: 'Pressure angle, greatest', unit: '°', reduce: 'max', fn: () => { const th = cam.body.getAngle(), f = -th, r = rho(f), dr = -3 * a * Math.sin(3 * f); return Math.abs(Math.atan2(dr, r)) * 180 / PI; },
        warn: v => v > 40 ? `The cam’s flank meets the rollers at up to ${v.toFixed(0)}° from the line of the rod: heavy side thrust and wear.` : null }],
      notes: ['Three strokes each way per turn, simple harmonic in the cam angle (rho = c + a cos 3φ). The breadth across the rollers is the same in every position, so the rod is held both ways.']
    };
  };
  S[276].params = [
    { key: 'c', label: 'Mean radius to the roller centres', min: 10, max: 20, step: 0.5, value: 13, unit: 'mm' },
    { key: 'a', label: 'Stroke each way (lobe height)', min: 0.5, max: 4.5, step: 0.1, value: 3, unit: 'mm' },
    { key: 'rr', label: 'Roller radius', min: 1.5, max: 5, step: 0.1, value: 3, unit: 'mm' }
  ];
  S[276].feasible = p => { const Rk = (p.c + p.a) ** 2 / (p.c + p.a + 9 * p.a); // radius of the pitch curve at a lobe's tip
    if (p.rr >= Rk * 0.95) return 'The rollers are too big for the lobes: the cam outline would fold over itself at the tips.';
    if (p.c - p.a - p.rr < 5) return 'The cam would be too thin round its shaft.'; return null; };
  S[276].note = 'Brown’s text breaks off and his figure does not show what joins the two rollers; here they are on one rod that passes behind the cam with a slot round the shaft, and the cam is given constant breadth across the rollers so both always bear.';
})();
